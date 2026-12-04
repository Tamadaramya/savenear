import { FiClock } from 'react-icons/fi';
import { daysLeft, expiryTone, expiryLabel, TONE_CLASSES } from '../utils/format.js';
import { ORDER_STATUS } from '../utils/constants.js';

export const DiscountBadge = ({ pct, className = '' }) =>
  pct > 0 ? (
    <span className={`rounded-lg bg-red-600 px-2 py-1 text-xs font-bold text-white shadow ${className}`}>{pct}% OFF</span>
  ) : null;

export function ExpiryBadge({ date, className = '' }) {
  const days = daysLeft(date);
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${TONE_CLASSES[expiryTone(days)]} ${className}`}>
      <FiClock /> {expiryLabel(days)}
    </span>
  );
}

export function StatusBadge({ status }) {
  const s = ORDER_STATUS[status] || { label: status, cls: 'bg-gray-100 text-gray-700' };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.cls}`}>{s.label}</span>;
}
