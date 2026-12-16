import { BookOpen, CalendarDays, Compass, Moon, Search, Sun, Trophy } from 'lucide-react';
import type { ReactNode } from 'react';
import { doubanSyncedDate, formatDateCn, stats } from '../data';
import { navigate, type Route } from '../router';
import { AllSagesLogo } from './AllSagesLogo';

interface LayoutProps {
  route: Route;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: Route['page']; label: string; shortLabel: string; href: string; icon: typeof Compass }[] = [
  { id: 'home', label: '展厅首页', shortLabel: '展厅', href: '#/', icon: BookOpen },
  { id: 'months', label: '月度画廊', shortLabel: '月榜', href: `#/months/${stats.latestMonth}`, icon: CalendarDays },
  { id: 'hall', label: '殿堂与洞察', shortLabel: '殿堂', href: '#/hall-of-fame', icon: Trophy },
  { id: 'catalog', label: '全书目探索', shortLabel: '书目', href: '#/catalog', icon: Compass },
];

export function Layout({ route, theme, onToggleTheme, children }: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <header
        className="sticky top-0 z-40 backdrop-blur-md border-b"
        style={{
          backgroundColor: theme === 'dark' ? 'rgba(17, 20, 19, 0.88)' : 'rgba(245, 242, 234, 0.88)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('#/')}
            className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0 min-h-[40px]"
          >
            <span
              className="flex h-9 w-9 items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
              style={{ color: 'var(--brand-green)' }}
            >
              <AllSagesLogo className="h-9 w-9" />
            </span>
            <span className="font-serif-display text-base sm:text-lg font-bold tracking-wide whitespace-nowrap">
              万圣书园月榜画廊
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-1" aria-label="主导航">
            {NAV_ITEMS.map((item) => {
              const active = route.page === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  className="px-3.5 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap"
                  style={{
                    backgroundColor: active ? 'var(--brand-green-soft)' : 'transparent',
                    color: active ? 'var(--brand-green)' : 'var(--text-secondary)',
                  }}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('#/catalog')}
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-full text-sm transition-colors cursor-pointer border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
              aria-label="检索全部书目"
            >
              <Search className="h-4 w-4" />
              <span className="hidden lg:inline">检索 210 种书目</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center justify-center h-10 w-10 rounded-full transition-colors cursor-pointer border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
              aria-label={theme === 'dark' ? '切换至宣纸昼览模式' : '切换至夜读展厅模式'}
              title={theme === 'dark' ? '切换至宣纸昼览模式' : '切换至夜读展厅模式'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24 md:pb-16">{children}</main>

      <footer
        className="border-t py-10 mb-16 md:mb-0"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
          <div className="space-y-1">
            <div className="font-serif-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              万圣书园月榜画廊 · All Sages Bookshelf Gallery
            </div>
            <p className="tabular-nums">
              数据更新于 {formatDateCn(doubanSyncedDate)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a href="#/" className="hover:underline">展厅首页</a>
            <a href={`#/months/${stats.latestMonth}`} className="hover:underline">最新月榜</a>
            <a href="#/hall-of-fame" className="hover:underline">殿堂榜单</a>
            <a href="#/catalog" className="hover:underline">全书目</a>
          </div>
        </div>
      </footer>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-md"
        style={{
          backgroundColor: theme === 'dark' ? 'rgba(17, 20, 19, 0.94)' : 'rgba(255, 253, 248, 0.94)',
          borderColor: 'var(--border-hairline)',
        }}
        aria-label="移动端底部导航"
      >
        <div className="grid grid-cols-4 h-16 max-w-md mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route.page === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className="flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium"
                style={{ color: active ? 'var(--brand-green)' : 'var(--text-secondary)' }}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
