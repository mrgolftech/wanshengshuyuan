export interface BookOccurrence {
  month: string;
  rank: number;
  transcribedTitle: string;
}

export interface CrossCheckLink {
  label: string;
  url: string;
}

export interface CrossCheckInfo {
  entryNote: string;
  summary: string;
  links: CrossCheckLink[];
}

export interface Book {
  id: string;
  title: string;
  listTitle: string;
  authors: string[];
  translators: string[];
  publisher: string;
  date: string;
  pubYear: number | null;
  isbn: string;
  pages: number | null;
  binding: string;
  series: string;
  synopsis: string;
  doubanUrl: string;
  rating: number | null;
  ratingCount: number | null;
  ratingStatus: string;
  ratingCheckedAt: string;
  ratingStars: Record<string, number>;
  coverThumb: string;
  coverFull: string;
  coverWidth: number;
  coverHeight: number;
  coverAspect: number;
  frequency: number;
  bestRank: number;
  top3Count: number;
  rank1Count: number;
  firstMonth: string;
  lastMonth: string;
  maxStreak: number;
  occurrences: BookOccurrence[];
  aliases: string[];
  matchStatus: string;
  review: string[];
  selectionNote: string;
  supplementUrl: string;
  supplementNote: string;
  crossCheck: CrossCheckInfo | null;
}

export interface MonthEntry {
  rank: number;
  bookId: string;
  transcribedTitle: string;
  prevRank: number | null;
  rankDelta: 'new' | 'up' | 'down' | 'same';
  deltaValue: number;
  isFirstEver: boolean;
  isReentry: boolean;
  streak: number;
  totalAppearancesUpTo: number;
}

export interface MonthIssue {
  month: string;
  year: number;
  monthNum: number;
  prevMonth: string | null;
  nextMonth: string | null;
  entries: MonthEntry[];
}

export interface SiteStats {
  totalBooks: number;
  totalMonths: number;
  totalEntries: number;
  monthRange: [string, string];
  latestMonth: string;
  ratedCount: number;
  avgRating: number;
  highRatedCount: number;
  years: { year: number; months: string[] }[];
  topPublishers: { name: string; count: number }[];
  ratingDistribution: { label: string; min: number; max: number; count: number }[];
  pubYearDistribution: { label: string; count: number }[];
  crossCheckIds: string[];
}
