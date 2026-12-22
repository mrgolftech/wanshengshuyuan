import { lazy, Suspense, useEffect, useState } from 'react';
import { AuthProvider } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { ENABLE_AUTH } from './config';
import { initPwa } from './pwa/usePwaInstall';
import { useHashRoute } from './router';
import { AboutPage } from './pages/AboutPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { CatalogPage } from './pages/CatalogPage';
import { HallOfFamePage } from './pages/HallOfFamePage';
import { HomePage } from './pages/HomePage';
import { MonthsPage } from './pages/MonthsPage';

const AuthPage = ENABLE_AUTH ? lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))) : null;
const AdminPage = ENABLE_AUTH ? lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))) : null;

function getInitialTheme(): 'light' | 'dark' {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'dark' || attr === 'light') return attr;
  try {
    const saved = localStorage.getItem('ws-gallery-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function App() {
  const route = useHashRoute();
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);

  useEffect(() => {
    initPwa();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#111413' : '#F5F2EA');
    }
    try {
      localStorage.setItem('ws-gallery-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <AuthProvider>
      <Layout route={route} theme={theme} onToggleTheme={toggleTheme}>
        {route.page === 'home' && <HomePage />}
        {route.page === 'months' && <MonthsPage ym={route.ym} />}
        {route.page === 'hall' && <HallOfFamePage />}
        {route.page === 'catalog' && <CatalogPage params={route.params} />}
        {route.page === 'book' && <BookDetailPage id={route.id} />}
        {route.page === 'about' && <AboutPage />}
        {ENABLE_AUTH && route.page === 'auth' && AuthPage && (
          <Suspense fallback={<div className="py-16 text-center text-sm">加载中...</div>}>
            <AuthPage />
          </Suspense>
        )}
        {ENABLE_AUTH && route.page === 'admin' && AdminPage && (
          <Suspense fallback={<div className="py-16 text-center text-sm">加载中...</div>}>
            <AdminPage />
          </Suspense>
        )}
      </Layout>
    </AuthProvider>
  );
}

export default App;
