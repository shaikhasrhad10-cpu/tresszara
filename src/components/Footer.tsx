import { Instagram, Facebook, Mail } from 'lucide-react';
import { useRouter } from '@/context/RouterContext';
import { useSiteContent, get } from '@/context/SiteContentContext';

export function Footer() {
  const { navigate } = useRouter();
  const content = useSiteContent();

  return (
    <footer className="mt-20 bg-ink-800 text-cream-100">
      <div className="container-wide grid grid-cols-1 gap-12 py-16 md:grid-cols-4">
        <div className="md:col-span-1">
          <h3 className="font-serif text-3xl">Tresszara</h3>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream-100/70">
            {get(content, 'footer.about')}
          </p>
          <div className="mt-6 flex gap-4">
            <a href="#" className="text-cream-100/70 transition-colors hover:text-cream-50" aria-label="Instagram">
              <Instagram size={20} />
            </a>
            <a href="#" className="text-cream-100/70 transition-colors hover:text-cream-50" aria-label="Facebook">
              <Facebook size={20} />
            </a>
            <a href="#" className="text-cream-100/70 transition-colors hover:text-cream-50" aria-label="Email">
              <Mail size={20} />
            </a>
          </div>
        </div>

        <div>
          <h4 className="text-xs uppercase tracking-widest2 text-cream-100/50">Shop</h4>
          <ul className="mt-4 space-y-3 text-sm text-cream-100/80">
            <li><button onClick={() => navigate({ name: 'shop', category: 'new-arrivals' })} className="transition-colors hover:text-cream-50">New Arrivals</button></li>
            <li><button onClick={() => navigate({ name: 'shop', category: 'best-sellers' })} className="transition-colors hover:text-cream-50">Best Sellers</button></li>
            <li><button onClick={() => navigate({ name: 'shop', category: 'stitched' })} className="transition-colors hover:text-cream-50">Stitched</button></li>
            <li><button onClick={() => navigate({ name: 'shop', category: 'unstitched' })} className="transition-colors hover:text-cream-50">Unstitched</button></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs uppercase tracking-widest2 text-cream-100/50">Customer Care</h4>
          <ul className="mt-4 space-y-3 text-sm text-cream-100/80">
            <li><a href="#" className="transition-colors hover:text-cream-50">Shipping & Delivery</a></li>
            <li><a href="#" className="transition-colors hover:text-cream-50">Returns & Exchange</a></li>
            <li><a href="#" className="transition-colors hover:text-cream-50">Size Guide</a></li>
            <li><a href="#" className="transition-colors hover:text-cream-50">Contact Us</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs uppercase tracking-widest2 text-cream-100/50">Newsletter</h4>
          <p className="mt-4 text-sm text-cream-100/70">
            {get(content, 'footer.newsletter')}
          </p>
          <form
            className="mt-4 flex"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="email"
              placeholder="Email address"
              className="w-full border border-cream-100/20 bg-ink-900 px-4 py-3 text-sm text-cream-50 placeholder:text-cream-100/40 focus:border-clay-400 focus:outline-none"
            />
            <button
              type="submit"
              className="ml-2 bg-clay-500 px-4 text-xs uppercase tracking-widest2 text-cream-50 transition-colors hover:bg-clay-600"
            >
              Join
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-cream-100/10">
        <div className="container-wide flex flex-col items-center justify-between gap-3 py-6 text-xs text-cream-100/50 sm:flex-row">
          <p>© {new Date().getFullYear()} Tresszara. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="transition-colors hover:text-cream-50">Privacy Policy</a>
            <a href="#" className="transition-colors hover:text-cream-50">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
