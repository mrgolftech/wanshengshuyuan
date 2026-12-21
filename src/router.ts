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
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = cleaned.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart || '');

  if (segments.length === 0) {
    return { page: 'home' };
  }
  if (segments[0] === 'months') {
    return { page: 'months', ym: segments[1] };
  }
  if (segments[0] === 'hall-of-fame') {
    return { page: 'hall' };
  }
  if (segments[0] === 'catalog') {
    return { page: 'catalog', params };
  }
  if (segments[0] === 'book' && segments[1]) {
    return { page: 'book', id: segments[1] };
  }
  if (segments[0] === 'about') {
    return { page: 'about' };
  }
  if (ENABLE_AUTH && segments[0] === 'auth') {
    return { page: 'auth' };
  }
  if (ENABLE_AUTH && segments[0] === 'admin') {
    return { page: 'admin' };
  }
  return { page: 'home' };
}

export function navigate(to: string): void {
  const normalized = to.startsWith('#') ? to : `#${to}`;
  if (window.location.hash === normalized) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.location.hash = normalized;
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return route;
}
