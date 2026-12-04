import { DEFAULT_NEARBY_RADIUS_KM, MAX_NEARBY_RADIUS_KM } from './constants.js';

export const toPoint = (lat, lng) => ({ type: 'Point', coordinates: [Number(lng), Number(lat)] });

export const validCoords = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

export const hasCoordInput = (lat, lng) =>
  lat !== undefined && lat !== null && lat !== '' && lng !== undefined && lng !== null && lng !== '';

export const haversineKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const effectiveNearbyRadiusKm = (requested, maxRadius = DEFAULT_NEARBY_RADIUS_KM) => {
  const parsedMax = Number(maxRadius);
  const ceiling = Number.isFinite(parsedMax) && parsedMax >= 1 && parsedMax <= MAX_NEARBY_RADIUS_KM
    ? parsedMax
    : DEFAULT_NEARBY_RADIUS_KM;
  const parsedRequest = Number(requested);
  return Number.isFinite(parsedRequest) && parsedRequest > 0
    ? Math.min(parsedRequest, ceiling)
    : ceiling;
};
