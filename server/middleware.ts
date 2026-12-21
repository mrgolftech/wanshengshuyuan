import type { Context, Next } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { sha256Hex } from './crypto.js';
import { db } from './db.js';

export const SESSION_COOKIE = 'ws_session';
export const SESSION_DAYS = Math.max(1, Number(process.env.SESSION_DAYS || 30));

export interface AuthUser {
  id: number;
  username: string;
  email: string | null;
  role: 'admin' | 'member';
  status: 'active' | 'disabled';
  createdAt: string;
}

export type AppEnv = {
  Variables: {
    user: AuthUser | null;
  };
};

export function getClientIp(c: Context): string {
  const xff = c.req.header('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim().slice(0, 64);
  const realIp = c.req.header('x-real-ip');
  if (realIp) return realIp.trim().slice(0, 64);
  const incoming = (c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)?.incoming;
  const remote = incoming?.socket?.remoteAddress;
  if (remote) return remote.replace(/^::ffff:/, '').slice(0, 64);
  return 'unknown';
}

export function setSessionCookie(c: Context, rawToken: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  const secure = process.env.COOKIE_SECURE === 'true' || (isProd && c.req.header('x-forwarded-proto') === 'https');
  setCookie(c, SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: 'Lax',
    secure,
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });
}

export function clearSessionCookie(c: Context): void {
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

export async function attachUser(c: Context<AppEnv>, next: Next): Promise<void> {
  const rawToken = getCookie(c, SESSION_COOKIE);
  if (!rawToken) {
    c.set('user', null);
    await next();
    return;
  }

  const tokenHash = sha256Hex(rawToken);
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.email, u.role, u.status, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')`
    )
    .get(tokenHash) as
    | {
        id: number;
        username: string;
        email: string | null;
        role: 'admin' | 'member';
        status: 'active' | 'disabled';
        created_at: string;
      }
    | undefined;

  if (!row || row.status !== 'active') {
    if (row && row.status !== 'active') {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    }
    clearSessionCookie(c);
    c.set('user', null);
    await next();
    return;
  }

  c.set('user', {
    id: row.id,
    username: row.username,
    email: row.email,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
  });
  await next();
}

export async function requireAuth(c: Context<AppEnv>, next: Next): Promise<Response | void> {
  if (!c.get('user')) {
    return c.json({ error: '请先登录后再访问此内容' }, 401);
  }
  await next();
}

export async function requireAdmin(c: Context<AppEnv>, next: Next): Promise<Response | void> {
  const user = c.get('user');
  if (!user) return c.json({ error: '请先登录' }, 401);
  if (user.role !== 'admin') return c.json({ error: '仅管理员可访问此接口' }, 403);
  await next();
}
