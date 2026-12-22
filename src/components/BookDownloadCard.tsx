import { useEffect, useState } from 'react';
import { AlertTriangle, Check, CloudDownload, Copy, ExternalLink, Lock, LogIn } from 'lucide-react';
import { apiRequest, type DownloadStatus, type RevealedDownload, useAuth } from '../auth/AuthContext';
import { ENABLE_AUTH } from '../config';
import { copyText } from '../utils/clipboard';

function buildQuarkUrl(shareUrl: string, code: string): string {
  const pwd = code.trim();
  if (!pwd) return shareUrl;
  try {
    const u = new URL(shareUrl);
    if (!u.searchParams.has('pwd')) u.searchParams.set('pwd', pwd);
    return u.toString();
  } catch {
    return `${shareUrl}${shareUrl.includes('?') ? '&' : '?'}pwd=${encodeURIComponent(pwd)}`;
  }
}

export function BookDownloadCard({ bookId }: { bookId: string }) {
  const { user, loading: authLoading, refresh } = useAuth();
  const [status, setStatus] = useState<DownloadStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [revealed, setRevealed] = useState<RevealedDownload | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [reportedIds, setReportedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    setRevealed(null); setError(''); setReportedIds(new Set());
    if (!ENABLE_AUTH || !user) return setStatus(null);
    let off = false;
    setStatusLoading(true);
    apiRequest<DownloadStatus>(`/api/books/${bookId}/download-status`)
      .then((res) => !off && setStatus(res))
      .catch((err: Error) => { if (!off) { if (err.message.includes('先登录')) void refresh(); setError(err.message); } })
      .finally(() => !off && setStatusLoading(false));
    return () => { off = true; };
  }, [bookId, user, refresh]);

  if (!ENABLE_AUTH) return null;

  const reveal = async () => {
    setRevealing(true); setError('');
    try {
      const res = await apiRequest<RevealedDownload>(`/api/books/${bookId}/download-reveal`, { method: 'POST' });
      setRevealed(res);
      setStatus((prev) => (prev ? { ...prev, usedToday: res.usedToday, dailyLimit: res.dailyLimit } : prev));
    } catch (err) {
      const msg = err instanceof Error ? err.message : '获取下载链接失败';
      if (msg.includes('先登录')) void refresh();
      setError(msg);
    } finally { setRevealing(false); }
  };

  const copyCode = async (id: number, code: string) => {
    if (await copyText(code)) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1800);
    }
  };

  const reportBroken = async (resourceId: number) => {
    try {
      await apiRequest(`/api/books/${bookId}/report-broken`, { method: 'POST', body: JSON.stringify({ resourceId }) });
      setReportedIds((p) => new Set(p).add(resourceId));
    } catch (err) { setError(err instanceof Error ? err.message : '提交反馈失败'); }
  };

  return (
    <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2"><CloudDownload className="h-5 w-5 text-brand" /><h2 className="font-serif-display text-lg sm:text-xl font-bold">电子书资源下载</h2></div>
        {user && status?.dailyLimit != null && <span className="text-xs tabular-nums text-muted">今日已查看 {status.usedToday} / {status.dailyLimit} 本</span>}
      </div>

      {authLoading ? (
        <p className="text-sm text-muted">正在确认登录状态...</p>
      ) : !user ? (
        <div className="rounded-xl p-4 sm:p-5 border border-hairline bg-canvas flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="h-5 w-5 shrink-0 mt-0.5 text-gold" />
            <div className="space-y-1">
              <div className="text-sm font-semibold">登录后可查看本书下载链接</div>
              <p className="text-xs text-muted">本站电子书资源仅面向受邀注册读者开放，仅供个人学习交流参考。</p>
            </div>
          </div>
          <a href="#/auth" className="btn-brand inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 min-h-[42px] text-sm font-medium shrink-0 transition-opacity hover:opacity-90">
            <LogIn className="h-4 w-4" /><span>登录 / 邀请码注册</span>
          </a>
        </div>
      ) : statusLoading ? (
        <p className="text-sm text-muted">正在查询本书资源状态...</p>
      ) : !status?.hasResource ? (
        <div className="rounded-xl p-4 border border-hairline bg-canvas text-sm text-muted">
          本书暂未配置电子书下载链接。{user.role === 'admin' && <a href="#/admin" className="underline ml-1 text-brand">前往后台补充</a>}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            {status.items.length > 1 && <span className="rounded-full px-2.5 py-0.5 font-medium bg-gold-soft text-gold">共 {status.items.length} 个分卷 / 文件</span>}
            {status.items.map((it) => (
              <span key={it.id} className="rounded-full px-2.5 py-0.5 border border-hairline">
                {it.label ? `${it.label} · ` : ''}{it.format ? it.format.toUpperCase() : '电子书'}{it.fileSize ? ` (${it.fileSize})` : ''}
              </span>
            ))}
          </div>
          {!revealed ? (
            <button type="button" onClick={reveal} disabled={revealing} className="btn-brand inline-flex items-center gap-2 rounded-full px-5 py-2.5 min-h-[44px] text-sm font-medium cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60">
              <CloudDownload className="h-4 w-4" />
              <span>{revealing ? '获取中...' : status.items.length > 1 ? `获取全部 ${status.items.length} 个下载链接` : '获取下载链接'}</span>
            </button>
          ) : (
            <div className="space-y-2.5">
              {revealed.items.map((it) => {
                const reported = reportedIds.has(it.id);
                const copied = copiedId === it.id;
                return (
                  <div key={it.id} className="rounded-xl p-4 border border-hairline bg-canvas space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {it.label && <span className="rounded-md px-2 py-0.5 text-xs font-semibold bg-brand-soft text-brand">{it.label}</span>}
                      <a href={buildQuarkUrl(it.shareUrl, it.extractCode)} target="_blank" rel="noopener noreferrer" onClick={() => { if (it.extractCode) void copyCode(it.id, it.extractCode); }} className="btn-brand inline-flex items-center gap-1.5 rounded-full px-4 py-2 min-h-[40px] text-sm font-medium transition-opacity hover:opacity-90">
                        <span>打开夸克网盘</span><ExternalLink className="h-4 w-4" />
                      </a>
                      {it.extractCode && (
                        <button type="button" onClick={() => copyCode(it.id, it.extractCode)} className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 min-h-[40px] text-xs font-medium border cursor-pointer transition-colors ${copied ? 'bg-brand-soft border-brand text-brand' : 'bg-surface border-hairline text-ink'}`}>
                          {copied ? <Check className="h-3.5 w-3.5 text-brand" /> : <Copy className="h-3.5 w-3.5" />}
                          <span className="tabular-nums">{copied ? `已复制：${it.extractCode}` : `提取码：${it.extractCode}`}</span>
                        </button>
                      )}
                      <span className="text-xs tabular-nums text-muted">{it.format ? it.format.toUpperCase() : ''}{it.fileSize ? ` · ${it.fileSize}` : ''}</span>
                      <button type="button" onClick={() => reportBroken(it.id)} disabled={reported} className={`inline-flex items-center gap-1 text-xs hover:underline cursor-pointer ml-auto disabled:opacity-60 ${reported ? 'text-brand' : 'text-muted'}`}>
                        <AlertTriangle className="h-3.5 w-3.5" /><span>{reported ? '已反馈给管理员' : '反馈链接失效'}</span>
                      </button>
                    </div>
                    {it.note && <p className="text-xs text-muted">备注：{it.note}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {error && <p className="text-xs font-medium text-vermilion">{error}</p>}
    </section>
  );
}
