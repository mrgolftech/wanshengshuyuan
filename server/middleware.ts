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

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!ip) return false;
  if (ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('fc') || ip.startsWith('fd')) return true;
  const m172 = ip.match(/^172\.(\d+)\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export function getClientIp(c: Context): string {
  const incoming = (c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)?.incoming;
  const remoteRaw = incoming?.socket?.remoteAddress || '';
  const remoteIp = remoteRaw.replace(/^::ffff:/, '').trim().slice(0, 64);

  const trustSetting = (process.env.TRUST_PROXY || 'auto').toLowerCase();
  const shouldTrustProxy =
    trustSetting === 'true' || (trustSetting !== 'false' && isPrivateOrLoopbackIp(remoteIp));

  if (shouldTrustProxy) {
    const cfIp = c.req.header('cf-connecting-ip')?.trim();
    if (cfIp) return cfIp.slice(0, 64);
    const realIp = c.req.header('x-real-ip')?.trim();
    if (realIp) return realIp.slice(0, 64);
    const xff = c.req.header('x-forwarded-for');
    if (xff) {
      const first = xff.split(',')[0].trim();
      if (first) return first.slice(0, 64);
    }
  }
  return remoteIp || 'unknown';
}

export async function csrfProtect(c: Context<AppEnv>, next: Next): Promise<Response | void> {
  const method = c.req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    await next();
    return;
  }

  const fetchSite = c.req.header('sec-fetch-site')?.toLowerCase();
  if (fetchSite === 'cross-site') {
    return c.json({ error: '拒绝跨站请求' }, 403);
  }

  const origin = c.req.header('origin');
  if (origin) {
    const expectedHost = (c.req.header('x-forwarded-host') || c.req.header('host') || '').split(',')[0].trim().toLowerCase();
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (expectedHost && originHost !== expectedHost) {
        return c.json({ error: '非法请求来源' }, 403);
      }
    } catch {
      return c.json({ error: '非法 Origin 头' }, 403);
    }
  }

  const ct = c.req.header('content-type')?.toLowerCase() || '';
  if (ct && !ct.includes('application/json')) {
    return c.json({ error: '仅支持 application/json 请求体' }, 415);
  }

  await next();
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
