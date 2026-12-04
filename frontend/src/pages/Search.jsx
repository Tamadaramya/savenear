import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiSearch, FiSliders } from 'react-icons/fi';
import ProductCard from '../components/ProductCard.jsx';
import BottomSheet from '../components/BottomSheet.jsx';
import { Input, Select } from '../components/Form.jsx';
import { EmptyState, ErrorState, ProductSkeleton, Spinner } from '../components/Feedback.jsx';
import { useUserLocation } from '../context/LocationContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { productApi } from '../services/endpoints.js';
import { useDataChanged } from '../services/tabSync.js';
import { getErrorMessage } from '../utils/errors.js';
import { CATEGORIES, RADIUS_OPTIONS } from '../utils/constants.js';

const FILTER_KEYS = ['category', 'radius', 'minPrice', 'maxPrice', 'minDiscount', 'expiresWithin', 'shop', 'location'];

export default function Search() {
  const [sp, setSp] = useSearchParams();
  const { loc, openSheet } = useUserLocation();
  const { user } = useAuth();
  const nearbyRadiusKm = user?.nearbyRadiusKm ?? 20;
  const radiusOptions = [...new Set([...RADIUS_OPTIONS.filter((radius) => radius < nearbyRadiusKm), nearbyRadiusKm])].sort((a, b) => a - b);
  const [text, setText] = useState(sp.get('q') || '');
  const debounced = useDebounce(text, 450);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({});
  const [state, setState] = useState({ items: [], page: 1, pages: 1, total: 0, loading: true, more: false, error: null });
  const reqId = useRef(0);

  // keep URL in sync with the search box
  useEffect(() => {
    const next = new URLSearchParams(sp);
    if (debounced.trim()) next.set('q', debounced.trim());
    else next.delete('q');
    if (next.toString() !== sp.toString()) setSp(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const paramsKey = sp.toString();
  const buildParams = (page) => {
    const p = Object.fromEntries(sp);
    const hasPlaceSearch = (p.location?.trim().length || 0) >= 3;
    if (hasPlaceSearch) {
      delete p.lat;
      delete p.lng;
      delete p.radius;
    } else {
      if (loc) { p.lat = loc.lat; p.lng = loc.lng; }
      else { delete p.lat; delete p.lng; }
      const requestedRadius = Number(p.radius);
      p.radius = Number.isFinite(requestedRadius) && requestedRadius > 0
        ? Math.min(requestedRadius, nearbyRadiusKm)
        : nearbyRadiusKm;
    }
    if (!p.sort) p.sort = loc && !hasPlaceSearch ? 'distance' : 'newest';
    return { ...p, page, limit: 12 };
  };

  const load = async (page) => {
    const id = ++reqId.current;
    setState((s) => (page === 1 ? { ...s, loading: true, error: null } : { ...s, more: true }));
    try {
      const d = await productApi.list(buildParams(page));
      if (id !== reqId.current) return;
      setState((s) => ({
        items: page === 1 ? d.products : [...s.items, ...d.products],
        page: d.pagination.page, pages: d.pagination.pages, total: d.pagination.total, loading: false, more: false, error: null,
      }));
    } catch (e) {
      if (id === reqId.current) setState((s) => ({ ...s, loading: false, more: false, error: getErrorMessage(e) }));
    }
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey, loc?.lat, loc?.lng, nearbyRadiusKm]);
  useDataChanged(() => load(1));

  const activeCount = FILTER_KEYS.filter((k) => sp.get(k)).length;
  const openFilters = () => { setDraft(Object.fromEntries(sp)); setOpen(true); };
  const setD = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  const apply = () => {
    const next = new URLSearchParams();
    Object.entries(draft).forEach(([k, v]) => { if (v !== '' && v != null) next.set(k, v); });
    setSp(next);
    setOpen(false);
  };
  const clearAll = () => { setDraft({ q: draft.q }); };

  return (
    <div>
      <div className="sticky z-20 -mx-4 bg-gray-50/95 px-4 pb-3 pt-1 backdrop-blur" style={{ top: 'calc(3.5rem + env(safe-area-inset-top))' }}>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-10" placeholder="Search products, brands or shops" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search" />
          </div>
          <button onClick={openFilters} className="btn-secondary relative px-4" aria-label="Filters">
            <FiSliders />
            {activeCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[11px] text-white">{activeCount}</span>}
          </button>
        </div>
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
          {[['', 'Nearest'], ['expiry', 'Expiring soon'], ['discount', 'Biggest discount'], ['price_asc', 'Price: low'], ['newest', 'Newest']].map(([v, l]) => {
            const current = sp.get('sort') || (loc ? '' : 'newest');
            const active = current === v;
            return (
              <button key={l} disabled={v === '' && !loc} className={`chip ${active ? 'chip-active' : ''} disabled:opacity-40`} onClick={() => { const n = new URLSearchParams(sp); if (v) n.set('sort', v); else n.delete('sort'); setSp(n); }}>{l}</button>
            );
          })}
        </div>
      </div>

      {!loc && (
        <button onClick={openSheet} className="mb-3 w-full rounded-xl bg-amber-50 px-4 py-3 text-left text-sm text-amber-800 ring-1 ring-amber-200">
          Set your location for nearby results, or use Filters to search another area, city or PIN code.
        </button>
      )}
      <p className="mb-3 text-xs text-gray-500">
        Nearby results use your {nearbyRadiusKm} km account radius. To explore elsewhere, search an area, city or PIN code in Filters.
      </p>

      {state.error ? (
        <ErrorState message={state.error} onRetry={() => load(1)} />
      ) : state.loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <ProductSkeleton key={i} />)}</div>
      ) : state.items.length === 0 ? (
        <EmptyState icon="🔍" title="No deals found" message="Try a different search, adjust your nearby radius in your account, or search another area, city or PIN code in Filters." action={activeCount > 0 && <button className="btn-secondary" onClick={() => { const n = new URLSearchParams(); if (sp.get('q')) n.set('q', sp.get('q')); setSp(n); }}>Clear filters</button>} />
      ) : (
        <>
          <p className="mb-3 text-sm text-gray-500">{state.total} deal{state.total === 1 ? '' : 's'} found</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{state.items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
          {state.page < state.pages && (
            <div className="mt-6 text-center">
              <button className="btn-secondary" onClick={() => load(state.page + 1)} disabled={state.more}>{state.more ? <Spinner /> : 'Load more'}</button>
            </div>
          )}
        </>
      )}

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Filters"
        footer={<div className="flex gap-3"><button className="btn-secondary flex-1" onClick={clearAll}>Reset</button><button className="btn-primary flex-1" onClick={apply}>Show results</button></div>}
      >
        <div className="space-y-4">
          <Select label="Category" value={draft.category || ''} onChange={(e) => setD('category', e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>
          <div>
            <span className="mb-1 block text-sm font-medium text-gray-700">Distance {!loc && <span className="text-xs font-normal text-gray-400">(set location first)</span>}</span>
            <div className="flex flex-wrap gap-2">
              <button className={`chip ${!draft.radius ? 'chip-active' : ''}`} onClick={() => setD('radius', '')}>Up to {nearbyRadiusKm} km</button>
              {radiusOptions.filter((r) => r < nearbyRadiusKm).map((r) => (
                <button key={r} disabled={!loc} className={`chip disabled:opacity-40 ${String(draft.radius) === String(r) ? 'chip-active' : ''}`} onClick={() => setD('radius', r)}>{r} km</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Min price (Rs)" type="number" inputMode="decimal" min="0" value={draft.minPrice || ''} onChange={(e) => setD('minPrice', e.target.value)} />
            <Input label="Max price (Rs)" type="number" inputMode="decimal" min="0" value={draft.maxPrice || ''} onChange={(e) => setD('maxPrice', e.target.value)} />
          </div>
          <Select label="Minimum discount" value={draft.minDiscount || ''} onChange={(e) => setD('minDiscount', e.target.value)}>
            <option value="">Any</option>
            {[10, 20, 30, 40, 50, 60].map((d) => <option key={d} value={d}>{d}% or more</option>)}
          </Select>
          <Select label="Expiry date" value={draft.expiresWithin || ''} onChange={(e) => setD('expiresWithin', e.target.value)}>
            <option value="">Any</option>
            <option value="3">Within 3 days</option>
            <option value="7">Within 7 days</option>
            <option value="14">Within 14 days</option>
            <option value="30">Within 30 days</option>
          </Select>
          <Input label="Shop name" value={draft.shop || ''} onChange={(e) => setD('shop', e.target.value)} />
          <Input label="Area, city or PIN code" hint="Enter at least 3 characters to search outside your nearby radius." value={draft.location || ''} onChange={(e) => setD('location', e.target.value)} />
        </div>
      </BottomSheet>
    </div>
  );
}
