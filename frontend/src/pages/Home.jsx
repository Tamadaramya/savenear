import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiSearch, FiMapPin } from 'react-icons/fi';
import ProductRail from '../components/ProductRail.jsx';
import ShopCard from '../components/ShopCard.jsx';
import { Select } from '../components/Form.jsx';
import { Skeleton } from '../components/Feedback.jsx';
import { useUserLocation } from '../context/LocationContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import { shopApi } from '../services/endpoints.js';
import { CATEGORIES, CATEGORY_EMOJI } from '../utils/constants.js';

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { loc, openSheet, detect, status } = useUserLocation();
  const [q, setQ] = useState('');
  const [selectedSection, setSelectedSection] = useState('deals');
  const nearbyRadiusKm = user?.nearbyRadiusKm ?? 20;
  const locality = user?.role === 'shopkeeper'
    ? ''
    : user?.city?.trim() || (loc?.label && loc.label !== 'Current location' ? loc.label : '');
  const geo = loc ? { lat: loc.lat, lng: loc.lng } : {};
  const geoKey = loc ? `${loc.lat},${loc.lng}` : 'none';
  const shops = useFetch(
    () => shopApi.list({ ...geo, limit: 6, ...(loc ? { radius: 50 } : {}) }),
    [geoKey],
    { enabled: selectedSection === 'shops' }
  );
  const sections = [
    { id: 'deals', label: 'Deals near you' },
    ...(loc ? [
      { id: 'expiring', label: 'Expiring soon' },
      { id: 'discounts', label: 'Best discounts' },
      { id: 'recent', label: 'Recently added' },
    ] : []),
    ...(locality ? [{ id: 'locality', label: `Products in ${locality}` }] : []),
    { id: 'shops', label: loc ? 'Nearby shops' : 'Shops' },
  ];

  useEffect(() => {
    if (!sections.some((section) => section.id === selectedSection)) {
      setSelectedSection('deals');
    }
  }, [sections.map((section) => section.id).join('|'), selectedSection]);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/search${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white shadow-lg md:p-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">Near-expiry deals around you</p>
        <h1 className="mt-1 text-2xl font-extrabold leading-tight md:text-4xl">Save food.<br />Save money.</h1>
        <form onSubmit={submit} className="mt-4 flex max-w-xl gap-2">
          <div className="relative flex-1">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, brands or shops" className="input border-0 pl-10" aria-label="Search" />
          </div>
          <button className="btn bg-amber-400 text-gray-900 hover:bg-amber-300">Search</button>
        </form>
        <button onClick={openSheet} className="mt-3 flex items-center gap-1.5 text-sm text-brand-100 underline-offset-2 hover:underline">
          <FiMapPin /> {loc ? `Showing deals near ${loc.label}` : 'Set your location for nearby deals'}
        </button>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Shop by category</h2>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {CATEGORIES.map((c) => (
            <Link key={c} to={`/search?category=${encodeURIComponent(c)}`} className="chip"><span>{CATEGORY_EMOJI[c]}</span> {c}</Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 max-w-md">
          <Select
            label="Choose what to explore"
            value={selectedSection}
            onChange={(event) => setSelectedSection(event.target.value)}
          >
            {sections.map((section) => <option key={section.id} value={section.id}>{section.label}</option>)}
          </Select>
        </div>

        {selectedSection === 'deals' && (loc ? (
          <ProductRail title="Deals near you" params={{ ...geo, sort: 'distance', radius: nearbyRadiusKm }} to="/search?sort=distance" emptyText={`No deals within ${nearbyRadiusKm} km right now. Try a wider radius in your account settings.`} />
        ) : (
          <div className="card flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold">See deals closest to you</h2>
              <p className="text-sm text-gray-500">Allow location access, or enter your city, area or PIN code.</p>
            </div>
            <div className="flex gap-2">
              <button className="btn-primary" onClick={detect} disabled={status === 'locating'}>Use my location</button>
              <button className="btn-secondary" onClick={openSheet}>Enter manually</button>
            </div>
          </div>
        ))}
        {selectedSection === 'expiring' && loc && (
          <ProductRail title="Expiring soon" params={{ ...geo, radius: nearbyRadiusKm, sort: 'expiry' }} to="/search?sort=expiry" />
        )}
        {selectedSection === 'discounts' && loc && (
          <ProductRail title="Best discounts" params={{ ...geo, radius: nearbyRadiusKm, sort: 'discount' }} to="/search?sort=discount" />
        )}
        {selectedSection === 'recent' && loc && (
          <ProductRail title="Recently added" params={{ ...geo, radius: nearbyRadiusKm, sort: 'newest' }} to="/search?sort=newest" />
        )}
        {selectedSection === 'locality' && locality && (
          <ProductRail
            title={`Products in ${locality}`}
            params={{ location: locality, sort: 'newest' }}
            to={`/search?location=${encodeURIComponent(locality)}&sort=newest`}
            emptyText={`No available products were found in ${locality}.`}
          />
        )}
        {selectedSection === 'shops' && (
          <section>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="text-lg font-bold">{loc ? 'Nearby shops' : 'Shops'}</h2>
              <Link to="/shops" className="text-sm font-semibold text-brand-700">See all</Link>
            </div>
            {shops.loading && !shops.data ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
            ) : (shops.data?.shops || []).length === 0 ? (
              <p className="card px-4 py-6 text-center text-sm text-gray-500">No shops found nearby yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shops.data.shops.map((s) => <ShopCard key={s._id} shop={s} />)}</div>
            )}
          </section>
        )}
      </section>
    </div>
  );
}
