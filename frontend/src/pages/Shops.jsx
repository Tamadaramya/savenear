import { useEffect, useRef, useState } from 'react';
import { FiSearch, FiMap, FiList } from 'react-icons/fi';
import PageHeader from '../components/PageHeader.jsx';
import ShopCard from '../components/ShopCard.jsx';
import { EmptyState, ErrorState, Skeleton, Spinner } from '../components/Feedback.jsx';
import { useUserLocation } from '../context/LocationContext.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { shopApi } from '../services/endpoints.js';
import { useDataChanged } from '../services/tabSync.js';
import { getErrorMessage } from '../utils/errors.js';
import ShopMap from '../components/ShopMap.jsx';

export default function Shops() {
  const { loc } = useUserLocation();
  const [q, setQ] = useState('');
  const dq = useDebounce(q, 400);
  const [s, setS] = useState({ items: [], page: 1, pages: 1, loading: true, more: false, error: null });
  const [view, setView] = useState('list');
  const rid = useRef(0);

  const load = async (page) => {
    const id = ++rid.current;
    setS((x) => (page === 1 ? { ...x, loading: true, error: null } : { ...x, more: true }));
    try {
      const params = { page, limit: 12, ...(dq.trim() ? { q: dq.trim() } : {}), ...(loc ? { lat: loc.lat, lng: loc.lng } : {}) };
      const d = await shopApi.list(params);
      if (id !== rid.current) return;
      setS((x) => ({ items: page === 1 ? d.shops : [...x.items, ...d.shops], page, pages: d.pagination.pages, loading: false, more: false, error: null }));
    } catch (e) {
      if (id === rid.current) setS((x) => ({ ...x, loading: false, more: false, error: getErrorMessage(e) }));
    }
  };
  useEffect(() => { load(1); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [dq, loc?.lat, loc?.lng]);
  useDataChanged(() => load(1));

  return (
    <div>
      <PageHeader title="Shops" subtitle={loc ? `Sorted by distance from ${loc.label}` : 'Set your location to sort by distance'} />
      <div className="relative mb-4">
        <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input className="input pl-10" placeholder="Search shops by name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search shops" />
      </div>
      <div className="mb-4 flex justify-end gap-2">
        <button className={`chip ${view === 'list' ? 'chip-active' : ''}`} onClick={() => setView('list')}><FiList /> List</button>
        <button className={`chip ${view === 'map' ? 'chip-active' : ''}`} onClick={() => setView('map')}><FiMap /> Map</button>
      </div>
      {s.error ? <ErrorState message={s.error} onRetry={() => load(1)} /> : s.loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : s.items.length === 0 ? (
        <EmptyState icon="🏪" title="No shops found" message="Try a different name." />
      ) : view === 'map' ? (
        <>
          <ShopMap shops={s.items} location={loc} />
          {s.page < s.pages && <div className="mt-4 text-center"><button className="btn-secondary" onClick={() => load(s.page + 1)} disabled={s.more}>{s.more ? <Spinner /> : 'Load more shops on map'}</button></div>}
        </>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{s.items.map((x) => <ShopCard key={x._id} shop={x} />)}</div>
          {s.page < s.pages && <div className="mt-6 text-center"><button className="btn-secondary" onClick={() => load(s.page + 1)} disabled={s.more}>{s.more ? <Spinner /> : 'Load more'}</button></div>}
        </>
      )}
    </div>
  );
}
