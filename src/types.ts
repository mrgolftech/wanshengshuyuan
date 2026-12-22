export interface BookOccurrence { month: string; rank: number }
export interface CrossCheckInfo { entryNote: string; summary: string; links: { label: string; url: string }[] }

export interface BookCard {
  id: string; title: string; authors: string[]; publisher?: string;
  rating: number | null; ratingCount: number | null; ratingStatus: string;
  frequency: number; bestRank?: number; brief?: string;
}

export interface BookSummary extends BookCard {
  listTitle?: string; translators: string[]; publisher: string; date: string; pubYear: number | null; isbn: string;
  bestRank: number; top3Count: number; rank1Count: number; firstMonth: string; lastMonth: string; maxStreak: number;
  aliases: string[]; hasCrossCheck: boolean; hasNotes: boolean; occurrences: BookOccurrence[]; _q: string;
}

export interface BookDetail {
  synopsis: string; pages: number | null; binding: string; series: string; doubanUrl: string;
  ratingStars: Record<string, number>; review: string[]; selectionNote: string;
  supplementUrl: string; supplementNote: string; crossCheck: CrossCheckInfo | null;
}

export interface MonthEntry {
  rank: number; bookId: string; prevRank: number | null;
  rankDelta: 'new' | 'up' | 'down' | 'same'; deltaValue: number;
  isFirstEver: boolean; isReentry: boolean; streak: number; totalAppearancesUpTo: number;
}

export interface MonthIssue {
  month: string; year: number; monthNum: number; prevMonth: string | null; nextMonth: string | null; entries: MonthEntry[];
}

export interface SiteStats {
  totalBooks: number; totalMonths: number; totalEntries: number; monthRange: [string, string]; latestMonth: string;
  ratedCount: number; avgRating: number; highRatedCount: number;
  years: { year: number; months: string[] }[];
  topPublishers: { name: string; count: number }[];
  ratingDistribution: { label: string; min: number; max: number; count: number }[];
  pubYearDistribution: { label: string; count: number }[];
  crossCheckIds: string[];
}
