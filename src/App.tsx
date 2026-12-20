import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { useHashRoute } from './router';
import { AboutPage } from './pages/AboutPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { CatalogPage } from './pages/CatalogPage';
import { HallOfFamePage } from './pages/HallOfFamePage';
import { HomePage } from './pages/HomePage';
import { MonthsPage } from './pages/MonthsPage';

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
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('ws-gallery-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <Layout route={route} theme={theme} onToggleTheme={toggleTheme}>
      {route.page === 'home' && <HomePage />}
      {route.page === 'months' && <MonthsPage ym={route.ym} />}
      {route.page === 'hall' && <HallOfFamePage />}
      {route.page === 'catalog' && <CatalogPage params={route.params} />}
      {route.page === 'book' && <BookDetailPage id={route.id} />}
      {route.page === 'about' && <AboutPage />}
    </Layout>
  );
}

export default App;
