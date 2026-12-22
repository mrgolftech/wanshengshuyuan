import { ArrowDown, ArrowUp, Flame, Minus, RotateCcw, Sparkles, Star } from 'lucide-react';
import { coverUrl } from '../data';
import type { BookCard, MonthEntry } from '../types';

export function AllSagesLogo({ className = 'h-9 w-9', variant = 'theme' }: { className?: string; variant?: 'theme' | 'official' }) {
  const official = variant === 'official';
  const ink = official ? '#1B1B72' : 'currentColor';
  const cut = official ? '#F5F2EA' : 'var(--bg-canvas)';
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="万圣书园标志">
      {official && <rect width="64" height="64" rx="12" fill="#F5F2EA" />}
      <rect x="8" y="4" width="3.6" height="56" rx="0.8" fill={ink} />
      <rect x="52.4" y="4" width="3.6" height="56" rx="0.8" fill={ink} />
      <rect x="15" y="17" width="34" height="43" rx="1.4" fill={ink} />
      <g fill="none" stroke={cut} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 19.2 24 C 20.3 19.7, 43.7 19.7, 44.8 24 C 45.3 27.2, 44.1 30, 41.4 31 C 43.9 32.1, 44.9 34.4, 43.5 36.3 C 41.7 38.4, 37.3 38, 35.5 35.5 C 34.3 33.8, 33.3 31.4, 32 29.2 C 30.7 31.4, 29.7 33.8, 28.5 35.5 C 26.7 38, 22.3 38.4, 20.5 36.3 C 19.1 34.4, 20.1 32.1, 22.6 31 C 19.9 30, 18.7 27.2, 19.2 24 Z" strokeWidth="2.3" />
        <ellipse cx="25.4" cy="26.2" rx="3.2" ry="2.3" strokeWidth="1.8" />
        <circle cx="25.4" cy="26.2" r="0.95" fill={cut} stroke="none" />
        <ellipse cx="38.6" cy="26.2" rx="3.2" ry="2.3" strokeWidth="1.8" />
        <circle cx="38.6" cy="26.2" r="0.95" fill={cut} stroke="none" />
        <path d="M 32 23.6 L 32 29.2" strokeWidth="1.9" />
        <path d="M 20.8 39.8 L 20.8 44.8 C 20.8 46.9, 23.7 47.6, 26.7 46.3 L 27.7 50.4 C 24 51.6, 21.3 53.7, 22.4 56.1 L 19.8 56.5" strokeWidth="2.2" />
        <path d="M 43.2 39.8 L 43.2 44.8 C 43.2 46.9, 40.3 47.6, 37.3 46.3 L 36.3 50.4 C 40 51.6, 42.7 53.7, 41.6 56.1 L 44.2 56.5" strokeWidth="2.2" />
        <path d="M 19.1 39.6 L 19.1 42.8 M 22.5 39.6 L 22.5 42.6 M 41.5 39.6 L 41.5 42.6 M 44.9 39.6 L 44.9 42.8" strokeWidth="1.5" />
        <path d="M 27.7 50.4 L 28.3 54.8 L 32 56.5 L 35.7 54.8 L 36.3 50.4" strokeWidth="2.1" />
        <path d="M 26.7 46.3 C 28.3 42.7, 29.8 40.6, 32 39.7 C 34.2 40.6, 35.7 42.7, 37.3 46.3" strokeWidth="1.9" />
        <path d="M 19.6 56.5 L 26.1 56.5 M 37.9 56.5 L 44.4 56.5" strokeWidth="2.1" />
      </g>
    </svg>
  );
}

export function BookCover({ book, variant = 'thumb', className = '', priority = false, interactive = false }: {
  book: Pick<BookCard, 'id' | 'title'>; variant?: 'thumb' | 'full'; className?: string; priority?: boolean; interactive?: boolean;
}) {
  return (
    <div className={`book-cover-frame aspect-[2/3] w-full ${interactive ? 'book-cover-interactive' : ''} ${className}`}>
      <img
        src={coverUrl(book.id, variant)}
        alt={`《${book.title}》封面`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className="h-full w-full object-cover object-center block"
      />
    </div>
  );
}

export function RatingPill({ book, size = 'sm', showCount = false }: {
  book: Pick<BookCard, 'rating' | 'ratingStatus' | 'ratingCount'>; size?: 'sm' | 'md'; showCount?: boolean;
}) {
  if (book.rating === null) {
    return (
      <span className={`inline-flex items-center rounded-md bg-subtle text-muted ${size === 'md' ? 'px-2 py-0.5 text-xs' : 'px-1.5 py-0.5 text-[11px]'}`}>
        {book.ratingStatus === 'insufficient' ? '人数不足' : '暂无评分'}
      </span>
    );
  }
  const hi = book.rating >= 8.5;
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums">
      <span className={`inline-flex items-center gap-1 rounded-md font-semibold ${size === 'md' ? 'px-2 py-0.5 text-sm' : 'px-1.5 py-0.5 text-xs'} ${hi ? 'bg-gold-soft text-gold' : 'bg-subtle text-ink'}`}>
        <Star className={`${size === 'md' ? 'h-3.5 w-3.5' : 'h-3 w-3'} fill-current`} />
        <span>{book.rating.toFixed(1)}</span>
      </span>
      {showCount && book.ratingCount !== null && <span className="text-xs text-muted">{book.ratingCount.toLocaleString('zh-CN')}人</span>}
    </span>
  );
}

export function RankDeltaBadge({ entry, compact = false }: { entry: MonthEntry; compact?: boolean }) {
  const base = 'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums';
  if (entry.rankDelta === 'new') {
    const [cls, title, icon, txt] = entry.isReentry
      ? ['gap-1 bg-brand-soft text-brand', `累计第 ${entry.totalAppearancesUpTo} 次上榜（重返榜单）`, <RotateCcw className="h-3 w-3 shrink-0" />, '回榜']
      : ['gap-1 font-semibold tracking-wide bg-vermilion-soft text-vermilion', '首次登上万圣月榜', <Sparkles className="h-3 w-3 shrink-0" />, 'NEW'];
    return <span className={`${base} ${cls}`} title={title}>{icon}<span>{txt}</span></span>;
  }
  if (entry.rankDelta === 'up' || entry.rankDelta === 'down') {
    const up = entry.rankDelta === 'up';
    return (
      <span className={`${base} gap-0.5 ${up ? 'bg-brand-soft text-brand' : 'bg-subtle text-muted'}`} title={`较上期${up ? '上升' : '下降'} ${entry.deltaValue} 位（上期第 ${entry.prevRank} 名）`}>
        {up ? <ArrowUp className="h-3 w-3 shrink-0" /> : <ArrowDown className="h-3 w-3 shrink-0" />}<span>{entry.deltaValue}</span>
      </span>
    );
  }
  return entry.streak >= 2 ? (
    <span className={`${base} gap-1 bg-gold-soft text-gold`} title={`连续 ${entry.streak} 期保持在榜，位次持平`}>
      <Flame className="h-3 w-3 shrink-0" /><span>{compact ? `连${entry.streak}` : `蝉联 ${entry.streak} 期`}</span>
    </span>
  ) : (
    <span className={`${base} gap-0.5 bg-subtle text-muted`} title="名次较上期持平"><Minus className="h-3 w-3 shrink-0" /><span>持平</span></span>
  );
}
