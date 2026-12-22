import type { Context, Next } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { sha256Hex } from './crypto.js';
import { db } from './db.js';

export const SESSION_COOKIE = 'ws_session';
export const SESSION_DAYS = Math.max(1, Number(process.env.SESSION_DAYS || 30));

export interface AuthUser { id: number; username: string; email: string | null; role: 'admin' | 'member'; status: 'active' | 'disabled'; createdAt: string }
export type AppEnv = { Variables: { user: AuthUser | null } };

const CACHE_TTL_MS = 60_000;
const sessionCache = new Map<string, { user: AuthUser; expMs: number; at: number }>();
const stmtFindSession = db.prepare(
  `SELECT u.id, u.username, u.email, u.role, u.status, u.created_at, s.expires_at
   FROM sessions s JOIN users u ON u.id = s.user_id
   WHERE s.token_hash = ? AND s.expires_at > datetime('now')`
);
const stmtDelSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');

export const invalidateSessionToken = (tokenHash: string) => { sessionCache.delete(tokenHash); };
export function invalidateUserSessions(userId: number) {
  for (const [k, v] of sessionCache) if (v.user.id === userId) sessionCache.delete(k);
}

const isPrivateIp = (ip: string) =>
  /^(127\.0\.0\.1|::1|localhost|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|f[cd])/i.test(ip);

export function getClientIp(c: Context): string {
  const remote = (((c.env as { incoming?: { socket?: { remoteAddress?: string } } })?.incoming?.socket?.remoteAddress) || '')
    .replace(/^::ffff:/, '').trim().slice(0, 64);
  const trust = (process.env.TRUST_PROXY || 'auto').toLowerCase();
  if (trust === 'true' || (trust !== 'false' && isPrivateIp(remote))) {
    const hdr = c.req.header('cf-connecting-ip') || c.req.header('x-real-ip') || c.req.header('x-forwarded-for')?.split(',')[0];
    if (hdr?.trim()) return hdr.trim().slice(0, 64);
  }
  return remote || 'unknown';
}

export async function csrfProtect(c: Context<AppEnv>, next: Next): Promise<Response | void> {
  if (/^(GET|HEAD|OPTIONS)$/i.test(c.req.method)) return next();
  if (c.req.header('sec-fetch-site')?.toLowerCase() === 'cross-site') return c.json({ error: '拒绝跨站请求' }, 403);
  const origin = c.req.header('origin');
  if (origin) {
    const host = (c.req.header('x-forwarded-host') || c.req.header('host') || '').split(',')[0].trim().toLowerCase();
    try {
      if (host && new URL(origin).host.toLowerCase() !== host) return c.json({ error: '非法请求来源' }, 403);
    } catch {
      return c.json({ error: '非法 Origin 头' }, 403);
    }
  }
  const ct = c.req.header('content-type')?.toLowerCase() || '';
  if (ct && !ct.includes('application/json')) return c.json({ error: '仅支持 application/json 请求体' }, 415);
  await next();
}

export function setSessionCookie(c: Context, rawToken: string): void {
  const secure = process.env.COOKIE_SECURE === 'true' || (process.env.NODE_ENV === 'production' && c.req.header('x-forwarded-proto') === 'https');
  setCookie(c, SESSION_COOKIE, rawToken, { httpOnly: true, sameSite: 'Lax', secure, path: '/', maxAge: SESSION_DAYS * 86400 });
}

export const clearSessionCookie = (c: Context) => deleteCookie(c, SESSION_COOKIE, { path: '/' });

export async function attachUser(c: Context<AppEnv>, next: Next): Promise<void> {
  const rawToken = getCookie(c, SESSION_COOKIE);
  if (!rawToken) { c.set('user', null); return next(); }
  const tokenHash = sha256Hex(rawToken);
  const now = Date.now();
  const hit = sessionCache.get(tokenHash);
  if (hit && now - hit.at < CACHE_TTL_MS && hit.expMs > now) {
    c.set('user', hit.user);
    return next();
  }
  const row = stmtFindSession.get(tokenHash) as (Omit<AuthUser, 'createdAt'> & { created_at: string; expires_at: string }) | undefined;
  if (!row || row.status !== 'active') {
    if (row) stmtDelSession.run(tokenHash);
    sessionCache.delete(tokenHash);
    clearSessionCookie(c);
    c.set('user', null);
    return next();
  }
  const user: AuthUser = { id: row.id, username: row.username, email: row.email, role: row.role, status: row.status, createdAt: row.created_at };
  if (sessionCache.size > 2000) sessionCache.clear();
  sessionCache.set(tokenHash, { user, expMs: Date.parse(row.expires_at.replace(' ', 'T') + 'Z') || now + 86_400_000, at: now });
  c.set('user', user);
  await next();
}

export const requireAuth = async (c: Context<AppEnv>, next: Next) => (c.get('user') ? next() : c.json({ error: '请先登录后再访问此内容' }, 401));
export const requireAdmin = async (c: Context<AppEnv>, next: Next) => {
  const u = c.get('user');
  return !u ? c.json({ error: '请先登录' }, 401) : u.role !== 'admin' ? c.json({ error: '仅管理员可访问此接口' }, 403) : next();
};
