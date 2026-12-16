import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'shop'; category?: string }
  | { name: 'product'; slug: string }
  | { name: 'checkout' }
  | { name: 'order-confirmation'; orderNumber: string; confirmationToken: string }
  | { name: 'admin' }
  | { name: 'login' }
  | { name: 'reset-password' }
  | { name: 'account' };

type RouterValue = {
  route: Route;
  navigate: (route: Route) => void;
};

const RouterContext = createContext<RouterValue | null>(null);

function parseLocation(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const pathname = window.location.pathname.replace(/^\//, '');
  const isAuthCallback = hash.includes('access_token=') || hash.includes('type=recovery');
  const path = isAuthCallback ? pathname : hash || pathname;
  if (!path) return { name: 'home' };
  const [seg, param] = path.split('/');
  if (seg === 'shop') return { name: 'shop', category: param ? decodeURIComponent(param) : undefined };
  if (seg === 'product' && param) return { name: 'product', slug: decodeURIComponent(param) };
  if (seg === 'checkout') return { name: 'checkout' };
  if (seg === 'admin') return { name: 'admin' };
  const confirmationToken = path.split('/')[2];
  if (seg === 'order' && param && confirmationToken) {
    return {
      name: 'order-confirmation',
      orderNumber: decodeURIComponent(param),
      confirmationToken: decodeURIComponent(confirmationToken),
    };
  }
  if (seg === 'login') return { name: 'login' };
  if (seg === 'reset-password') return { name: 'reset-password' };
  if (seg === 'account') return { name: 'account' };
  return { name: 'home' };
}

function routeToPath(route: Route): string {
  switch (route.name) {
    case 'home': return '/';
    case 'shop': return route.category ? `/shop/${encodeURIComponent(route.category)}` : '/shop';
    case 'product': return `/product/${encodeURIComponent(route.slug)}`;
    case 'checkout': return '/checkout';
    case 'admin': return '/admin';
    case 'order-confirmation': return `/order/${encodeURIComponent(route.orderNumber)}/${encodeURIComponent(route.confirmationToken)}`;
    case 'login': return '/login';
    case 'reset-password': return '/reset-password';
    case 'account': return '/account';
  }
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(() => parseLocation());

  useEffect(() => {
    const onLocation = () => {
      setRoute(parseLocation());
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('popstate', onLocation);
    window.addEventListener('hashchange', onLocation);
    return () => {
      window.removeEventListener('popstate', onLocation);
      window.removeEventListener('hashchange', onLocation);
    };
  }, []);

  const navigate = (next: Route) => {
    const path = routeToPath(next);
    if (window.location.pathname === path && !window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', path);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return <RouterContext.Provider value={{ route, navigate }}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used within RouterProvider');
  return ctx;
}
