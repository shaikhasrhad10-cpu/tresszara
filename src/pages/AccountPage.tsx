import { useEffect, useState } from 'react';
import { LogOut, ShoppingBag } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from '@/context/RouterContext';
import { supabase } from '@/lib/supabase';
import { formatINRShort } from '@/lib/format';

type AccountOrder = { order_number: string; total: number; status: string; created_at: string };

export function AccountPage() {
  const { session, loading, signOut } = useAuth();
  const { navigate } = useRouter();
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    if (loading || !session?.user.id) return;
    let active = true;
    setOrdersLoading(true);
    (async () => {
      const { data } = await supabase
        .from('orders')
        .select('order_number,total,status,created_at')
        .eq('customer_user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(10);
      if (active) {
        setOrders((data ?? []) as AccountOrder[]);
        setOrdersLoading(false);
      }
    })();
    return () => { active = false; };
  }, [loading, session]);

  useEffect(() => {
    if (!loading && !session) navigate({ name: 'login' });
  }, [loading, navigate, session]);

  if (loading) {
    return <div className="container-narrow py-24 text-center text-sm text-ink-700/60">Loading your account…</div>;
  }

  if (!session) {
    return null;
  }

  return (
    <div className="container-narrow py-16 sm:py-24">
      <div className="border border-cream-200 bg-cream-100 p-7 sm:p-10">
        <p className="section-eyebrow">Your Tresszara account</p>
        <h1 className="mt-2 font-serif text-4xl text-ink-900">A quieter way to shop.</h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-700/75">
          You are signed in as <strong className="font-medium text-ink-900">{session.user.email}</strong>. Review recent purchases or continue browsing the collection.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button onClick={() => navigate({ name: 'shop' })} className="btn-primary"><ShoppingBag size={16} /> Browse the collection</button>
          <button onClick={() => { void signOut(); navigate({ name: 'home' }); }} className="btn-outline"><LogOut size={16} /> Sign out</button>
        </div>
      </div>
      <section className="mt-10">
        <div className="flex items-end justify-between border-b border-cream-200 pb-3">
          <div><p className="section-eyebrow">Your purchases</p><h2 className="mt-1 font-serif text-2xl text-ink-900">Recent orders</h2></div>
          <button onClick={() => navigate({ name: 'shop' })} className="text-xs uppercase tracking-widest2 text-ink-700 hover:text-ink-900">Shop all</button>
        </div>
        {ordersLoading ? <p className="py-8 text-sm text-ink-700/60">Loading your orders…</p> : orders.length === 0 ? <p className="py-8 text-sm text-ink-700/60">No orders are linked to this account yet.</p> : <div className="divide-y divide-cream-200">{orders.map((order) => <div key={order.order_number} className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"><div><p className="font-medium text-ink-900">{order.order_number}</p><p className="mt-1 text-xs text-ink-700/60">{new Date(order.created_at).toLocaleDateString()} · {order.status}</p></div><span className="font-serif text-lg text-ink-900">{formatINRShort(Number(order.total))}</span></div>)}</div>}
      </section>
    </div>
  );
}
