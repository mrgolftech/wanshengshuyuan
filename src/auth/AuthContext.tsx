import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { API_BASE, ENABLE_AUTH } from '../config';

export interface AuthUser { id: number; username: string; email: string | null; role: 'admin' | 'member'; status: 'active' | 'disabled'; createdAt?: string }
export interface DownloadStatusItem { id: number; label: string; provider: string; format: string; fileSize: string; status: 'active' | 'broken'; updatedAt: string }
export interface DownloadStatus { hasResource: boolean; items: DownloadStatusItem[]; usedToday: number; dailyLimit: number | null }
export interface RevealedDownloadItem extends DownloadStatusItem { shareUrl: string; extractCode: string; note: string }
export interface RevealedDownload { bookId: string; items: RevealedDownloadItem[]; usedToday: number; dailyLimit: number | null }
export interface AdminSummary { users: { total: number; active: number }; invites: { total: number; available: number }; resources: { total: number; books: number; active: number; reported: number }; downloadsToday: number }
export interface AdminUserRow { id: number; username: string; email: string | null; role: 'admin' | 'member'; status: 'active' | 'disabled'; invite_code_used: string | null; invited_by_name: string | null; created_at: string; last_login_at: string | null; download_count: number }
export interface AdminInviteRow { code: string; note: string; max_uses: number; used_count: number; expires_at: string | null; disabled: number; created_at: string; created_by_name: string | null }
export interface AdminResourceRow { id: number; book_id: string; label: string; isbn: string; provider: string; share_url: string; extract_code: string; format: string; file_size: string; note: string; status: 'active' | 'broken' | 'hidden'; reported_broken_count: number; updated_at: string }
export interface AdminLogRow { id: number; book_id: string; ip: string; created_at: string; username: string }

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `请求失败（${res.status}）`);
  return data as T;
}

interface AuthContextValue {
  enabled: boolean;
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  login: (account: string, password: string) => Promise<AuthUser>;
  register: (payload: { username: string; email?: string; password: string; inviteCode: string }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const noop = async () => { throw new Error('Auth disabled'); };
const AuthContext = createContext<AuthContextValue>({
  enabled: ENABLE_AUTH, user: null, loading: false, refresh: async () => {}, login: noop, register: noop, logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(ENABLE_AUTH);

  const refresh = useCallback(async () => {
    if (!ENABLE_AUTH) return;
    setLoading(true);
    try { setUser((await apiRequest<{ user: AuthUser | null }>('/api/auth/me')).user); }
    catch { setUser(null); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (ENABLE_AUTH) void refresh(); }, [refresh]);

  const login = useCallback(async (account: string, password: string) => {
    const { user: u } = await apiRequest<{ user: AuthUser }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ account, password }) });
    setUser(u);
    return u;
  }, []);

  const register = useCallback(async (payload: { username: string; email?: string; password: string; inviteCode: string }) => {
    const { user: u } = await apiRequest<{ user: AuthUser }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    if (!ENABLE_AUTH) return;
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); } finally { setUser(null); }
  }, []);

  return <AuthContext.Provider value={{ enabled: ENABLE_AUTH, user, loading, refresh, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
