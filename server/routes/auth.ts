import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { generateSessionToken, hashPasswordAsync, sha256Hex, verifyPasswordAsync } from '../crypto.js';
import { db, withTx } from '../db.js';
import {
  type AppEnv, clearSessionCookie, getClientIp, invalidateSessionToken, invalidateUserSessions,
  requireAuth, SESSION_COOKIE, SESSION_DAYS, setSessionCookie,
} from '../middleware.js';
import { loginAccountLimiter, loginIpLimiter, passwordChangeLimiter, registerIpLimiter } from '../rateLimit.js';

export const authRoutes = new Hono<AppEnv>();
const USERNAME_RE = /^[a-zA-Z0-9_\u4e00-\u9fa5]{2,24}$/;
const MAX_SESSIONS = Math.max(1, Number(process.env.MAX_SESSIONS_PER_USER || 1));

const stmts = {
  delUserSessions: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
  trimSessions: db.prepare(`DELETE FROM sessions WHERE user_id = ? AND token_hash NOT IN (SELECT token_hash FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?)`),
  insSession: db.prepare(`INSERT INTO sessions (token_hash, user_id, expires_at, ip, user_agent) VALUES (?, ?, datetime('now', '+' || ? || ' days'), ?, ?)`),
  touchLogin: db.prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`),
  findInvite: db.prepare(`SELECT code, max_uses, used_count, expires_at, disabled, created_by FROM invite_codes WHERE code = ?`),
  findDupUser: db.prepare('SELECT id FROM users WHERE username = ? OR (? IS NOT NULL AND email = ?)'),
  insUser: db.prepare(`INSERT INTO users (username, email, password_hash, role, status, invite_code_used, invited_by) VALUES (?, ?, ?, 'member', 'active', ?, ?)`),
  incInvite: db.prepare('UPDATE invite_codes SET used_count = used_count + 1 WHERE code = ?'),
  findLogin: db.prepare(`SELECT id, username, email, password_hash, role, status, created_at FROM users WHERE username = ? OR email = ?`),
  delToken: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
  findPw: db.prepare('SELECT password_hash FROM users WHERE id = ?'),
  setPw: db.prepare('UPDATE users SET password_hash = ? WHERE id = ?'),
  delOtherSessions: db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?'),
};

function createSession(userId: number, ip: string, ua: string): string {
  const rawToken = generateSessionToken();
  invalidateUserSessions(userId);
  if (MAX_SESSIONS === 1) stmts.delUserSessions.run(userId);
  else stmts.trimSessions.run(userId, userId, MAX_SESSIONS - 1);
  stmts.insSession.run(sha256Hex(rawToken), userId, SESSION_DAYS, ip, ua.slice(0, 200));
  stmts.touchLogin.run(userId);
  return rawToken;
}

const tooMany = (c: import('hono').Context<AppEnv>, sec: number, msg: string) => { c.header('Retry-After', String(sec)); return c.json({ error: msg }, 429); };

authRoutes.get('/me', (c) => c.json({ user: c.get('user') ?? null }));

authRoutes.post('/register', async (c) => {
  const ip = getClientIp(c);
  const ipLim = registerIpLimiter.hit(ip);
  if (!ipLim.allowed) return tooMany(c, ipLim.retryAfterSec, `注册请求过于频繁，请 ${Math.ceil(ipLim.retryAfterSec / 60)} 分钟后再试`);
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!body || typeof body !== 'object') return c.json({ error: '请求格式错误' }, 400);

  const username = String(body.username || '').trim();
  const email = String(body.email || '').trim().toLowerCase() || null;
  const password = String(body.password || '');
  const inviteCode = String(body.inviteCode || '').trim().toUpperCase();
  if (!USERNAME_RE.test(username)) return c.json({ error: '用户名需为 2–24 位中英文、数字或下划线' }, 400);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.json({ error: '邮箱格式不正确' }, 400);
  if (password.length < 8 || password.length > 72) return c.json({ error: '密码长度需在 8–72 位之间' }, 400);
  if (!inviteCode) return c.json({ error: '默认需要有效邀请码才能注册' }, 400);

  const pwHash = await hashPasswordAsync(password);
  try {
    const res = withTx(() => {
      const inv = stmts.findInvite.get(inviteCode) as { code: string; max_uses: number; used_count: number; expires_at: string | null; disabled: number; created_by: number | null } | undefined;
      if (!inv || inv.disabled) return { err: '邀请码无效或已停用', status: 400 as const };
      if (inv.used_count >= inv.max_uses) return { err: '该邀请码已达到最大使用次数', status: 400 as const };
      if (inv.expires_at && Date.parse(inv.expires_at) <= Date.now()) return { err: '该邀请码已过期', status: 400 as const };
      if (stmts.findDupUser.get(username, email, email)) return { err: '用户名或邮箱已被占用', status: 409 as const };
      const id = Number(stmts.insUser.run(username, email, pwHash, inv.code, inv.created_by).lastInsertRowid);
      stmts.incInvite.run(inv.code);
      return { id };
    });
    if ('err' in res) return c.json({ error: res.err }, res.status);
    setSessionCookie(c, createSession(res.id, ip, c.req.header('user-agent') || ''));
    return c.json({ user: { id: res.id, username, email, role: 'member', status: 'active' } }, 201);
  } catch (err) {
    console.error('[register error]', err);
    return c.json({ error: '注册失败，请稍后重试' }, 500);
  }
});

authRoutes.post('/login', async (c) => {
  const ip = getClientIp(c);
  const ipLim = loginIpLimiter.check(ip);
  if (!ipLim.allowed) return tooMany(c, ipLim.retryAfterSec, `登录尝试过于频繁，请 ${Math.ceil(ipLim.retryAfterSec / 60)} 分钟后再试`);
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!body || typeof body !== 'object') return c.json({ error: '请求格式错误' }, 400);
  const account = String(body.account || body.username || '').trim();
  const password = String(body.password || '');
  if (!account || !password) return c.json({ error: '请输入账号和密码' }, 400);

  const key = account.toLowerCase();
  const accLim = loginAccountLimiter.check(key);
  if (!accLim.allowed) return tooMany(c, accLim.retryAfterSec, `该账号连续登录失败过多，请 ${Math.ceil(accLim.retryAfterSec / 60)} 分钟后再试`);

  const row = stmts.findLogin.get(account, key) as
    | { id: number; username: string; email: string | null; password_hash: string; role: 'admin' | 'member'; status: 'active' | 'disabled'; created_at: string }
    | undefined;
  if (!row || !(await verifyPasswordAsync(password, row.password_hash))) {
    loginIpLimiter.hit(ip);
    loginAccountLimiter.hit(key);
    return c.json({ error: '账号或密码错误' }, 401);
  }
  if (row.status !== 'active') return c.json({ error: '该账号已被管理员停用' }, 403);

  loginAccountLimiter.reset(key);
  setSessionCookie(c, createSession(row.id, ip, c.req.header('user-agent') || ''));
  return c.json({ user: { id: row.id, username: row.username, email: row.email, role: row.role, status: row.status, createdAt: row.created_at } });
});

authRoutes.post('/logout', (c) => {
  const rawToken = getCookie(c, SESSION_COOKIE);
  if (rawToken) {
    const hash = sha256Hex(rawToken);
    stmts.delToken.run(hash);
    invalidateSessionToken(hash);
  }
  clearSessionCookie(c);
  return c.json({ ok: true });
});

authRoutes.post('/password', requireAuth, async (c) => {
  const user = c.get('user')!;
  const lim = passwordChangeLimiter.hit(String(user.id));
  if (!lim.allowed) return tooMany(c, lim.retryAfterSec, '修改密码过于频繁，请稍后再试');
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  const currentPassword = String(body?.currentPassword || '');
  const newPassword = String(body?.newPassword || '');
  if (newPassword.length < 8 || newPassword.length > 72) return c.json({ error: '新密码长度需在 8–72 位之间' }, 400);
  const row = stmts.findPw.get(user.id) as { password_hash: string } | undefined;
  if (!row || !(await verifyPasswordAsync(currentPassword, row.password_hash))) return c.json({ error: '当前密码不正确' }, 400);

  stmts.setPw.run(await hashPasswordAsync(newPassword), user.id);
  const cur = getCookie(c, SESSION_COOKIE);
  invalidateUserSessions(user.id);
  if (cur) stmts.delOtherSessions.run(user.id, sha256Hex(cur));
  else stmts.delUserSessions.run(user.id);
  return c.json({ ok: true });
});
