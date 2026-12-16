import { useEffect } from 'react';
import type { Route } from '@/context/RouterContext';

const DEFAULT_DESCRIPTION = 'Quality fabrics, exquisite tailoring, and minimalistic designs. Everyday fashion for women.';

function upsertMeta(selector: string, attributes: Record<string, string>, content: string) {
  let node = document.head.querySelector<HTMLMetaElement>(selector);
  if (!node) {
    node = document.createElement('meta');
    document.head.appendChild(node);
  }
  Object.entries(attributes).forEach(([key, value]) => node?.setAttribute(key, value));
  node.setAttribute('content', content);
}

function upsertLink(rel: string, href: string) {
  let node = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!node) {
    node = document.createElement('link');
    node.rel = rel;
    document.head.appendChild(node);
  }
  node.href = href;
}

export function usePageMeta(route: Route) {
  useEffect(() => {
    const path = routeToPath(route);
    const meta = getMeta(route);
    const origin = window.location.origin;
    const canonical = `${origin}${path}`;

    document.title = meta.title;
    upsertMeta('meta[name="description"]', { name: 'description' }, meta.description);
    upsertMeta('meta[property="og:type"]', { property: 'og:type' }, 'website');
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, meta.title);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, meta.description);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonical);
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name' }, 'Tresszara');
    upsertMeta('meta[property="og:image"]', { property: 'og:image' }, `${origin}/zinnia-olive-embroidered-set.webp`);
    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card' }, 'summary_large_image');
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, meta.title);
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, meta.description);
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, `${origin}/zinnia-olive-embroidered-set.webp`);
    upsertLink('canonical', canonical);

    const robots = route.name === 'checkout' || route.name === 'admin' || route.name === 'login' || route.name === 'reset-password' || route.name === 'account'
      ? 'noindex, nofollow'
      : 'index, follow';
    upsertMeta('meta[name="robots"]', { name: 'robots' }, robots);
  }, [route]);
}

function routeToPath(route: Route): string {
  switch (route.name) {
    case 'home': return '/';
    case 'shop': return route.category ? `/shop/${encodeURIComponent(route.category)}` : '/shop';
    case 'product': return `/product/${encodeURIComponent(route.slug)}`;
    case 'checkout': return '/checkout';
    case 'order-confirmation': return `/order/${encodeURIComponent(route.orderNumber)}`;
    case 'admin': return '/admin';
    case 'login': return '/login';
    case 'reset-password': return '/reset-password';
    case 'account': return '/account';
  }
}

function getMeta(route: Route): { title: string; description: string } {
  switch (route.name) {
    case 'home':
      return { title: 'Tresszara — Everyday fashion for women', description: DEFAULT_DESCRIPTION };
    case 'shop':
      return { title: `${route.category ? formatLabel(route.category) : 'Shop'} — Tresszara`, description: 'Discover considered stitched and unstitched sets designed for everyday ease.' };
    case 'product':
      return { title: `${formatLabel(route.slug)} — Tresszara`, description: 'Explore fabric, fit, color and availability for this Tresszara collection piece.' };
    case 'checkout':
      return { title: 'Checkout — Tresszara', description: 'Complete your Tresszara order with secure shipping and payment details.' };
    case 'order-confirmation':
      return { title: 'Order confirmed — Tresszara', description: 'Your Tresszara order has been received.' };
    case 'admin':
      return { title: 'Store admin — Tresszara', description: 'Manage Tresszara products, content and orders.' };
    case 'login':
      return { title: 'Sign in — Tresszara', description: 'Sign in or create a Tresszara store account.' };
    case 'reset-password':
      return { title: 'Reset password — Tresszara', description: 'Set a new password for your Tresszara account.' };
    case 'account':
      return { title: 'Your account — Tresszara', description: 'View your Tresszara account and sign out securely.' };
  }
}

function formatLabel(value: string): string {
  return value.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}
