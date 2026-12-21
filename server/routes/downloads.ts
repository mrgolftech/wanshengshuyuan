import { Hono } from 'hono';
import { db } from '../db.js';
import { type AppEnv, getClientIp, requireAuth } from '../middleware.js';
import { reportBrokenDedupe } from '../rateLimit.js';

export const downloadRoutes = new Hono<AppEnv>();

const DAILY_LIMIT = Math.max(1, Number(process.env.DAILY_DOWNLOAD_LIMIT || 20));

function normalizeBookId(raw: string): string {
  return raw.trim().padStart(3, '0');
}

function getTodayUniqueBookCount(userId: number): number {
  const row = db
    .prepare(
      `SELECT COUNT(DISTINCT book_id) as cnt
       FROM download_logs
       WHERE user_id = ? AND date(created_at) = date('now')`
    )
    .get(userId) as { cnt: number };
  return row.cnt;
}

function hasAccessedBookToday(userId: number, bookId: string): boolean {
  const row = db
    .prepare(
      `SELECT 1 as ok FROM download_logs
       WHERE user_id = ? AND book_id = ? AND date(created_at) = date('now')
       LIMIT 1`
    )
    .get(userId, bookId);
  return Boolean(row);
}

interface DownloadRow {
  id: number;
  book_id: string;
  label: string;
  provider: string;
  share_url: string;
  extract_code: string;
  format: string;
  file_size: string;
  note: string;
  status: 'active' | 'broken';
  updated_at: string;
}

downloadRoutes.get('/books/:id/download-status', requireAuth, (c) => {
  const user = c.get('user')!;
  const bookId = normalizeBookId(c.req.param('id') || '');
  const rows = db
    .prepare(
      `SELECT id, book_id, label, provider, format, file_size, status, updated_at
       FROM book_downloads
       WHERE book_id = ? AND status != 'hidden'
       ORDER BY id ASC`
    )
    .all(bookId) as unknown as Omit<DownloadRow, 'share_url' | 'extract_code' | 'note'>[];

  const usedToday = getTodayUniqueBookCount(user.id);
  const dailyLimit = user.role === 'admin' ? null : DAILY_LIMIT;

  return c.json({
    hasResource: rows.length > 0,
    items: rows.map((r) => ({
      id: r.id,
      label: r.label,
      provider: r.provider,
      format: r.format,
      fileSize: r.file_size,
      status: r.status,
      updatedAt: r.updated_at,
    })),
    usedToday,
    dailyLimit,
  });
});

downloadRoutes.post('/books/:id/download-reveal', requireAuth, (c) => {
  const user = c.get('user')!;
  const bookId = normalizeBookId(c.req.param('id') || '');

  const rows = db
    .prepare(
      `SELECT id, book_id, label, provider, share_url, extract_code, format, file_size, note, status, updated_at
       FROM book_downloads
       WHERE book_id = ? AND status != 'hidden'
       ORDER BY id ASC`
    )
    .all(bookId) as unknown as DownloadRow[];

  if (!rows.length) {
    return c.json({ error: '该书暂未收录电子书下载链接' }, 404);
  }

  const alreadyToday = hasAccessedBookToday(user.id, bookId);
  const usedToday = getTodayUniqueBookCount(user.id);
  if (user.role !== 'admin' && !alreadyToday && usedToday >= DAILY_LIMIT) {
    return c.json({ error: `今日获取下载链接次数已达上限（${DAILY_LIMIT} 本/天），请明天再来` }, 429);
  }

  db.prepare(`INSERT INTO download_logs (user_id, book_id, ip) VALUES (?, ?, ?)`).run(
    user.id,
    bookId,
    getClientIp(c)
  );

  return c.json({
    bookId,
    items: rows.map((r) => ({
      id: r.id,
      label: r.label,
      provider: r.provider,
      shareUrl: r.share_url,
      extractCode: r.extract_code,
      format: r.format,
      fileSize: r.file_size,
      note: r.note,
      status: r.status,
      updatedAt: r.updated_at,
    })),
    usedToday: alreadyToday ? usedToday : usedToday + 1,
    dailyLimit: user.role === 'admin' ? null : DAILY_LIMIT,
  });
});

downloadRoutes.post('/books/:id/report-broken', requireAuth, async (c) => {
  const user = c.get('user')!;
  const bookId = normalizeBookId(c.req.param('id') || '');
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({} as Record<string, unknown>));
  const resourceId = Number(body.resourceId || 0);

  const dedupeKey = `${user.id}:${bookId}:${resourceId || 'all'}`;
  const limit = reportBrokenDedupe.hit(dedupeKey);
  if (!limit.allowed) {
    return c.json({ ok: true, duplicate: true });
  }

  const res = resourceId
    ? db
        .prepare(
          `UPDATE book_downloads
           SET reported_broken_count = reported_broken_count + 1
           WHERE id = ? AND book_id = ? AND status != 'hidden'`
        )
        .run(resourceId, bookId)
    : db
        .prepare(
          `UPDATE book_downloads
           SET reported_broken_count = reported_broken_count + 1
           WHERE book_id = ? AND status != 'hidden'`
        )
        .run(bookId);

  if (!res.changes) return c.json({ error: '未找到对应资源' }, 404);
  return c.json({ ok: true });
});
