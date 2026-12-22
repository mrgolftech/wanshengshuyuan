import { BookOpen, CalendarDays, Compass, Info, LogIn, MapPin, Moon, Search, Shield, Sun, Trophy, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { ENABLE_AUTH } from '../config';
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
  { id: 'home', label: '首页', shortLabel: '首页', href: '#/', icon: BookOpen },
  { id: 'months', label: '历期月榜', shortLabel: '月榜', href: `#/months/${stats.latestMonth}`, icon: CalendarDays },
  { id: 'hall', label: '殿堂与洞察', shortLabel: '殿堂', href: '#/hall-of-fame', icon: Trophy },
  { id: 'catalog', label: '全书目检索', shortLabel: '书目', href: '#/catalog', icon: Compass },
  { id: 'about', label: '关于万圣', shortLabel: '关于', href: '#/about', icon: Info },
];

export function Layout({ route, theme, onToggleTheme, children }: LayoutProps) {
  const { user } = useAuth();
  return (
    <div className="min-h-screen flex flex-col">
      <header
        className="sticky top-0 z-40 backdrop-blur-md border-b"
        style={{
          backgroundColor: theme === 'dark' ? 'rgba(17, 20, 19, 0.88)' : 'rgba(245, 242, 234, 0.88)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('#/')}
            className="flex items-center gap-2 sm:gap-2.5 text-left cursor-pointer group min-w-0 min-h-[40px]"
          >
            <span className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 rounded-lg overflow-hidden border" style={{ borderColor: 'var(--border-hairline)' }}>
              <AllSagesLogo className="h-8 w-8 sm:h-9 sm:w-9" variant="official" />
            </span>
            <span className="font-serif-display text-[15px] sm:text-lg font-bold tracking-normal sm:tracking-wide truncate">
              万圣书园月榜档案
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1" aria-label="主导航">
            {NAV_ITEMS.map((item) => {
              const active = route.page === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  className="px-2.5 lg:px-3.5 py-2 rounded-full text-[13px] lg:text-sm font-medium transition-colors whitespace-nowrap"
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
              className="hidden md:inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:h-10 sm:w-auto sm:px-3 rounded-full text-sm transition-colors cursor-pointer border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
              aria-label="检索全部书目"
            >
              <Search className="h-4 w-4" />
              <span className="hidden lg:inline">检索 {stats.totalBooks} 种书目</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center justify-center h-9 w-9 sm:h-10 sm:w-10 rounded-full transition-colors cursor-pointer border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
              aria-label={theme === 'dark' ? '切换至浅色阅读模式' : '切换至夜间阅读模式'}
              title={theme === 'dark' ? '切换至浅色阅读模式' : '切换至夜间阅读模式'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {ENABLE_AUTH && (
              <>
                {user?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => navigate('#/admin')}
                    className="inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:h-10 sm:w-auto sm:px-3 rounded-full text-sm transition-colors cursor-pointer border"
                    style={{
                      backgroundColor: route.page === 'admin' ? 'var(--brand-green-soft)' : 'var(--bg-surface)',
                      borderColor: route.page === 'admin' ? 'var(--brand-green)' : 'var(--border-hairline)',
                      color: route.page === 'admin' ? 'var(--brand-green)' : 'var(--text-primary)',
                    }}
                    aria-label="后台管理"
                    title="后台管理"
                  >
                    <Shield className="h-4 w-4" />
                    <span className="hidden xl:inline">后台</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('#/auth')}
                  className="inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:h-10 sm:w-auto sm:px-3 rounded-full text-sm transition-colors cursor-pointer border"
                  style={{
                    backgroundColor: route.page === 'auth' ? 'var(--brand-green-soft)' : 'var(--bg-surface)',
                    borderColor: route.page === 'auth' ? 'var(--brand-green)' : 'var(--border-hairline)',
                    color: route.page === 'auth' ? 'var(--brand-green)' : 'var(--text-primary)',
                  }}
                  aria-label={user ? `账号 ${user.username}` : '登录或注册'}
                  title={user ? `当前登录：${user.username}` : '登录 / 邀请码注册'}
                >
                  {user ? <User className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                  <span className="hidden lg:inline max-w-[84px] truncate">{user ? user.username : '登录'}</span>
                </button>
              </>
            )}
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
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 rounded-lg overflow-hidden border mt-0.5" style={{ borderColor: 'var(--border-hairline)' }}>
              <AllSagesLogo className="h-10 w-10" variant="official" />
            </span>
            <div className="space-y-1">
              <div className="font-serif-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                万圣书园月榜档案 · All Sages Monthly Archive
              </div>
              <p className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--brand-green)' }} />
                <span>书店现址：北京市海淀区成府路 28 号五道口购物中心 3–4 层</span>
              </p>
              <p className="tabular-nums">
                数据更新于 {formatDateCn(doubanSyncedDate)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a href="#/" className="hover:underline">首页</a>
            <a href={`#/months/${stats.latestMonth}`} className="hover:underline">历期月榜</a>
            <a href="#/hall-of-fame" className="hover:underline">殿堂榜单</a>
            <a href="#/catalog" className="hover:underline">全书目</a>
            <a href="#/about" className="hover:underline">关于万圣</a>
          </div>
        </div>
      </footer>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
        style={{
          backgroundColor: theme === 'dark' ? 'rgba(17, 20, 19, 0.94)' : 'rgba(255, 253, 248, 0.94)',
          borderColor: 'var(--border-hairline)',
        }}
        aria-label="移动端底部导航"
      >
        <div className="grid grid-cols-5 h-16 max-w-md mx-auto">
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
