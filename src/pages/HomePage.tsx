import { useEffect, useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product, Review } from '@/types';
import { ProductCard } from '@/components/ProductCard';
import { useRouter } from '@/context/RouterContext';
import { useSiteContent, get } from '@/context/SiteContentContext';

const HERO_IMG = '/hero-tresszara.webp';
const HERO_IMG_2 = '/editorial-tresszara.webp';

export function HomePage() {
  const { navigate } = useRouter();
  const content = useSiteContent();
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const [newRes, bestRes, revRes] = await Promise.all([
        supabase.from('products').select('*').eq('is_new', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('products').select('*').eq('is_bestseller', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('reviews').select('*').limit(3),
      ]);
      if (!active) return;
      setNewArrivals(newRes.data ?? []);
      setBestSellers(bestRes.data ?? []);
      setReviews(revRes.data ?? []);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative h-[88vh] min-h-[560px] w-full overflow-hidden">
        <img
          src={HERO_IMG}
          alt="Tresszara collection"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-ink-900/25" />
        <div className="relative flex h-full flex-col items-center justify-center text-center text-cream-50">
          <p className="animate-fadeIn text-xs uppercase tracking-widest2 text-cream-100/90">
            {get(content, 'hero.eyebrow')}
          </p>
          <h1 className="animate-fadeUp mt-4 max-w-2xl font-serif text-5xl leading-tight sm:text-6xl lg:text-7xl">
            {get(content, 'hero.heading')}
          </h1>
          <p className="animate-fadeUp mt-6 max-w-md text-sm tracking-wide text-cream-100/85" style={{ animationDelay: '0.1s' }}>
            {get(content, 'hero.subtext')}
          </p>
          <button
            onClick={() => navigate({ name: 'shop' })}
            className="animate-fadeUp mt-9 inline-flex items-center gap-2 border border-cream-50 px-9 py-3.5 text-xs font-medium uppercase tracking-widest2 text-cream-50 transition-all duration-300 hover:bg-cream-50 hover:text-ink-900"
            style={{ animationDelay: '0.2s' }}
          >
            {get(content, 'hero.button')} <ArrowRight size={15} />
          </button>
        </div>
      </section>

      {/* Promise strip */}
      <section className="border-b border-cream-200 bg-cream-100">
        <div className="container-wide grid grid-cols-1 gap-6 py-6 text-center sm:grid-cols-3">
          {[
            [get(content, 'promise1.title'), get(content, 'promise1.sub')],
            [get(content, 'promise2.title'), get(content, 'promise2.sub')],
            [get(content, 'promise3.title'), get(content, 'promise3.sub')],
          ].map(([title, sub]) => (
            <div key={title}>
              <p className="text-xs uppercase tracking-widest2 text-ink-900">{title}</p>
              <p className="mt-1 text-sm text-ink-700/70">{sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="container-wide py-20">
        <div className="mb-10 text-center">
          <p className="section-eyebrow">{get(content, 'newArrivals.eyebrow')}</p>
          <h2 className="section-title mt-2">{get(content, 'newArrivals.title')}</h2>
          <p className="mt-3 text-sm text-ink-700/70">
            {get(content, 'newArrivals.sub')}
          </p>
        </div>

        {loading ? (
          <ProductSkeletonGrid />
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        <div className="mt-12 text-center">
          <button onClick={() => navigate({ name: 'shop', category: 'new-arrivals' })} className="btn-outline">
            View All <ArrowRight size={15} />
          </button>
        </div>
      </section>

      {/* Editorial banner */}
      <section className="relative my-8 h-[60vh] min-h-[420px] w-full overflow-hidden">
        <img
          src={HERO_IMG_2}
          alt="Editorial"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-ink-900/30" />
        <div className="relative flex h-full flex-col items-center justify-center text-center text-cream-50">
          <p className="text-xs uppercase tracking-widest2 text-cream-100/85">{get(content, 'editorial.eyebrow')}</p>
          <h2 className="mt-3 font-serif text-4xl sm:text-5xl">{get(content, 'editorial.heading')}</h2>
          <button
            onClick={() => navigate({ name: 'shop', category: 'stitched' })}
            className="mt-8 inline-flex items-center gap-2 bg-cream-50 px-8 py-3.5 text-xs font-medium uppercase tracking-widest2 text-ink-900 transition-all duration-300 hover:bg-cream-200"
          >
            {get(content, 'editorial.button')} <ArrowRight size={15} />
          </button>
        </div>
      </section>

      {/* Best Sellers */}
      <section className="container-wide py-20">
        <div className="mb-10 text-center">
          <p className="section-eyebrow">{get(content, 'bestSellers.eyebrow')}</p>
          <h2 className="section-title mt-2">{get(content, 'bestSellers.title')}</h2>
          <p className="mt-3 text-sm text-ink-700/70">{get(content, 'bestSellers.sub')}</p>
        </div>

        {loading ? (
          <ProductSkeletonGrid />
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        <div className="mt-12 text-center">
          <button onClick={() => navigate({ name: 'shop', category: 'best-sellers' })} className="btn-outline">
            View All <ArrowRight size={15} />
          </button>
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="bg-cream-100 py-20">
          <div className="container-wide">
            <div className="mb-10 text-center">
              <p className="section-eyebrow">{get(content, 'reviews.eyebrow')}</p>
              <h2 className="section-title mt-2">{get(content, 'reviews.title')}</h2>
            </div>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              {reviews.map((review) => (
                <figure
                  key={review.id}
                  className="flex flex-col items-center bg-cream-50 p-8 text-center shadow-sm"
                >
                  <div className="flex gap-1 text-clay-500">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Star key={i} size={16} fill="currentColor" />
                    ))}
                  </div>
                  <blockquote className="mt-4 font-serif text-lg italic leading-relaxed text-ink-800">
                    "{review.content}"
                  </blockquote>
                  <figcaption className="mt-5 text-xs uppercase tracking-widest2 text-clay-600">
                    {review.author}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function ProductSkeletonGrid() {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i}>
          <div className="aspect-[3/4] animate-pulse bg-cream-200" />
          <div className="mx-auto mt-4 h-4 w-24 animate-pulse bg-cream-200" />
          <div className="mx-auto mt-2 h-3 w-16 animate-pulse bg-cream-200" />
        </div>
      ))}
    </div>
  );
}
