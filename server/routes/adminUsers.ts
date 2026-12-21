import { Hono } from 'hono';
import { generateInviteCode, hashPasswordAsync } from '../crypto.js';
import { db } from '../db.js';
import { type AppEnv, requireAdmin } from '../middleware.js';

export const adminUserRoutes = new Hono<AppEnv>();

adminUserRoutes.use('*', requireAdmin);

adminUserRoutes.get('/summary', (c) => {
  const users = db
    .prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active FROM users`)
    .get() as { total: number; active: number | null };
  const invites = db
    .prepare(
      `SELECT COUNT(*) as total, SUM(CASE WHEN disabled = 0 AND used_count < max_uses THEN 1 ELSE 0 END) as available FROM invite_codes`
    )
    .get() as { total: number; available: number | null };
  const resources = db
    .prepare(
      `SELECT COUNT(*) as total,
              COUNT(DISTINCT book_id) as books,
              SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
              SUM(CASE WHEN reported_broken_count > 0 THEN 1 ELSE 0 END) as reported
       FROM book_downloads`
    )
    .get() as { total: number; books: number; active: number | null; reported: number | null };
  const logsToday = db
    .prepare(`SELECT COUNT(*) as total FROM download_logs WHERE date(created_at) = date('now')`)
    .get() as { total: number };
  return c.json({
    users: { total: users.total, active: Number(users.active || 0) },
    invites: { total: invites.total, available: Number(invites.available || 0) },
    resources: {
      total: resources.total,
      books: resources.books,
      active: Number(resources.active || 0),
      reported: Number(resources.reported || 0),
    },
    downloadsToday: logsToday.total,
  });
});

adminUserRoutes.get('/users', (c) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.email, u.role, u.status, u.invite_code_used,
              u.created_at, u.last_login_at, inv.username as invited_by_name,
              (SELECT COUNT(*) FROM download_logs l WHERE l.user_id = u.id) as download_count
       FROM users u
       LEFT JOIN users inv ON inv.id = u.invited_by
       ORDER BY u.id DESC`
    )
    .all();
  return c.json({ users: rows });
});

adminUserRoutes.patch('/users/:id', async (c) => {
  const currentUser = c.get('user')!;
  const targetId = Number(c.req.param('id'));
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!Number.isInteger(targetId) || !body) return c.json({ error: '参数无效' }, 400);

  const status = typeof body.status === 'string' ? body.status : '';
  if (status && ['active', 'disabled'].includes(status)) {
    if (targetId === currentUser.id && status === 'disabled') {
      return c.json({ error: '不能停用当前登录的管理员账号' }, 400);
    }
    db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, targetId);
    if (status === 'disabled') {
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId);
    }
  }
  const role = typeof body.role === 'string' ? body.role : '';
  if (role && ['admin', 'member'].includes(role)) {
    if (targetId === currentUser.id && role !== 'admin') {
      return c.json({ error: '不能取消自己的管理员权限' }, 400);
    }
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, targetId);
  }
  if (body.newPassword) {
    const pw = String(body.newPassword);
    if (pw.length < 8 || pw.length > 72) return c.json({ error: '重置密码需 8–72 位' }, 400);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPasswordAsync(pw), targetId);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId);
  }
  return c.json({ ok: true });
});

adminUserRoutes.get('/invites', (c) => {
  const rows = db
    .prepare(
      `SELECT i.code, i.note, i.max_uses, i.used_count, i.expires_at, i.disabled, i.created_at,
              u.username as created_by_name
       FROM invite_codes i
       LEFT JOIN users u ON u.id = i.created_by
       ORDER BY i.created_at DESC`
    )
    .all();
  return c.json({ invites: rows });
});

adminUserRoutes.post('/invites', async (c) => {
  const admin = c.get('user')!;
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({} as Record<string, unknown>));
  const count = Math.min(20, Math.max(1, Number(body?.count || 1)));
  const maxUses = Math.min(100, Math.max(1, Number(body?.maxUses || 1)));
  const note = String(body?.note || '').trim().slice(0, 120);
  const expiresDays = body?.expiresDays ? Math.max(1, Number(body.expiresDays)) : null;
  const expiresAt = expiresDays ? new Date(Date.now() + expiresDays * 86400 * 1000).toISOString() : null;
  const customCode = count === 1 && body?.code ? String(body.code).trim().toUpperCase() : '';

  const stmt = db.prepare(
    `INSERT INTO invite_codes (code, note, max_uses, expires_at, created_by) VALUES (?, ?, ?, ?, ?)`
  );
  const created: string[] = [];
  for (let i = 0; i < count; i++) {
    const code = customCode || generateInviteCode();
    try {
      stmt.run(code, note, maxUses, expiresAt, admin.id);
      created.push(code);
    } catch {
      return c.json({ error: `邀请码 ${code} 已存在` }, 409);
    }
  }
  return c.json({ codes: created }, 201);
});

adminUserRoutes.patch('/invites/:code', async (c) => {
  const code = c.req.param('code').trim().toUpperCase();
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!body || typeof body.disabled !== 'boolean') return c.json({ error: '参数无效' }, 400);
  db.prepare('UPDATE invite_codes SET disabled = ? WHERE code = ?').run(body.disabled ? 1 : 0, code);
  return c.json({ ok: true });
});
