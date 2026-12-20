import { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, List, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { books, formatAuthors, hasEditorialNotes, stats } from '../data';
import { navigate } from '../router';
import { BookCover } from '../components/BookCover';
import { RatingPill } from '../components/RatingPill';

interface CatalogPageProps {
  params: URLSearchParams;
}

type SortKey = 'frequency' | 'rating' | 'ratingCount' | 'pubYear' | 'id';
type ViewMode = 'grid' | 'list';

export function CatalogPage({ params }: CatalogPageProps) {
  const initialPub = params.get('publisher') || '';
  const [query, setQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState<string>('all');
  const [freqFilter, setFreqFilter] = useState<string>('all');
  const [publisherFilter, setPublisherFilter] = useState<string>(initialPub);
  const [noteFilter, setNoteFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('frequency');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  useEffect(() => {
    const pubParam = params.get('publisher') || '';
    setPublisherFilter(pubParam);
  }, [params]);

  const publishers = useMemo(() => {
    const counts = new Map<string, number>();
    books.forEach((b) => {
      if (b.publisher) counts.set(b.publisher, (counts.get(b.publisher) || 0) + 1);
    });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .map(([name, count]) => ({ name, count }));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = books.filter((b) => {
      if (q) {
        const haystack = [
          b.id,
          b.title,
          b.listTitle,
          ...b.authors,
          ...b.translators,
          b.publisher,
          b.isbn,
          ...b.aliases,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (ratingFilter === '9+' && (b.rating === null || b.rating < 9.0)) return false;
      if (ratingFilter === '8.5+' && (b.rating === null || b.rating < 8.5)) return false;
      if (ratingFilter === '8+' && (b.rating === null || b.rating < 8.0)) return false;
      if (ratingFilter === 'unrated' && b.rating !== null) return false;

      if (freqFilter === '10+' && b.frequency < 10) return false;
      if (freqFilter === '5+' && b.frequency < 5) return false;
      if (freqFilter === '2+' && b.frequency < 2) return false;
      if (freqFilter === '1' && b.frequency !== 1) return false;

      if (publisherFilter && b.publisher !== publisherFilter) return false;

      if (noteFilter === 'crossCheck' && !b.crossCheck) return false;
      if (noteFilter === 'editorial' && !hasEditorialNotes(b)) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'frequency') return b.frequency - a.frequency || a.bestRank - b.bestRank || a.id.localeCompare(b.id);
      if (sortBy === 'rating') return (b.rating ?? -1) - (a.rating ?? -1) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0);
      if (sortBy === 'ratingCount') return (b.ratingCount ?? -1) - (a.ratingCount ?? -1) || (b.rating ?? -1) - (a.rating ?? -1);
      if (sortBy === 'pubYear') return (b.pubYear ?? 0) - (a.pubYear ?? 0) || b.frequency - a.frequency;
      return a.id.localeCompare(b.id);
    });
  }, [query, ratingFilter, freqFilter, publisherFilter, noteFilter, sortBy]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    ratingFilter !== 'all' ||
    freqFilter !== 'all' ||
    Boolean(publisherFilter) ||
    noteFilter !== 'all';

  const resetAll = () => {
    setQuery('');
    setRatingFilter('all');
    setFreqFilter('all');
    setPublisherFilter('');
    setNoteFilter('all');
    if (params.get('publisher')) {
      navigate('#/catalog');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-6 sm:space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--brand-green)' }}>
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Complete Catalog Explorer</span>
        </div>
        <h1 className="font-serif-display text-2xl sm:text-4xl font-bold">全书目检索</h1>
      </div>

      {/* Search & Filter Panel */}
      <section className="surface-card rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-secondary)' }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索书名、作者、出版社或 ISBN..."
              className="w-full h-11 pl-10 pr-10 rounded-xl border text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
              aria-label="检索书目"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-full cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
                aria-label="清空搜索"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex rounded-xl p-1 border"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: viewMode === 'grid' ? 'var(--brand-green)' : 'transparent',
                  color: viewMode === 'grid' ? 'var(--brand-green-fg)' : 'var(--text-secondary)',
                }}
                aria-label="封面视图"
              >
                <LayoutGrid className="h-4 w-4" />
                <span>封面</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: viewMode === 'list' ? 'var(--brand-green)' : 'transparent',
                  color: viewMode === 'list' ? 'var(--brand-green-fg)' : 'var(--text-secondary)',
                }}
                aria-label="列表视图"
              >
                <List className="h-4 w-4" />
                <span>列表</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border text-xs sm:text-sm cursor-pointer"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            aria-label="按评分区间筛选"
          >
            <option value="all">评分：全部</option>
            <option value="9+">9.0 分以上</option>
            <option value="8.5+">8.5 分以上</option>
            <option value="8+">8.0 分以上</option>
            <option value="unrated">暂无评分 / 人数不足</option>
          </select>

          <select
            value={freqFilter}
            onChange={(e) => setFreqFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border text-xs sm:text-sm cursor-pointer"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            aria-label="按上榜次数筛选"
          >
            <option value="all">上榜：全部</option>
            <option value="10+">10 期及以上</option>
            <option value="5+">5 期及以上</option>
            <option value="2+">2 期及以上</option>
            <option value="1">仅上榜 1 期</option>
          </select>

          <select
            value={publisherFilter}
            onChange={(e) => setPublisherFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border text-xs sm:text-sm cursor-pointer"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            aria-label="按出版社筛选"
          >
            <option value="">出版社：全部</option>
            {publishers.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name} ({p.count})
              </option>
            ))}
          </select>

          <select
            value={noteFilter}
            onChange={(e) => setNoteFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border text-xs sm:text-sm cursor-pointer"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            aria-label="按特殊标注筛选"
          >
            <option value="all">标注：全部</option>
            <option value="crossCheck">同期复核书目 ({stats.crossCheckIds.length})</option>
            <option value="editorial">含编校注记</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="h-10 px-3 rounded-xl border text-xs sm:text-sm cursor-pointer col-span-2 sm:col-span-1"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            aria-label="排序方式"
          >
            <option value="frequency">排序：上榜次数</option>
            <option value="rating">排序：豆瓣评分</option>
            <option value="ratingCount">排序：评价人数</option>
            <option value="pubYear">排序：出版年份</option>
            <option value="id">排序：档案编号</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1" style={{ color: 'var(--text-secondary)' }}>
          <div className="tabular-nums">
            当前显示 <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> / {books.length} 种图书
            {publisherFilter ? ' · 出版社：' + publisherFilter : ''}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-full cursor-pointer hover:underline"
              style={{ color: 'var(--brand-green)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重置全部筛选</span>
            </button>
          )}
        </div>
      </section>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center space-y-3">
          <div className="font-serif-display text-lg font-semibold">未找到匹配的书目</div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            请尝试更换关键词或放宽筛选条件。
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-sm font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}
          >
            重置筛选
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
          {filtered.map((book) => (
            <a
              key={book.id}
              href={'#/book/' + book.id}
              className="group surface-card rounded-xl p-3 flex flex-col gap-3"
            >
              <div className="relative">
                <BookCover book={book} />
                <span
                  className="absolute top-2 right-2 z-10 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
                  style={{ backgroundColor: 'rgba(17, 20, 19, 0.76)', color: '#FFFDF8' }}
                >
                  {book.frequency}期
                </span>
              </div>
              <div className="flex-1 flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <h2 className="font-serif-display text-sm font-semibold leading-snug line-clamp-2 group-hover:underline">
                    {book.title}
                  </h2>
                  <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    {formatAuthors(book.authors, 1)}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                    {book.publisher}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-1 pt-1">
                  <RatingPill book={book} />
                  <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    #{book.id}
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((book) => (
            <a
              key={book.id}
              href={'#/book/' + book.id}
              className="group surface-card rounded-xl p-3.5 flex items-center gap-4"
            >
              <div className="w-12 shrink-0">
                <BookCover book={book} />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs tabular-nums shrink-0" style={{ color: 'var(--text-secondary)' }}>
                    #{book.id}
                  </span>
                  <h2 className="font-serif-display text-sm sm:text-base font-semibold truncate group-hover:underline">
                    {book.title}
                  </h2>
                </div>
                <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                  {formatAuthors(book.authors)} · {book.publisher}{book.date ? ' · ' + book.date : ''}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 sm:gap-3 shrink-0">
                <RatingPill book={book} />
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums"
                  style={{ backgroundColor: 'var(--brand-green-soft)', color: 'var(--brand-green)' }}
                >
                  上榜 {book.frequency} 期
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
