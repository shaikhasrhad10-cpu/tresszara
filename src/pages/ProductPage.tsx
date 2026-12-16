import { useEffect, useState } from 'react';
import { ArrowLeft, ShoppingBag, Star, Minus, Plus, Check, Truck, RefreshCw, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product, Review } from '@/types';
import { formatINR, formatINRShort } from '@/lib/format';
import { getProductImage } from '@/lib/productImage';
import { useCart } from '@/context/CartContext';
import { useRouter } from '@/context/RouterContext';
import { ProductCard } from '@/components/ProductCard';

export function ProductPage({ slug }: { slug: string }) {
  const { navigate } = useRouter();
  const { addItem, openCart } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setActiveImg(0);
      setAdded(false);
      const { data } = await supabase.from('products').select('*').eq('slug', slug).maybeSingle();
      if (!active) return;
      setProduct(data);
      if (data) {
        setSize(data.sizes?.[0] ?? 'Free Size');
        setColor(data.colors?.[0] ?? 'Default');
        const [revRes, relRes] = await Promise.all([
          supabase.from('reviews').select('*').eq('product_id', data.id).limit(5),
          supabase
            .from('products')
            .select('*')
            .neq('id', data.id)
            .eq('is_bestseller', data.is_bestseller)
            .limit(4),
        ]);
        if (!active) return;
        setReviews(revRes.data ?? []);
        setRelated(relRes.data ?? []);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="container-wide py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          <div className="aspect-[3/4] animate-pulse bg-cream-200" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse bg-cream-200" />
            <div className="h-6 w-1/3 animate-pulse bg-cream-200" />
            <div className="h-24 w-full animate-pulse bg-cream-200" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-narrow py-24 text-center">
        <h1 className="font-serif text-3xl text-ink-900">Product not found</h1>
        <button onClick={() => navigate({ name: 'shop' })} className="btn-outline mt-6">
          Back to Shop
        </button>
      </div>
    );
  }

  const gallery = product.gallery?.length
    ? product.gallery
    : [getProductImage(product)].filter(Boolean) as string[];
  const hasSale = product.compare_at_price && product.compare_at_price > product.price;

  const handleAdd = () => {
    addItem(product, size, color, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const buyNow = () => {
    addItem(product, size, color, quantity);
    navigate({ name: 'checkout' });
  };

  return (
    <div className="container-wide py-10">
      <button
        onClick={() => navigate({ name: 'shop' })}
        className="mb-8 inline-flex items-center gap-2 text-xs uppercase tracking-widest2 text-ink-700 transition-colors hover:text-ink-900"
      >
        <ArrowLeft size={15} /> Back to Shop
      </button>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
        {/* Gallery */}
        <div>
          <div className="aspect-[3/4] overflow-hidden bg-cream-100">
            {gallery[activeImg] && (
              <img
                src={gallery[activeImg]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            )}
          </div>
          {gallery.length > 1 && (
            <div className="mt-4 flex gap-3">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(i)}
                  className={`h-24 w-18 flex-shrink-0 overflow-hidden border-2 transition-colors ${
                    activeImg === i ? 'border-ink-800' : 'border-transparent hover:border-cream-300'
                  }`}
                >
                  <img src={img} alt={`${product.name} view ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:py-4">
          <p className="text-xs uppercase tracking-widest2 text-clay-600">
            {product.is_bestseller ? 'Best Seller · Stitched 3 pc' : product.is_new ? 'New Arrival' : 'Set'}
          </p>
          <h1 className="mt-2 font-serif text-4xl text-ink-900">{product.name}</h1>

          <div className="mt-3 flex items-center gap-3">
            <div className="flex gap-0.5 text-clay-500">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={15} fill={i < Math.round(product.rating) ? 'currentColor' : 'none'} />
              ))}
            </div>
            <span className="text-xs text-ink-700/60">{product.rating.toFixed(1)} · {reviews.length} reviews</span>
          </div>

          <div className="mt-5 flex items-center gap-3">
            {hasSale && (
              <span className="text-lg text-ink-700/50 line-through">
                {formatINRShort(product.compare_at_price!)}
              </span>
            )}
            <span className="font-serif text-2xl text-ink-900">{formatINR(product.price)}</span>
            {hasSale && (
              <span className="bg-clay-600 px-2 py-1 text-[10px] uppercase tracking-widest2 text-cream-50">
                Save {formatINRShort(product.compare_at_price! - product.price)}
              </span>
            )}
          </div>

          <p className="mt-6 text-sm leading-relaxed text-ink-700/80">{product.description}</p>

          {!product.in_stock && (
            <p className="mt-4 bg-cream-200 px-4 py-3 text-sm uppercase tracking-widest2 text-ink-700">
              Sold Out
            </p>
          )}

          {/* Size */}
          {product.sizes && product.sizes.length > 0 && (
            <div className="mt-8">
              <span className="label-text">Size</span>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    disabled={!product.in_stock}
                    className={`min-w-[3rem] border px-4 py-2.5 text-sm transition-all ${
                      size === s
                        ? 'border-ink-800 bg-ink-800 text-cream-50'
                        : 'border-cream-300 text-ink-700 hover:border-ink-700'
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color */}
          {product.colors && product.colors.length > 0 && (
            <div className="mt-6">
              <span className="label-text">Color</span>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    disabled={!product.in_stock}
                    className={`border px-4 py-2.5 text-sm transition-all ${
                      color === c
                        ? 'border-ink-800 bg-ink-800 text-cream-50'
                        : 'border-cream-300 text-ink-700 hover:border-ink-700'
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div className="mt-6">
            <span className="label-text">Quantity</span>
            <div className="flex w-32 items-center border border-cream-300">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-3 text-ink-700 transition-colors hover:bg-cream-200"
                disabled={!product.in_stock}
                aria-label="Decrease quantity"
              >
                <Minus size={15} />
              </button>
              <span className="flex-1 text-center text-sm tabular-nums">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                className="px-3 py-3 text-ink-700 transition-colors hover:bg-cream-200"
                disabled={!product.in_stock}
                aria-label="Increase quantity"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={handleAdd}
              disabled={!product.in_stock}
              className="btn-primary flex-1"
            >
              {added ? <><Check size={16} /> Added to cart</> : <><ShoppingBag size={16} /> Add to cart</>}
            </button>
            <button
              onClick={buyNow}
              disabled={!product.in_stock}
              className="btn-outline flex-1"
            >
              Buy it now
            </button>
          </div>

          {added && (
            <button
              onClick={openCart}
              className="mt-3 text-xs uppercase tracking-widest2 text-clay-600 transition-colors hover:text-ink-900"
            >
              View cart →
            </button>
          )}

          {/* Trust badges */}
          <div className="mt-10 grid grid-cols-1 gap-3 border-t border-cream-200 pt-6 text-sm text-ink-700/80 sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Truck size={18} className="text-clay-600" /> Free shipping over ₹10,000
            </div>
            <div className="flex items-center gap-2">
              <RefreshCw size={18} className="text-clay-600" /> 7-day exchange
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-clay-600" /> Secure checkout
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="mt-20">
          <h2 className="section-title text-center">Customer Reviews</h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="bg-cream-100 p-6">
                <div className="flex gap-0.5 text-clay-500">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} size={14} fill="currentColor" />
                  ))}
                </div>
                <blockquote className="mt-3 font-serif text-base italic leading-relaxed text-ink-800">
                  "{r.content}"
                </blockquote>
                <figcaption className="mt-4 text-xs uppercase tracking-widest2 text-clay-600">
                  {r.author}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-20">
          <div className="mb-8 text-center">
            <p className="section-eyebrow">You May Also Like</p>
            <h2 className="section-title mt-2">Complete the Look</h2>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
