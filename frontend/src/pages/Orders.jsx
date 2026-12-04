import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import OrderCard from '../components/OrderCard.jsx';
import { EmptyState, ErrorState, Skeleton, Spinner } from '../components/Feedback.jsx';
import { orderApi } from '../services/endpoints.js';
import { useDataChanged } from '../services/tabSync.js';
import { getErrorMessage } from '../utils/errors.js';

export default function Orders() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') === 'past' ? 'past' : 'active';
  const [s, setS] = useState({ items: [], page: 1, pages: 1, loading: true, more: false, error: null });
  const rid = useRef(0);

  const load = async (page) => {
    const id = ++rid.current;
    setS((x) => (page === 1 ? { ...x, loading: true, error: null } : { ...x, more: true }));
    try {
      const d = await orderApi.mine({ status: tab, page, limit: 10 });
      if (id !== rid.current) return;
      setS((x) => ({ items: page === 1 ? d.orders : [...x.items, ...d.orders], page, pages: d.pagination.pages, loading: false, more: false, error: null }));
    } catch (e) {
      if (id === rid.current) setS((x) => ({ ...x, loading: false, more: false, error: getErrorMessage(e) }));
    }
  };
  useEffect(() => { load(1); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [tab]);
  useDataChanged(() => load(1));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="My orders" />
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 text-sm font-semibold">
        {[['active', 'Active'], ['past', 'Past']].map(([k, l]) => (
          <button key={k} onClick={() => setSp(k === 'active' ? {} : { tab: k })} className={`rounded-lg py-2 ${tab === k ? 'bg-white text-brand-700 shadow' : 'text-gray-500'}`}>{l}</button>
        ))}
      </div>
      {s.error ? <ErrorState message={s.error} onRetry={() => load(1)} /> : s.loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : s.items.length === 0 ? (
        <EmptyState icon="📦" title={tab === 'active' ? 'No active orders' : 'No past orders'} message="Orders you place will show up here." action={<Link to="/search" className="btn-primary">Find deals</Link>} />
      ) : (
        <>
          <div className="space-y-3">{s.items.map((o) => <OrderCard key={o._id} order={o} to={`/orders/${o._id}`} party={o.shop?.name} />)}</div>
          {s.page < s.pages && <div className="mt-6 text-center"><button className="btn-secondary" onClick={() => load(s.page + 1)} disabled={s.more}>{s.more ? <Spinner /> : 'Load more'}</button></div>}
        </>
      )}
    </div>
  );
}
