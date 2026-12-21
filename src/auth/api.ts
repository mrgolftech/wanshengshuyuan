import { API_BASE } from '../config';

export interface AuthUser {
  id: number;
  username: string;
  email: string | null;
  role: 'admin' | 'member';
  status: 'active' | 'disabled';
  createdAt?: string;
}

export interface DownloadStatusItem {
  id: number;
  label: string;
  provider: string;
  format: string;
  fileSize: string;
  status: 'active' | 'broken';
  updatedAt: string;
}

export interface DownloadStatus {
  hasResource: boolean;
  items: DownloadStatusItem[];
  usedToday: number;
  dailyLimit: number | null;
}

export interface RevealedDownloadItem extends DownloadStatusItem {
  shareUrl: string;
  extractCode: string;
  note: string;
}

export interface RevealedDownload {
  bookId: string;
  items: RevealedDownloadItem[];
  usedToday: number;
  dailyLimit: number | null;
}

export interface AdminSummary {
  users: { total: number; active: number };
  invites: { total: number; available: number };
  resources: { total: number; books: number; active: number; reported: number };
  downloadsToday: number;
}

export interface AdminUserRow {
  id: number;
  username: string;
  email: string | null;
  role: 'admin' | 'member';
  status: 'active' | 'disabled';
  invite_code_used: string | null;
  invited_by_name: string | null;
  created_at: string;
  last_login_at: string | null;
  download_count: number;
}

export interface AdminInviteRow {
  code: string;
  note: string;
  max_uses: number;
  used_count: number;
  expires_at: string | null;
  disabled: number;
  created_at: string;
  created_by_name: string | null;
}

export interface AdminResourceRow {
  id: number;
  book_id: string;
  label: string;
  isbn: string;
  provider: string;
  share_url: string;
  extract_code: string;
  format: string;
  file_size: string;
  note: string;
  status: 'active' | 'broken' | 'hidden';
  reported_broken_count: number;
  updated_at: string;
}

export interface AdminLogRow {
  id: number;
  book_id: string;
  ip: string;
  created_at: string;
  username: string;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `请求失败（${res.status}）`);
  }
  return data as T;
}
