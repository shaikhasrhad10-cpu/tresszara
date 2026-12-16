import { useEffect, useState } from 'react';
import { ClipboardList, Mail, MapPin, Phone, RefreshCw, UserRound } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatINRShort } from '@/lib/format';

type OrderItem = {
  id: string;
  product_name: string;
  size: string | null;
  color: string | null;
  quantity: number;
  price: number;
};

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  payment_method: string;
  subtotal: number;
  shipping: number;
  total: number;
  status: string;
  created_at: string;
  order_items: OrderItem[];
};

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });

    if (queryError) {
      setError('Could not load orders right now.');
      setOrders([]);
    } else {
      setOrders((data ?? []) as Order[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const totalRevenue = orders.reduce((sum, order) => sum + Number(order.total), 0);
  const codOrders = orders.filter((order) => order.payment_method === 'cod').length;

  return (
    <section className="mt-12 border-t border-cream-200 pt-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="section-eyebrow">Store Operations</p>
          <h2 className="section-title mt-2">Customer Orders</h2>
          <p className="mt-2 text-sm text-ink-700/70">Review customer details, items, totals, and payment methods.</p>
        </div>
        <button onClick={() => void loadOrders()} className="btn-outline self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh orders
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Metric label="Total orders" value={String(orders.length)} />
        <Metric label="Order value" value={formatINRShort(totalRevenue)} />
        <Metric label="Cash on Delivery" value={String(codOrders)} />
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-ink-700/60">Loading customer orders…</div>
      ) : error ? (
        <div className="mt-8 border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">{error}</div>
      ) : orders.length === 0 ? (
        <div className="mt-8 border border-cream-200 bg-cream-100 px-6 py-12 text-center">
          <ClipboardList className="mx-auto text-cream-400" size={34} />
          <p className="mt-3 font-serif text-xl text-ink-800">No orders yet</p>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => (
            <article key={order.id} className="border border-cream-200 bg-cream-50 p-5 shadow-sm sm:p-6">
              <div className="flex flex-col justify-between gap-3 border-b border-cream-200 pb-4 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs uppercase tracking-widest2 text-clay-600">{order.order_number}</p>
                  <h3 className="mt-1 font-serif text-2xl text-ink-900">{order.customer_name}</h3>
                  <p className="mt-1 text-xs text-ink-700/60">{formatDate(order.created_at)}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-serif text-xl text-ink-900">{formatINRShort(Number(order.total))}</p>
                  <span className="mt-1 inline-block bg-cream-200 px-2 py-1 text-[10px] uppercase tracking-widest2 text-ink-700">
                    {order.payment_method === 'cod' ? 'Cash on Delivery' : 'Card'} · {order.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 py-5 lg:grid-cols-[1fr_1.2fr]">
                <div className="space-y-3 text-sm text-ink-700">
                  <p className="flex items-start gap-2"><Mail size={15} className="mt-0.5 shrink-0 text-clay-600" /> <span>{order.email}</span></p>
                  <p className="flex items-start gap-2"><Phone size={15} className="mt-0.5 shrink-0 text-clay-600" /> <span>{order.phone}</span></p>
                  <p className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 shrink-0 text-clay-600" /> <span>{order.address}, {order.city}</span></p>
                </div>
                <div>
                  <p className="mb-3 flex items-center gap-2 text-xs uppercase tracking-widest2 text-ink-700"><UserRound size={14} className="text-clay-600" /> Items</p>
                  <div className="space-y-2">
                    {order.order_items.map((item) => (
                      <div key={item.id} className="flex justify-between gap-4 text-sm text-ink-700">
                        <span>{item.product_name} · {item.size ?? 'Free Size'} · Qty {item.quantity}</span>
                        <span className="shrink-0">{formatINRShort(Number(item.price) * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap justify-between gap-2 border-t border-cream-200 pt-4 text-xs text-ink-700/70">
                <span>Subtotal {formatINRShort(Number(order.subtotal))}</span>
                <span>Shipping {Number(order.shipping) === 0 ? 'Free' : formatINRShort(Number(order.shipping))}</span>
                <strong className="text-ink-900">Total {formatINRShort(Number(order.total))}</strong>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-cream-200 bg-cream-100 p-4">
      <p className="text-xs uppercase tracking-widest2 text-ink-700/60">{label}</p>
      <p className="mt-2 font-serif text-2xl text-ink-900">{value}</p>
    </div>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}
