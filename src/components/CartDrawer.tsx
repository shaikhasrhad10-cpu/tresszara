import { X, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useRouter } from '@/context/RouterContext';
import { formatINRShort } from '@/lib/format';
import { getProductImage } from '@/lib/productImage';

const FREE_SHIPPING_THRESHOLD = 10000;

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, subtotal, count } = useCart();
  const { navigate } = useRouter();

  const goToCheckout = () => {
    closeCart();
    navigate({ name: 'checkout' });
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-ink-900/40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={closeCart}
        aria-hidden={!isOpen}
      />
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-cream-50 shadow-2xl transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-hidden={!isOpen}
      >
        <div className="flex items-center justify-between border-b border-cream-200 px-6 py-5">
          <h2 className="flex items-center gap-2 font-serif text-xl text-ink-900">
            <ShoppingBag size={20} /> Your Cart
            <span className="text-sm text-clay-600">({count})</span>
          </h2>
          <button
            onClick={closeCart}
            className="rounded-full p-1.5 text-ink-700 transition-colors hover:bg-cream-200"
            aria-label="Close cart"
          >
            <X size={20} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag size={48} className="text-cream-300" />
            <p className="font-serif text-xl text-ink-800">Your cart is empty</p>
            <p className="text-sm text-ink-700/60">
              Discover elegant pieces crafted with care.
            </p>
            <button
              onClick={() => {
                closeCart();
                navigate({ name: 'shop' });
              }}
              className="btn-outline mt-2"
            >
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {items.map((item, index) => (
                <div
                  key={`${item.product.id}-${item.size}-${item.color}`}
                  className="flex gap-4 border-b border-cream-200 py-5"
                >
                  <div className="h-28 w-21 flex-shrink-0 overflow-hidden bg-cream-100">
                    {getProductImage(item.product) && (
                      <img
                        src={getProductImage(item.product) ?? undefined}
                        alt={item.product.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between">
                      <h3 className="font-serif text-base text-ink-900">{item.product.name}</h3>
                      <button
                        onClick={() => removeItem(index)}
                        className="text-ink-700/50 transition-colors hover:text-error"
                        aria-label="Remove item"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs uppercase tracking-widest2 text-clay-600">
                      {item.size} · {item.color}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center border border-cream-300">
                        <button
                          onClick={() => updateQuantity(index, item.quantity - 1)}
                          className="px-2.5 py-1.5 text-ink-700 transition-colors hover:bg-cream-200"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="px-3 text-sm tabular-nums">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(index, item.quantity + 1)}
                          className="px-2.5 py-1.5 text-ink-700 transition-colors hover:bg-cream-200"
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <span className="price-text">
                        {formatINRShort(item.product.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-cream-200 px-6 py-5">
              <div className="flex items-center justify-between pb-4">
                <span className="text-sm uppercase tracking-widest2 text-ink-700">Subtotal</span>
                <span className="font-serif text-xl text-ink-900">{formatINRShort(subtotal)}</span>
              </div>
              <p className="mb-3 text-xs text-clay-700">
                {subtotal >= FREE_SHIPPING_THRESHOLD ? 'You have unlocked free shipping.' : `Add ${formatINRShort(FREE_SHIPPING_THRESHOLD - subtotal)} more for free shipping.`}
              </p>
              <div className="mb-4 h-1 bg-cream-200"><div className="h-1 bg-clay-600 transition-all" style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }} /></div>
              <p className="mb-3 text-xs text-ink-700/60">Shipping & taxes calculated at checkout.</p>
              <button onClick={goToCheckout} className="btn-primary w-full">
                Checkout
              </button>
              <button
                onClick={() => {
                  closeCart();
                  navigate({ name: 'shop' });
                }}
                className="mt-3 w-full text-center text-xs uppercase tracking-widest2 text-ink-700 transition-colors hover:text-ink-900"
              >
                Continue shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
