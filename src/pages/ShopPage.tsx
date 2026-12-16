import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Category, Product } from '@/types';
import { ProductCard } from '@/components/ProductCard';
import { useRouter } from '@/context/RouterContext';

const CATEGORY_LABELS: Record<string, string> = {
  'new-arrivals': 'New Arrivals',
  'best-sellers': 'Best Sellers',
  stitched: 'Stitched',
  unstitched: 'Unstitched',
  accessories: 'Accessories',
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
];

export function ShopPage({ category }: { category?: string }) {
  const { navigate } = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      let rows: Product[] = [];

      if (category === 'new-arrivals') {
        const { data } = await supabase.from('products').select('*').eq('is_new', true);
        rows = data ?? [];
      } else if (category === 'best-sellers') {
        const { data } = await supabase.from('products').select('*').eq('is_bestseller', true);
        rows = data ?? [];
      } else if (category) {
        const { data: cat } = await supabase
          .from('categories')
          .select('id')
          .eq('slug', category)
          .maybeSingle();
        if (cat) {
          const { data } = await supabase.from('products').select('*').eq('category_id', cat.id);
          rows = data ?? [];
        }
      } else {
        const { data } = await supabase.from('products').select('*');
        rows = data ?? [];
      }

      if (!active) return;
      setProducts(sortProducts(rows, sort));
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [category, sort]);

  useEffect(() => {
    supabase.from('categories').select('*').order('name').then(({ data }) => {
      setCategories(data ?? []);
    });
  }, []);

  const title = category ? CATEGORY_LABELS[category] ?? 'Shop' : 'All Products';

  return (
    <div className="container-wide py-12">
      <div className="mb-10 text-center">
        <p className="section-eyebrow">Collection</p>
        <h1 className="section-title mt-2">{title}</h1>
      </div>

      <div className="mb-8 flex flex-col items-center justify-between gap-4 border-b border-cream-200 pb-5 sm:flex-row">
        <nav className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-widest2">
          <button
            onClick={() => navigate({ name: 'shop' })}
            className={`transition-colors hover:text-ink-900 ${!category ? 'text-ink-900' : 'text-ink-700/60'}`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => navigate({ name: 'shop', category: c.slug })}
              className={`transition-colors hover:text-ink-900 ${category === c.slug ? 'text-ink-900' : 'text-ink-700/60'}`}
            >
              {c.name}
            </button>
          ))}
        </nav>

        <label className="flex items-center gap-2 text-xs uppercase tracking-widest2 text-ink-700">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="border border-cream-300 bg-cream-50 px-3 py-2 text-xs text-ink-800 focus:border-clay-500 focus:outline-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i}>
              <div className="aspect-[3/4] animate-pulse bg-cream-200" />
              <div className="mx-auto mt-4 h-4 w-24 animate-pulse bg-cream-200" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-serif text-2xl text-ink-800">No products found</p>
          <p className="mt-2 text-sm text-ink-700/60">Try another category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function sortProducts(list: Product[], sort: string): Product[] {
  const copy = [...list];
  switch (sort) {
    case 'price-low':
      return copy.sort((a, b) => a.price - b.price);
    case 'price-high':
      return copy.sort((a, b) => b.price - a.price);
    case 'rating':
      return copy.sort((a, b) => b.rating - a.rating);
    default:
      return copy.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
}
