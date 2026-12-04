const TZ = 'Asia/Kolkata';

export const money = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0);

export const formatDate = (d) =>
  d ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }).format(new Date(d)) : '-';

export const formatDateTime = (d) =>
  d
    ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: TZ }).format(new Date(d))
    : '-';

const ymd = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(d));

/** Value for <input type="date"> in the shop's timezone */
export const toInputDate = (d) => (d ? ymd(d) : '');
export const todayInput = () => ymd(new Date());

/** Calendar days until expiry (0 = today, negative = already expired) */
export const daysLeft = (d) => Math.round((Date.parse(ymd(d)) - Date.parse(ymd(new Date()))) / 86400000);

export const expiryTone = (days) => (days < 0 ? 'expired' : days <= 3 ? 'red' : days <= 7 ? 'orange' : 'green');

export const expiryLabel = (days) =>
  days < 0 ? 'Expired' : days === 0 ? 'Expires today' : days === 1 ? 'Expires tomorrow' : `${days} days left`;

export const TONE_CLASSES = {
  expired: 'bg-gray-200 text-gray-600',
  red: 'bg-red-100 text-red-700',
  orange: 'bg-orange-100 text-orange-700',
  green: 'bg-brand-100 text-brand-800',
};

export const formatDistance = (km) => (km == null ? '' : km < 1 ? `${Math.max(1, Math.round(km * 1000))} m` : `${km.toFixed(1)} km`);

export const discountPct = (orig, disc) =>
  orig > 0 && disc > 0 && disc < orig ? Math.round(((orig - disc) / orig) * 100) : 0;
