import { useCallback, useEffect, useState } from 'react';
import { CloudDownload, History, Shield, Ticket, Users } from 'lucide-react';
import {
  apiRequest,
  type AdminInviteRow,
  type AdminLogRow,
  type AdminResourceRow,
  type AdminSummary,
  type AdminUserRow,
} from '../auth/api';
import { useAuth } from '../auth/AuthContext';
import { booksById } from '../data';
import { AdminInvitesPanel } from '../components/admin/AdminInvitesPanel';
import { AdminResourcesPanel } from '../components/admin/AdminResourcesPanel';
import { AdminUsersPanel } from '../components/admin/AdminUsersPanel';

type AdminTab = 'invites' | 'users' | 'resources' | 'logs';

export function AdminPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<AdminTab>('resources');
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [invites, setInvites] = useState<AdminInviteRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [resources, setResources] = useState<AdminResourceRow[]>([]);
  const [logs, setLogs] = useState<AdminLogRow[]>([]);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [s, inv, u, r, l] = await Promise.all([
        apiRequest<AdminSummary>('/api/admin/summary'),
        apiRequest<{ invites: AdminInviteRow[] }>('/api/admin/invites'),
        apiRequest<{ users: AdminUserRow[] }>('/api/admin/users'),
        apiRequest<{ resources: AdminResourceRow[] }>('/api/admin/resources'),
        apiRequest<{ logs: AdminLogRow[] }>('/api/admin/logs?limit=100'),
      ]);
      setSummary(s);
      setInvites(inv.invites);
      setUsers(u.users);
      setResources(r.resources);
      setLogs(l.logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载管理数据失败');
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadAll();
    }
  }, [user, loadAll]);

  if (loading) {
    return <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>加载中...</div>;
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <h1 className="font-serif-display text-2xl font-bold">仅管理员可访问</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>请使用管理员账号登录后管理用户、邀请码与夸克网盘资源。</p>
        <a href="#/auth" className="inline-flex rounded-full px-5 py-2.5 text-sm font-medium" style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}>
          前往登录
        </a>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: typeof Shield }[] = [
    { id: 'resources', label: '夸克资源链接', icon: CloudDownload },
    { id: 'invites', label: '邀请码管理', icon: Ticket },
    { id: 'users', label: '用户管理', icon: Users },
    { id: 'logs', label: '获取日志', icon: History },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-8">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--brand-green)' }}>
          <Shield className="h-3.5 w-3.5" />
          <span>Admin Console</span>
        </div>
        <h1 className="font-serif-display text-2xl sm:text-4xl font-bold">后台管理</h1>
      </div>

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: '注册用户', value: `${summary.users.active} / ${summary.users.total}`, sub: '正常 / 总数' },
            { label: '可用邀请码', value: `${summary.invites.available} / ${summary.invites.total}`, sub: '可用 / 总签发' },
            { label: '已配夸克资源', value: `${summary.resources.books} 本`, sub: `共 ${summary.resources.total} 份` + (summary.resources.reported ? ` · ${summary.resources.reported} 条被报失效` : ' · 全部正常') },
            { label: '今日获取链接', value: String(summary.downloadsToday), sub: '次访问记录' },
          ].map((item) => (
            <div key={item.label} className="surface-card rounded-2xl p-4">
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{item.label}</div>
              <div className="font-serif-display text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--brand-green)' }}>{item.value}</div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>{item.sub}</div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 min-h-[42px] text-sm font-medium border cursor-pointer" style={{ backgroundColor: active ? 'var(--brand-green)' : 'var(--bg-surface)', borderColor: active ? 'var(--brand-green)' : 'var(--border-hairline)', color: active ? 'var(--brand-green-fg)' : 'var(--text-primary)' }}>
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {error && <p className="text-xs font-medium" style={{ color: 'var(--accent-vermilion)' }}>{error}</p>}
      {tab === 'resources' && <AdminResourcesPanel resources={resources} onRefresh={loadAll} />}
      {tab === 'invites' && <AdminInvitesPanel invites={invites} onRefresh={loadAll} />}
      {tab === 'users' && <AdminUsersPanel users={users} currentUserId={user.id} onRefresh={loadAll} />}
      {tab === 'logs' && (
        <div className="surface-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b whitespace-nowrap" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
                <th className="py-3 px-4 font-medium">时间 (UTC)</th>
                <th className="py-3 px-3 font-medium">用户</th>
                <th className="py-3 px-3 font-medium">图书</th>
                <th className="py-3 px-4 font-medium">IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((row) => (
                <tr key={row.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-hairline)' }}>
                  <td className="py-2.5 px-4 tabular-nums whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{row.created_at}</td>
                  <td className="py-2.5 px-3 font-medium">{row.username}</td>
                  <td className="py-2.5 px-3">#{row.book_id} {booksById.get(row.book_id)?.title || ''}</td>
                  <td className="py-2.5 px-4 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>{row.ip}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr><td colSpan={4} className="py-8 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>暂无获取记录。</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
