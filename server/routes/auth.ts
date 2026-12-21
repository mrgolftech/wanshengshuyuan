import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { generateSessionToken, hashPasswordAsync, sha256Hex, verifyPasswordAsync } from '../crypto.js';
import { db } from '../db.js';
import {
  type AppEnv,
  clearSessionCookie,
  getClientIp,
  requireAuth,
  SESSION_COOKIE,
  SESSION_DAYS,
  setSessionCookie,
} from '../middleware.js';
import { loginAccountLimiter, loginIpLimiter, passwordChangeLimiter, registerIpLimiter } from '../rateLimit.js';

export const authRoutes = new Hono<AppEnv>();

const USERNAME_RE = /^[a-zA-Z0-9_\u4e00-\u9fa5]{2,24}$/;
const MAX_SESSIONS_PER_USER = Math.max(1, Number(process.env.MAX_SESSIONS_PER_USER || 1));

function createSession(userId: number, ip: string, userAgent: string): string {
  const rawToken = generateSessionToken();
  const tokenHash = sha256Hex(rawToken);
  if (MAX_SESSIONS_PER_USER === 1) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  } else {
    db.prepare(
      `DELETE FROM sessions
       WHERE user_id = ? AND token_hash NOT IN (
         SELECT token_hash FROM sessions
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT ?
       )`
    ).run(userId, userId, MAX_SESSIONS_PER_USER - 1);
  }
  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at, ip, user_agent)
     VALUES (?, ?, datetime('now', '+' || ? || ' days'), ?, ?)`
  ).run(tokenHash, userId, SESSION_DAYS, ip, userAgent.slice(0, 200));
  db.prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`).run(userId);
  return rawToken;
}

authRoutes.get('/me', (c) => {
  const user = c.get('user');
  if (!user) return c.json({ user: null });
  return c.json({ user });
});

authRoutes.post('/register', async (c) => {
  const clientIp = getClientIp(c);
  const ipLimit = registerIpLimiter.hit(clientIp);
  if (!ipLimit.allowed) {
    c.header('Retry-After', String(ipLimit.retryAfterSec));
    return c.json({ error: `注册请求过于频繁，请 ${Math.ceil(ipLimit.retryAfterSec / 60)} 分钟后再试` }, 429);
  }

  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!body || typeof body !== 'object') {
    return c.json({ error: '请求格式错误' }, 400);
  }

  const username = String(body.username || '').trim();
  const emailRaw = String(body.email || '').trim();
  const email = emailRaw ? emailRaw.toLowerCase() : null;
  const password = String(body.password || '');
  const inviteCode = String(body.inviteCode || '').trim().toUpperCase();

  if (!USERNAME_RE.test(username)) {
    return c.json({ error: '用户名需为 2–24 位中英文、数字或下划线' }, 400);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: '邮箱格式不正确' }, 400);
  }
  if (password.length < 8 || password.length > 72) {
    return c.json({ error: '密码长度需在 8–72 位之间' }, 400);
  }
  if (!inviteCode) {
    return c.json({ error: '默认需要有效邀请码才能注册' }, 400);
  }

  const passwordHash = await hashPasswordAsync(password);
  let newUserId = 0;

  try {
    db.exec('BEGIN IMMEDIATE');
    const inv = db
      .prepare(
        `SELECT code, max_uses, used_count, expires_at, disabled, created_by
         FROM invite_codes WHERE code = ?`
      )
      .get(inviteCode) as
      | {
          code: string;
          max_uses: number;
          used_count: number;
          expires_at: string | null;
          disabled: number;
          created_by: number | null;
        }
      | undefined;

    if (!inv || inv.disabled) {
      db.exec('ROLLBACK');
      return c.json({ error: '邀请码无效或已停用' }, 400);
    }
    if (inv.used_count >= inv.max_uses) {
      db.exec('ROLLBACK');
      return c.json({ error: '该邀请码已达到最大使用次数' }, 400);
    }
    if (inv.expires_at && new Date(inv.expires_at).getTime() <= Date.now()) {
      db.exec('ROLLBACK');
      return c.json({ error: '该邀请码已过期' }, 400);
    }

    const exists = db
      .prepare('SELECT id FROM users WHERE username = ? OR (? IS NOT NULL AND email = ?)')
      .get(username, email, email);
    if (exists) {
      db.exec('ROLLBACK');
      return c.json({ error: '用户名或邮箱已被占用' }, 409);
    }

    const insertRes = db
      .prepare(
        `INSERT INTO users (username, email, password_hash, role, status, invite_code_used, invited_by)
         VALUES (?, ?, ?, 'member', 'active', ?, ?)`
      )
      .run(username, email, passwordHash, inv.code, inv.created_by);
    newUserId = Number(insertRes.lastInsertRowid);

    db.prepare('UPDATE invite_codes SET used_count = used_count + 1 WHERE code = ?').run(inv.code);
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback failure
    }
    console.error('[register error]', err);
    return c.json({ error: '注册失败，请稍后重试' }, 500);
  }

  const rawToken = createSession(newUserId, getClientIp(c), c.req.header('user-agent') || '');
  setSessionCookie(c, rawToken);

  return c.json(
    {
      user: {
        id: newUserId,
        username,
        email,
        role: 'member',
        status: 'active',
      },
    },
    201
  );
});

authRoutes.post('/login', async (c) => {
  const clientIp = getClientIp(c);
  const ipLimit = loginIpLimiter.check(clientIp);
  if (!ipLimit.allowed) {
    c.header('Retry-After', String(ipLimit.retryAfterSec));
    return c.json({ error: `登录尝试过于频繁，请 ${Math.ceil(ipLimit.retryAfterSec / 60)} 分钟后再试` }, 429);
  }

  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!body || typeof body !== 'object') return c.json({ error: '请求格式错误' }, 400);

  const account = String(body.account || body.username || '').trim();
  const password = String(body.password || '');
  if (!account || !password) return c.json({ error: '请输入账号和密码' }, 400);

  const accountKey = account.toLowerCase();
  const accLimit = loginAccountLimiter.check(accountKey);
  if (!accLimit.allowed) {
    c.header('Retry-After', String(accLimit.retryAfterSec));
    return c.json({ error: `该账号连续登录失败过多，请 ${Math.ceil(accLimit.retryAfterSec / 60)} 分钟后再试` }, 429);
  }

  const row = db
    .prepare(
      `SELECT id, username, email, password_hash, role, status, created_at
       FROM users WHERE username = ? OR email = ?`
    )
    .get(account, accountKey) as
    | {
        id: number;
        username: string;
        email: string | null;
        password_hash: string;
        role: 'admin' | 'member';
        status: 'active' | 'disabled';
        created_at: string;
      }
    | undefined;

  if (!row || !(await verifyPasswordAsync(password, row.password_hash))) {
    loginIpLimiter.hit(clientIp);
    loginAccountLimiter.hit(accountKey);
    return c.json({ error: '账号或密码错误' }, 401);
  }
  if (row.status !== 'active') {
    return c.json({ error: '该账号已被管理员停用' }, 403);
  }

  loginAccountLimiter.reset(accountKey);
  const rawToken = createSession(row.id, clientIp, c.req.header('user-agent') || '');
  setSessionCookie(c, rawToken);

  return c.json({
    user: {
      id: row.id,
      username: row.username,
      email: row.email,
      role: row.role,
      status: row.status,
      createdAt: row.created_at,
    },
  });
});

authRoutes.post('/logout', (c) => {
  const rawToken = getCookie(c, SESSION_COOKIE);
  if (rawToken) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256Hex(rawToken));
  }
  clearSessionCookie(c);
  return c.json({ ok: true });
});

authRoutes.post('/password', requireAuth, async (c) => {
  const user = c.get('user')!;
  const pwLimit = passwordChangeLimiter.hit(String(user.id));
  if (!pwLimit.allowed) {
    c.header('Retry-After', String(pwLimit.retryAfterSec));
    return c.json({ error: '修改密码过于频繁，请稍后再试' }, 429);
  }

  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  const currentPassword = String(body?.currentPassword || '');
  const newPassword = String(body?.newPassword || '');
  if (newPassword.length < 8 || newPassword.length > 72) {
    return c.json({ error: '新密码长度需在 8–72 位之间' }, 400);
  }
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id) as
    | { password_hash: string }
    | undefined;
  if (!row || !(await verifyPasswordAsync(currentPassword, row.password_hash))) {
    return c.json({ error: '当前密码不正确' }, 400);
  }
  const newHash = await hashPasswordAsync(newPassword);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, user.id);

  // Revoke all other active sessions on other devices, keep current session alive
  const currentRaw = getCookie(c, SESSION_COOKIE);
  if (currentRaw) {
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(user.id, sha256Hex(currentRaw));
  } else {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
  }
  return c.json({ ok: true });
});
