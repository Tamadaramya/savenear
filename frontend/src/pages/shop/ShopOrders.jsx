import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader.jsx';
import OrderCard from '../../components/OrderCard.jsx';
import { EmptyState, ErrorState, Skeleton, Spinner } from '../../components/Feedback.jsx';
import { orderApi } from '../../services/endpoints.js';
import { useDataChanged } from '../../services/tabSync.js';
import { getErrorMessage } from '../../utils/errors.js';

const TABS = [['active', 'Active'], ['pending', 'Pending'], ['ready', 'Ready'], ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['rejected', 'Rejected']];

export default function ShopOrders() {
  const [sp, setSp] = useSearchParams();
  const status = sp.get('status') || 'active';
  const [s, setS] = useState({ items: [], page: 1, pages: 1, loading: true, more: false, error: null });
  const rid = useRef(0);

  const load = async (page) => {
    const id = ++rid.current;
    setS((x) => (page === 1 ? { ...x, loading: true, error: null } : { ...x, more: true }));
    try {
      const d = await orderApi.forShop({ status, page, limit: 10 });
      if (id !== rid.current) return;
      setS((x) => ({ items: page === 1 ? d.orders : [...x.items, ...d.orders], page, pages: d.pagination.pages, loading: false, more: false, error: null }));
    } catch (e) {
      if (id === rid.current) setS((x) => ({ ...x, loading: false, more: false, error: getErrorMessage(e) }));
    }
  };
  useEffect(() => { load(1); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [status]);
  useDataChanged(() => load(1));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Orders" subtitle="Pickup orders from customers" />
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
        {TABS.map(([k, l]) => <button key={k} className={`chip ${status === k ? 'chip-active' : ''}`} onClick={() => setSp(k === 'active' ? {} : { status: k })}>{l}</button>)}
      </div>
      {s.error ? <ErrorState message={s.error} onRetry={() => load(1)} /> : s.loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : s.items.length === 0 ? (
        <EmptyState icon="📭" title="No orders here" message="New customer orders will appear in this list." />
      ) : (
        <>
          <div className="space-y-3">{s.items.map((o) => <OrderCard key={o._id} order={o} to={`/shop/orders/${o._id}`} party={o.customer?.name} />)}</div>
          {s.page < s.pages && <div className="mt-6 text-center"><button className="btn-secondary" onClick={() => load(s.page + 1)} disabled={s.more}>{s.more ? <Spinner /> : 'Load more'}</button></div>}
        </>
      )}
    </div>
  );
}
