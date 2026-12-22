import { useEffect, useState } from 'react';
import { ENABLE_AUTH } from './config';

export type Route =
  | { page: 'home' }
  | { page: 'months'; ym?: string }
  | { page: 'hall' }
  | { page: 'catalog'; params: URLSearchParams }
  | { page: 'book'; id: string }
  | { page: 'about' }
  | { page: 'auth' }
  | { page: 'admin' };

export function parseHash(hash: string): Route {
  const [pathPart, queryPart] = (hash.replace(/^#/, '') || '/').split('?');
  const [seg, arg] = pathPart.split('/').filter(Boolean);
  if (seg === 'months') return { page: 'months', ym: arg };
  if (seg === 'hall-of-fame') return { page: 'hall' };
  if (seg === 'catalog') return { page: 'catalog', params: new URLSearchParams(queryPart || '') };
  if (seg === 'book' && arg) return { page: 'book', id: arg };
  if (seg === 'about') return { page: 'about' };
  if (ENABLE_AUTH && (seg === 'auth' || seg === 'admin')) return { page: seg };
  return { page: 'home' };
}

export function navigate(to: string): void {
  const normalized = to.startsWith('#') ? to : `#${to}`;
  if (window.location.hash === normalized) window.scrollTo({ top: 0, behavior: 'smooth' });
  else window.location.hash = normalized;
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
