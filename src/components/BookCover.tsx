import { coverAssetUrl } from '../data';
import type { Book } from '../types';

interface BookCoverProps {
  book: Book;
  variant?: 'thumb' | 'full';
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  interactive?: boolean;
}

export function BookCover({
  book,
  variant = 'thumb',
  className = '',
  imgClassName = '',
  priority = false,
  interactive = false,
}: BookCoverProps) {
  const src = coverAssetUrl(variant === 'full' ? book.coverFull : book.coverThumb);
  return (
    <div
      className={`book-cover-frame aspect-[2/3] w-full ${interactive ? 'book-cover-interactive' : ''} ${className}`}
    >
      <img
        src={src}
        alt={`《${book.title}》封面`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={`h-full w-full object-cover object-center block ${imgClassName}`}
      />
    </div>
  );
}
