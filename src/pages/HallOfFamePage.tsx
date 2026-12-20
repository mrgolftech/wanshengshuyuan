import { useMemo, useState } from 'react';
import { Award, Building2, Flame, Star, Trophy } from 'lucide-react';
import { books, formatAuthors, stats } from '../data';
import { navigate } from '../router';
import { BookCover } from '../components/BookCover';
import { RatingPill } from '../components/RatingPill';
import { RankTrendSvg } from '../components/RankTrendSvg';

type HallTab = 'frequency' | 'rating' | 'podium';

export function HallOfFamePage() {
  const [tab, setTab] = useState<HallTab>('frequency');

  const rankedBooks = useMemo(() => {
    if (tab === 'frequency') {
      return [...books]
        .sort((a, b) => b.frequency - a.frequency || a.bestRank - b.bestRank || (b.rating ?? 0) - (a.rating ?? 0))
        .slice(0, 20);
    }
    if (tab === 'rating') {
      return [...books]
        .filter((b) => b.rating !== null)
        .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0))
        .slice(0, 20);
    }
    return [...books]
      .filter((b) => b.top3Count > 0)
      .sort((a, b) => b.rank1Count - a.rank1Count || b.top3Count - a.top3Count || b.frequency - a.frequency)
      .slice(0, 20);
  }, [tab]);

  const top3 = rankedBooks.slice(0, 3);
  const rest = rankedBooks.slice(3);

  const maxPubCount = Math.max(...stats.topPublishers.map((p) => p.count), 1);
  const maxRatingBucket = Math.max(...stats.ratingDistribution.map((r) => r.count), 1);
  const maxYearBucket = Math.max(...stats.pubYearDistribution.map((y) => y.count), 1);

  const recentYearBuckets = stats.pubYearDistribution.filter((b) => /^\d{4}$/.test(b.label)).slice(0, 3);
  const recentYearCount = recentYearBuckets.reduce((sum, b) => sum + b.count, 0);
  const recentYearRange =
    recentYearBuckets.length >= 2
      ? recentYearBuckets[recentYearBuckets.length - 1].label + '–' + recentYearBuckets[0].label
      : recentYearBuckets[0]?.label || '';
  const classicYearBucket = stats.pubYearDistribution.find((b) => b.label.includes('及以前'));

  const tabs: { id: HallTab; label: string; desc: string; icon: typeof Flame }[] = [
    { id: 'frequency', label: '长青霸榜', desc: '按 ' + stats.totalMonths + ' 期累计上榜次数排序', icon: Flame },
    { id: 'rating', label: '豆瓣口碑', desc: '按豆瓣评分与评价人数排序', icon: Star },
    { id: 'podium', label: '状元三甲', desc: '按第 1 名与前 3 名次数排序', icon: Award },
  ];

  const metricLabel = (book: (typeof books)[number]) => {
    if (tab === 'frequency') return '上榜 ' + book.frequency + ' 期 · 最长连榜 ' + book.maxStreak + ' 期';
    if (tab === 'rating') return '豆瓣 ' + (book.rating?.toFixed(1) ?? '-') + ' · 上榜 ' + book.frequency + ' 期';
    return '夺冠 ' + book.rank1Count + ' 次 · 三甲 ' + book.top3Count + ' 次';
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-10 sm:space-y-14">
      {/* Header & Tabs */}
      <section className="space-y-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--accent-gold)' }}>
            <Trophy className="h-3.5 w-3.5" />
            <span>Hall of Fame &amp; Insights</span>
          </div>
          <h1 className="font-serif-display text-2xl sm:text-4xl font-bold">殿堂高频榜与数据洞察</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            横跨 {stats.totalMonths} 期月榜、{stats.totalEntries} 条上榜记录的长期主义坐标。
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full text-sm font-medium border transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--brand-green)' : 'var(--bg-surface)',
                  borderColor: active ? 'var(--brand-green)' : 'var(--border-hairline)',
                  color: active ? 'var(--brand-green-fg)' : 'var(--text-primary)',
                }}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Top 3 with Embedded SVG Rank Trend */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {top3.map((book, idx) => (
          <div key={book.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <a href={'#/book/' + book.id} className="group flex gap-4">
              <div className="w-24 sm:w-28 shrink-0">
                <BookCover book={book} priority />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-serif-display text-3xl font-bold leading-none tabular-nums"
                    style={{ color: idx === 0 ? 'var(--accent-vermilion)' : 'var(--accent-gold)' }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <RatingPill book={book} />
                </div>
                <h2 className="font-serif-display text-base font-bold leading-snug line-clamp-2 group-hover:underline">
                  {book.title}
                </h2>
                <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                  {formatAuthors(book.authors)}
                </div>
                <div
                  className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums"
                  style={{ backgroundColor: 'var(--brand-green-soft)', color: 'var(--brand-green)' }}
                >
                  {metricLabel(book)}
                </div>
              </div>
            </a>

            <div className="pt-3 border-t space-y-1.5" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                <span>{stats.totalMonths} 期名次走势（上高下低）</span>
                <span className="tabular-nums">最高 #{book.bestRank}</span>
              </div>
              <RankTrendSvg occurrences={book.occurrences} height={82} />
            </div>
          </div>
        ))}
      </section>

      {/* Ranks 4-20 */}
      <section className="space-y-4">
        <h2 className="font-serif-display text-xl sm:text-2xl font-bold">第 4–{rankedBooks.length} 名</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {rest.map((book, idx) => (
            <a
              key={book.id}
              href={'#/book/' + book.id}
              className="group surface-card rounded-xl p-3.5 flex items-center gap-3.5"
            >
              <span
                className="w-7 text-center font-serif-display text-lg font-bold tabular-nums shrink-0"
                style={{ color: 'var(--text-secondary)' }}
              >
                {String(idx + 4).padStart(2, '0')}
              </span>
              <div className="w-11 shrink-0">
                <BookCover book={book} />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="font-serif-display text-sm font-semibold truncate group-hover:underline">
                  {book.title}
                </div>
                <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                  {formatAuthors(book.authors, 1)} · {book.publisher}
                </div>
                <div className="text-[11px] tabular-nums" style={{ color: 'var(--brand-green)' }}>
                  {metricLabel(book)}
                </div>
              </div>
              <div className="shrink-0">
                <RatingPill book={book} />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Lightweight Native SVG Insights */}
      <section className="space-y-5">
        <div className="space-y-1">
          <div className="text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--brand-green)' }}>
            Archive Insights
          </div>
          <h2 className="font-serif-display text-2xl sm:text-3xl font-bold">数据洞察 · {stats.totalBooks} 种图书切片</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Top 10 Publishers */}
          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif-display text-base font-bold inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4" style={{ color: 'var(--brand-green)' }} />
                <span>常客出版社 Top 10</span>
              </h3>
              <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>点击筛选书目</span>
            </div>
            <div className="space-y-2.5">
              {stats.topPublishers.map((pub) => {
                const pct = Math.round((pub.count / maxPubCount) * 100);
                return (
                  <button
                    key={pub.name}
                    type="button"
                    onClick={() => navigate('#/catalog?publisher=' + encodeURIComponent(pub.name))}
                    className="w-full text-left group cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="truncate group-hover:underline">{pub.name}</span>
                      <span className="tabular-nums font-semibold shrink-0" style={{ color: 'var(--brand-green)' }}>
                        {pub.count} 种
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                      <div
                        className="h-full rounded-full transition-all duration-300 group-hover:opacity-85"
                        style={{ width: pct + '%', backgroundColor: 'var(--brand-green)' }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rating Distribution SVG Histogram */}
          <div className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-serif-display text-base font-bold">豆瓣评分区间分布</h3>
              <p className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {stats.ratedCount} 本含有效评分，均分 {stats.avgRating.toFixed(2)}
              </p>
            </div>
            <svg viewBox="0 0 320 200" className="w-full h-auto block" role="img" aria-label="豆瓣评分区间分布直方图">
              {stats.ratingDistribution.map((bucket, idx) => {
                const barW = 34;
                const gap = 16;
                const x = 18 + idx * (barW + gap);
                const maxH = 132;
                const h = Math.max(8, Math.round((bucket.count / maxRatingBucket) * maxH));
                const y = 162 - h;
                const isHigh = bucket.min >= 8.5;
                return (
                  <g key={bucket.label}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx={6}
                      fill={isHigh ? 'var(--accent-gold)' : 'var(--brand-green)'}
                      opacity={isHigh ? 0.92 : 0.82}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="var(--text-primary)"
                      className="tabular-nums"
                    >
                      {bucket.count}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={184}
                      textAnchor="middle"
                      fontSize="10"
                      fill="var(--text-secondary)"
                      className="tabular-nums"
                    >
                      {bucket.label}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              8.5 分以上高分书目占已评分图书的 {Math.round(((stats.ratingDistribution[0].count + stats.ratingDistribution[1].count) / stats.ratedCount) * 100)}%。
            </div>
          </div>

          {/* Publication Year Distribution */}
          <div className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-serif-display text-base font-bold">出版年份分布</h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                新书敏锐度与经典长销书并行
              </p>
            </div>
            <div className="space-y-3">
              {stats.pubYearDistribution.map((bucket) => {
                const pct = Math.round((bucket.count / maxYearBucket) * 100);
                return (
                  <div key={bucket.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="tabular-nums">{bucket.label}</span>
                      <span className="tabular-nums font-semibold">{bucket.count} 种</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{ width: pct + '%', backgroundColor: 'var(--accent-gold)' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {recentYearRange} 年出版新书占比约 {stats.totalBooks ? Math.round((recentYearCount / stats.totalBooks) * 100) : 0}%{classicYearBucket ? '，同时保留 ' + classicYearBucket.count + ' 种 ' + classicYearBucket.label + ' 的经典常销书' : ''}。
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
