import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Info,
  Maximize2,
  Star,
  X,
} from 'lucide-react';
import {
  coverAssetUrl,
  formatMonthDot,
  formatRatingCount,
  getBookById,
  hasEditorialNotes,
  stats,
} from '../data';
import { navigate } from '../router';
import { BookCover } from '../components/BookCover';
import { BookDownloadCard } from '../components/BookDownloadCard';
import { RankTrendSvg } from '../components/RankTrendSvg';
import { ENABLE_AUTH } from '../config';

interface BookDetailPageProps {
  id: string;
}

export function BookDetailPage({ id }: BookDetailPageProps) {
  const book = getBookById(id);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedIsbn, setCopiedIsbn] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  useEffect(() => {
    setLightboxOpen(false);
    setCopiedIsbn(false);
    setNotesOpen(false);
  }, [id]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  if (!book) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="font-serif-display text-2xl font-bold">未找到对应书目</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          档案编号 {id} 不在当前 {stats.totalBooks} 种收录范围内。
        </p>
        <button
          type="button"
          onClick={() => navigate('#/catalog')}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-full text-sm font-medium cursor-pointer"
          style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}
        >
          返回全书目
        </button>
      </div>
    );
  }

  const handleCopyIsbn = async () => {
    if (!book.isbn) return;
    try {
      await navigator.clipboard.writeText(book.isbn);
      setCopiedIsbn(true);
      window.setTimeout(() => setCopiedIsbn(false), 2000);
    } catch {
      const input = document.createElement('input');
      input.value = book.isbn;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedIsbn(true);
      window.setTimeout(() => setCopiedIsbn(false), 2000);
    }
  };

  const metaRows: { label: string; value: string }[] = [
    { label: '作者', value: book.authors.join(' / ') || '—' },
    ...(book.translators.length ? [{ label: '译者', value: book.translators.join(' / ') }] : []),
    { label: '出版社', value: book.publisher || '—' },
    { label: '出版时间', value: book.date || '—' },
    ...(book.series ? [{ label: '丛书', value: book.series }] : []),
    ...(book.binding ? [{ label: '装帧', value: book.binding }] : []),
    ...(book.pages ? [{ label: '页数', value: book.pages + ' 页' }] : []),
  ];

  const showEditorial = hasEditorialNotes(book);
  const starKeys = ['5', '4', '3', '2', '1'];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-8">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              navigate('#/catalog');
            }
          }}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full text-sm font-medium cursor-pointer border"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回</span>
        </button>
        <a
          href={'#/months/' + book.lastMonth}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs sm:text-sm font-medium hover:underline tabular-nums"
          style={{ color: 'var(--brand-green)' }}
        >
          <Calendar className="h-4 w-4" />
          <span>最近上榜：{formatMonthDot(book.lastMonth)}</span>
        </a>
      </div>

      {/* Hero Archive Card */}
      <section className="surface-card rounded-2xl p-5 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] lg:grid-cols-[270px_1fr] gap-7 lg:gap-10 items-start">
          {/* High-res Cover + Lightbox trigger */}
          <div className="space-y-3 max-w-[260px] mx-auto md:mx-0 w-full">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group relative block w-full text-left cursor-zoom-in"
              aria-label={'全屏查看《' + book.title + '》高清封面'}
            >
              <BookCover book={book} variant="full" priority interactive />
              <span
                className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm"
                style={{ backgroundColor: 'rgba(17, 20, 19, 0.72)', color: '#FFFDF8' }}
              >
                <Maximize2 className="h-3 w-3" />
                <span>查看大图</span>
              </span>
            </button>
          </div>

          {/* Metadata & Rating */}
          <div className="min-w-0 space-y-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
                >
                  NO.{book.id}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                  style={{ backgroundColor: 'var(--brand-green-soft)', color: 'var(--brand-green)' }}
                >
                  上榜 {book.frequency} 期
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums"
                  style={{ backgroundColor: 'var(--accent-gold-soft)', color: 'var(--accent-gold)' }}
                >
                  最高第 {book.bestRank} 名
                </span>
                {book.rank1Count > 0 && (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                    style={{ backgroundColor: 'var(--accent-vermilion-soft)', color: 'var(--accent-vermilion)' }}
                  >
                    榜首 {book.rank1Count} 次
                  </span>
                )}
              </div>

              <h1 className="font-serif-display text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight">
                {book.title}
              </h1>

              {book.listTitle && book.listTitle !== book.title && (
                <div className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                  原榜题名：{book.listTitle}
                </div>
              )}
            </div>

            {/* Publication Metadata */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
              {metaRows.map((row) => (
                <div key={row.label} className="flex items-baseline gap-2 min-w-0">
                  <dt className="text-xs shrink-0 w-14" style={{ color: 'var(--text-secondary)' }}>
                    {row.label}
                  </dt>
                  <dd className="min-w-0 break-words font-medium">{row.value}</dd>
                </div>
              ))}
              {book.isbn && (
                <div className="flex items-center gap-2 sm:col-span-2 pt-1">
                  <dt className="text-xs shrink-0 w-14" style={{ color: 'var(--text-secondary)' }}>
                    ISBN
                  </dt>
                  <dd className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm tabular-nums">{book.isbn}</span>
                    <button
                      type="button"
                      onClick={handleCopyIsbn}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors"
                      style={{
                        backgroundColor: copiedIsbn ? 'var(--brand-green-soft)' : 'var(--bg-canvas)',
                        borderColor: copiedIsbn ? 'var(--brand-green)' : 'var(--border-hairline)',
                        color: copiedIsbn ? 'var(--brand-green)' : 'var(--text-primary)',
                      }}
                    >
                      {copiedIsbn ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedIsbn ? '已复制 ISBN' : '复制 ISBN'}</span>
                    </button>
                  </dd>
                </div>
              )}
            </dl>

            {/* Douban Rating Card */}
            <div
              className="rounded-xl p-4 sm:p-5 border"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    豆瓣读书评分
                  </div>
                  {book.rating !== null ? (
                    <div className="flex items-baseline gap-3">
                      <span
                        className="font-serif-display text-4xl font-bold tabular-nums"
                        style={{ color: book.rating >= 8.5 ? 'var(--accent-gold)' : 'var(--text-primary)' }}
                      >
                        {book.rating.toFixed(1)}
                      </span>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-0.5" style={{ color: 'var(--accent-gold)' }}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className="h-3.5 w-3.5"
                              fill={book.rating! >= s * 2 - 0.5 ? 'currentColor' : 'none'}
                            />
                          ))}
                        </div>
                        <div className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                          {formatRatingCount(book.ratingCount)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {book.ratingStatus === 'insufficient' ? '评价人数不足，暂未生成评分' : '豆瓣详情页暂未显示评分'}
                    </div>
                  )}
                </div>

                {book.rating !== null && Object.keys(book.ratingStars).length > 0 && (
                  <div className="flex-1 max-w-xs space-y-1">
                    {starKeys.map((k) => {
                      const pct = book.ratingStars[k] ?? 0;
                      return (
                        <div key={k} className="flex items-center gap-2 text-[11px] tabular-nums">
                          <span className="w-7 text-right" style={{ color: 'var(--text-secondary)' }}>
                            {k}星
                          </span>
                          <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                            <div
                              className="h-full rounded-full"
                              style={{ width: Math.min(100, pct) + '%', backgroundColor: 'var(--accent-gold)' }}
                            />
                          </div>
                          <span className="w-10 text-right" style={{ color: 'var(--text-secondary)' }}>
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* External Links */}
            {book.doubanUrl && (
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={book.doubanUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-full text-sm font-medium transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}
                >
                  <span>前往豆瓣读书页</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
                {book.publisher && (
                  <button
                    type="button"
                    onClick={() => navigate('#/catalog?publisher=' + encodeURIComponent(book.publisher))}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-sm font-medium border cursor-pointer"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
                  >
                    <span>查看同出版社书目</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Member Ebook Download Card (only when ENABLE_AUTH is true) */}
      {ENABLE_AUTH && <BookDownloadCard bookId={book.id} />}

      {/* Synopsis */}
      <section className="surface-card rounded-2xl p-5 sm:p-8 space-y-3">
        <h2 className="font-serif-display text-xl font-bold">内容简介</h2>
        <p className="text-sm sm:text-base leading-8 whitespace-pre-line" style={{ color: 'var(--text-primary)' }}>
          {book.synopsis || '暂无简介'}
        </p>
      </section>

      {/* Rank History & Interactive SVG Chart */}
      <section className="surface-card rounded-2xl p-5 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <h2 className="font-serif-display text-xl font-bold">历史在榜走势</h2>
            <p className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              首次入榜 {formatMonthDot(book.firstMonth)} · 最近上榜 {formatMonthDot(book.lastMonth)} · 最长连续 {book.maxStreak} 期（点击节点或下方期号可跳转对应月榜）
            </p>
          </div>
        </div>

        <div
          className="rounded-xl p-4 border"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
        >
          <RankTrendSvg
            occurrences={book.occurrences}
            height={172}
            interactive
            onSelectMonth={(ym) => navigate('#/months/' + ym)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {book.occurrences.map((o) => {
            const isTop3 = o.rank <= 3;
            return (
              <a
                key={o.month}
                href={'#/months/' + o.month}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full text-xs font-medium tabular-nums border transition-colors"
                style={{
                  backgroundColor: o.rank === 1 ? 'var(--accent-vermilion-soft)' : isTop3 ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: o.rank === 1 ? 'var(--accent-vermilion)' : isTop3 ? 'var(--accent-gold)' : 'var(--text-primary)',
                }}
              >
                <span>{formatMonthDot(o.month)}</span>
                <span className="font-bold">#{o.rank}</span>
              </a>
            );
          })}
        </div>
      </section>

      {/* Collapsible Editorial Notes (only for books with notes) */}
      {showEditorial && (
        <section className="surface-card rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            className="w-full px-5 sm:px-8 py-4 flex items-center justify-between gap-3 text-left cursor-pointer min-h-[52px]"
            aria-expanded={notesOpen}
          >
            <div className="inline-flex items-center gap-2 font-serif-display text-base font-bold">
              <Info className="h-4 w-4" style={{ color: 'var(--brand-green)' }} />
              <span>编校注记与版次说明</span>
            </div>
            {notesOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {notesOpen && (
            <div
              className="px-5 sm:px-8 pb-6 pt-3 border-t space-y-3 text-sm leading-relaxed"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            >
              {book.selectionNote && (
                <div>
                  <strong style={{ color: 'var(--text-primary)' }}>版本选定说明：</strong>
                  {book.selectionNote}
                </div>
              )}
              {book.supplementNote && (
                <div>
                  <strong style={{ color: 'var(--text-primary)' }}>补充信息：</strong>
                  {book.supplementNote}
                  {book.supplementUrl && (
                    <a
                      href={book.supplementUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 underline"
                      style={{ color: 'var(--brand-green)' }}
                    >
                      参考链接
                    </a>
                  )}
                </div>
              )}
              {book.crossCheck && (
                <div className="space-y-1.5">
                  <div>
                    <strong style={{ color: 'var(--text-primary)' }}>同期榜单交叉复核：</strong>
                    {book.crossCheck.summary}
                  </div>
                  {book.crossCheck.links.length > 0 && (
                    <div className="flex flex-wrap gap-3 text-xs">
                      {book.crossCheck.links.map((lk) => (
                        <a
                          key={lk.url}
                          href={lk.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline"
                          style={{ color: 'var(--brand-green)' }}
                        >
                          <span>{lk.label}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {book.review.length > 0 && (
                <div>
                  <strong style={{ color: 'var(--text-primary)' }}>校对记录：</strong>
                  {book.review.join('；')}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Fullscreen Cover Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
          style={{ backgroundColor: 'rgba(10, 12, 11, 0.88)' }}
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={'《' + book.title + '》高清封面灯箱'}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="fixed top-4 right-4 z-50 h-11 w-11 rounded-full inline-flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)', color: '#FFFDF8' }}
            aria-label="关闭封面灯箱"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="max-h-[90vh] max-w-[90vw] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={coverAssetUrl(book.coverFull)}
              alt={'《' + book.title + '》高清封面'}
              className="max-h-[82vh] max-w-full w-auto h-auto rounded-lg shadow-2xl object-contain"
            />
            <div className="text-xs sm:text-sm text-center" style={{ color: '#EAE6DC' }}>
              《{book.title}》 · 按 Esc 或点击空白处关闭
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
