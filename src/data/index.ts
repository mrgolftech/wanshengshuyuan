import { useEffect, useState } from 'react';
import { doubanSyncedDate, evergreenTop6, highRatedGems, latestTop10, latestTotal, stats } from 'virtual:home-data';
import type { BookDetail, BookSummary, MonthIssue } from '../types';

export { doubanSyncedDate, evergreenTop6, highRatedGems, latestTop10, latestTotal, stats };

export interface CatalogStore {
  books: BookSummary[];
  booksById: Map<string, BookSummary>;
  months: MonthIssue[];
  monthsByYm: Map<string, MonthIssue>;
  allMonths: string[];
  publishers: { name: string; count: number }[];
  getBook: (id: string) => BookSummary | undefined;
  getMonth: (ym?: string) => MonthIssue;
}

let catalogCache: CatalogStore | null = null;
let catalogPromise: Promise<CatalogStore> | null = null;
let detailsCache: Record<string, BookDetail> | null = null;
let detailsPromise: Promise<Record<string, BookDetail>> | null = null;

export function loadCatalog(): Promise<CatalogStore> {
  if (catalogCache) return Promise.resolve(catalogCache);
  return (catalogPromise ??= import('virtual:catalog-data').then(({ allMonths, rawBooks }) => {
    const byMonth = new Map<string, { rank: number; bookId: string }[]>();
    const pubCounts = new Map<string, number>();
    const books: BookSummary[] = rawBooks.map((b) => {
      if (b.publisher) pubCounts.set(b.publisher, (pubCounts.get(b.publisher) || 0) + 1);
      const occurrences = b.occ.map(([mi, rank]) => {
        const month = allMonths[mi];
        let arr = byMonth.get(month);
        if (!arr) byMonth.set(month, (arr = []));
        arr.push({ rank, bookId: b.id });
        return { month, rank };
      });
      const { occ: _, ...rest } = b;
      const _q = [b.id, b.title, b.listTitle || '', ...b.authors, ...b.translators, b.publisher, b.isbn, ...b.aliases]
        .join(' ')
        .toLowerCase();
      return { ...rest, occurrences, _q };
    });

    const seen = new Map<string, { rank: number; streak: number; count: number; lastIdx: number }>();
    const months: MonthIssue[] = allMonths.map((month, idx) => {
      const [year, monthNum] = month.split('-').map(Number);
      const entries = (byMonth.get(month) || [])
        .sort((a, b) => a.rank - b.rank)
        .map((e) => {
          const p = seen.get(e.bookId);
          const inPrev = p && p.lastIdx === idx - 1;
          const prevRank = inPrev ? p.rank : null;
          const rankDelta = (!inPrev ? 'new' : e.rank < prevRank! ? 'up' : e.rank > prevRank! ? 'down' : 'same') as 'new' | 'up' | 'down' | 'same';
          const streak = inPrev ? p.streak + 1 : 1;
          const totalAppearancesUpTo = (p?.count || 0) + 1;
          seen.set(e.bookId, { rank: e.rank, streak, count: totalAppearancesUpTo, lastIdx: idx });
          return {
            rank: e.rank, bookId: e.bookId, prevRank, rankDelta,
            deltaValue: inPrev ? Math.abs(prevRank! - e.rank) : 0,
            isFirstEver: !p, isReentry: Boolean(p && !inPrev), streak, totalAppearancesUpTo,
          };
        });
      return { month, year, monthNum, prevMonth: idx > 0 ? allMonths[idx - 1] : null, nextMonth: idx < allMonths.length - 1 ? allMonths[idx + 1] : null, entries };
    });

    const booksById = new Map(books.map((b) => [b.id, b]));
    const monthsByYm = new Map(months.map((m) => [m.month, m]));
    const publishers = [...pubCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN')).map(([name, count]) => ({ name, count }));
    return (catalogCache = {
      books, booksById, months, monthsByYm, allMonths, publishers,
      getBook: (id) => booksById.get(id.padStart(3, '0')),
      getMonth: (ym) => (ym && monthsByYm.get(ym)) || monthsByYm.get(stats.latestMonth) || months[months.length - 1],
    });
  }));
}

export function useCatalog(): CatalogStore | null {
  const [cat, setCat] = useState<CatalogStore | null>(catalogCache);
  useEffect(() => { if (!cat) void loadCatalog().then(setCat); }, [cat]);
  return cat;
}

export function loadBookDetails(): Promise<Record<string, BookDetail>> {
  if (detailsCache) return Promise.resolve(detailsCache);
  return (detailsPromise ??= import('virtual:book-details').then((m) => (detailsCache = m.default)));
}

export const coverUrl = (id: string, variant: 'thumb' | 'full' = 'thumb') => `./covers/${variant}/${id}.webp`;
export const formatMonthDot = (ym: string) => ym.replace('-', '.');
export const formatMonthCn = (ym: string) => { const [y, m] = ym.split('-'); return y && m ? `${y}年${Number(m)}月` : ym; };
export const formatDateCn = (d: string) => { const [y, m, day] = d.split('-'); return y && m && day ? `${y} 年 ${Number(m)} 月 ${Number(day)} 日` : d; };
export const formatAuthors = (a: string[], limit = 2) => (!a.length ? '佚名' : a.length <= limit ? a.join(' / ') : `${a.slice(0, limit).join(' / ')} 等`);
export const formatRatingCount = (c: number | null) => (c == null ? '' : c >= 10000 ? `${(c / 10000).toFixed(1)}万人评价` : `${c.toLocaleString('zh-CN')}人评价`);
