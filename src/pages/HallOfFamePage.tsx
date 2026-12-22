import { useMemo, useState } from 'react';
import { Award, Building2, Flame, Star, Trophy } from 'lucide-react';
import { RankTrendSvg } from '../components/RankTrendSvg';
import { BookCover, RatingPill } from '../components/ui';
import { formatAuthors, stats, useCatalog } from '../data';
import { navigate } from '../router';
import type { BookSummary } from '../types';

type HallTab = 'frequency' | 'rating' | 'podium';
const TABS: { id: HallTab; label: string; icon: typeof Flame }[] = [
  { id: 'frequency', label: '长青霸榜', icon: Flame },
  { id: 'rating', label: '豆瓣口碑', icon: Star },
  { id: 'podium', label: '状元三甲', icon: Award },
];

const maxPub = Math.max(...stats.topPublishers.map((p) => p.count), 1);
const maxRating = Math.max(...stats.ratingDistribution.map((r) => r.count), 1);
const maxYear = Math.max(...stats.pubYearDistribution.map((y) => y.count), 1);
const recentBuckets = stats.pubYearDistribution.filter((b) => /^\d{4}$/.test(b.label)).slice(0, 3);
const recentCount = recentBuckets.reduce((s, b) => s + b.count, 0);
const recentRange = recentBuckets.length >= 2 ? `${recentBuckets.at(-1)!.label}–${recentBuckets[0].label}` : recentBuckets[0]?.label || '';
const classicBucket = stats.pubYearDistribution.find((b) => b.label.includes('及以前'));

export function HallOfFamePage() {
  const cat = useCatalog();
  const [tab, setTab] = useState<HallTab>('frequency');

  const ranked = useMemo(() => {
    if (!cat) return [];
    const list = cat.books;
    if (tab === 'frequency') return [...list].sort((a, b) => b.frequency - a.frequency || a.bestRank - b.bestRank || (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 20);
    if (tab === 'rating') return list.filter((b) => b.rating !== null).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0)).slice(0, 20);
    return list.filter((b) => b.top3Count > 0).sort((a, b) => b.rank1Count - a.rank1Count || b.top3Count - a.top3Count || b.frequency - a.frequency).slice(0, 20);
  }, [cat, tab]);

  if (!cat) return <div className="py-20 text-center text-sm text-muted">正在载入殿堂榜单...</div>;

  const metric = (b: BookSummary) =>
    tab === 'frequency' ? `上榜 ${b.frequency} 期 · 最长连榜 ${b.maxStreak} 期`
      : tab === 'rating' ? `豆瓣 ${b.rating?.toFixed(1) ?? '-'} · 上榜 ${b.frequency} 期`
      : `夺冠 ${b.rank1Count} 次 · 三甲 ${b.top3Count} 次`;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-10 sm:space-y-14">
      <section className="space-y-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase text-gold"><Trophy className="h-3.5 w-3.5" /><span>Hall of Fame &amp; Insights</span></div>
          <h1 className="font-serif-display text-2xl sm:text-4xl font-bold">殿堂高频榜与数据洞察</h1>
          <p className="text-sm text-muted">横跨 {stats.totalMonths} 期月榜、{stats.totalEntries} 条上榜记录的长期主义坐标。</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => setTab(id)} className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full text-sm font-medium border transition-colors cursor-pointer ${tab === id ? 'btn-brand border-brand' : 'bg-surface border-hairline text-ink'}`}>
              <Icon className="h-4 w-4" /><span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {ranked.slice(0, 3).map((book, idx) => (
          <div key={book.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <a href={`#/book/${book.id}`} className="group flex gap-4">
              <div className="w-24 sm:w-28 shrink-0"><BookCover book={book} priority /></div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-serif-display text-3xl font-bold leading-none tabular-nums ${idx === 0 ? 'text-vermilion' : 'text-gold'}`}>{String(idx + 1).padStart(2, '0')}</span>
                  <RatingPill book={book} />
                </div>
                <h2 className="font-serif-display text-base font-bold leading-snug line-clamp-2 group-hover:underline">{book.title}</h2>
                <div className="text-xs truncate text-muted">{formatAuthors(book.authors)}</div>
                <div className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums bg-brand-soft text-brand">{metric(book)}</div>
              </div>
            </a>
            <div className="pt-3 border-t border-hairline space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-muted"><span>{stats.totalMonths} 期名次走势（上高下低）</span><span className="tabular-nums">最高 #{book.bestRank}</span></div>
              <RankTrendSvg occurrences={book.occurrences} allMonths={cat.allMonths} height={82} />
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="font-serif-display text-xl sm:text-2xl font-bold">第 4–{ranked.length} 名</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {ranked.slice(3).map((book, idx) => (
            <a key={book.id} href={`#/book/${book.id}`} className="group surface-card card-cv rounded-xl p-3.5 flex items-center gap-3.5">
              <span className="w-7 text-center font-serif-display text-lg font-bold tabular-nums shrink-0 text-muted">{String(idx + 4).padStart(2, '0')}</span>
              <div className="w-11 shrink-0"><BookCover book={book} /></div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="font-serif-display text-sm font-semibold truncate group-hover:underline">{book.title}</div>
                <div className="text-xs truncate text-muted">{formatAuthors(book.authors, 1)} · {book.publisher}</div>
                <div className="text-[11px] tabular-nums text-brand">{metric(book)}</div>
              </div>
              <div className="shrink-0"><RatingPill book={book} /></div>
            </a>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <div className="space-y-1">
          <div className="text-xs font-medium tracking-widest uppercase text-brand">Archive Insights</div>
          <h2 className="font-serif-display text-2xl sm:text-3xl font-bold">数据洞察 · {stats.totalBooks} 种图书切片</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif-display text-base font-bold inline-flex items-center gap-1.5"><Building2 className="h-4 w-4 text-brand" /><span>常客出版社 Top 10</span></h3>
              <span className="text-[11px] text-muted">点击筛选书目</span>
            </div>
            <div className="space-y-2.5">
              {stats.topPublishers.map((pub) => (
                <button key={pub.name} type="button" onClick={() => navigate(`#/catalog?publisher=${encodeURIComponent(pub.name)}`)} className="w-full text-left group cursor-pointer space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="truncate group-hover:underline">{pub.name}</span>
                    <span className="tabular-nums font-semibold shrink-0 text-brand">{pub.count} 种</span>
                  </div>
                  <div className="h-2 w-full rounded-full overflow-hidden bg-subtle">
                    <div className="h-full rounded-full bg-brand transition-all duration-300 group-hover:opacity-85" style={{ width: `${Math.round((pub.count / maxPub) * 100)}%` }} />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-serif-display text-base font-bold">豆瓣评分区间分布</h3>
              <p className="text-xs tabular-nums text-muted">{stats.ratedCount} 本含有效评分，均分 {stats.avgRating.toFixed(2)}</p>
            </div>
            <svg viewBox="0 0 320 200" className="w-full h-auto block" role="img" aria-label="豆瓣评分区间分布直方图">
              {stats.ratingDistribution.map((b, i) => {
                const x = 18 + i * 50;
                const h = Math.max(8, Math.round((b.count / maxRating) * 132));
                const y = 162 - h;
                const hi = b.min >= 8.5;
                return (
                  <g key={b.label}>
                    <rect x={x} y={y} width={34} height={h} rx={6} fill={hi ? 'var(--accent-gold)' : 'var(--brand-green)'} opacity={hi ? 0.92 : 0.82} />
                    <text x={x + 17} y={y - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--text-primary)" className="tabular-nums">{b.count}</text>
                    <text x={x + 17} y={184} textAnchor="middle" fontSize="10" fill="var(--text-secondary)" className="tabular-nums">{b.label}</text>
                  </g>
                );
              })}
            </svg>
            <div className="text-xs text-muted">
              8.5 分以上高分书目占已评分图书的 {Math.round(((stats.ratingDistribution[0].count + stats.ratingDistribution[1].count) / stats.ratedCount) * 100)}%。
            </div>
          </div>

          <div className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-serif-display text-base font-bold">出版年份分布</h3>
              <p className="text-xs text-muted">新书敏锐度与经典长销书并行</p>
            </div>
            <div className="space-y-3">
              {stats.pubYearDistribution.map((b) => (
                <div key={b.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs"><span className="tabular-nums">{b.label}</span><span className="tabular-nums font-semibold">{b.count} 种</span></div>
                  <div className="h-2.5 w-full rounded-full overflow-hidden bg-subtle"><div className="h-full rounded-full bg-gold" style={{ width: `${Math.round((b.count / maxYear) * 100)}%` }} /></div>
                </div>
              ))}
            </div>
            <div className="text-xs tabular-nums text-muted">
              {recentRange} 年出版新书占比约 {stats.totalBooks ? Math.round((recentCount / stats.totalBooks) * 100) : 0}%{classicBucket ? `，同时保留 ${classicBucket.count} 种 ${classicBucket.label} 的经典常销书` : ''}。
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
