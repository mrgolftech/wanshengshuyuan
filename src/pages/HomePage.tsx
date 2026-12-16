import { ArrowRight, Award, BookOpen, CalendarDays, Flame, Sparkles } from 'lucide-react';
import { books, formatAuthors, formatMonthCn, formatMonthDot, getBookById, getMonthIssue, stats } from '../data';
import { BookCover } from '../components/BookCover';
import { RankDeltaBadge } from '../components/RankDeltaBadge';
import { RatingPill } from '../components/RatingPill';

export function HomePage() {
  const latestIssue = getMonthIssue(stats.latestMonth);

  const evergreenTop6 = [...books]
    .sort((a, b) => b.frequency - a.frequency || a.bestRank - b.bestRank || (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 6);

  const highRatedGems = [...books]
    .filter((b) => b.rating !== null && b.rating >= 9.0)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0))
    .slice(0, 8);

  const heroCovers = evergreenTop6.slice(0, 6);

  const archiveStats = [
    { label: '收录期数', value: String(stats.totalMonths), unit: '期月榜' },
    { label: '去重书目', value: String(stats.totalBooks), unit: '种图书' },
    { label: '上榜记录', value: String(stats.totalEntries), unit: '条档案' },
    { label: '豆瓣均分', value: stats.avgRating.toFixed(2), unit: stats.ratedCount + '本有分' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-14 sm:space-y-20">
      {/* Hero Section */}
      <section className="surface-card rounded-2xl p-6 sm:p-10 lg:p-12 overflow-hidden relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium tracking-wider"
              style={{ backgroundColor: 'var(--brand-green-soft)', color: 'var(--brand-green)' }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                独立人文书店策展档案 · {formatMonthDot(stats.monthRange[0])} — {formatMonthDot(stats.monthRange[1])}
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
                万圣书园月榜画廊
              </h1>
              <p className="text-sm sm:text-base leading-relaxed max-w-xl" style={{ color: 'var(--text-secondary)' }}>
                以纸墨书脊与豆瓣口碑为线索，完整收藏 2023 年 10 月至 2026 年 11 月共 36 期万圣书园畅销月榜。穿越三年阅读风向，发现长青经典与高分遗珠。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={'#/months/' + stats.latestMonth}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 min-h-[44px] text-sm font-medium transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}
              >
                <CalendarDays className="h-4 w-4" />
                <span>浏览最新期（{formatMonthDot(stats.latestMonth)}）</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#/catalog"
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 min-h-[44px] text-sm font-medium border transition-colors"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <span>探索 {stats.totalBooks} 种全书目</span>
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {archiveStats.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl px-3.5 py-3 border"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
                >
                  <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {item.label}
                  </div>
                  <div className="font-serif-display text-2xl font-bold tabular-nums mt-0.5" style={{ color: 'var(--brand-green)' }}>
                    {item.value}
                  </div>
                  <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {item.unit}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {heroCovers.map((book, idx) => (
                <a
                  key={book.id}
                  href={'#/book/' + book.id}
                  className={'group block ' + (idx % 3 === 1 ? 'sm:translate-y-3' : '')}
                  title={'《' + book.title + '》· 上榜 ' + book.frequency + ' 次'}
                >
                  <BookCover book={book} priority={idx < 3} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Latest Issue Horizontal Rail */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--brand-green)' }}>
              Latest Issue
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold">
              最新一期速览 · {formatMonthCn(latestIssue.month)}
            </h2>
          </div>
          <a
            href={'#/months/' + latestIssue.month}
            className="inline-flex items-center gap-1 text-sm font-medium shrink-0 min-h-[40px] hover:underline"
            style={{ color: 'var(--brand-green)' }}
          >
            <span>查看完整 20 本</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        <div className="flex gap-4 sm:gap-5 overflow-x-auto pb-4 snap-x no-scrollbar">
          {latestIssue.entries.slice(0, 10).map((entry) => {
            const book = getBookById(entry.bookId);
            if (!book) return null;
            return (
              <a
                key={entry.bookId}
                href={'#/book/' + book.id}
                className="group snap-start shrink-0 w-36 sm:w-44 space-y-2.5"
              >
                <div className="relative">
                  <BookCover book={book} priority={entry.rank <= 4} />
                  <span
                    className="absolute top-2 left-2 z-10 rounded-md px-2 py-0.5 font-serif-display text-xs font-bold tabular-nums shadow-sm"
                    style={{
                      backgroundColor: entry.rank === 1 ? 'var(--accent-vermilion)' : entry.rank <= 3 ? 'var(--accent-gold)' : 'rgba(17, 20, 19, 0.78)',
                      color: '#FFFDF8',
                    }}
                  >
                    #{String(entry.rank).padStart(2, '0')}
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="font-serif-display text-sm font-semibold line-clamp-2 leading-snug group-hover:underline">
                    {book.title}
                  </div>
                  <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    {formatAuthors(book.authors, 1)}
                  </div>
                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    <RatingPill book={book} />
                    <RankDeltaBadge entry={entry} compact />
                  </div>
                </div>
              </a>
            );
          })}
          <a
            href={'#/months/' + latestIssue.month}
            className="snap-start shrink-0 w-36 sm:w-44 surface-card rounded-xl flex flex-col items-center justify-center gap-2 p-4 text-center transition-colors"
            style={{ color: 'var(--brand-green)' }}
          >
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full"
              style={{ backgroundColor: 'var(--brand-green-soft)' }}
            >
              <ArrowRight className="h-5 w-5" />
            </span>
            <span className="font-serif-display text-sm font-semibold">查看本期全部 20 本</span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              含全部 36 期历史切换
            </span>
          </a>
        </div>
      </section>

      {/* Evergreen Hall of Fame Top 6 */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--accent-gold)' }}>
              <Flame className="h-3.5 w-3.5" />
              <span>Evergreen Hall of Fame</span>
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold">
              殿堂长青榜 Top 6
            </h2>
          </div>
          <a
            href="#/hall-of-fame"
            className="inline-flex items-center gap-1 text-sm font-medium shrink-0 min-h-[40px] hover:underline"
            style={{ color: 'var(--brand-green)' }}
          >
            <span>完整殿堂与数据洞察</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {evergreenTop6.map((book, idx) => (
            <a
              key={book.id}
              href={'#/book/' + book.id}
              className="group surface-card rounded-2xl p-4 sm:p-5 flex gap-4 transition-colors"
            >
              <div className="w-24 sm:w-28 shrink-0">
                <BookCover book={book} />
              </div>
              <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-serif-display text-xl font-bold tabular-nums"
                      style={{ color: idx === 0 ? 'var(--accent-vermilion)' : 'var(--accent-gold)' }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                      style={{ backgroundColor: 'var(--brand-green-soft)', color: 'var(--brand-green)' }}
                    >
                      上榜 {book.frequency} 次
                    </span>
                  </div>
                  <h3 className="font-serif-display text-base font-bold leading-snug line-clamp-2 group-hover:underline">
                    {book.title}
                  </h3>
                  <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    {formatAuthors(book.authors)} · {book.publisher}
                  </div>
                  <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                    {book.synopsis}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <RatingPill book={book} />
                  <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    最高第 {book.bestRank} 名
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Douban 9.0+ High-Rated Gems */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--accent-gold)' }}>
              <Sparkles className="h-3.5 w-3.5" />
              <span>Critics Choice · 9.0+</span>
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold">
              豆瓣 9.0+ 高分遗珠
            </h2>
          </div>
          <a
            href="#/catalog"
            className="inline-flex items-center gap-1 text-sm font-medium shrink-0 min-h-[40px] hover:underline"
            style={{ color: 'var(--brand-green)' }}
          >
            <span>共 {stats.highRatedCount} 本 9.0+ 佳作</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          {highRatedGems.map((book) => (
            <a key={book.id} href={'#/book/' + book.id} className="group space-y-2.5">
              <BookCover book={book} />
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <RatingPill book={book} />
                  <span className="inline-flex items-center gap-0.5 text-[11px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    <Award className="h-3 w-3" />
                    {book.frequency}期
                  </span>
                </div>
                <h3 className="font-serif-display text-sm font-semibold leading-snug line-clamp-2 group-hover:underline">
                  {book.title}
                </h3>
                <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                  {formatAuthors(book.authors, 1)}
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
