import { useEffect, useState } from 'react';
import { Check, Package, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useRouter } from '@/context/RouterContext';
import { formatINRShort } from '@/lib/format';

type OrderDetails = {
  order_number: string;
  customer_name: string;
  city: string;
  payment_method: string;
  total: number;
  status: string;
};

export function OrderConfirmationPage({ orderNumber, confirmationToken }: { orderNumber: string; confirmationToken: string }) {
  const { navigate } = useRouter();
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const lookup = confirmationToken === 'legacy'
      ? supabase.rpc('get_order_confirmation', { p_order_number: orderNumber })
      : supabase.rpc('get_order_confirmation', {
          p_order_number: orderNumber,
          p_confirmation_token: confirmationToken,
        });

    lookup.then(({ data }) => {
      setOrder((data?.[0] as OrderDetails | undefined) ?? null);
      setLoading(false);
    });
  }, [confirmationToken, orderNumber]);

  return (
    <div className="container-narrow py-20 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage-400/30 text-success animate-scaleIn">
        <Check size={32} />
      </div>

      <h1 className="mt-6 font-serif text-4xl text-ink-900">Thank you for your order!</h1>

      {loading ? (
        <p className="mt-3 text-sm text-ink-700/60">Confirming your order…</p>
      ) : order ? (
        <>
          <p className="mt-3 text-sm text-ink-700/80">
            {order.customer_name}, your order is confirmed.
          </p>
          <div className="mx-auto mt-8 max-w-md border border-cream-200 bg-cream-100 p-6 text-left">
            <div className="flex items-center gap-2 border-b border-cream-300 pb-3">
              <Package size={18} className="text-clay-600" />
              <p className="text-xs uppercase tracking-widest2 text-ink-700">Order Number</p>
            </div>
            <p className="mt-2 font-serif text-2xl text-ink-900">{order.order_number}</p>

            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-700/70">City</dt>
                <dd className="text-ink-900">{order.city}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-700/70">Payment</dt>
                <dd className="text-ink-900 uppercase">
                  {order.payment_method === 'cod' ? 'Cash on Delivery' : 'Card'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-700/70">Status</dt>
                <dd className="text-ink-900 capitalize">{order.status}</dd>
              </div>
              <div className="flex justify-between border-t border-cream-300 pt-2 font-serif text-lg">
                <dt>Total Paid</dt>
                <dd>{formatINRShort(order.total)}</dd>
              </div>
            </dl>
          </div>

          <p className="mt-6 text-sm text-ink-700/70">
            Keep your order number for reference. We'll notify you when your order ships.
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-ink-700/60">
          We couldn't find order <strong>{orderNumber}</strong>, but your purchase was received.
        </p>
      )}

      <button onClick={() => navigate({ name: 'shop' })} className="btn-outline mt-8">
        Continue shopping <ArrowRight size={15} />
      </button>
    </div>
  );
}
