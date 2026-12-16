import { useState } from 'react';
import { ShoppingBag, Star } from 'lucide-react';
import type { Product } from '@/types';
import { formatINRShort } from '@/lib/format';
import { getProductImage } from '@/lib/productImage';
import { useRouter } from '@/context/RouterContext';
import { useCart } from '@/context/CartContext';
import { trackStoreEvent } from '@/lib/analytics';

export function ProductCard({ product }: { product: Product }) {
  const { navigate } = useRouter();
  const { addItem } = useCart();
  const [hovering, setHovering] = useState(false);
  const primaryImg = getProductImage(product);
  const galleryImg = product.gallery?.[1] ?? primaryImg;
  const hasSale = product.compare_at_price && product.compare_at_price > product.price;
  const openProduct = () => {
    trackStoreEvent('select_item', { item_id: product.slug, item_name: product.name, value: product.price, currency: 'INR' });
    navigate({ name: 'product', slug: product.slug });
  };
  const quickAdd = (event: React.MouseEvent) => {
    event.stopPropagation();
    addItem(product, product.sizes?.[0] ?? 'Free Size', product.colors?.[0] ?? 'Default', 1);
    trackStoreEvent('add_to_cart', { item_id: product.slug, item_name: product.name, value: product.price, currency: 'INR' });
  };

  return <div className="group cursor-pointer" onClick={openProduct} onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}>
    <div className="relative aspect-[3/4] overflow-hidden bg-cream-100">
      {primaryImg ? <img src={hovering && galleryImg ? galleryImg : primaryImg} alt={product.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-xs uppercase tracking-widest2 text-ink-700/50">Image coming soon</div>}
      {product.is_new && <span className="absolute left-3 top-3 bg-cream-50/95 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest2 text-ink-800">New</span>}
      {hasSale && !product.is_new && <span className="absolute left-3 top-3 bg-clay-600 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest2 text-cream-50">Sale</span>}
      {!product.in_stock && <span className="absolute left-3 top-3 bg-ink-800 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest2 text-cream-50">Sold out</span>}
      {product.in_stock && <button onClick={quickAdd} className="absolute bottom-0 left-0 right-0 flex translate-y-full items-center justify-center gap-2 bg-ink-800/95 py-3.5 text-xs font-medium uppercase tracking-widest2 text-cream-50 transition-transform duration-300 group-hover:translate-y-0" aria-label={`Quick add ${product.name} to cart`}><ShoppingBag size={15} /> Quick add</button>}
    </div>
    <div className="pt-4 text-center"><h3 className="font-serif text-lg text-ink-900">{product.name}</h3><p className="mt-1 text-xs uppercase tracking-widest2 text-clay-600">{product.is_bestseller ? 'Stitched 3 pc' : 'Set'}</p><div className="mt-2 flex items-center justify-center gap-2">{hasSale && <span className="text-sm text-ink-700/50 line-through">{formatINRShort(product.compare_at_price!)}</span>}<span className="price-text">{formatINRShort(product.price)}</span></div><div className="mt-2 flex items-center justify-center gap-1 text-[11px] text-clay-600"><Star size={12} fill="currentColor" /> {product.rating.toFixed(1)}</div></div>
  </div>;
}
