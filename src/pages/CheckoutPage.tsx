import { useState } from 'react';
import { ArrowLeft, CreditCard, Truck, ShieldCheck, Loader2 } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useRouter } from '@/context/RouterContext';
import { supabase } from '@/lib/supabase';
import { formatINRShort } from '@/lib/format';
import { getProductImage } from '@/lib/productImage';
import { trackStoreEvent } from '@/lib/analytics';

const SHIPPING_FLAT = 250;
const FREE_SHIPPING_THRESHOLD = 10000;

export function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const { navigate } = useRouter();

  const [form, setForm] = useState({
    customer_name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : SHIPPING_FLAT;
  const total = subtotal + shipping;

  const update = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const validate = (): string | null => {
    if (!form.customer_name.trim()) return 'Please enter your full name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return 'Please enter a valid email address.';
    if (!form.phone.trim() || form.phone.replace(/\D/g, '').length < 10) return 'Please enter a valid phone number.';
    if (!form.address.trim()) return 'Please enter your shipping address.';
    if (!form.city.trim()) return 'Please enter your city.';
    return null;
  };

  const placeOrder = async () => {
    setError(null);
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    if (items.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    setSubmitting(true);
    try {
      trackStoreEvent('begin_checkout', { value: total, currency: 'INR', item_count: items.length });
      const { data: orderResult, error: orderError } = await supabase.rpc('place_order', {
        p_customer_name: form.customer_name,
        p_email: form.email,
        p_phone: form.phone,
        p_address: form.address,
        p_city: form.city,
        p_payment_method: 'cod',
        p_items: items.map((item) => ({
          product_id: item.product.id,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
        })),
      });

      const createdOrder = orderResult?.[0] as { order_number?: string; confirmation_token?: string } | undefined;
      if (orderError || !createdOrder?.order_number) {
        throw new Error('Could not create order.');
      }

      // The currently connected Supabase project still exposes the original
      // place_order return shape (order_id, order_number). Keep checkout
      // functional while that project is migrated; upgraded projects return
      // a high-entropy confirmation token and use it below instead.
      const confirmationToken = createdOrder.confirmation_token ?? 'legacy';

      trackStoreEvent('purchase', { transaction_id: createdOrder.order_number, value: total, currency: 'INR', item_count: items.length });
      clear();
      navigate({ name: 'order-confirmation', orderNumber: createdOrder.order_number, confirmationToken });
    } catch (err) {
      console.error('Order placement failed', err);
      setError('Something went wrong placing your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container-narrow py-24 text-center">
        <h1 className="font-serif text-3xl text-ink-900">Your cart is empty</h1>
        <p className="mt-3 text-sm text-ink-700/70">Add something beautiful before checking out.</p>
        <button onClick={() => navigate({ name: 'shop' })} className="btn-outline mt-6">
          Browse the collection
        </button>
      </div>
    );
  }

  return (
    <div className="container-wide py-10">
      <button
        onClick={() => navigate({ name: 'shop' })}
        className="mb-8 inline-flex items-center gap-2 text-xs uppercase tracking-widest2 text-ink-700 transition-colors hover:text-ink-900"
      >
        <ArrowLeft size={15} /> Continue shopping
      </button>

      <h1 className="font-serif text-4xl text-ink-900">Checkout</h1>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[1.4fr_1fr]">
        {/* Left: forms */}
        <div className="space-y-10">
          {/* Contact + shipping */}
          <section>
            <h2 className="mb-5 flex items-center gap-2 font-serif text-xl text-ink-900">
              <Truck size={18} className="text-clay-600" /> Shipping Details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-text" htmlFor="name">Full Name</label>
                <input id="name" className="input-field" value={form.customer_name} onChange={(e) => update('customer_name', e.target.value)} autoComplete="name" />
              </div>
              <div>
                <label className="label-text" htmlFor="email">Email</label>
                <input id="email" type="email" className="input-field" value={form.email} onChange={(e) => update('email', e.target.value)} autoComplete="email" />
              </div>
              <div>
                <label className="label-text" htmlFor="phone">Phone</label>
                <input id="phone" type="tel" className="input-field" value={form.phone} onChange={(e) => update('phone', e.target.value)} autoComplete="tel" placeholder="9XXXXXXXXX" />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text" htmlFor="address">Address</label>
                <input id="address" className="input-field" value={form.address} onChange={(e) => update('address', e.target.value)} autoComplete="street-address" placeholder="House #, Street, Area" />
              </div>
              <div>
                <label className="label-text" htmlFor="city">City</label>
                <input id="city" className="input-field" value={form.city} onChange={(e) => update('city', e.target.value)} autoComplete="address-level2" />
              </div>
            </div>
          </section>

          {/* Payment */}
          <section>
            <h2 className="mb-5 flex items-center gap-2 font-serif text-xl text-ink-900">
              <CreditCard size={18} className="text-clay-600" /> Payment Method
            </h2>

            <div className="space-y-3">
              <div className="flex items-start gap-3 border border-ink-800 bg-cream-100 p-4">
                <Truck size={17} className="mt-0.5 text-clay-600" />
                <div>
                  <p className="text-sm font-medium uppercase tracking-widest2 text-ink-900">Cash on Delivery</p>
                  <p className="mt-1 text-xs text-ink-700/70">Pay in cash when your order arrives at your door.</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: summary */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="border border-cream-200 bg-cream-100 p-6">
            <h2 className="font-serif text-xl text-ink-900">Order Summary</h2>

            <div className="mt-5 space-y-4">
              {items.map((item, i) => (
                <div key={i} className="flex gap-3">
                  <div className="h-20 w-16 flex-shrink-0 overflow-hidden bg-cream-200">
                    {getProductImage(item.product) && (
                      <img src={getProductImage(item.product) ?? undefined} alt={item.product.name} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col">
                    <p className="font-serif text-sm text-ink-900">{item.product.name}</p>
                    <p className="text-xs uppercase tracking-widest2 text-clay-600">
                      {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                    <p className="mt-auto price-text">{formatINRShort(item.product.price * item.quantity)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-2 border-t border-cream-300 pt-5 text-sm">
              <div className="flex justify-between text-ink-700">
                <span>Subtotal</span>
                <span>{formatINRShort(subtotal)}</span>
              </div>
              <div className="flex justify-between text-ink-700">
                <span>Shipping</span>
                <span>{shipping === 0 ? 'Free' : formatINRShort(shipping)}</span>
              </div>
              {shipping > 0 && (
                <p className="text-xs text-clay-600">
                  Add {formatINRShort(FREE_SHIPPING_THRESHOLD - subtotal)} more for free shipping.
                </p>
              )}
              <div className="flex justify-between border-t border-cream-300 pt-3 font-serif text-lg text-ink-900">
                <span>Total</span>
                <span>{formatINRShort(total)}</span>
              </div>
            </div>

            {error && (
              <p className="mt-4 bg-error/10 px-4 py-3 text-sm text-error">{error}</p>
            )}

            <button
              onClick={placeOrder}
              disabled={submitting}
              className="btn-primary mt-6 w-full"
            >
              {submitting ? (
                <><Loader2 size={16} className="animate-spin" /> Placing order…</>
              ) : <>Place Order</>}
            </button>

            <p className="mt-3 flex items-center justify-center gap-2 text-xs text-ink-700/60">
              <ShieldCheck size={14} className="text-clay-600" /> Secure checkout
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
