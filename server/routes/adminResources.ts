import { Hono } from 'hono';
import { db } from '../db.js';
import { type AppEnv, requireAdmin } from '../middleware.js';

export const adminResourceRoutes = new Hono<AppEnv>();

adminResourceRoutes.use('*', requireAdmin);

function normalizeBookId(raw: string): string {
  return raw.trim().padStart(3, '0');
}

function isValidHttpUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

adminResourceRoutes.get('/resources', (c) => {
  const rows = db
    .prepare(
      `SELECT id, book_id, label, isbn, provider, share_url, extract_code, format, file_size,
              note, status, reported_broken_count, updated_at
       FROM book_downloads
       ORDER BY reported_broken_count DESC, book_id ASC, id ASC`
    )
    .all();
  return c.json({ resources: rows });
});

adminResourceRoutes.put('/resources/:bookId', async (c) => {
  const admin = c.get('user')!;
  const bookId = normalizeBookId(c.req.param('bookId') || '');
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!body) return c.json({ error: '请求格式错误' }, 400);

  const shareUrl = String(body.shareUrl || '').trim();
  if (!isValidHttpUrl(shareUrl)) {
    return c.json({ error: '请输入有效的 http/https 网盘分享链接' }, 400);
  }
  const resourceId = Number(body.id || 0);
  const label = String(body.label || '').trim().slice(0, 64);
  const isbn = String(body.isbn || '').replace(/[^0-9Xx]/g, '');
  const provider = String(body.provider || 'quark').trim().slice(0, 32) || 'quark';
  const extractCode = String(body.extractCode || '').trim().slice(0, 32);
  const format = String(body.format || '').trim().slice(0, 32);
  const fileSize = String(body.fileSize || '').trim().slice(0, 32);
  const note = String(body.note || '').trim().slice(0, 200);
  const statusRaw = typeof body.status === 'string' ? body.status : '';
  const status = ['active', 'broken', 'hidden'].includes(statusRaw) ? statusRaw : 'active';
  const resetBroken = body.resetBroken !== false;

  if (resourceId > 0) {
    db.prepare(
      `UPDATE book_downloads
       SET book_id = ?, label = ?, isbn = ?, provider = ?, share_url = ?, extract_code = ?,
           format = ?, file_size = ?, note = ?, status = ?,
           reported_broken_count = CASE WHEN ? THEN 0 ELSE reported_broken_count END,
           updated_by = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(bookId, label, isbn, provider, shareUrl, extractCode, format, fileSize, note, status, resetBroken ? 1 : 0, admin.id, resourceId);
    return c.json({ ok: true, id: resourceId, bookId });
  }

  db.prepare(
    `INSERT INTO book_downloads
       (book_id, label, isbn, provider, share_url, extract_code, format, file_size, note, status, reported_broken_count, updated_by, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, datetime('now'))
     ON CONFLICT(book_id, label) DO UPDATE SET
       isbn = excluded.isbn,
       provider = excluded.provider,
       share_url = excluded.share_url,
       extract_code = excluded.extract_code,
       format = excluded.format,
       file_size = excluded.file_size,
       note = excluded.note,
       status = excluded.status,
       reported_broken_count = CASE WHEN ? THEN 0 ELSE book_downloads.reported_broken_count END,
       updated_by = excluded.updated_by,
       updated_at = datetime('now')`
  ).run(bookId, label, isbn, provider, shareUrl, extractCode, format, fileSize, note, status, admin.id, resetBroken ? 1 : 0);

  return c.json({ ok: true, bookId, label });
});

adminResourceRoutes.delete('/resources/:id', (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: '无效的资源 ID' }, 400);
  }
  db.prepare('DELETE FROM book_downloads WHERE id = ?').run(id);
  return c.json({ ok: true });
});

adminResourceRoutes.post('/resources/batch', async (c) => {
  const admin = c.get('user')!;
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  const items = Array.isArray(body?.items) ? body.items : null;
  if (!items || items.length === 0) {
    return c.json({ error: '请提供至少一条资源记录' }, 400);
  }
  if (items.length > 500) {
    return c.json({ error: '单次批量导入上限 500 条' }, 400);
  }

  const stmt = db.prepare(
    `INSERT INTO book_downloads
       (book_id, label, isbn, provider, share_url, extract_code, format, file_size, note, status, reported_broken_count, updated_by, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, ?, datetime('now'))
     ON CONFLICT(book_id, label) DO UPDATE SET
       isbn = COALESCE(NULLIF(excluded.isbn, ''), book_downloads.isbn),
       provider = excluded.provider,
       share_url = excluded.share_url,
       extract_code = excluded.extract_code,
       format = excluded.format,
       file_size = excluded.file_size,
       note = excluded.note,
       status = 'active',
       reported_broken_count = 0,
       updated_by = excluded.updated_by,
       updated_at = datetime('now')`
  );

  let imported = 0;
  const skipped: string[] = [];
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const raw of items) {
      const bookId = raw?.bookId ? normalizeBookId(String(raw.bookId)) : '';
      const shareUrl = String(raw?.shareUrl || '').trim();
      if (!bookId || !isValidHttpUrl(shareUrl)) {
        skipped.push(String(raw?.bookId || raw?.isbn || '无效条目'));
        continue;
      }
      stmt.run(
        bookId,
        String(raw?.label || '').trim().slice(0, 64),
        String(raw?.isbn || '').replace(/[^0-9Xx]/g, ''),
        String(raw?.provider || 'quark').trim().slice(0, 32) || 'quark',
        shareUrl,
        String(raw?.extractCode || '').trim().slice(0, 32),
        String(raw?.format || '').trim().slice(0, 32),
        String(raw?.fileSize || '').trim().slice(0, 32),
        String(raw?.note || '').trim().slice(0, 200),
        admin.id
      );
      imported++;
    }
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    console.error('[batch import error]', err);
    return c.json({ error: '批量导入失败' }, 500);
  }
  return c.json({ ok: true, imported, skipped });
});

adminResourceRoutes.get('/logs', (c) => {
  const limit = Math.min(200, Math.max(10, Number(c.req.query('limit') || 80)));
  const rows = db
    .prepare(
      `SELECT l.id, l.book_id, l.ip, l.created_at, u.username
       FROM download_logs l
       JOIN users u ON u.id = l.user_id
       ORDER BY l.id DESC
       LIMIT ?`
    )
    .all(limit);
  return c.json({ logs: rows });
});
