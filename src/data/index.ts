import booksRaw from './books.json';
import monthsRaw from './months.json';
import statsRaw from './stats.json';
import type { Book, MonthIssue, SiteStats } from '../types';

export const books: Book[] = booksRaw as Book[];
export const months: MonthIssue[] = monthsRaw as MonthIssue[];
export const stats: SiteStats = statsRaw as SiteStats;

export const booksById = new Map<string, Book>(books.map((b) => [b.id, b]));
export const monthsByYm = new Map<string, MonthIssue>(months.map((m) => [m.month, m]));
export const allMonths: string[] = months.map((m) => m.month);

export const doubanSyncedDate: string = (() => {
  const dates = books
    .map((b) => (b.ratingCheckedAt || '').slice(0, 10))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  return dates[dates.length - 1] || stats.latestMonth;
})();

export function formatDateCn(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${y} 年 ${Number(m)} 月 ${Number(d)} 日`;
}

export function getBookById(id: string): Book | undefined {
  return booksById.get(id.padStart(3, '0'));
}

export function getMonthIssue(ym?: string): MonthIssue {
  if (ym && monthsByYm.has(ym)) {
    return monthsByYm.get(ym)!;
  }
  return monthsByYm.get(stats.latestMonth) ?? months[months.length - 1];
}

export function formatMonthCn(ym: string): string {
  const [y, m] = ym.split('-');
  if (!y || !m) return ym;
  return `${y}年${Number(m)}月`;
}

export function formatMonthDot(ym: string): string {
  return ym.replace('-', '.');
}

export function formatAuthors(authors: string[], limit = 2): string {
  if (!authors.length) return '佚名';
  if (authors.length <= limit) return authors.join(' / ');
  return `${authors.slice(0, limit).join(' / ')} 等`;
}

export function formatRatingCount(count: number | null): string {
  if (count === null || count === undefined) return '';
  if (count >= 10000) return `${(count / 10000).toFixed(1)}万人评价`;
  return `${count.toLocaleString('zh-CN')}人评价`;
}

export function coverAssetUrl(relPath: string): string {
  return './' + relPath.replace(/^[./]+/, '');
}

export function hasEditorialNotes(book: Book): boolean {
  return Boolean(
    book.selectionNote ||
      book.supplementNote ||
      book.crossCheck ||
      (book.review && book.review.length > 0)
  );
}
