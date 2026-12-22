import { ArrowRight, Award, BookOpen, CalendarDays, Clock, Flame, MapPin, Sparkles } from 'lucide-react';
import { AllSagesLogo, BookCover, RankDeltaBadge, RatingPill } from '../components/ui';
import { evergreenTop6, formatAuthors, formatMonthCn, formatMonthDot, highRatedGems, latestTop10, latestTotal, stats } from '../data';

const ARCHIVE_STATS = [
  { label: '收录期数', value: String(stats.totalMonths), unit: '期月榜' },
  { label: '去重书目', value: String(stats.totalBooks), unit: '种图书' },
  { label: '上榜记录', value: String(stats.totalEntries), unit: '条档案' },
  { label: '豆瓣均分', value: stats.avgRating.toFixed(2), unit: `${stats.ratedCount}本有分` },
];

const SectionHead = ({ kicker, kickerCls = 'text-brand', icon, title, href, linkText }: { kicker: string; kickerCls?: string; icon?: import('react').ReactNode; title: string; href: string; linkText: string }) => (
  <div className="flex items-end justify-between gap-4">
    <div className="space-y-1">
      <div className={`inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase ${kickerCls}`}>{icon}<span>{kicker}</span></div>
      <h2 className="font-serif-display text-2xl sm:text-3xl font-bold">{title}</h2>
    </div>
    <a href={href} className="inline-flex items-center gap-1 text-sm font-medium shrink-0 min-h-[40px] hover:underline text-brand">
      <span>{linkText}</span><ArrowRight className="h-4 w-4" />
    </a>
  </div>
);

export function HomePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-14 sm:space-y-20">
      <section className="surface-card rounded-2xl p-6 sm:p-10 lg:p-12 overflow-hidden relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium tracking-wider bg-brand-soft text-brand">
              <BookOpen className="h-3.5 w-3.5" />
              <span className="tabular-nums">始于 1993 · 北京独立人文书店月榜收录 · {formatMonthDot(stats.monthRange[0])} — {formatMonthDot(stats.monthRange[1])}</span>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3.5">
                <span className="inline-flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-xl overflow-hidden border border-hairline shadow-xs">
                  <AllSagesLogo className="h-full w-full" variant="official" />
                </span>
                <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">万圣书园月榜档案</h1>
              </div>
              <p className="text-sm sm:text-base leading-relaxed max-w-2xl text-muted">
                万圣书园创办于 1993 年，是北京最具代表性的独立人文社科书店，其月度畅销榜以学术性与思想深度著称。本站系统收录 {formatMonthCn(stats.monthRange[0])} 至 {formatMonthCn(stats.monthRange[1])} 共 {stats.totalMonths} 期月榜，并汇集豆瓣评分与历次上榜轨迹，方便按期浏览与检索选书。
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs pt-0.5 text-muted">
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-brand" /><span>北京市海淀区成府路 28 号五道口购物中心 3–4 层</span></span>
                <a href="#/about" className="inline-flex items-center gap-1 font-medium hover:underline text-brand"><span>了解万圣书园与本站</span><ArrowRight className="h-3.5 w-3.5" /></a>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a href={`#/months/${stats.latestMonth}`} className="btn-brand inline-flex items-center gap-2 rounded-full px-5 py-2.5 min-h-[44px] text-sm font-medium transition-opacity hover:opacity-90">
                <CalendarDays className="h-4 w-4" /><span>浏览最新期（{formatMonthDot(stats.latestMonth)}）</span><ArrowRight className="h-4 w-4" />
              </a>
              <a href="#/catalog" className="btn-ghost inline-flex items-center gap-2 rounded-full px-5 py-2.5 min-h-[44px] text-sm font-medium transition-colors">
                <span>探索 {stats.totalBooks} 种全书目</span>
              </a>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {ARCHIVE_STATS.map((it) => (
                <div key={it.label} className="rounded-xl px-3.5 py-3 border border-hairline bg-canvas">
                  <div className="text-[11px] text-muted">{it.label}</div>
                  <div className="font-serif-display text-2xl font-bold tabular-nums mt-0.5 text-brand">{it.value}</div>
                  <div className="text-[11px] tabular-nums text-muted">{it.unit}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-3 sm:gap-3.5 lg:gap-4">
              {evergreenTop6.map((book, i) => (
                <a key={book.id} href={`#/book/${book.id}`} className={`group block ${i % 3 === 1 ? 'lg:translate-y-3' : ''}`} title={`《${book.title}》· 上榜 ${book.frequency} 次`}>
                  <BookCover book={book} priority={i < 3} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <SectionHead kicker="Latest Issue" title={`最新一期速览 · ${formatMonthCn(stats.latestMonth)}`} href={`#/months/${stats.latestMonth}`} linkText={`查看完整 ${latestTotal} 本`} />
        <div className="flex gap-4 sm:gap-5 overflow-x-auto pb-4 snap-x no-scrollbar">
          {latestTop10.map(({ entry, book }) => (
            <a key={book.id} href={`#/book/${book.id}`} className="group snap-start shrink-0 w-36 sm:w-44 space-y-2.5">
              <div className="relative">
                <BookCover book={book} priority={entry.rank <= 4} />
                <span className={`absolute top-2 left-2 z-10 rounded-md px-2 py-0.5 font-serif-display text-xs font-bold tabular-nums shadow-sm text-[#FFFDF8] ${entry.rank === 1 ? 'bg-vermilion' : entry.rank <= 3 ? 'bg-gold' : 'bg-[#111413]/80'}`}>
                  #{String(entry.rank).padStart(2, '0')}
                </span>
              </div>
              <div className="space-y-1">
                <div className="font-serif-display text-sm font-semibold line-clamp-2 leading-snug group-hover:underline">{book.title}</div>
                <div className="text-xs truncate text-muted">{formatAuthors(book.authors, 1)}</div>
                <div className="flex items-center justify-between gap-1 pt-0.5"><RatingPill book={book} /><RankDeltaBadge entry={entry} compact /></div>
              </div>
            </a>
          ))}
          <a href={`#/months/${stats.latestMonth}`} className="snap-start shrink-0 w-36 sm:w-44 surface-card rounded-xl flex flex-col items-center justify-center gap-2 p-4 text-center text-brand">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft"><ArrowRight className="h-5 w-5" /></span>
            <span className="font-serif-display text-sm font-semibold">查看本期全部 {latestTotal} 本</span>
            <span className="text-xs text-muted">含全部 {stats.totalMonths} 期历史切换</span>
          </a>
        </div>
      </section>

      <section className="space-y-5">
        <SectionHead kicker="Evergreen Hall of Fame" kickerCls="text-gold" icon={<Flame className="h-3.5 w-3.5" />} title="殿堂长青榜 Top 6" href="#/hall-of-fame" linkText="完整殿堂与数据洞察" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {evergreenTop6.map((book, idx) => (
            <a key={book.id} href={`#/book/${book.id}`} className="group surface-card rounded-2xl p-4 sm:p-5 flex gap-4 transition-colors">
              <div className="w-24 sm:w-28 shrink-0"><BookCover book={book} /></div>
              <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-serif-display text-xl font-bold tabular-nums ${idx === 0 ? 'text-vermilion' : 'text-gold'}`}>{String(idx + 1).padStart(2, '0')}</span>
                    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums bg-brand-soft text-brand">上榜 {book.frequency} 次</span>
                  </div>
                  <h3 className="font-serif-display text-base font-bold leading-snug line-clamp-2 group-hover:underline">{book.title}</h3>
                  <div className="text-xs truncate text-muted">{formatAuthors(book.authors)} · {book.publisher}</div>
                  {book.brief && <p className="text-xs leading-relaxed line-clamp-2 text-muted">{book.brief}</p>}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <RatingPill book={book} /><span className="text-[11px] tabular-nums text-muted">最高第 {book.bestRank} 名</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <SectionHead kicker="Critics Choice · 9.0+" kickerCls="text-gold" icon={<Sparkles className="h-3.5 w-3.5" />} title="豆瓣 9.0+ 高分遗珠" href="#/catalog" linkText={`共 ${stats.highRatedCount} 本 9.0+ 佳作`} />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          {highRatedGems.map((book) => (
            <a key={book.id} href={`#/book/${book.id}`} className="group space-y-2.5">
              <BookCover book={book} />
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1"><RatingPill book={book} /><span className="inline-flex items-center gap-0.5 text-[11px] tabular-nums text-muted"><Award className="h-3 w-3" />{book.frequency}期</span></div>
                <h3 className="font-serif-display text-sm font-semibold leading-snug line-clamp-2 group-hover:underline">{book.title}</h3>
                <div className="text-xs truncate text-muted">{formatAuthors(book.authors, 1)}</div>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="surface-card rounded-2xl p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-8 flex flex-col sm:flex-row items-start gap-5">
            <div className="inline-flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-2xl overflow-hidden border border-hairline shadow-xs"><AllSagesLogo className="h-full w-full" variant="official" /></div>
            <div className="space-y-2.5">
              <div className="text-xs font-medium tracking-widest uppercase text-brand">All Sages Books · Est. 1993</div>
              <h2 className="font-serif-display text-xl sm:text-2xl font-bold">关于万圣书园与本档案</h2>
              <p className="text-sm leading-relaxed text-muted">
                万圣书园（All Sages Books）于 1993 年 10 月 31 日由刘苏里、甘琦在北京创办，三十余年来深耕人文社科学术选书，被视为中国独立书店的精神坐标。本站为非官方读者整理项目，专注归档历期万圣月度畅销书单，帮助爱书人按期追踪与检索值得细读的好书。
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs pt-1 text-muted">
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-brand" /><span>北京市海淀区成府路 28 号五道口购物中心 3–4 层</span></span>
                <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 shrink-0 text-brand" /><span>日常营业 10:00 – 22:00</span></span>
              </div>
            </div>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <a href="#/about" className="btn-ghost inline-flex items-center gap-2 rounded-full px-5 py-2.5 min-h-[44px] text-sm font-medium transition-colors hover:opacity-90">
              <span>阅读书店历史与建站说明</span><ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
