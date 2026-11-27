import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import PageHeader from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ShoppingBag, Loader2 } from 'lucide-react';

const money = (cents, cur = 'usd') => (Number(cents || 0) / 100).toLocaleString('en-US', { style: 'currency', currency: cur.toUpperCase() });

function AdminCatalogRow({ a }) {
  const qc = useQueryClient();
  const [price, setPrice] = useState((a.price_cents || 0) / 100);
  const save = useMutation({
    mutationFn: (patch) => base44.entities.AddOn.update(a.id, patch),
    onSuccess: () => { toast.success('Saved'); qc.invalidateQueries({ queryKey: ['addons'] }); },
    onError: () => toast.error('Could not save'),
  });
  return (
    <tr className="border-t border-border">
      <td className="px-3 py-2"><div className="font-medium">{a.name}</div><div className="text-xs text-muted-foreground">{a.slug} · {a.requires_plan || 'any'} plan</div></td>
      <td className="px-3 py-2 w-32"><Input type="number" min="0" step="1" value={price} onChange={(e) => setPrice(e.target.value)} onBlur={() => { const c = Math.round(Number(price) * 100); if (c !== a.price_cents && c >= 0) save.mutate({ price_cents: c }); }} /></td>
      <td className="px-3 py-2"><Switch checked={!!a.active} onCheckedChange={(v) => save.mutate({ active: v })} /></td>
    </tr>
  );
}

function AdminOrders() {
  const qc = useQueryClient();
  const { data: orders = [] } = useQuery({ queryKey: ['addon-orders'], queryFn: () => base44.entities.AddOnOrder.list('-created_date', 100) });
  const upd = useMutation({
    mutationFn: ({ id, status }) => base44.entities.AddOnOrder.update(id, { status, ...(status === 'fulfilled' ? { fulfilled_at: new Date().toISOString() } : {}) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addon-orders'] }),
  });
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-left"><tr><th className="px-3 py-2">Order</th><th className="px-3 py-2">Customer</th><th className="px-3 py-2">Status</th><th /></tr></thead>
        <tbody>
          {orders.length === 0 && <tr><td colSpan={4} className="px-3 py-4 text-muted-foreground">No orders yet.</td></tr>}
          {orders.map((o) => (
            <tr key={o.id} className="border-t border-border align-top">
              <td className="px-3 py-2"><div className="font-medium">{o.addon_name}</div><div className="text-xs text-muted-foreground">{String(o.created_date).slice(0, 10)} · {money(o.amount_cents, o.currency)}</div>{o.customer_notes && <div className="text-xs mt-1 whitespace-pre-wrap">{o.customer_notes}</div>}</td>
              <td className="px-3 py-2">{o.user_email}</td>
              <td className="px-3 py-2"><Badge variant="outline">{o.status}</Badge></td>
              <td className="px-3 py-2 text-right space-x-1">
                {o.status === 'paid' && <Button size="sm" variant="outline" onClick={() => upd.mutate({ id: o.id, status: 'in_progress' })}>Start</Button>}
                {o.status !== 'fulfilled' && o.status !== 'refunded' && <Button size="sm" onClick={() => upd.mutate({ id: o.id, status: 'fulfilled' })}>Fulfilled</Button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AddOns() {
  const { data: user } = useCurrentUser();
  const isAdmin = user?.role === 'admin';
  const location = useLocation();
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState('');

  useEffect(() => {
    const p = new URLSearchParams(location.search).get('purchased');
    if (p) toast.success("Payment received. We'll email you when your order is ready.");
  }, [location.search]);

  const { data: addons = [], isLoading } = useQuery({
    queryKey: ['addons', isAdmin],
    queryFn: () => base44.entities.AddOn.list('sort_order', 100),
    // Catalog edits invalidate ['addons']; prices are read server-side at checkout anyway.
    staleTime: 60_000,
  });
  const { data: myOrders = [] } = useQuery({
    queryKey: ['my-addon-orders'],
    queryFn: () => base44.entities.AddOnOrder.filter({ user_id: user.id }, '-created_date', 20),
    enabled: !!user && !isAdmin,
  });

  async function buy(a) {
    setBusy(a.slug);
    try {
      const res = await base44.functions.invoke('createAddOnCheckout', { slug: a.slug, notes: notes[a.slug] || '' });
      const url = res?.data?.url || res?.url;
      if (!url) throw new Error(res?.data?.error || 'Checkout unavailable');
      window.location.href = url;
    } catch (e) {
      toast.error(e?.response?.data?.error || e?.message || 'Could not start checkout');
      setBusy('');
    }
  }

  const live = addons.filter((a) => a.active && a.price_cents > 0);

  return (
    <div>
      <PageHeader eyebrow="Add-ons" title="Done-for-you add-ons" description="One-time services on top of your plan. Pay once, we deliver by email — no subscription change." />
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-10 space-y-10">
        {isLoading && <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />}
        {!isLoading && live.length === 0 && !isAdmin && <p className="text-muted-foreground">No add-ons are available right now. Need something specific? <a className="text-primary underline" href="/support">Open a ticket</a>.</p>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {live.map((a) => (
            <div key={a.id} className="bg-card border border-border rounded-xl p-5 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold">{a.name}</h3>
                <div className="text-lg font-semibold">{money(a.price_cents, a.currency)}</div>
              </div>
              {a.description && <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap">{a.description}</p>}
              {a.turnaround && <p className="text-xs text-muted-foreground mt-2">Delivery: {a.turnaround}</p>}
              <Textarea className="mt-4" rows={2} maxLength={1000} placeholder="Details we need (county, parcel, claim link…) — no SSNs or bank details" value={notes[a.slug] || ''} onChange={(e) => setNotes({ ...notes, [a.slug]: e.target.value })} />
              <Button className="mt-3" disabled={!user || busy === a.slug} onClick={() => buy(a)}>
                <ShoppingBag className="w-4 h-4 mr-2" />{busy === a.slug ? 'Opening checkout…' : user ? 'Buy' : 'Sign in to buy'}
              </Button>
            </div>
          ))}
        </div>

        {!isAdmin && myOrders.length > 0 && (
          <div>
            <h2 className="font-semibold mb-3">Your orders</h2>
            <ul className="text-sm space-y-1">{myOrders.map((o) => <li key={o.id}>{String(o.created_date).slice(0, 10)} — {o.addon_name} — <Badge variant="outline">{o.status}</Badge></li>)}</ul>
          </div>
        )}

        {isAdmin && (
          <>
            <div>
              <h2 className="font-semibold mb-1">Catalog (admin)</h2>
              <p className="text-xs text-muted-foreground mb-3">Items stay hidden until they have a price and are switched on. Checkout always reads the price from here.</p>
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <table className="w-full text-sm"><thead className="bg-muted/40 text-left"><tr><th className="px-3 py-2">Add-on</th><th className="px-3 py-2">Price ($)</th><th className="px-3 py-2">Live</th></tr></thead>
                  <tbody>{addons.map((a) => <AdminCatalogRow key={a.id} a={a} />)}</tbody></table>
              </div>
            </div>
            <div><h2 className="font-semibold mb-3">Orders (admin)</h2><AdminOrders /></div>
          </>
        )}
      </div>
    </div>
  );
}