import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiSlash, FiHash } from 'react-icons/fi';
import PageHeader from '../../components/PageHeader.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import BottomSheet, { ConfirmSheet } from '../../components/BottomSheet.jsx';
import { ExpiryBadge } from '../../components/Badges.jsx';
import { EmptyState, ErrorState, Skeleton, Spinner } from '../../components/Feedback.jsx';
import { Input } from '../../components/Form.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useDebounce from '../../hooks/useDebounce.js';
import { productApi } from '../../services/endpoints.js';
import { useDataChanged } from '../../services/tabSync.js';
import { getErrorMessage } from '../../utils/errors.js';
import { money, daysLeft } from '../../utils/format.js';
import { CATEGORIES } from '../../utils/constants.js';

const STATUS_TABS = [['', 'All'], ['available', 'Available'], ['sold_out', 'Sold out'], ['expired', 'Expired']];

export default function Products() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const dq = useDebounce(q, 400);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [within, setWithin] = useState('');
  const [s, setS] = useState({ items: [], page: 1, pages: 1, loading: true, more: false, error: null });
  const [qtyFor, setQtyFor] = useState(null);
  const [qtyValue, setQtyValue] = useState('');
  const [delFor, setDelFor] = useState(null);
  const [soldFor, setSoldFor] = useState(null);
  const rid = useRef(0);

  const load = async (page) => {
    const id = ++rid.current;
    setS((x) => (page === 1 ? { ...x, loading: true, error: null } : { ...x, more: true }));
    try {
      const params = { page, limit: 15, ...(dq.trim() && { q: dq.trim() }), ...(status && { status }), ...(category && { category }), ...(within && { expiresWithin: within, sort: 'expiry' }) };
      const d = await productApi.mine(params);
      if (id !== rid.current) return;
      setS((x) => ({ items: page === 1 ? d.products : [...x.items, ...d.products], page, pages: d.pagination.pages, loading: false, more: false, error: null }));
    } catch (e) {
      if (id === rid.current) setS((x) => ({ ...x, loading: false, more: false, error: getErrorMessage(e) }));
    }
  };
  useEffect(() => { load(1); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [dq, status, category, within]);
  useDataChanged(() => load(1));

  const patch = (updated) => setS((x) => ({ ...x, items: x.items.map((p) => (p._id === updated._id ? updated : p)) }));

  const saveQty = async () => {
    const n = Number(qtyValue);
    if (!Number.isInteger(n) || n < 0) return toast.error('Enter a whole number, 0 or more');
    try {
      const { product } = await productApi.update(qtyFor._id, { quantity: n });
      patch(product);
      toast.success('Quantity updated');
      setQtyFor(null);
    } catch (e) { toast.error(getErrorMessage(e)); }
    return undefined;
  };

  const markSold = async () => {
    try {
      const { product } = await productApi.update(soldFor._id, { markSoldOut: true });
      patch(product);
      toast.success('Marked as sold out');
    } catch (e) { toast.error(getErrorMessage(e)); }
    setSoldFor(null);
  };

  const del = async () => {
    try {
      await productApi.remove(delFor._id);
      setS((x) => ({ ...x, items: x.items.filter((p) => p._id !== delFor._id) }));
      toast.success('Product deleted');
    } catch (e) { toast.error(getErrorMessage(e)); }
    setDelFor(null);
  };

  const LABEL = { available: 'bg-brand-100 text-brand-800', sold_out: 'bg-gray-200 text-gray-700', expired: 'bg-red-100 text-red-700' };

  return (
    <div>
      <PageHeader title="My products" action={<Link to="/shop/products/new" className="btn-primary"><FiPlus /> Add</Link>} />
      <div className="mb-3 space-y-2">
        <div className="relative">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-10" placeholder="Search your products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {STATUS_TABS.map(([v, l]) => <button key={l} className={`chip ${status === v ? 'chip-active' : ''}`} onClick={() => setStatus(v)}>{l}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="input" value={within} onChange={(e) => setWithin(e.target.value)} aria-label="Expiry">
            <option value="">Any expiry date</option>
            <option value="3">Within 3 days</option>
            <option value="7">Within 7 days</option>
            <option value="30">Within 30 days</option>
          </select>
        </div>
      </div>

      {s.error ? <ErrorState message={s.error} onRetry={() => load(1)} /> : s.loading ? (
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : s.items.length === 0 ? (
        <EmptyState icon="📦" title="No products found" message="List your near-expiry items to start selling to nearby customers." action={<Link to="/shop/products/new" className="btn-primary"><FiPlus /> Add product</Link>} />
      ) : (
        <>
          <ul className="grid gap-3 lg:grid-cols-2">
            {s.items.map((p) => {
              const days = daysLeft(p.expiryDate);
              return (
                <li key={p._id} className="card p-3">
                  <div className="flex gap-3">
                    <div className="w-20 shrink-0 overflow-hidden rounded-xl"><ProductImage src={p.image} alt={p.name} category={p.category} className="aspect-square" /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-2 text-sm font-semibold">{p.name}</h3>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${LABEL[p.status]}`}>{p.status.replace('_', ' ')}</span>
                      </div>
                      <p className="text-xs text-gray-500">{p.category}</p>
                      <p className="mt-1 text-sm"><span className="font-bold text-brand-700">{money(p.discountedPrice)}</span> <span className="text-xs text-gray-400 line-through">{money(p.originalPrice)}</span> <span className="text-xs font-semibold text-red-600">{p.discountPercentage}% off</span></p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-600">
                        <span>Qty: <b>{p.quantity}</b></span>
                        <ExpiryBadge date={p.expiryDate} />
                        {days >= 0 && <span className="text-gray-400">({days}d)</span>}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                    <Link to={`/shop/products/${p._id}/edit`} className="btn-secondary min-h-[36px] px-3 text-xs"><FiEdit2 /> Edit</Link>
                    <button className="btn-secondary min-h-[36px] px-3 text-xs" onClick={() => { setQtyFor(p); setQtyValue(String(p.quantity)); }}><FiHash /> Quantity</button>
                    {p.status === 'available' && <button className="btn-secondary min-h-[36px] px-3 text-xs" onClick={() => setSoldFor(p)}><FiSlash /> Sold out</button>}
                    <button className="btn-secondary ml-auto min-h-[36px] px-3 text-xs text-red-600" onClick={() => setDelFor(p)} aria-label={`Delete ${p.name}`}><FiTrash2 /></button>
                  </div>
                </li>
              );
            })}
          </ul>
          {s.page < s.pages && <div className="mt-6 text-center"><button className="btn-secondary" onClick={() => load(s.page + 1)} disabled={s.more}>{s.more ? <Spinner /> : 'Load more'}</button></div>}
        </>
      )}

      <BottomSheet open={Boolean(qtyFor)} onClose={() => setQtyFor(null)} title="Update quantity" footer={<button className="btn-primary w-full" onClick={saveQty}>Save quantity</button>}>
        <p className="mb-3 text-sm text-gray-600">{qtyFor?.name}</p>
        <Input label="Available quantity" type="number" inputMode="numeric" min="0" value={qtyValue} onChange={(e) => setQtyValue(e.target.value)} hint="Setting this to 0 hides the product from customers." />
      </BottomSheet>
      <ConfirmSheet open={Boolean(soldFor)} onClose={() => setSoldFor(null)} title="Mark as sold out?" message="Customers will no longer see this product. You can restock it later by updating the quantity." confirmLabel="Mark sold out" onConfirm={markSold} />
      <ConfirmSheet open={Boolean(delFor)} onClose={() => setDelFor(null)} title="Delete product?" message={`"${delFor?.name}" will be permanently removed and taken out of customers' carts.`} confirmLabel="Delete" danger onConfirm={del} />
    </div>
  );
}
