import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { generateStrongPassword, hashPasswordAsync } from './crypto.js';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), 'data'));
export const DB_PATH = path.resolve(process.env.DB_PATH || path.join(DATA_DIR, 'wansheng.db'));
mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA temp_store=MEMORY; PRAGMA cache_size=-16000; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
  CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE COLLATE NOCASE, email TEXT UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin','member')), status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')), invite_code_used TEXT, invited_by INTEGER REFERENCES users(id) ON DELETE SET NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), last_login_at TEXT);
  CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), ip TEXT, user_agent TEXT);
  CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
  CREATE TABLE IF NOT EXISTS invite_codes (code TEXT PRIMARY KEY COLLATE NOCASE, note TEXT NOT NULL DEFAULT '', max_uses INTEGER NOT NULL DEFAULT 1, used_count INTEGER NOT NULL DEFAULT 0, expires_at TEXT, disabled INTEGER NOT NULL DEFAULT 0, created_by INTEGER REFERENCES users(id) ON DELETE SET NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS book_downloads (id INTEGER PRIMARY KEY AUTOINCREMENT, book_id TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', isbn TEXT NOT NULL DEFAULT '', provider TEXT NOT NULL DEFAULT 'quark', share_url TEXT NOT NULL, extract_code TEXT NOT NULL DEFAULT '', format TEXT NOT NULL DEFAULT '', file_size TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','broken','hidden')), reported_broken_count INTEGER NOT NULL DEFAULT 0, updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(book_id, label));
  CREATE INDEX IF NOT EXISTS idx_book_downloads_book_id ON book_downloads(book_id);
  CREATE TABLE IF NOT EXISTS download_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_id TEXT NOT NULL, ip TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE INDEX IF NOT EXISTS idx_download_logs_user_day ON download_logs(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_download_logs_created ON download_logs(created_at);
  CREATE INDEX IF NOT EXISTS idx_download_logs_book ON download_logs(book_id);
`);

export const todayStartUtc = () => `${new Date().toISOString().slice(0, 10)} 00:00:00`;
export const normalizeBookId = (raw: string) => raw.trim().padStart(3, '0');

export function withTx<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* ignore */ }
    throw err;
  }
}

export async function ensureInitialAdmin(): Promise<void> {
  const { cnt } = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (cnt > 0) return;
  const username = (process.env.ADMIN_USERNAME || 'admin').trim();
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  const password = envPass || generateStrongPassword(16);
  db.prepare(`INSERT INTO users (username, password_hash, role, status) VALUES (?, ?, 'admin', 'active')`)
    .run(username, await hashPasswordAsync(password));
  console.log(envPass ? `[init] Created initial admin "${username}" from ADMIN_PASSWORD.` : `[init] Created initial admin: ${username} / password: ${password}`);
}

export const cleanExpiredSessions = () => db.prepare(`DELETE FROM sessions WHERE expires_at <= datetime('now')`).run();
