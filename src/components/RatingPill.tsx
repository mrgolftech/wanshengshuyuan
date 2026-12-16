import { Star } from 'lucide-react';
import type { Book } from '../types';

interface RatingPillProps {
  book: Pick<Book, 'rating' | 'ratingStatus' | 'ratingCount'>;
  size?: 'sm' | 'md';
  showCount?: boolean;
}

export function RatingPill({ book, size = 'sm', showCount = false }: RatingPillProps) {
  if (book.rating !== null) {
    const isHigh = book.rating >= 8.5;
    return (
      <span className="inline-flex items-center gap-1.5 tabular-nums">
        <span
          className={`inline-flex items-center gap-1 rounded-md font-semibold ${
            size === 'md' ? 'px-2 py-0.5 text-sm' : 'px-1.5 py-0.5 text-xs'
          }`}
          style={{
            backgroundColor: isHigh ? 'var(--accent-gold-soft)' : 'var(--bg-subtle)',
            color: isHigh ? 'var(--accent-gold)' : 'var(--text-primary)',
          }}
        >
          <Star className={`${size === 'md' ? 'h-3.5 w-3.5' : 'h-3 w-3'} fill-current`} />
          <span>{book.rating.toFixed(1)}</span>
        </span>
        {showCount && book.ratingCount !== null && (
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {book.ratingCount.toLocaleString('zh-CN')}人
          </span>
        )}
      </span>
    );
  }

  const label = book.ratingStatus === 'insufficient' ? '人数不足' : '暂无评分';
  return (
    <span
      className={`inline-flex items-center rounded-md ${
        size === 'md' ? 'px-2 py-0.5 text-xs' : 'px-1.5 py-0.5 text-[11px]'
      }`}
      style={{
        backgroundColor: 'var(--bg-subtle)',
        color: 'var(--text-secondary)',
      }}
    >
      {label}
    </span>
  );
}
