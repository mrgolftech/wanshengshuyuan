import { lazy, Suspense, useEffect, useState } from 'react';
import { AuthProvider } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { ENABLE_AUTH } from './config';
import { loadCatalog } from './data';
import { HomePage } from './pages/HomePage';
import { initPwa } from './pwa/usePwaInstall';
import { useHashRoute } from './router';

const MonthsPage = lazy(() => import('./pages/MonthsPage').then((m) => ({ default: m.MonthsPage })));
const HallOfFamePage = lazy(() => import('./pages/HallOfFamePage').then((m) => ({ default: m.HallOfFamePage })));
const CatalogPage = lazy(() => import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage })));
const BookDetailPage = lazy(() => import('./pages/BookDetailPage').then((m) => ({ default: m.BookDetailPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const AuthPage = ENABLE_AUTH ? lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))) : null;
const AdminPage = ENABLE_AUTH ? lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))) : null;

function getInitialTheme(): 'light' | 'dark' {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'dark' || attr === 'light') return attr;
  try { const s = localStorage.getItem('ws-gallery-theme'); if (s === 'dark' || s === 'light') return s; } catch { /* ignore */ }
  return 'light';
}

export function App() {
  const route = useHashRoute();
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);

  useEffect(() => {
    initPwa();
    const t = window.setTimeout(() => void loadCatalog(), 1800);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#111413' : '#F5F2EA');
    try { localStorage.setItem('ws-gallery-theme', theme); } catch { /* ignore */ }
  }, [theme]);

  const fallback = <div className="py-16 text-center text-sm text-muted">加载中...</div>;

  return (
    <AuthProvider>
      <Layout route={route} theme={theme} onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
        {route.page === 'home' ? <HomePage /> : (
          <Suspense fallback={fallback}>
            {route.page === 'months' && <MonthsPage ym={route.ym} />}
            {route.page === 'hall' && <HallOfFamePage />}
            {route.page === 'catalog' && <CatalogPage params={route.params} />}
            {route.page === 'book' && <BookDetailPage id={route.id} />}
            {route.page === 'about' && <AboutPage />}
            {ENABLE_AUTH && route.page === 'auth' && AuthPage && <AuthPage />}
            {ENABLE_AUTH && route.page === 'admin' && AdminPage && <AdminPage />}
          </Suspense>
        )}
      </Layout>
    </AuthProvider>
  );
}

export default App;
