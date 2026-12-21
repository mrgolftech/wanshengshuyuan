import { readFileSync } from 'node:fs';
import path from 'node:path';
import { db, DB_PATH } from './db.js';

interface CatalogBook {
  id: string;
  title: string;
  isbn?: string;
}

interface ShareEntry {
  filename: string;
  format?: string;
  size?: number;
  share_url: string;
  passcode?: string;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

function extractVolumeLabel(filename: string, catalogTitle: string): string {
  const stem = filename.replace(/-\d{13}\.(epub|pdf)$/i, '').trim();
  if (!stem || stem === catalogTitle) return '';
  const suffix = stem.startsWith(catalogTitle) ? stem.slice(catalogTitle.length).trim() : '';
  const cleaned = suffix.replace(/^[（(\s·\-—]+|[）)\s]+$/g, '').trim();
  if (cleaned) return cleaned;
  const m = stem.match(/[（(]([^（）()]+)[）)]$/);
  return m ? m[1].trim() : '';
}

const inputArg = process.argv[2] || path.resolve(process.cwd(), '../books/share_links.json');
const catalogPath = path.resolve(process.cwd(), 'src/data/books.json');

const catalog = JSON.parse(readFileSync(catalogPath, 'utf-8')) as CatalogBook[];
const shareDoc = JSON.parse(readFileSync(path.resolve(inputArg), 'utf-8')) as { books: ShareEntry[] };

const byIsbn = new Map<string, CatalogBook>();
for (const b of catalog) {
  const isbn = String(b.isbn || '').replace(/[^0-9Xx]/g, '');
  if (isbn) byIsbn.set(isbn, b);
}

const upsert = db.prepare(
  `INSERT INTO book_downloads
     (book_id, label, isbn, provider, share_url, extract_code, format, file_size, note, status, reported_broken_count, updated_at)
   VALUES (?, ?, ?, 'quark', ?, ?, ?, ?, '', 'active', 0, datetime('now'))
   ON CONFLICT(book_id, label) DO UPDATE SET
     isbn = excluded.isbn,
     share_url = excluded.share_url,
     extract_code = excluded.extract_code,
     format = excluded.format,
     file_size = excluded.file_size,
     status = 'active',
     reported_broken_count = 0,
     updated_at = datetime('now')`
);

let imported = 0;
const matchedBooks = new Set<string>();
const skipped: string[] = [];

db.exec('BEGIN IMMEDIATE');
try {
  for (const item of shareDoc.books || []) {
    const m = String(item.filename || '').match(/-(\d{13})\.(epub|pdf)$/i);
    if (!m) {
      skipped.push(`${item.filename} (无 13 位 ISBN 后缀)`);
      continue;
    }
    const isbn = m[1];
    const book = byIsbn.get(isbn);
    if (!book) {
      skipped.push(`${item.filename} (ISBN ${isbn} 不在书单中，已跳过避免错版)`);
      continue;
    }
    const label = extractVolumeLabel(item.filename, book.title);
    upsert.run(
      book.id,
      label,
      isbn,
      String(item.share_url || '').trim(),
      String(item.passcode || '').trim(),
      String(item.format || m[2]).toLowerCase(),
      formatBytes(item.size)
    );
    imported++;
    matchedBooks.add(book.id);
  }
  db.exec('COMMIT');
} catch (err) {
  try {
    db.exec('ROLLBACK');
  } catch {
    // ignore
  }
  throw err;
}

console.log(`[import] DB: ${DB_PATH}`);
console.log(`[import] Imported ${imported} files covering ${matchedBooks.size} / ${catalog.length} catalog books.`);
if (skipped.length) {
  console.log(`[import] Skipped ${skipped.length} non-matching files:`);
  for (const s of skipped) console.log(`  - ${s}`);
}
