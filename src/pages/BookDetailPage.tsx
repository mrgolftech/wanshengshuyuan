import { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Check, ChevronDown, ChevronUp, Copy, ExternalLink, Info, Maximize2, Star, X } from 'lucide-react';
import { BookDownloadCard } from '../components/BookDownloadCard';
import { RankTrendSvg } from '../components/RankTrendSvg';
import { BookCover } from '../components/ui';
import { ENABLE_AUTH } from '../config';
import { coverUrl, formatMonthDot, formatRatingCount, loadBookDetails, stats, useCatalog } from '../data';
import { navigate } from '../router';
import type { BookDetail } from '../types';
import { copyText } from '../utils/clipboard';

export function BookDetailPage({ id }: { id: string }) {
  const cat = useCatalog();
  const book = cat?.getBook(id);
  const [detail, setDetail] = useState<BookDetail | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const [copiedIsbn, setCopiedIsbn] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  useEffect(() => {
    setLightbox(false); setCopiedIsbn(false); setNotesOpen(false);
    let off = false;
    void loadBookDetails().then((all) => !off && setDetail(all[id.padStart(3, '0')] ?? null));
    return () => { off = true; };
  }, [id]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightbox(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  if (!cat) return <div className="py-20 text-center text-sm text-muted">正在载入书目档案...</div>;
  if (!book) return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
      <h1 className="font-serif-display text-2xl font-bold">未找到对应书目</h1>
      <p className="text-sm text-muted">档案编号 {id} 不在当前 {stats.totalBooks} 种收录范围内。</p>
      <button type="button" onClick={() => navigate('#/catalog')} className="btn-brand inline-flex items-center gap-2 h-10 px-5 rounded-full text-sm font-medium cursor-pointer">返回全书目</button>
    </div>
  );

  const copyIsbn = async () => { if (book.isbn && await copyText(book.isbn)) { setCopiedIsbn(true); window.setTimeout(() => setCopiedIsbn(false), 2000); } };

  const metaRows: [string, string][] = [
    ['作者', book.authors.join(' / ') || '—'],
    ...(book.translators.length ? [['译者', book.translators.join(' / ')] as [string, string]] : []),
    ['出版社', book.publisher || '—'],
    ['出版时间', book.date || '—'],
    ...(detail?.series ? [['丛书', detail.series] as [string, string]] : []),
    ...(detail?.binding ? [['装帧', detail.binding] as [string, string]] : []),
    ...(detail?.pages ? [['页数', `${detail.pages} 页`] as [string, string]] : []),
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-8">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => (window.history.length > 1 ? window.history.back() : navigate('#/catalog'))} className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full text-sm font-medium cursor-pointer border bg-surface border-hairline">
          <ArrowLeft className="h-4 w-4" /><span>返回</span>
        </button>
        <a href={`#/months/${book.lastMonth}`} className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs sm:text-sm font-medium hover:underline tabular-nums text-brand">
          <Calendar className="h-4 w-4" /><span>最近上榜：{formatMonthDot(book.lastMonth)}</span>
        </a>
      </div>

      <section className="surface-card rounded-2xl p-5 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] lg:grid-cols-[270px_1fr] gap-7 lg:gap-10 items-start">
          <div className="space-y-3 max-w-[260px] mx-auto md:mx-0 w-full">
            <button type="button" onClick={() => setLightbox(true)} className="group relative block w-full text-left cursor-zoom-in" aria-label={`全屏查看《${book.title}》高清封面`}>
              <BookCover book={book} variant="full" priority interactive />
              <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm bg-[#111413]/75 text-[#FFFDF8]">
                <Maximize2 className="h-3 w-3" /><span>查看大图</span>
              </span>
            </button>
          </div>
          <div className="min-w-0 space-y-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums bg-subtle text-muted">NO.{book.id}</span>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums bg-brand-soft text-brand">上榜 {book.frequency} 期</span>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums bg-gold-soft text-gold">最高第 {book.bestRank} 名</span>
                {book.rank1Count > 0 && <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums bg-vermilion-soft text-vermilion">榜首 {book.rank1Count} 次</span>}
              </div>
              <h1 className="font-serif-display text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight">{book.title}</h1>
              {book.listTitle && book.listTitle !== book.title && <div className="text-xs sm:text-sm text-muted">原榜题名：{book.listTitle}</div>}
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
              {metaRows.map(([label, value]) => (
                <div key={label} className="flex items-baseline gap-2 min-w-0">
                  <dt className="text-xs shrink-0 w-14 text-muted">{label}</dt>
                  <dd className="min-w-0 break-words font-medium">{value}</dd>
                </div>
              ))}
              {book.isbn && (
                <div className="flex items-center gap-2 sm:col-span-2 pt-1">
                  <dt className="text-xs shrink-0 w-14 text-muted">ISBN</dt>
                  <dd className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm tabular-nums">{book.isbn}</span>
                    <button type="button" onClick={copyIsbn} className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${copiedIsbn ? 'bg-brand-soft border-brand text-brand' : 'bg-canvas border-hairline text-ink'}`}>
                      {copiedIsbn ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedIsbn ? '已复制 ISBN' : '复制 ISBN'}</span>
                    </button>
                  </dd>
                </div>
              )}
            </dl>

            <div className="rounded-xl p-4 sm:p-5 border border-hairline bg-canvas">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-muted">豆瓣读书评分</div>
                  {book.rating !== null ? (
                    <div className="flex items-baseline gap-3">
                      <span className={`font-serif-display text-4xl font-bold tabular-nums ${book.rating >= 8.5 ? 'text-gold' : 'text-ink'}`}>{book.rating.toFixed(1)}</span>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-0.5 text-gold">
                          {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-3.5 w-3.5" fill={book.rating! >= s * 2 - 0.5 ? 'currentColor' : 'none'} />)}
                        </div>
                        <div className="text-xs tabular-nums text-muted">{formatRatingCount(book.ratingCount)}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm font-medium text-muted">{book.ratingStatus === 'insufficient' ? '评价人数不足，暂未生成评分' : '豆瓣详情页暂未显示评分'}</div>
                  )}
                </div>
                {book.rating !== null && detail && Object.keys(detail.ratingStars).length > 0 && (
                  <div className="flex-1 max-w-xs space-y-1">
                    {['5', '4', '3', '2', '1'].map((k) => {
                      const pct = detail.ratingStars[k] ?? 0;
                      return (
                        <div key={k} className="flex items-center gap-2 text-[11px] tabular-nums">
                          <span className="w-7 text-right text-muted">{k}星</span>
                          <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-subtle"><div className="h-full rounded-full bg-gold" style={{ width: `${Math.min(100, pct)}%` }} /></div>
                          <span className="w-10 text-right text-muted">{pct.toFixed(1)}%</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {detail?.doubanUrl && (
              <div className="flex flex-wrap items-center gap-3">
                <a href={detail.doubanUrl} target="_blank" rel="noopener noreferrer" className="btn-brand inline-flex items-center gap-2 h-10 px-4 rounded-full text-sm font-medium transition-opacity hover:opacity-90">
                  <span>前往豆瓣读书页</span><ExternalLink className="h-4 w-4" />
                </a>
                {book.publisher && (
                  <button type="button" onClick={() => navigate(`#/catalog?publisher=${encodeURIComponent(book.publisher)}`)} className="btn-ghost inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-sm font-medium cursor-pointer">查看同出版社书目</button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {ENABLE_AUTH && <BookDownloadCard bookId={book.id} />}

      <section className="surface-card rounded-2xl p-5 sm:p-8 space-y-3">
        <h2 className="font-serif-display text-xl font-bold">内容简介</h2>
        <p className="text-sm sm:text-base leading-8 whitespace-pre-line text-ink">{detail ? detail.synopsis || '暂无简介' : book.brief || '加载中...'}</p>
      </section>

      <section className="surface-card rounded-2xl p-5 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="font-serif-display text-xl font-bold">历史在榜走势</h2>
          <p className="text-xs tabular-nums text-muted">
            首次入榜 {formatMonthDot(book.firstMonth)} · 最近上榜 {formatMonthDot(book.lastMonth)} · 最长连续 {book.maxStreak} 期（点击节点或下方期号可跳转对应月榜）
          </p>
        </div>
        <div className="rounded-xl p-4 border border-hairline bg-canvas">
          <RankTrendSvg occurrences={book.occurrences} allMonths={cat.allMonths} height={172} interactive onSelectMonth={(ym) => navigate(`#/months/${ym}`)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {book.occurrences.map((o) => (
            <a key={o.month} href={`#/months/${o.month}`} className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full text-xs font-medium tabular-nums border border-hairline transition-colors ${o.rank === 1 ? 'bg-vermilion-soft text-vermilion' : o.rank <= 3 ? 'bg-gold-soft text-gold' : 'bg-canvas text-ink'}`}>
              <span>{formatMonthDot(o.month)}</span><span className="font-bold">#{o.rank}</span>
            </a>
          ))}
        </div>
      </section>

      {book.hasNotes && detail && (
        <section className="surface-card rounded-2xl overflow-hidden">
          <button type="button" onClick={() => setNotesOpen((v) => !v)} className="w-full px-5 sm:px-8 py-4 flex items-center justify-between gap-3 text-left cursor-pointer min-h-[52px]" aria-expanded={notesOpen}>
            <div className="inline-flex items-center gap-2 font-serif-display text-base font-bold"><Info className="h-4 w-4 text-brand" /><span>编校注记与版次说明</span></div>
            {notesOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {notesOpen && (
            <div className="px-5 sm:px-8 pb-6 pt-3 border-t border-hairline space-y-3 text-sm leading-relaxed text-muted">
              {detail.selectionNote && <div><strong className="text-ink">版本选定说明：</strong>{detail.selectionNote}</div>}
              {detail.supplementNote && (
                <div>
                  <strong className="text-ink">补充信息：</strong>{detail.supplementNote}
                  {detail.supplementUrl && <a href={detail.supplementUrl} target="_blank" rel="noopener noreferrer" className="ml-2 underline text-brand">参考链接</a>}
                </div>
              )}
              {detail.crossCheck && (
                <div className="space-y-1.5">
                  <div><strong className="text-ink">同期榜单交叉复核：</strong>{detail.crossCheck.summary}</div>
                  {detail.crossCheck.links.length > 0 && (
                    <div className="flex flex-wrap gap-3 text-xs">
                      {detail.crossCheck.links.map((lk) => <a key={lk.url} href={lk.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline text-brand"><span>{lk.label}</span><ExternalLink className="h-3 w-3" /></a>)}
                    </div>
                  )}
                </div>
              )}
              {detail.review.length > 0 && <div><strong className="text-ink">校对记录：</strong>{detail.review.join('；')}</div>}
            </div>
          )}
        </section>
      )}

      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-[#0A0C0B]/88" onClick={() => setLightbox(false)} role="dialog" aria-modal="true" aria-label={`《${book.title}》高清封面灯箱`}>
          <button type="button" onClick={() => setLightbox(false)} className="fixed top-4 right-4 z-50 h-11 w-11 rounded-full inline-flex items-center justify-center cursor-pointer bg-white/15 text-[#FFFDF8]" aria-label="关闭封面灯箱"><X className="h-5 w-5" /></button>
          <div className="max-h-[90vh] max-w-[90vw] flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <img src={coverUrl(book.id, 'full')} alt={`《${book.title}》高清封面`} className="max-h-[82vh] max-w-full w-auto h-auto rounded-lg shadow-2xl object-contain" />
            <div className="text-xs sm:text-sm text-center text-[#EAE6DC]">《{book.title}》 · 按 Esc 或点击空白处关闭</div>
          </div>
        </div>
      )}
    </div>
  );
}
