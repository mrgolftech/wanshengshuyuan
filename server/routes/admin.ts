import { Hono } from 'hono';
import { generateInviteCode, hashPasswordAsync } from '../crypto.js';
import { db, normalizeBookId, todayStartUtc, withTx } from '../db.js';
import { type AppEnv, invalidateUserSessions, requireAdmin } from '../middleware.js';

export const adminRoutes = new Hono<AppEnv>();
adminRoutes.use('*', requireAdmin);

const isValidHttpUrl = (url: string) => {
  try { return /^https?:$/.test(new URL(url).protocol); } catch { return false; }
};

const stmts = {
  sumUsers: db.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) as active FROM users`),
  sumInvites: db.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN disabled=0 AND used_count<max_uses THEN 1 ELSE 0 END) as available FROM invite_codes`),
  sumRes: db.prepare(`SELECT COUNT(*) as total, COUNT(DISTINCT book_id) as books, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) as active, SUM(CASE WHEN reported_broken_count>0 THEN 1 ELSE 0 END) as reported FROM book_downloads`),
  sumLogsToday: db.prepare(`SELECT COUNT(*) as total FROM download_logs WHERE created_at >= ?`),
  listUsers: db.prepare(`SELECT u.id, u.username, u.email, u.role, u.status, u.invite_code_used, u.created_at, u.last_login_at, inv.username as invited_by_name, (SELECT COUNT(*) FROM download_logs l WHERE l.user_id=u.id) as download_count FROM users u LEFT JOIN users inv ON inv.id=u.invited_by ORDER BY u.id DESC`),
  setUserStatus: db.prepare('UPDATE users SET status = ? WHERE id = ?'),
  setUserRole: db.prepare('UPDATE users SET role = ? WHERE id = ?'),
  setUserPw: db.prepare('UPDATE users SET password_hash = ? WHERE id = ?'),
  delUserSessions: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
  listInvites: db.prepare(`SELECT i.code, i.note, i.max_uses, i.used_count, i.expires_at, i.disabled, i.created_at, u.username as created_by_name FROM invite_codes i LEFT JOIN users u ON u.id=i.created_by ORDER BY i.created_at DESC`),
  insInvite: db.prepare(`INSERT INTO invite_codes (code, note, max_uses, expires_at, created_by) VALUES (?, ?, ?, ?, ?)`),
  setInviteDisabled: db.prepare('UPDATE invite_codes SET disabled = ? WHERE code = ?'),
  listRes: db.prepare(`SELECT id, book_id, label, isbn, provider, share_url, extract_code, format, file_size, note, status, reported_broken_count, updated_at FROM book_downloads ORDER BY reported_broken_count DESC, book_id ASC, id ASC`),
  updResById: db.prepare(`UPDATE book_downloads SET book_id=?, label=?, isbn=?, provider=?, share_url=?, extract_code=?, format=?, file_size=?, note=?, status=?, reported_broken_count=CASE WHEN ? THEN 0 ELSE reported_broken_count END, updated_by=?, updated_at=datetime('now') WHERE id=?`),
  upsertRes: db.prepare(`INSERT INTO book_downloads (book_id, label, isbn, provider, share_url, extract_code, format, file_size, note, status, reported_broken_count, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, datetime('now')) ON CONFLICT(book_id, label) DO UPDATE SET isbn=excluded.isbn, provider=excluded.provider, share_url=excluded.share_url, extract_code=excluded.extract_code, format=excluded.format, file_size=excluded.file_size, note=excluded.note, status=excluded.status, reported_broken_count=CASE WHEN ? THEN 0 ELSE book_downloads.reported_broken_count END, updated_by=excluded.updated_by, updated_at=datetime('now')`),
  batchUpsertRes: db.prepare(`INSERT INTO book_downloads (book_id, label, isbn, provider, share_url, extract_code, format, file_size, note, status, reported_broken_count, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, ?, datetime('now')) ON CONFLICT(book_id, label) DO UPDATE SET isbn=COALESCE(NULLIF(excluded.isbn,''), book_downloads.isbn), provider=excluded.provider, share_url=excluded.share_url, extract_code=excluded.extract_code, format=excluded.format, file_size=excluded.file_size, note=excluded.note, status='active', reported_broken_count=0, updated_by=excluded.updated_by, updated_at=datetime('now')`),
  delRes: db.prepare('DELETE FROM book_downloads WHERE id = ?'),
  listLogs: db.prepare(`SELECT l.id, l.book_id, l.ip, l.created_at, u.username FROM download_logs l JOIN users u ON u.id=l.user_id ORDER BY l.id DESC LIMIT ?`),
};

adminRoutes.get('/summary', (c) => {
  const u = stmts.sumUsers.get() as { total: number; active: number | null };
  const inv = stmts.sumInvites.get() as { total: number; available: number | null };
  const r = stmts.sumRes.get() as { total: number; books: number; active: number | null; reported: number | null };
  const l = stmts.sumLogsToday.get(todayStartUtc()) as { total: number };
  return c.json({
    users: { total: u.total, active: Number(u.active || 0) },
    invites: { total: inv.total, available: Number(inv.available || 0) },
    resources: { total: r.total, books: r.books, active: Number(r.active || 0), reported: Number(r.reported || 0) },
    downloadsToday: l.total,
  });
});

adminRoutes.get('/users', (c) => c.json({ users: stmts.listUsers.all() }));

adminRoutes.patch('/users/:id', async (c) => {
  const me = c.get('user')!;
  const id = Number(c.req.param('id'));
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!Number.isInteger(id) || !body) return c.json({ error: '参数无效' }, 400);
  if (typeof body.status === 'string' && ['active', 'disabled'].includes(body.status)) {
    if (id === me.id && body.status === 'disabled') return c.json({ error: '不能停用当前登录的管理员账号' }, 400);
    stmts.setUserStatus.run(body.status, id);
    if (body.status === 'disabled') { stmts.delUserSessions.run(id); invalidateUserSessions(id); }
  }
  if (typeof body.role === 'string' && ['admin', 'member'].includes(body.role)) {
    if (id === me.id && body.role !== 'admin') return c.json({ error: '不能取消自己的管理员权限' }, 400);
    stmts.setUserRole.run(body.role, id);
    invalidateUserSessions(id);
  }
  if (body.newPassword) {
    const pw = String(body.newPassword);
    if (pw.length < 8 || pw.length > 72) return c.json({ error: '重置密码需 8–72 位' }, 400);
    stmts.setUserPw.run(await hashPasswordAsync(pw), id);
    stmts.delUserSessions.run(id);
    invalidateUserSessions(id);
  }
  return c.json({ ok: true });
});

adminRoutes.get('/invites', (c) => c.json({ invites: stmts.listInvites.all() }));

adminRoutes.post('/invites', async (c) => {
  const admin = c.get('user')!;
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({} as Record<string, unknown>));
  const count = Math.min(20, Math.max(1, Number(body?.count || 1)));
  const maxUses = Math.min(100, Math.max(1, Number(body?.maxUses || 1)));
  const note = String(body?.note || '').trim().slice(0, 120);
  const expiresAt = body?.expiresDays ? new Date(Date.now() + Math.max(1, Number(body.expiresDays)) * 86400_000).toISOString() : null;
  const custom = count === 1 && body?.code ? String(body.code).trim().toUpperCase() : '';
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const code = custom || generateInviteCode();
    try { stmts.insInvite.run(code, note, maxUses, expiresAt, admin.id); codes.push(code); }
    catch { return c.json({ error: `邀请码 ${code} 已存在` }, 409); }
  }
  return c.json({ codes }, 201);
});

adminRoutes.patch('/invites/:code', async (c) => {
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!body || typeof body.disabled !== 'boolean') return c.json({ error: '参数无效' }, 400);
  stmts.setInviteDisabled.run(body.disabled ? 1 : 0, c.req.param('code').trim().toUpperCase());
  return c.json({ ok: true });
});

adminRoutes.get('/resources', (c) => c.json({ resources: stmts.listRes.all() }));

adminRoutes.put('/resources/:bookId', async (c) => {
  const admin = c.get('user')!;
  const bookId = normalizeBookId(c.req.param('bookId') || '');
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!body) return c.json({ error: '请求格式错误' }, 400);
  const shareUrl = String(body.shareUrl || '').trim();
  if (!isValidHttpUrl(shareUrl)) return c.json({ error: '请输入有效的 http/https 网盘分享链接' }, 400);

  const str = (k: string, max: number, def = '') => String(body[k] || def).trim().slice(0, max);
  const id = Number(body.id || 0);
  const label = str('label', 64);
  const isbn = String(body.isbn || '').replace(/[^0-9Xx]/g, '');
  const provider = str('provider', 32, 'quark') || 'quark';
  const [extractCode, format, fileSize, note] = [str('extractCode', 32), str('format', 32), str('fileSize', 32), str('note', 200)];
  const status = typeof body.status === 'string' && ['active', 'broken', 'hidden'].includes(body.status) ? body.status : 'active';
  const reset = body.resetBroken !== false ? 1 : 0;

  if (id > 0) {
    stmts.updResById.run(bookId, label, isbn, provider, shareUrl, extractCode, format, fileSize, note, status, reset, admin.id, id);
    return c.json({ ok: true, id, bookId });
  }
  stmts.upsertRes.run(bookId, label, isbn, provider, shareUrl, extractCode, format, fileSize, note, status, admin.id, reset);
  return c.json({ ok: true, bookId, label });
});

adminRoutes.delete('/resources/:id', (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: '无效的资源 ID' }, 400);
  stmts.delRes.run(id);
  return c.json({ ok: true });
});

adminRoutes.post('/resources/batch', async (c) => {
  const admin = c.get('user')!;
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  const items = Array.isArray(body?.items) ? body.items : null;
  if (!items?.length) return c.json({ error: '请提供至少一条资源记录' }, 400);
  if (items.length > 500) return c.json({ error: '单次批量导入上限 500 条' }, 400);

  let imported = 0;
  const skipped: string[] = [];
  try {
    withTx(() => {
      for (const raw of items) {
        const bookId = raw?.bookId ? normalizeBookId(String(raw.bookId)) : '';
        const shareUrl = String(raw?.shareUrl || '').trim();
        if (!bookId || !isValidHttpUrl(shareUrl)) { skipped.push(String(raw?.bookId || raw?.isbn || '无效条目')); continue; }
        stmts.batchUpsertRes.run(
          bookId, String(raw?.label || '').trim().slice(0, 64), String(raw?.isbn || '').replace(/[^0-9Xx]/g, ''),
          String(raw?.provider || 'quark').trim().slice(0, 32) || 'quark', shareUrl,
          String(raw?.extractCode || '').trim().slice(0, 32), String(raw?.format || '').trim().slice(0, 32),
          String(raw?.fileSize || '').trim().slice(0, 32), String(raw?.note || '').trim().slice(0, 200), admin.id
        );
        imported++;
      }
    });
  } catch (err) {
    console.error('[batch import error]', err);
    return c.json({ error: '批量导入失败' }, 500);
  }
  return c.json({ ok: true, imported, skipped });
});

adminRoutes.get('/logs', (c) => {
  const limit = Math.min(200, Math.max(10, Number(c.req.query('limit') || 80)));
  return c.json({ logs: stmts.listLogs.all(limit) });
});
