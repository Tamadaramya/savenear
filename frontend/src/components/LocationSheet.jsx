import { useState } from 'react';
import { FiCrosshair, FiMapPin, FiSearch } from 'react-icons/fi';
import BottomSheet from './BottomSheet.jsx';
import { Spinner } from './Feedback.jsx';
import { useUserLocation } from '../context/LocationContext.jsx';
import { geoApi } from '../services/endpoints.js';
import { getErrorMessage } from '../utils/errors.js';

export default function LocationSheet() {
  const { sheetOpen, closeSheet, detect, setManual, status, loc } = useUserLocation();
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const search = async (e) => {
    e.preventDefault();
    if (q.trim().length < 3) return setError('Enter at least 3 characters');
    setBusy(true);
    setError('');
    try {
      const { results: r } = await geoApi.search(q.trim());
      setResults(r);
      if (!r.length) setError('No places found. Try a nearby city or PIN code.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <BottomSheet open={sheetOpen} onClose={closeSheet} title="Choose your location">
      <p className="text-sm text-gray-600">
        {status === 'denied'
          ? 'Location permission was denied. Enter your city, area or PIN code to see nearby deals.'
          : 'We use your location to show shops and deals closest to you.'}
      </p>
      <button className="btn-primary mt-4 w-full" onClick={detect} disabled={status === 'locating'}>
        {status === 'locating' ? <Spinner /> : <FiCrosshair />} Use my current location
      </button>
      <div className="my-4 flex items-center gap-3 text-xs text-gray-400"><span className="h-px flex-1 bg-gray-200" /> or <span className="h-px flex-1 bg-gray-200" /></div>
      <form onSubmit={search} className="flex gap-2">
        <input className="input" placeholder="City, area or PIN code" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="postal-code" />
        <button className="btn-secondary px-4" disabled={busy} aria-label="Search">{busy ? <Spinner /> : <FiSearch />}</button>
      </form>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      <ul className="mt-3 divide-y divide-gray-100">
        {results.map((r) => (
          <li key={`${r.lat}${r.lng}`}>
            <button className="flex w-full items-start gap-2 py-3 text-left text-sm hover:text-brand-700" onClick={() => setManual(r)}>
              <FiMapPin className="mt-0.5 shrink-0" /> {r.label}
            </button>
          </li>
        ))}
      </ul>
      {loc && <p className="mt-3 text-xs text-gray-500">Current: {loc.label}</p>}
    </BottomSheet>
  );
}
