import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Check, CloudDownload, CloudUpload, Copy, History, Link2, Plus, Shield, Ticket, Trash2, Users } from 'lucide-react';
import {
  apiRequest, useAuth, type AdminInviteRow, type AdminLogRow, type AdminResourceRow, type AdminSummary, type AdminUserRow,
} from '../auth/AuthContext';
import { useCatalog } from '../data';
import { copyText } from '../utils/clipboard';

type AdminTab = 'resources' | 'invites' | 'users' | 'logs';
const TABS: { id: AdminTab; label: string; icon: typeof Shield }[] = [
  { id: 'resources', label: '夸克资源链接', icon: CloudDownload },
  { id: 'invites', label: '邀请码管理', icon: Ticket },
  { id: 'users', label: '用户管理', icon: Users },
  { id: 'logs', label: '获取日志', icon: History },
];

function DataTable({ cols, empty, rows }: { cols: string[]; empty: string; rows: ReactNode[] }) {
  return (
    <div className="surface-card rounded-2xl overflow-x-auto">
      <table className="w-full text-left text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-hairline whitespace-nowrap text-muted">
            {cols.map((c, i) => <th key={c} className={`py-3 ${i === 0 ? 'px-4' : i === cols.length - 1 ? 'px-4 text-right' : 'px-3'} font-medium`}>{c}</th>)}
          </tr>
        </thead>
        <tbody>{rows.length ? rows : <tr><td colSpan={cols.length} className="py-8 text-center text-xs text-muted">{empty}</td></tr>}</tbody>
      </table>
    </div>
  );
}

export function AdminPage() {
  const { user, loading } = useAuth();
  const cat = useCatalog();
  const [tab, setTab] = useState<AdminTab>('resources');
  const [data, setData] = useState<{ summary: AdminSummary | null; invites: AdminInviteRow[]; users: AdminUserRow[]; resources: AdminResourceRow[]; logs: AdminLogRow[] }>({
    summary: null, invites: [], users: [], resources: [], logs: [],
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');
  const [resForm, setResForm] = useState({ id: null as number | null, bookId: '001', label: '', shareUrl: '', extractCode: '', format: 'epub', fileSize: '', note: '', batch: '' });
  const [invForm, setInvForm] = useState({ count: '1', maxUses: '1', expiresDays: '30', note: '' });

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [summary, inv, u, r, l] = await Promise.all([
        apiRequest<AdminSummary>('/api/admin/summary'),
        apiRequest<{ invites: AdminInviteRow[] }>('/api/admin/invites'),
        apiRequest<{ users: AdminUserRow[] }>('/api/admin/users'),
        apiRequest<{ resources: AdminResourceRow[] }>('/api/admin/resources'),
        apiRequest<{ logs: AdminLogRow[] }>('/api/admin/logs?limit=100'),
      ]);
      setData({ summary, invites: inv.invites, users: u.users, resources: r.resources, logs: l.logs });
    } catch (err) { setError(err instanceof Error ? err.message : '加载管理数据失败'); }
  }, []);

  useEffect(() => { if (user?.role === 'admin') void loadAll(); }, [user, loadAll]);

  const byIsbn = useMemo(
    () => new Map((cat?.books || []).filter((b) => b.isbn).map((b) => [b.isbn.replace(/[^0-9Xx]/g, ''), b])),
    [cat]
  );

  const runAction = async (fn: () => Promise<string | void>) => {
    setBusy(true); setMsg(''); setError('');
    try { const m = await fn(); if (m) setMsg(m); await loadAll(); }
    catch (err) { setError(err instanceof Error ? err.message : '操作失败'); }
    finally { setBusy(false); }
  };

  if (loading || !cat) return <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-muted">加载中...</div>;
  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <h1 className="font-serif-display text-2xl font-bold">仅管理员可访问</h1>
        <p className="text-sm text-muted">请使用管理员账号登录后管理用户、邀请码与夸克网盘资源。</p>
        <a href="#/auth" className="btn-brand inline-flex rounded-full px-5 py-2.5 text-sm font-medium">前往登录</a>
      </div>
    );
  }

  const saveOneResource = (e: FormEvent) => {
    e.preventDefault();
    void runAction(async () => {
      const t = cat.booksById.get(resForm.bookId);
      await apiRequest(`/api/admin/resources/${resForm.bookId}`, {
        method: 'PUT',
        body: JSON.stringify({ id: resForm.id || undefined, label: resForm.label, isbn: t?.isbn || '', provider: 'quark', shareUrl: resForm.shareUrl, extractCode: resForm.extractCode, format: resForm.format, fileSize: resForm.fileSize, note: resForm.note, status: 'active' }),
      });
      const lbl = resForm.label;
      setResForm((f) => ({ ...f, id: null, label: '', shareUrl: '', extractCode: '', fileSize: '', note: '' }));
      return `已保存 #${resForm.bookId}《${t?.title || ''}》${lbl ? `（${lbl}）` : ''}的夸克网盘下载链接。`;
    });
  };

  const batchImport = () => void runAction(async () => {
    const items: Record<string, string>[] = [];
    const unmatched: string[] = [];
    for (const line of resForm.batch.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))) {
      const [key = '', url = '', extractCode = '', format = '', fileSize = '', label = '', note = ''] = line.split(/[\t,]/).map((s) => s.trim());
      if (!key || !url) continue;
      const isbn = key.replace(/[^0-9Xx]/g, '');
      const book = byIsbn.get(isbn) || cat.booksById.get(key.padStart(3, '0'));
      if (!book) { unmatched.push(key); continue; }
      items.push({ bookId: book.id, isbn: book.isbn || isbn, provider: 'quark', shareUrl: url, extractCode, format, fileSize, label, note });
    }
    if (!items.length) throw new Error('未解析到可匹配的书目，请检查 ISBN 或书目编号（001–210）与链接格式。');
    const res = await apiRequest<{ imported: number }>('/api/admin/resources/batch', { method: 'POST', body: JSON.stringify({ items }) });
    setResForm((f) => ({ ...f, batch: '' }));
    return `批量导入完成：成功 ${res.imported} 本${unmatched.length ? `，未匹配书目 ${unmatched.length} 条（${unmatched.slice(0, 5).join(', ')}）` : ''}`;
  });

  const createInvites = (e: FormEvent) => {
    e.preventDefault();
    void runAction(async () => {
      const res = await apiRequest<{ codes: string[] }>('/api/admin/invites', {
        method: 'POST',
        body: JSON.stringify({ count: Math.min(20, Math.max(1, Number(invForm.count) || 1)), maxUses: Math.min(100, Math.max(1, Number(invForm.maxUses) || 1)), expiresDays: invForm.expiresDays.trim() ? Number(invForm.expiresDays) : null, note: invForm.note }),
      });
      setInvForm((f) => ({ ...f, note: '' }));
      return `已生成 ${res.codes.length} 个邀请码：${res.codes.join(', ')}`;
    });
  };

  const resetPw = (row: AdminUserRow) => {
    const pw = window.prompt(`为用户「${row.username}」设置新密码（至少 8 位）：`);
    if (!pw) return;
    if (pw.length < 8) { setError('密码长度不能少于 8 位'); return; }
    void runAction(async () => {
      await apiRequest(`/api/admin/users/${row.id}`, { method: 'PATCH', body: JSON.stringify({ newPassword: pw }) });
      return `已重置「${row.username}」的密码并强制下线。`;
    });
  };

  const setUser = (id: number, body: Record<string, string>) => void runAction(async () => { await apiRequest(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }); });
  const toggleInvite = (code: string, disabled: boolean) => void runAction(async () => { await apiRequest(`/api/admin/invites/${encodeURIComponent(code)}`, { method: 'PATCH', body: JSON.stringify({ disabled }) }); });
  const delResource = (r: AdminResourceRow) => window.confirm(`确认删除 #${r.book_id}${r.label ? `（${r.label}）` : ''} 的夸克下载链接吗？`) && void runAction(async () => { await apiRequest(`/api/admin/resources/${r.id}`, { method: 'DELETE' }); });
  const editResource = (r: AdminResourceRow) => { setResForm((f) => ({ ...f, id: r.id, bookId: r.book_id, label: r.label || '', shareUrl: r.share_url, extractCode: r.extract_code, format: r.format || 'epub', fileSize: r.file_size, note: r.note })); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const s = data.summary;
  const setR = (k: keyof typeof resForm, v: string | number | null) => setResForm((f) => ({ ...f, [k]: v }));
  const setI = (k: keyof typeof invForm, v: string) => setInvForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-8">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase text-brand"><Shield className="h-3.5 w-3.5" /><span>Admin Console</span></div>
        <h1 className="font-serif-display text-2xl sm:text-4xl font-bold">后台管理</h1>
      </div>

      {s && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            ['注册用户', `${s.users.active} / ${s.users.total}`, '正常 / 总数'],
            ['可用邀请码', `${s.invites.available} / ${s.invites.total}`, '可用 / 总签发'],
            ['已配夸克资源', `${s.resources.books} 本`, `共 ${s.resources.total} 份${s.resources.reported ? ` · ${s.resources.reported} 条被报失效` : ' · 全部正常'}`],
            ['今日获取链接', String(s.downloadsToday), '次访问记录'],
          ].map(([label, val, sub]) => (
            <div key={label} className="surface-card rounded-2xl p-4">
              <div className="text-xs text-muted">{label}</div>
              <div className="font-serif-display text-2xl font-bold tabular-nums mt-1 text-brand">{val}</div>
              <div className="text-[11px] mt-0.5 text-muted">{sub}</div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => { setTab(id); setMsg(''); setError(''); }} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 min-h-[42px] text-sm font-medium border cursor-pointer ${tab === id ? 'btn-brand border-brand' : 'bg-surface border-hairline text-ink'}`}>
            <Icon className="h-4 w-4" /><span>{label}</span>
          </button>
        ))}
      </div>

      {msg && <p className="text-xs font-medium text-brand">{msg}</p>}
      {error && <p className="text-xs font-medium text-vermilion">{error}</p>}

      {tab === 'resources' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form onSubmit={saveOneResource} className="surface-card rounded-2xl p-5 space-y-3.5">
              <div className="font-serif-display text-base font-bold inline-flex items-center gap-2"><Link2 className="h-4 w-4 text-brand" /><span>单本录入 / 更新夸克链接</span></div>
              <select value={resForm.bookId} onChange={(e) => setR('bookId', e.target.value)} className="field w-full h-10 px-3 text-sm">
                {cat.books.map((b) => <option key={b.id} value={b.id}>#{b.id} {b.title} ({b.isbn || '无ISBN'})</option>)}
              </select>
              <input type="text" placeholder="卷册/版本标签（单文件留空，多卷填如：上册 / 第1卷）" value={resForm.label} onChange={(e) => setR('label', e.target.value)} className="field w-full h-10 px-3 text-sm" />
              <input type="url" required placeholder="夸克网盘分享链接（https://pan.quark.cn/s/...）" value={resForm.shareUrl} onChange={(e) => setR('shareUrl', e.target.value)} className="field w-full h-10 px-3 text-sm" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input type="text" placeholder="提取码（选填）" value={resForm.extractCode} onChange={(e) => setR('extractCode', e.target.value)} className="field h-10 px-3 text-sm" />
                <input type="text" placeholder="格式如 epub/pdf" value={resForm.format} onChange={(e) => setR('format', e.target.value)} className="field h-10 px-3 text-sm" />
                <input type="text" placeholder="大小如 12.4MB" value={resForm.fileSize} onChange={(e) => setR('fileSize', e.target.value)} className="field h-10 px-3 text-sm" />
              </div>
              <input type="text" placeholder="备注（选填，如：高清文字版 / 附上下册）" value={resForm.note} onChange={(e) => setR('note', e.target.value)} className="field w-full h-10 px-3 text-sm" />
              <button type="submit" disabled={busy} className="btn-brand rounded-full px-4 py-2 min-h-[40px] text-sm font-medium cursor-pointer">{busy ? '保存中...' : '保存下载链接'}</button>
            </form>
            <div className="surface-card rounded-2xl p-5 space-y-3.5">
              <div className="font-serif-display text-base font-bold inline-flex items-center gap-2"><CloudUpload className="h-4 w-4 text-gold" /><span>批量导入（按 ISBN 或编号自动匹配）</span></div>
              <p className="text-xs leading-relaxed text-muted">每行一条，逗号或 Tab 分隔：<code className="font-mono">ISBN或编号, 夸克链接, 提取码, 格式, 大小, 备注</code>（后四项可省略）。</p>
              <textarea rows={5} placeholder={'9787108037909, https://pan.quark.cn/s/xxxxxx, abcd, epub, 4.2MB\n004, https://pan.quark.cn/s/yyyyyy, , pdf'} value={resForm.batch} onChange={(e) => setR('batch', e.target.value)} className="field w-full p-3 text-xs font-mono" />
              <button type="button" onClick={batchImport} disabled={busy || !resForm.batch.trim()} className="btn-ghost rounded-full px-4 py-2 min-h-[40px] text-sm font-medium cursor-pointer disabled:opacity-50">执行批量导入</button>
            </div>
          </div>
          <DataTable cols={['书目', '夸克链接', '提取码 / 格式', '失效反馈', '操作']} empty="尚未配置任何电子书下载链接。" rows={data.resources.map((r) => {
            const b = cat.booksById.get(r.book_id);
            return (
              <tr key={r.id} className="border-b border-hairline last:border-b-0">
                <td className="py-3 px-4"><div className="font-semibold">#{r.book_id} {b?.title || '未知书目'}{r.label && <span className="ml-1.5 rounded px-1.5 py-0.5 text-[11px] font-medium bg-brand-soft text-brand">{r.label}</span>}</div><div className="text-[11px] font-mono text-muted">{r.isbn || b?.isbn || '—'}</div></td>
                <td className="py-3 px-3 max-w-xs truncate"><a href={r.share_url} target="_blank" rel="noopener noreferrer" className="underline text-brand">{r.share_url}</a></td>
                <td className="py-3 px-3 whitespace-nowrap"><span className="font-mono">{r.extract_code || '无码'}</span>{r.format && <span className="ml-2 uppercase text-[11px] text-muted">{r.format}</span>}</td>
                <td className="py-3 px-3 whitespace-nowrap">{r.reported_broken_count > 0 ? <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold bg-vermilion-soft text-vermilion">被报失效 {r.reported_broken_count} 次</span> : <span className="text-xs text-muted">正常</span>}</td>
                <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                  <button type="button" onClick={() => editResource(r)} className="text-xs font-medium hover:underline cursor-pointer text-brand">编辑</button>
                  <button type="button" onClick={() => delResource(r)} className="inline-flex items-center text-xs hover:underline cursor-pointer text-vermilion" aria-label="删除"><Trash2 className="h-3.5 w-3.5" /></button>
                </td>
              </tr>
            );
          })} />
        </div>
      )}

      {tab === 'invites' && (
        <div className="space-y-6">
          <form onSubmit={createInvites} className="surface-card rounded-2xl p-5 space-y-4">
            <div className="font-serif-display text-base font-bold inline-flex items-center gap-2"><Ticket className="h-4 w-4 text-brand" /><span>签发新邀请码</span></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {([['count', '生成数量（1–20）', 'number', '1', 1, 20], ['maxUses', '单码可用次数', 'number', '1', 1, 100], ['expiresDays', '有效天数（留空永久）', 'number', '如 30', 1, undefined], ['note', '备注（发放对象）', 'text', '如：发给好友张三', undefined, undefined]] as const).map(([k, lbl, type, ph, min, max]) => (
                <label key={k} className="space-y-1 text-xs">
                  <span className="text-muted">{lbl}</span>
                  <input type={type} min={min} max={max} placeholder={ph} value={invForm[k]} onChange={(e) => setI(k, e.target.value)} className="field w-full h-10 px-3 text-sm" />
                </label>
              ))}
            </div>
            <button type="submit" disabled={busy} className="btn-brand inline-flex items-center gap-1.5 rounded-full px-4 py-2 min-h-[40px] text-sm font-medium cursor-pointer"><Plus className="h-4 w-4" /><span>{busy ? '生成中...' : '生成邀请码'}</span></button>
          </form>
          <DataTable cols={['邀请码', '已用/上限', '备注', '过期时间', '状态', '操作']} empty="暂无邀请码，请在上方生成。" rows={data.invites.map((r) => {
            const exhausted = Boolean(r.disabled) || r.used_count >= r.max_uses;
            return (
              <tr key={r.code} className="border-b border-hairline last:border-b-0">
                <td className="py-3 px-4 font-mono font-semibold whitespace-nowrap">
                  <button type="button" onClick={async () => { if (await copyText(r.code)) { setCopiedCode(r.code); window.setTimeout(() => setCopiedCode((c) => (c === r.code ? '' : c)), 1600); } }} className="inline-flex items-center gap-1.5 cursor-pointer hover:underline" title="点击复制邀请码">
                    <span>{r.code}</span>
                    {copiedCode === r.code ? <span className="inline-flex items-center gap-0.5 text-[11px] font-sans font-medium text-brand"><Check className="h-3.5 w-3.5" /><span>已复制</span></span> : <Copy className="h-3.5 w-3.5 opacity-60" />}
                  </button>
                </td>
                <td className="py-3 px-3 tabular-nums whitespace-nowrap">{r.used_count} / {r.max_uses}</td>
                <td className="py-3 px-3 text-muted">{r.note || '—'}</td>
                <td className="py-3 px-3 tabular-nums whitespace-nowrap text-muted">{r.expires_at ? r.expires_at.slice(0, 10) : '永久'}</td>
                <td className="py-3 px-3 whitespace-nowrap"><span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${exhausted ? 'bg-subtle text-muted' : 'bg-brand-soft text-brand'}`}>{r.disabled ? '已停用' : r.used_count >= r.max_uses ? '已用完' : '可用'}</span></td>
                <td className="py-3 px-4 text-right whitespace-nowrap"><button type="button" onClick={() => toggleInvite(r.code, !r.disabled)} className={`text-xs font-medium hover:underline cursor-pointer ${r.disabled ? 'text-brand' : 'text-vermilion'}`}>{r.disabled ? '重新启用' : '停用'}</button></td>
              </tr>
            );
          })} />
        </div>
      )}

      {tab === 'users' && (
        <DataTable cols={['用户', '角色', '邀请码', '获取次数', '最近登录', '状态', '管理']} empty="暂无用户。" rows={data.users.map((r) => (
          <tr key={r.id} className="border-b border-hairline last:border-b-0">
            <td className="py-3 px-4"><div className="font-semibold">{r.username}</div>{r.email && <div className="text-[11px] text-muted">{r.email}</div>}</td>
            <td className="py-3 px-3 whitespace-nowrap">{r.role === 'admin' ? '管理员' : '读者'}</td>
            <td className="py-3 px-3 font-mono text-xs whitespace-nowrap text-muted">{r.invite_code_used || '初始'}</td>
            <td className="py-3 px-3 tabular-nums">{r.download_count}</td>
            <td className="py-3 px-3 tabular-nums whitespace-nowrap text-muted">{r.last_login_at ? r.last_login_at.slice(0, 16) : '—'}</td>
            <td className="py-3 px-3 whitespace-nowrap"><span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${r.status === 'active' ? 'bg-brand-soft text-brand' : 'bg-vermilion-soft text-vermilion'}`}>{r.status === 'active' ? '正常' : '已停用'}</span></td>
            <td className="py-3 px-4 text-right whitespace-nowrap space-x-2.5">
              {r.id !== user.id && (
                <>
                  <button type="button" onClick={() => setUser(r.id, { status: r.status === 'active' ? 'disabled' : 'active' })} className={`text-xs font-medium hover:underline cursor-pointer ${r.status === 'active' ? 'text-vermilion' : 'text-brand'}`}>{r.status === 'active' ? '停用' : '启用'}</button>
                  <button type="button" onClick={() => setUser(r.id, { role: r.role === 'admin' ? 'member' : 'admin' })} className="text-xs hover:underline cursor-pointer text-muted">{r.role === 'admin' ? '设为读者' : '设为管理'}</button>
                </>
              )}
              <button type="button" onClick={() => resetPw(r)} className="text-xs hover:underline cursor-pointer text-gold">重设密码</button>
            </td>
          </tr>
        ))} />
      )}

      {tab === 'logs' && (
        <DataTable cols={['时间 (UTC)', '用户', '图书', 'IP']} empty="暂无获取记录。" rows={data.logs.map((r) => (
          <tr key={r.id} className="border-b border-hairline last:border-b-0">
            <td className="py-2.5 px-4 tabular-nums whitespace-nowrap text-muted">{r.created_at}</td>
            <td className="py-2.5 px-3 font-medium">{r.username}</td>
            <td className="py-2.5 px-3">#{r.book_id} {cat.booksById.get(r.book_id)?.title || ''}</td>
            <td className="py-2.5 px-4 font-mono text-xs text-muted">{r.ip}</td>
          </tr>
        ))} />
      )}
    </div>
  );
}
