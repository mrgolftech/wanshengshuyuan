import { useState, type FormEvent } from 'react';
import { Check, Copy, Plus, Ticket } from 'lucide-react';
import { apiRequest, type AdminInviteRow } from '../../auth/api';
import { copyText } from '../../utils/clipboard';

interface Props {
  invites: AdminInviteRow[];
  onRefresh: () => Promise<void>;
}

export function AdminInvitesPanel({ invites, onRefresh }: Props) {
  const [count, setCount] = useState('1');
  const [maxUses, setMaxUses] = useState('1');
  const [expiresDays, setExpiresDays] = useState('30');
  const [note, setNote] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');
  const [msg, setMsg] = useState('');

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setMsg('');
    try {
      const res = await apiRequest<{ codes: string[] }>('/api/admin/invites', {
        method: 'POST',
        body: JSON.stringify({
          count: Math.min(20, Math.max(1, Number(count) || 1)),
          maxUses: Math.min(100, Math.max(1, Number(maxUses) || 1)),
          expiresDays: expiresDays.trim() ? Number(expiresDays) : null,
          note,
        }),
      });
      setNote('');
      setMsg(`已生成 ${res.codes.length} 个邀请码：${res.codes.join(', ')}`);
      await onRefresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : '生成失败');
    } finally {
      setCreating(false);
    }
  };

  const toggleDisable = async (row: AdminInviteRow) => {
    await apiRequest(`/api/admin/invites/${encodeURIComponent(row.code)}`, {
      method: 'PATCH',
      body: JSON.stringify({ disabled: !row.disabled }),
    });
    await onRefresh();
  };

  const copyCode = async (code: string) => {
    const ok = await copyText(code);
    if (ok) {
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode((cur) => (cur === code ? '' : cur)), 1600);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="surface-card rounded-2xl p-5 space-y-4">
        <div className="font-serif-display text-base font-bold inline-flex items-center gap-2">
          <Ticket className="h-4 w-4" style={{ color: 'var(--brand-green)' }} />
          <span>签发新邀请码</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1 text-xs">
            <span style={{ color: 'var(--text-secondary)' }}>生成数量（1–20）</span>
            <input type="number" min={1} max={20} value={count} onChange={(e) => setCount(e.target.value)} className="w-full h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }} />
          </label>
          <label className="space-y-1 text-xs">
            <span style={{ color: 'var(--text-secondary)' }}>单码可用次数</span>
            <input type="number" min={1} max={100} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} className="w-full h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }} />
          </label>
          <label className="space-y-1 text-xs">
            <span style={{ color: 'var(--text-secondary)' }}>有效天数（留空永久）</span>
            <input type="number" min={1} placeholder="如 30" value={expiresDays} onChange={(e) => setExpiresDays(e.target.value)} className="w-full h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }} />
          </label>
          <label className="space-y-1 text-xs">
            <span style={{ color: 'var(--text-secondary)' }}>备注（发放对象）</span>
            <input type="text" placeholder="如：发给好友张三" value={note} onChange={(e) => setNote(e.target.value)} className="w-full h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={creating} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 min-h-[40px] text-sm font-medium cursor-pointer" style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}>
            <Plus className="h-4 w-4" />
            <span>{creating ? '生成中...' : '生成邀请码'}</span>
          </button>
          {msg && <span className="text-xs font-medium" style={{ color: 'var(--brand-green)' }}>{msg}</span>}
        </div>
      </form>

      <div className="surface-card rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b whitespace-nowrap" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
              <th className="py-3 px-4 font-medium">邀请码</th>
              <th className="py-3 px-3 font-medium">已用/上限</th>
              <th className="py-3 px-3 font-medium">备注</th>
              <th className="py-3 px-3 font-medium">过期时间</th>
              <th className="py-3 px-3 font-medium">状态</th>
              <th className="py-3 px-4 font-medium text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            {invites.map((row) => (
              <tr key={row.code} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-hairline)' }}>
                <td className="py-3 px-4 font-mono font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => copyCode(row.code)} className="inline-flex items-center gap-1.5 cursor-pointer hover:underline" title="点击复制邀请码">
                    <span>{row.code}</span>
                    {copiedCode === row.code ? (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-sans font-medium" style={{ color: 'var(--brand-green)' }}>
                        <Check className="h-3.5 w-3.5" />
                        <span>已复制</span>
                      </span>
                    ) : (
                      <Copy className="h-3.5 w-3.5 opacity-60" />
                    )}
                  </button>
                </td>
                <td className="py-3 px-3 tabular-nums whitespace-nowrap">{row.used_count} / {row.max_uses}</td>
                <td className="py-3 px-3" style={{ color: 'var(--text-secondary)' }}>{row.note || '—'}</td>
                <td className="py-3 px-3 tabular-nums whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{row.expires_at ? row.expires_at.slice(0, 10) : '永久'}</td>
                <td className="py-3 px-3 whitespace-nowrap">
                  <span className="rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ backgroundColor: row.disabled || row.used_count >= row.max_uses ? 'var(--bg-subtle)' : 'var(--brand-green-soft)', color: row.disabled || row.used_count >= row.max_uses ? 'var(--text-secondary)' : 'var(--brand-green)' }}>
                    {row.disabled ? '已停用' : row.used_count >= row.max_uses ? '已用完' : '可用'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <button type="button" onClick={() => toggleDisable(row)} className="text-xs font-medium hover:underline cursor-pointer" style={{ color: row.disabled ? 'var(--brand-green)' : 'var(--accent-vermilion)' }}>
                    {row.disabled ? '重新启用' : '停用'}
                  </button>
                </td>
              </tr>
            ))}
            {invites.length === 0 && (
              <tr><td colSpan={6} className="py-8 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>暂无邀请码，请在上方生成。</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
