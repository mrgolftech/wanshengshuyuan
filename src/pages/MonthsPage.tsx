import { useEffect, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Keyboard } from 'lucide-react';
import { BookCover, RankDeltaBadge, RatingPill } from '../components/ui';
import { formatAuthors, formatMonthCn, stats, useCatalog } from '../data';
import { navigate } from '../router';

export function MonthsPage({ ym }: { ym?: string }) {
  const cat = useCatalog();
  const issue = cat?.getMonth(ym);
  const [selectedYear, setSelectedYear] = useState<number>(issue?.year ?? stats.years[0].year);

  useEffect(() => { if (issue) setSelectedYear(issue.year); }, [issue?.year]);
  useEffect(() => {
    if (!issue) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement | null)?.tagName || '')) return;
      if (e.key === 'ArrowLeft' && issue.prevMonth) navigate(`#/months/${issue.prevMonth}`);
      else if (e.key === 'ArrowRight' && issue.nextMonth) navigate(`#/months/${issue.nextMonth}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [issue?.prevMonth, issue?.nextMonth]);

  if (!cat || !issue) return <div className="py-20 text-center text-sm text-muted">正在载入月榜档案...</div>;

  const yearGroup = stats.years.find((y) => y.year === selectedYear) ?? stats.years[0];
  const top3 = issue.entries.slice(0, 3);
  const rest = issue.entries.slice(3);
  const newCount = issue.entries.filter((e) => e.rankDelta === 'new' && e.isFirstEver).length;
  const reentryCount = issue.entries.filter((e) => e.rankDelta === 'new' && e.isReentry).length;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-8 sm:space-y-10">
      <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase text-brand"><CalendarDays className="h-3.5 w-3.5" /><span>Monthly Bestseller Archive</span></div>
            <h1 className="font-serif-display text-2xl sm:text-4xl font-bold tabular-nums">{formatMonthCn(issue.month)} · 万圣月榜</h1>
            <p className="text-xs sm:text-sm tabular-nums text-muted">
              本期共 {issue.entries.length} 种上榜 · 首次入榜 {newCount} 本{reentryCount > 0 ? ` · 重返榜单 ${reentryCount} 本` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" disabled={!issue.prevMonth} onClick={() => issue.prevMonth && navigate(`#/months/${issue.prevMonth}`)} className="btn-ghost inline-flex items-center gap-1 h-10 px-3.5 rounded-full text-sm font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              <ChevronLeft className="h-4 w-4" /><span>上一期</span>
            </button>
            <button type="button" disabled={!issue.nextMonth} onClick={() => issue.nextMonth && navigate(`#/months/${issue.nextMonth}`)} className="btn-ghost inline-flex items-center gap-1 h-10 px-3.5 rounded-full text-sm font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              <span>下一期</span><ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-hairline">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {stats.years.map((y) => (
                <button key={y.year} type="button" onClick={() => setSelectedYear(y.year)} className={`h-10 px-3 sm:px-4 rounded-full text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer ${y.year === selectedYear ? 'btn-brand' : 'bg-subtle text-muted'}`}>
                  {y.year}年
                </button>
              ))}
            </div>
            <div className="hidden md:inline-flex items-center gap-1.5 text-xs text-muted"><Keyboard className="h-3.5 w-3.5" /><span>支持键盘 ← / → 切换上下期</span></div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {yearGroup.months.map((m) => (
              <button key={m} type="button" onClick={() => navigate(`#/months/${m}`)} className={`min-w-[54px] h-10 px-3 rounded-xl text-sm font-medium tabular-nums transition-colors cursor-pointer border ${m === issue.month ? 'bg-brand-soft border-brand text-brand' : 'bg-canvas border-hairline text-ink'}`}>
                {Number(m.split('-')[1])}月
              </button>
            ))}
            {selectedYear === 2023 && <span className="text-xs px-2 text-muted">（2023年仅收录10月榜，11–12月缺失）</span>}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif-display text-xl sm:text-2xl font-bold">本期三甲 · Top 3</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {top3.map((entry) => {
            const book = cat.getBook(entry.bookId);
            if (!book) return null;
            return (
              <a key={entry.bookId} href={`#/book/${book.id}`} className="group surface-card rounded-2xl p-5 flex gap-4 sm:gap-5 relative overflow-hidden">
                <div className="w-28 sm:w-32 shrink-0"><BookCover book={book} priority /></div>
                <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-serif-display text-3xl sm:text-4xl font-bold leading-none tabular-nums ${entry.rank === 1 ? 'text-vermilion' : 'text-gold'}`}>{String(entry.rank).padStart(2, '0')}</span>
                      <RankDeltaBadge entry={entry} />
                    </div>
                    <h3 className="font-serif-display text-base sm:text-lg font-bold leading-snug line-clamp-2 group-hover:underline">{book.title}</h3>
                    <div className="text-xs truncate text-muted">{formatAuthors(book.authors)} · {book.publisher}</div>
                    {book.brief && <p className="text-xs leading-relaxed line-clamp-3 text-muted">{book.brief}</p>}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <RatingPill book={book} size="md" /><span className="text-[11px] tabular-nums text-muted">累计 {book.frequency} 期</span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif-display text-xl sm:text-2xl font-bold">第 4–20 名 · 完整书单</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
          {rest.map((entry) => {
            const book = cat.getBook(entry.bookId);
            if (!book) return null;
            return (
              <a key={entry.bookId} href={`#/book/${book.id}`} className="group surface-card card-cv rounded-xl p-3 flex flex-col gap-3">
                <div className="relative">
                  <BookCover book={book} />
                  <span className="absolute top-2 left-2 z-10 rounded-md px-2 py-0.5 font-serif-display text-xs font-bold tabular-nums bg-[#111413]/80 text-[#FFFDF8]">#{String(entry.rank).padStart(2, '0')}</span>
                </div>
                <div className="flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="font-serif-display text-sm font-semibold leading-snug line-clamp-2 group-hover:underline">{book.title}</h3>
                    <div className="text-xs truncate text-muted">{formatAuthors(book.authors, 1)}</div>
                  </div>
                  <div className="flex items-center justify-between gap-1 pt-1"><RatingPill book={book} /><RankDeltaBadge entry={entry} compact /></div>
                </div>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
