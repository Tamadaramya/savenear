import { useState } from 'react';
import { FiCrosshair, FiSearch, FiCheckCircle } from 'react-icons/fi';
import { geoApi } from '../services/endpoints.js';
import { getErrorMessage } from '../utils/errors.js';
import { Input } from './Form.jsx';
import { Spinner } from './Feedback.jsx';

/** Form control to set latitude/longitude: current position, address search, or manual entry. */
export default function LocationPicker({ latitude, longitude, onChange, onAddress, error, label = 'Location' }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  const apply = (lat, lng, addr) => {
    onChange({ latitude: Number(lat).toFixed(6), longitude: Number(lng).toFixed(6) });
    if (addr) onAddress?.(addr);
  };

  const useCurrent = () => {
    if (!navigator.geolocation) return setMsg('Geolocation is not supported on this device');
    setBusy(true);
    setMsg('');
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        apply(coords.latitude, coords.longitude);
        try {
          const { result } = await geoApi.reverse(coords.latitude, coords.longitude);
          if (result) onAddress?.(result);
        } catch {
          /* optional */
        }
        setMsg('Location captured');
        setBusy(false);
      },
      () => {
        setMsg('Permission denied. Search an address or enter coordinates manually.');
        setBusy(false);
      },
      { timeout: 10000 }
    );
    return undefined;
  };

  const search = async () => {
    if (query.trim().length < 3) return setMsg('Type at least 3 characters');
    setBusy(true);
    setMsg('');
    try {
      const { results: r } = await geoApi.search(query.trim());
      setResults(r);
      if (!r.length) setMsg('No matches found');
    } catch (e) {
      setMsg(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const has = latitude !== '' && latitude != null && longitude !== '' && longitude != null;

  return (
    <fieldset className="space-y-3 rounded-2xl bg-gray-50 p-3 ring-1 ring-gray-100">
      <legend className="px-1 text-sm font-medium text-gray-700">{label} <span className="text-red-500">*</span></legend>
      <button type="button" className="btn-secondary w-full" onClick={useCurrent} disabled={busy}>
        {busy ? <Spinner /> : <FiCrosshair />} Use my current location
      </button>
      <div className="flex gap-2">
        <input className="input" placeholder="Search address, area or PIN code" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), search())} />
        <button type="button" className="btn-secondary px-4" onClick={search} disabled={busy} aria-label="Search"><FiSearch /></button>
      </div>
      {results.length > 0 && (
        <ul className="max-h-44 divide-y divide-gray-100 overflow-y-auto rounded-xl bg-white ring-1 ring-gray-100">
          {results.map((r) => (
            <li key={`${r.lat}${r.lng}`}>
              <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-brand-50" onClick={() => { apply(r.lat, r.lng, r); setResults([]); setMsg('Location selected'); }}>
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Input label="Latitude" inputMode="decimal" value={latitude ?? ''} onChange={(e) => onChange({ latitude: e.target.value, longitude })} placeholder="14.4426" />
        <Input label="Longitude" inputMode="decimal" value={longitude ?? ''} onChange={(e) => onChange({ latitude, longitude: e.target.value })} placeholder="79.9865" />
      </div>
      {msg && <p className="text-xs text-gray-600">{msg}</p>}
      {has && !error && <p className="flex items-center gap-1 text-xs text-brand-700"><FiCheckCircle /> Coordinates set</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </fieldset>
  );
}
