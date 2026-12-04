import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiTrash2 } from 'react-icons/fi';
import PageHeader from '../components/PageHeader.jsx';
import ProductImage from '../components/ProductImage.jsx';
import QuantityStepper from '../components/QuantityStepper.jsx';
import { ExpiryBadge } from '../components/Badges.jsx';
import { EmptyState, Spinner } from '../components/Feedback.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { orderApi } from '../services/endpoints.js';
import { getErrorMessage } from '../utils/errors.js';
import { money } from '../utils/format.js';

export default function Cart() {
  const { cart, setQty, remove, clear, busy, refresh } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState(false);

  if (cart.items.length === 0) {
    return (
      <>
        <PageHeader title="Your cart" />
        <EmptyState icon="🛒" title="Your cart is empty" message="Find a near-expiry deal close to you and add it here." action={<Link to="/search" className="btn-primary">Browse deals</Link>} />
      </>
    );
  }

  const blocked = cart.items.some((i) => i.issue);
  const shops = new Set(cart.items.map((i) => i.product.shop)).size;
  const savings = cart.items.filter((i) => !i.issue).reduce((s, i) => s + (i.product.originalPrice - i.product.discountedPrice) * i.quantity, 0);

  const place = async () => {
    setPlacing(true);
    try {
      const { orders } = await orderApi.create({ note: note.trim() || undefined });
      toast.success(orders.length > 1 ? `${orders.length} orders placed` : 'Order placed! Pay at the shop on pickup.');
      await refresh();
      navigate(orders.length === 1 ? `/orders/${orders[0]._id}` : '/orders', { state: { placed: true }, replace: true });
    } catch (e) {
      toast.error(getErrorMessage(e));
      refresh();
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl pb-4">
      <PageHeader title="Your cart" subtitle={`${cart.count} item${cart.count === 1 ? '' : 's'}`} action={<button className="text-sm font-medium text-red-600" onClick={clear} disabled={busy}>Clear</button>} />
      <ul className="space-y-3">
        {cart.items.map(({ product: p, quantity, issue }) => (
          <li key={p._id} className={`card flex gap-3 p-3 ${issue ? 'ring-red-200' : ''}`}>
            <Link to={`/products/${p._id}`} className="w-20 shrink-0 overflow-hidden rounded-xl sm:w-24"><ProductImage src={p.image} alt={p.name} category={p.category} className="aspect-square" /></Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link to={`/products/${p._id}`} className="line-clamp-2 text-sm font-semibold">{p.name}</Link>
                  <p className="truncate text-xs text-gray-500">{p.shopName}</p>
                </div>
                <button onClick={() => remove(p._id)} className="rounded-full p-2 text-gray-400 hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${p.name}`}><FiTrash2 /></button>
              </div>
              <div className="mt-1"><ExpiryBadge date={p.expiryDate} /></div>
              {issue && <p className="mt-1 text-xs font-semibold text-red-600">{issue} - update or remove this item to continue</p>}
              <div className="mt-2 flex items-center justify-between">
                <span className="font-bold text-brand-700">{money(p.discountedPrice * quantity)}</span>
                <QuantityStepper value={quantity} min={1} max={Math.max(1, p.quantity)} onChange={(n) => setQty(p._id, n)} disabled={busy} />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="card mt-4 space-y-3 p-4">
        <textarea className="input" rows={2} maxLength={300} placeholder="Note for the shop (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-gray-500">You save</span><span className="font-semibold text-brand-700">{money(savings)}</span></div>
          <div className="flex justify-between text-base font-bold"><span>Total (pay at shop)</span><span>{money(cart.total)}</span></div>
        </div>
        {shops > 1 && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Your items are from {shops} shops, so they will be placed as {shops} separate pickup orders.</p>}
        <button className="btn-primary w-full" onClick={place} disabled={placing || blocked || busy}>{placing ? <Spinner /> : 'Place order · Pickup & pay at shop'}</button>
      </div>
    </div>
  );
}
