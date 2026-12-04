import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validCoords } from '../utils/geo.js';

const cache = new Map();

async function nominatim(endpoint, params) {
  const key = endpoint + JSON.stringify(params);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < 60 * 60 * 1000) return hit.v;

  const url = new URL(`https://nominatim.openstreetmap.org/${endpoint}`);
  Object.entries({ format: 'jsonv2', addressdetails: 1, ...params }).forEach(([k, v]) => url.searchParams.set(k, v));
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'SaveNear/1.0 (near-expiry marketplace)', 'Accept-Language': 'en' },
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error(`status ${r.status}`);
    const v = await r.json();
    if (cache.size > 500) cache.clear();
    cache.set(key, { v, t: Date.now() });
    return v;
  } catch {
    throw new ApiError(502, 'Location lookup is unavailable right now. Please enter coordinates manually.');
  } finally {
    clearTimeout(timer);
  }
}

const shape = (r) => {
  const a = r.address || {};
  return {
    label: r.display_name,
    lat: Number(r.lat),
    lng: Number(r.lon),
    city: a.city || a.town || a.village || a.suburb || a.county || a.state_district || '',
    state: a.state || '',
    pincode: a.postcode ? String(a.postcode).replace(/\s/g, '') : '',
  };
};

export const geocode = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 3) throw new ApiError(400, 'Enter at least 3 characters');
  const results = await nominatim('search', { q, countrycodes: 'in', limit: 5 });
  res.json({ success: true, results: results.map(shape) });
});

export const reverseGeocode = asyncHandler(async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  if (!validCoords(lat, lng)) throw new ApiError(400, 'Valid lat and lng are required');
  const r = await nominatim('reverse', { lat: lat.toFixed(5), lon: lng.toFixed(5), zoom: 16 });
  res.json({ success: true, result: r?.address ? shape(r) : null });
});
