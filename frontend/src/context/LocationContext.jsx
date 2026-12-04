import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { geoApi } from '../services/endpoints.js';
import { useAuth } from './AuthContext.jsx';

const KEY = 'savenear_location';
const ASKED = 'savenear_location_asked';
const LocationContext = createContext(null);
export const useUserLocation = () => useContext(LocationContext);

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};

export function LocationProvider({ children }) {
  const { user, loading } = useAuth();
  const [loc, setLoc] = useState(read);
  const [status, setStatus] = useState('idle'); // idle | locating | denied | unsupported
  const [sheetOpen, setSheetOpen] = useState(false);

  const save = useCallback((next) => {
    setLoc(next);
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  }, []);

  const setManual = useCallback((r) => {
    save({ lat: r.lat, lng: r.lng, label: r.city || r.label?.split(',')[0] || 'Selected location' });
    setStatus('idle');
    setSheetOpen(false);
  }, [save]);

  const detect = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('unsupported');
      setSheetOpen(true);
      return;
    }
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        save({ lat, lng, label: 'Current location' });
        setStatus('idle');
        setSheetOpen(false);
        try {
          const { result } = await geoApi.reverse(lat, lng);
          if (result) save({ lat, lng, label: result.city || 'Current location' });
        } catch {
          /* label is best-effort */
        }
      },
      () => {
        setStatus('denied');
        setSheetOpen(true); // let the user type a city / area / PIN instead
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 }
    );
  }, [save]);

  // Ask for permission once on first visit
  useEffect(() => {
    if (loading || loc || localStorage.getItem(ASKED)) return;
    if (user && user.role !== 'customer') return;
    localStorage.setItem(ASKED, '1');
    detect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading]);

  // Fall back to the location saved on the customer's profile
  useEffect(() => {
    if (!loc && user?.role === 'customer' && user.location?.coordinates) {
      const [lng, lat] = user.location.coordinates;
      save({ lat, lng, label: user.city || 'Saved location' });
    }
  }, [user, loc, save]);

  const value = useMemo(
    () => ({ loc, status, sheetOpen, detect, setManual, clear: () => save(null), openSheet: () => setSheetOpen(true), closeSheet: () => setSheetOpen(false) }),
    [loc, status, sheetOpen, detect, setManual, save]
  );
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}
