/// <reference types="vite/client" />
declare module 'virtual:home-data' {
  export const stats: import('./types').SiteStats;
  export const doubanSyncedDate: string;
  export const latestTotal: number;
  export const latestTop10: { entry: import('./types').MonthEntry; book: import('./types').BookCard }[];
  export const evergreenTop6: import('./types').BookCard[];
  export const highRatedGems: import('./types').BookCard[];
}
declare module 'virtual:catalog-data' {
  export type RawCatalogBook = Omit<import('./types').BookSummary, 'occurrences' | '_q'> & { occ: [number, number][] };
  export const allMonths: string[];
  export const rawBooks: RawCatalogBook[];
}
declare module 'virtual:book-details' {
  const details: Record<string, import('./types').BookDetail>;
  export default details;
}
