import { useEffect, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Keyboard } from 'lucide-react';
import { formatAuthors, formatMonthCn, getBookById, getMonthIssue, stats } from '../data';
import { navigate } from '../router';
import { BookCover } from '../components/BookCover';
import { RankDeltaBadge } from '../components/RankDeltaBadge';
import { RatingPill } from '../components/RatingPill';

interface MonthsPageProps {
  ym?: string;
}

export function MonthsPage({ ym }: MonthsPageProps) {
  const issue = getMonthIssue(ym);
  const [selectedYear, setSelectedYear] = useState<number>(issue.year);

  useEffect(() => {
    setSelectedYear(issue.year);
  }, [issue.year]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'ArrowLeft' && issue.prevMonth) {
        navigate('#/months/' + issue.prevMonth);
      } else if (e.key === 'ArrowRight' && issue.nextMonth) {
        navigate('#/months/' + issue.nextMonth);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [issue.prevMonth, issue.nextMonth]);

  const yearGroup = stats.years.find((y) => y.year === selectedYear) ?? stats.years[0];
  const top3 = issue.entries.slice(0, 3);
  const rest = issue.entries.slice(3);

  const newCount = issue.entries.filter((e) => e.rankDelta === 'new' && e.isFirstEver).length;
  const reentryCount = issue.entries.filter((e) => e.rankDelta === 'new' && e.isReentry).length;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-8 sm:space-y-10">
      {/* Issue Header & Period Selector */}
      <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--brand-green)' }}>
              <CalendarDays className="h-3.5 w-3.5" />
              <span>Monthly Bestseller Gallery</span>
            </div>
            <h1 className="font-serif-display text-2xl sm:text-4xl font-bold tabular-nums">
              {formatMonthCn(issue.month)} · 万圣月榜
            </h1>
            <p className="text-xs sm:text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              本期共 {issue.entries.length} 种上榜 · 首次入榜 {newCount} 本{reentryCount > 0 ? ' · 重返榜单 ' + reentryCount + ' 本' : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!issue.prevMonth}
              onClick={() => issue.prevMonth && navigate('#/months/' + issue.prevMonth)}
              className="inline-flex items-center gap-1 h-10 px-3.5 rounded-full text-sm font-medium border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
            >
              <ChevronLeft className="h-4 w-4" />
              <span>上一期</span>
            </button>
            <button
              type="button"
              disabled={!issue.nextMonth}
              onClick={() => issue.nextMonth && navigate('#/months/' + issue.nextMonth)}
              className="inline-flex items-center gap-1 h-10 px-3.5 rounded-full text-sm font-medium border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
            >
              <span>下一期</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Year Tabs + Month Pills */}
        <div className="space-y-3 pt-3 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {stats.years.map((y) => {
                const active = y.year === selectedYear;
                return (
                  <button
                    key={y.year}
                    type="button"
                    onClick={() => setSelectedYear(y.year)}
                    className="h-10 px-3 sm:px-4 rounded-full text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--brand-green)' : 'var(--bg-subtle)',
                      color: active ? 'var(--brand-green-fg)' : 'var(--text-secondary)',
                    }}
                  >
                    {y.year}年
                  </button>
                );
              })}
            </div>
            <div className="hidden md:inline-flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <Keyboard className="h-3.5 w-3.5" />
              <span>支持键盘 ← / → 切换上下期</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {yearGroup.months.map((m) => {
              const active = m === issue.month;
              const mNum = Number(m.split('-')[1]);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => navigate('#/months/' + m)}
                  className="min-w-[54px] h-10 px-3 rounded-xl text-sm font-medium tabular-nums transition-colors cursor-pointer border"
                  style={{
                    backgroundColor: active ? 'var(--brand-green-soft)' : 'var(--bg-canvas)',
                    borderColor: active ? 'var(--brand-green)' : 'var(--border-hairline)',
                    color: active ? 'var(--brand-green)' : 'var(--text-primary)',
                  }}
                >
                  {mNum}月
                </button>
              );
            })}
            {selectedYear === 2023 && (
              <span className="text-xs px-2" style={{ color: 'var(--text-secondary)' }}>
                （2023年仅收录10月榜，11–12月缺失）
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Top 3 Podium */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif-display text-xl sm:text-2xl font-bold">本期三甲 · Top 3</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {top3.map((entry) => {
            const book = getBookById(entry.bookId);
            if (!book) return null;
            const rankColor = entry.rank === 1 ? 'var(--accent-vermilion)' : 'var(--accent-gold)';
            return (
              <a
                key={entry.bookId}
                href={'#/book/' + book.id}
                className="group surface-card rounded-2xl p-5 flex gap-4 sm:gap-5 relative overflow-hidden"
              >
                <div className="w-28 sm:w-32 shrink-0">
                  <BookCover book={book} priority />
                </div>
                <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-serif-display text-3xl sm:text-4xl font-bold leading-none tabular-nums"
                        style={{ color: rankColor }}
                      >
                        {String(entry.rank).padStart(2, '0')}
                      </span>
                      <RankDeltaBadge entry={entry} />
                    </div>
                    <h3 className="font-serif-display text-base sm:text-lg font-bold leading-snug line-clamp-2 group-hover:underline">
                      {book.title}
                    </h3>
                    <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      {formatAuthors(book.authors)} · {book.publisher}
                    </div>
                    <p className="text-xs leading-relaxed line-clamp-3" style={{ color: 'var(--text-secondary)' }}>
                      {book.synopsis}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <RatingPill book={book} size="md" />
                    <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      累计 {book.frequency} 期
                    </span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Ranks 4 - 20 Cover Wall */}
      <section className="space-y-4">
        <h2 className="font-serif-display text-xl sm:text-2xl font-bold">第 4–20 名 · 书封画廊</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
          {rest.map((entry) => {
            const book = getBookById(entry.bookId);
            if (!book) return null;
            return (
              <a
                key={entry.bookId}
                href={'#/book/' + book.id}
                className="group surface-card rounded-xl p-3 flex flex-col gap-3"
              >
                <div className="relative">
                  <BookCover book={book} />
                  <span
                    className="absolute top-2 left-2 z-10 rounded-md px-2 py-0.5 font-serif-display text-xs font-bold tabular-nums"
                    style={{ backgroundColor: 'rgba(17, 20, 19, 0.78)', color: '#FFFDF8' }}
                  >
                    #{String(entry.rank).padStart(2, '0')}
                  </span>
                </div>
                <div className="flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="font-serif-display text-sm font-semibold leading-snug line-clamp-2 group-hover:underline">
                      {book.title}
                    </h3>
                    <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      {formatAuthors(book.authors, 1)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1 pt-1">
                    <RatingPill book={book} />
                    <RankDeltaBadge entry={entry} compact />
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
