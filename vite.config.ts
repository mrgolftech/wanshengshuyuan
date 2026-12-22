import { readFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const VIRTUAL_IDS = new Set(['virtual:home-data', 'virtual:catalog-data', 'virtual:book-details']);

function wanshengDataPlugin(): Plugin {
  const readJson = (name: string) => JSON.parse(readFileSync(path.resolve(__dirname, 'src/data', name), 'utf-8'));

  return {
    name: 'wansheng-data',
    resolveId(id) {
      return VIRTUAL_IDS.has(id) ? `\0${id}` : null;
    },
    load(id) {
      if (!id.startsWith('\0virtual:')) return null;
      const books = readJson('books.json') as Record<string, any>[];
      const stats = readJson('stats.json') as Record<string, any>;
      const allMonths = [...new Set(books.flatMap((b) => b.occurrences.map((o: any) => o.month)))].sort();
      const mIdx = new Map(allMonths.map((m, i) => [m, i]));

      if (id === '\0virtual:book-details') {
        const details: Record<string, any> = {};
        for (const b of books) {
          details[b.id] = {
            synopsis: b.synopsis || '',
            pages: b.pages,
            binding: b.binding || '',
            series: b.series || '',
            doubanUrl: b.doubanUrl || '',
            ratingStars: b.ratingStars || {},
            review: b.review || [],
            selectionNote: b.selectionNote || '',
            supplementUrl: b.supplementUrl || '',
            supplementNote: b.supplementNote || '',
            crossCheck: b.crossCheck || null,
          };
        }
        return `export default ${JSON.stringify(details)};`;
      }

      const compactBook = (b: Record<string, any>, includeBrief = false) => ({
        id: b.id, title: b.title, ...(b.listTitle && b.listTitle !== b.title ? { listTitle: b.listTitle } : {}),
        authors: b.authors, translators: b.translators, publisher: b.publisher, date: b.date,
        pubYear: b.pubYear, isbn: b.isbn, rating: b.rating, ratingCount: b.ratingCount,
        ratingStatus: b.ratingStatus, frequency: b.frequency, bestRank: b.bestRank,
        top3Count: b.top3Count, rank1Count: b.rank1Count, firstMonth: b.firstMonth,
        lastMonth: b.lastMonth, maxStreak: b.maxStreak, aliases: b.aliases,
        hasCrossCheck: Boolean(b.crossCheck),
        hasNotes: Boolean(b.selectionNote || b.supplementNote || b.crossCheck || b.review?.length),
        ...(includeBrief && b.synopsis ? { brief: b.synopsis.slice(0, 120) } : {}),
        occ: b.occurrences.map((o: any) => [mIdx.get(o.month), o.rank]),
      });

      if (id === '\0virtual:catalog-data') {
        const list = books.map((b) => compactBook(b, b.top3Count > 0));
        return `export const allMonths=${JSON.stringify(allMonths)};export const rawBooks=${JSON.stringify(list)};`;
      }

      // virtual:home-data (tiny payload for initial landing paint)
      const dates = books.map((b) => (b.ratingCheckedAt || '').slice(0, 10)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
      const doubanSyncedDate = dates.at(-1) || stats.latestMonth;
      const latestIdx = allMonths.indexOf(stats.latestMonth);
      const prevMap = new Map<string, { rank: number; streak: number; count: number; lastIdx: number }>();
      let latestEntries: any[] = [];
      allMonths.forEach((m, idx) => {
        const list = books
          .flatMap((b) => b.occurrences.filter((o: any) => o.month === m).map((o: any) => ({ rank: o.rank, bookId: b.id })))
          .sort((a, b) => a.rank - b.rank);
        const built = list.map((e) => {
          const p = prevMap.get(e.bookId);
          const inPrev = p && p.lastIdx === idx - 1;
          const prevRank = inPrev ? p.rank : null;
          const rankDelta = !inPrev ? 'new' : e.rank < prevRank! ? 'up' : e.rank > prevRank! ? 'down' : 'same';
          const streak = inPrev ? p.streak + 1 : 1;
          const totalAppearancesUpTo = (p?.count || 0) + 1;
          prevMap.set(e.bookId, { rank: e.rank, streak, count: totalAppearancesUpTo, lastIdx: idx });
          return { rank: e.rank, bookId: e.bookId, prevRank, rankDelta, deltaValue: inPrev ? Math.abs(prevRank! - e.rank) : 0, isFirstEver: !p, isReentry: Boolean(p && !inPrev), streak, totalAppearancesUpTo };
        });
        if (idx === latestIdx) latestEntries = built;
      });
      const card = (b: Record<string, any>, brief = false) => ({
        id: b.id, title: b.title, authors: b.authors, publisher: b.publisher,
        rating: b.rating, ratingStatus: b.ratingStatus, ratingCount: b.ratingCount,
        frequency: b.frequency, bestRank: b.bestRank, ...(brief ? { brief: (b.synopsis || '').slice(0, 110) } : {}),
      });
      const byId = new Map(books.map((b) => [b.id, b]));
      const latestTop10 = latestEntries.slice(0, 10).map((e) => ({ entry: e, book: card(byId.get(e.bookId)!) }));
      const evergreenTop6 = [...books].sort((a, b) => b.frequency - a.frequency || a.bestRank - b.bestRank || (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 6).map((b) => card(b, true));
      const highRatedGems = books.filter((b) => b.rating !== null && b.rating >= 9).sort((a, b) => b.rating - a.rating || (b.ratingCount ?? 0) - (a.ratingCount ?? 0)).slice(0, 8).map((b) => card(b));
      return `export const stats=${JSON.stringify(stats)};export const doubanSyncedDate=${JSON.stringify(doubanSyncedDate)};export const latestTotal=${latestEntries.length};export const latestTop10=${JSON.stringify(latestTop10)};export const evergreenTop6=${JSON.stringify(evergreenTop6)};export const highRatedGems=${JSON.stringify(highRatedGems)};`;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [tailwindcss(), wanshengDataPlugin()],
  resolve: {
    alias: {
      react: 'preact/compat',
      'react-dom/test-utils': 'preact/test-utils',
      'react-dom': 'preact/compat',
      'react/jsx-runtime': 'preact/jsx-runtime',
    },
  },
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  server: { proxy: { '/api': { target: 'http://127.0.0.1:3001', changeOrigin: true } } },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/preact')) return 'vendor';
          if (id.includes('virtual:catalog-data')) return 'data-catalog';
          if (id.includes('virtual:book-details')) return 'data-details';
        },
      },
    },
  },
});
