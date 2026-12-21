import { useEffect, useState } from 'react';
import { AlertTriangle, Check, CloudDownload, Copy, ExternalLink, Lock, LogIn } from 'lucide-react';
import { ENABLE_AUTH } from '../config';
import { apiRequest, type DownloadStatus, type RevealedDownload } from '../auth/api';
import { useAuth } from '../auth/AuthContext';
import { copyText } from '../utils/clipboard';

function buildQuarkShareUrl(shareUrl: string, extractCode: string): string {
  const code = extractCode.trim();
  if (!code) return shareUrl;
  try {
    const u = new URL(shareUrl);
    if (!u.searchParams.has('pwd')) {
      u.searchParams.set('pwd', code);
    }
    return u.toString();
  } catch {
    const sep = shareUrl.includes('?') ? '&' : '?';
    return `${shareUrl}${sep}pwd=${encodeURIComponent(code)}`;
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
    setRevealed(null);
    setError('');
    setReportedIds(new Set());
    if (!ENABLE_AUTH || !user) {
      setStatus(null);
      return;
    }
    let cancelled = false;
    setStatusLoading(true);
    apiRequest<DownloadStatus>(`/api/books/${bookId}/download-status`)
      .then((res) => {
        if (!cancelled) setStatus(res);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          if (err.message.includes('先登录')) void refresh();
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setStatusLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookId, user]);

  if (!ENABLE_AUTH) return null;

  const handleReveal = async () => {
    setRevealing(true);
    setError('');
    try {
      const res = await apiRequest<RevealedDownload>(`/api/books/${bookId}/download-reveal`, {
        method: 'POST',
      });
      setRevealed(res);
      setStatus((prev) => (prev ? { ...prev, usedToday: res.usedToday, dailyLimit: res.dailyLimit } : prev));
    } catch (err) {
      const msg = err instanceof Error ? err.message : '获取下载链接失败';
      if (msg.includes('先登录')) void refresh();
      setError(msg);
    } finally {
      setRevealing(false);
    }
  };

  const handleCopyCode = async (id: number, code: string) => {
    const ok = await copyText(code);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    }
  };

  const handleReportBroken = async (resourceId: number) => {
    try {
      await apiRequest(`/api/books/${bookId}/report-broken`, {
        method: 'POST',
        body: JSON.stringify({ resourceId }),
      });
      setReportedIds((prev) => new Set(prev).add(resourceId));
    } catch (err) {
      setError(err instanceof Error ? err.message : '提交反馈失败');
    }
  };

  return (
    <section
      className="surface-card rounded-2xl p-5 sm:p-7 space-y-4 border"
      style={{ borderColor: 'var(--border-hairline)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2">
          <CloudDownload className="h-5 w-5" style={{ color: 'var(--brand-green)' }} />
          <h2 className="font-serif-display text-lg sm:text-xl font-bold">电子书资源下载</h2>
        </div>
        {user && status?.dailyLimit !== null && status?.dailyLimit !== undefined && (
          <span className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            今日已查看 {status.usedToday} / {status.dailyLimit} 本
          </span>
        )}
      </div>

      {authLoading ? (
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>正在确认登录状态...</p>
      ) : !user ? (
        <div
          className="rounded-xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex items-start gap-3">
            <Lock className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--accent-gold)' }} />
            <div className="space-y-1">
              <div className="text-sm font-semibold">登录后可查看本书下载链接</div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                本站电子书资源仅面向受邀注册读者开放，仅供个人学习交流参考。
              </p>
            </div>
          </div>
          <a
            href="#/auth"
            className="inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 min-h-[42px] text-sm font-medium shrink-0 transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}
          >
            <LogIn className="h-4 w-4" />
            <span>登录 / 邀请码注册</span>
          </a>
        </div>
      ) : statusLoading ? (
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>正在查询本书资源状态...</p>
      ) : !status?.hasResource ? (
        <div
          className="rounded-xl p-4 border text-sm"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
        >
          本书暂未配置电子书下载链接。{user.role === 'admin' && <a href="#/admin" className="underline ml-1" style={{ color: 'var(--brand-green)' }}>前往后台补充</a>}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {status.items.length > 1 && (
              <span className="rounded-full px-2.5 py-0.5 font-medium" style={{ backgroundColor: 'var(--accent-gold-soft)', color: 'var(--accent-gold)' }}>
                共 {status.items.length} 个分卷 / 文件
              </span>
            )}
            {status.items.map((item) => (
              <span key={item.id} className="rounded-full px-2.5 py-0.5 border" style={{ borderColor: 'var(--border-hairline)' }}>
                {item.label ? `${item.label} · ` : ''}
                {item.format ? item.format.toUpperCase() : '电子书'}
                {item.fileSize ? ` (${item.fileSize})` : ''}
              </span>
            ))}
          </div>

          {!revealed ? (
            <button
              type="button"
              onClick={handleReveal}
              disabled={revealing}
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 min-h-[44px] text-sm font-medium cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}
            >
              <CloudDownload className="h-4 w-4" />
              <span>{revealing ? '获取中...' : status.items.length > 1 ? `获取全部 ${status.items.length} 个下载链接` : '获取下载链接'}</span>
            </button>
          ) : (
            <div className="space-y-2.5">
              {revealed.items.map((item) => {
                const isReported = reportedIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl p-4 border space-y-2.5"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      {item.label && (
                        <span className="rounded-md px-2 py-0.5 text-xs font-semibold" style={{ backgroundColor: 'var(--brand-green-soft)', color: 'var(--brand-green)' }}>
                          {item.label}
                        </span>
                      )}
                      <a
                        href={buildQuarkShareUrl(item.shareUrl, item.extractCode)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (item.extractCode) {
                            void handleCopyCode(item.id, item.extractCode);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 min-h-[40px] text-sm font-medium transition-opacity hover:opacity-90"
                        style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}
                      >
                        <span>打开夸克网盘</span>
                        <ExternalLink className="h-4 w-4" />
                      </a>
                      {item.extractCode && (
                        <button
                          type="button"
                          onClick={() => handleCopyCode(item.id, item.extractCode)}
                          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 min-h-[40px] text-xs font-medium border cursor-pointer transition-colors"
                          style={{
                            backgroundColor: copiedId === item.id ? 'var(--brand-green-soft)' : 'var(--bg-surface)',
                            borderColor: copiedId === item.id ? 'var(--brand-green)' : 'var(--border-hairline)',
                            color: copiedId === item.id ? 'var(--brand-green)' : 'var(--text-primary)',
                          }}
                        >
                          {copiedId === item.id ? <Check className="h-3.5 w-3.5" style={{ color: 'var(--brand-green)' }} /> : <Copy className="h-3.5 w-3.5" />}
                          <span className="tabular-nums">
                            {copiedId === item.id ? `已复制：${item.extractCode}` : `提取码：${item.extractCode}`}
                          </span>
                        </button>
                      )}
                      <span className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                        {item.format ? item.format.toUpperCase() : ''}{item.fileSize ? ` · ${item.fileSize}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleReportBroken(item.id)}
                        disabled={isReported}
                        className="inline-flex items-center gap-1 text-xs hover:underline cursor-pointer ml-auto disabled:opacity-60"
                        style={{ color: isReported ? 'var(--brand-green)' : 'var(--text-secondary)' }}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>{isReported ? '已反馈给管理员' : '反馈链接失效'}</span>
                      </button>
                    </div>
                    {item.note && <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>备注：{item.note}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="text-xs font-medium" style={{ color: 'var(--accent-vermilion)' }}>
          {error}
        </p>
      )}
    </section>
  );
}
