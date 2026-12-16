import { useEffect, useState } from 'react';
import { ShoppingBag, Menu, X, Search, UserRound } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useRouter } from '@/context/RouterContext';
import { useSiteContent, get } from '@/context/SiteContentContext';
import { useAuth } from '@/context/AuthContext';
import { trackStoreEvent } from '@/lib/analytics';

const NAV_LINKS = [
  { label: 'New Arrivals', category: 'new-arrivals' },
  { label: 'Best Sellers', category: 'best-sellers' },
  { label: 'Stitched', category: 'stitched' },
  { label: 'Unstitched', category: 'unstitched' },
];

export function Header() {
  const { count, openCart } = useCart();
  const { session } = useAuth();
  const { navigate } = useRouter();
  const content = useSiteContent();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const goHome = () => navigate({ name: 'home' });
  const goShop = (category?: string) => {
    navigate({ name: 'shop', category });
    setMobileOpen(false);
  };
  const goAccount = () => navigate({ name: session ? 'account' : 'login' });

  return (
    <>
      <div className="bg-ink-800 py-2 text-center text-[11px] uppercase tracking-widest2 text-cream-100/90">{get(content, 'announcement')}</div>
      <header className={`sticky top-0 z-30 transition-all duration-300 ${scrolled ? 'bg-cream-50/95 shadow-sm backdrop-blur' : 'bg-cream-50'}`}>
        <div className="container-wide flex items-center gap-8 py-4">
          <button onClick={goHome} className="shrink-0" aria-label="Tresszara home"><span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-clay-700/30 bg-clay-900 shadow-sm"><img src="/image.png" alt="Tresszara" className="h-full w-full object-fill" /></span></button>
          <button className="text-ink-800 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <nav className="hidden flex-1 items-center gap-7 lg:flex">{NAV_LINKS.slice(0, 2).map((link) => <button key={link.category} onClick={() => goShop(link.category)} className="text-xs uppercase tracking-widest2 text-ink-700 transition-colors hover:text-ink-900">{link.label}</button>)}</nav>
          <div className="hidden flex-1 items-center justify-end gap-6 lg:flex">
            {NAV_LINKS.slice(2).map((link) => <button key={link.category} onClick={() => goShop(link.category)} className="text-xs uppercase tracking-widest2 text-ink-700 transition-colors hover:text-ink-900">{link.label}</button>)}
            <button onClick={() => goShop()} className="text-ink-700 transition-colors hover:text-ink-900" aria-label="Search"><Search size={18} /></button>
            <button onClick={goAccount} className="text-ink-700 transition-colors hover:text-ink-900" aria-label={session ? 'Open account' : 'Sign in'}><UserRound size={18} /></button>
          </div>
          <div className="flex flex-1 justify-end gap-4 lg:flex-none"><button onClick={goAccount} className="text-ink-800 lg:hidden" aria-label={session ? 'Open account' : 'Sign in'}><UserRound size={21} /></button><button onClick={() => { trackStoreEvent('cart_opened', { item_count: count }); openCart(); }} className="relative text-ink-800 transition-colors hover:text-ink-900" aria-label="Open cart"><ShoppingBag size={22} />{count > 0 && <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-clay-600 text-[10px] font-medium text-cream-50">{count}</span>}</button></div>
        </div>
      </header>
      {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-ink-900/40" onClick={() => setMobileOpen(false)} /><div className="absolute left-0 top-0 h-full w-72 max-w-[80%] animate-slideIn bg-cream-50 p-6 shadow-xl"><div className="flex items-center justify-between"><span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-clay-700/30 bg-clay-900 shadow-sm"><img src="/image.png" alt="Tresszara" className="h-full w-full object-fill" /></span><button onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={22} className="text-ink-800" /></button></div><nav className="mt-8 flex flex-col gap-5"><button onClick={goHome} className="text-left text-sm uppercase tracking-widest2 text-ink-700">Home</button>{NAV_LINKS.map((link) => <button key={link.category} onClick={() => goShop(link.category)} className="text-left text-sm uppercase tracking-widest2 text-ink-700">{link.label}</button>)}<button onClick={() => goShop()} className="text-left text-sm uppercase tracking-widest2 text-ink-700">Shop All</button><button onClick={() => { goAccount(); setMobileOpen(false); }} className="text-left text-sm uppercase tracking-widest2 text-ink-700">{session ? 'My Account' : 'Sign In'}</button></nav></div></div>}
    </>
  );
}
