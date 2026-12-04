import { Link } from 'react-router-dom';
import { FiChevronRight } from 'react-icons/fi';
import { StatusBadge } from './Badges.jsx';
import { money, formatDateTime } from '../utils/format.js';

export default function OrderCard({ order, to, party }) {
  const names = order.items.map((i) => `${i.name} x${i.quantity}`);
  return (
    <Link to={to} className="card block p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-gray-500">{order.orderNumber}</p>
          <p className="truncate font-semibold">{party}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-gray-600">{names.join(', ')}</p>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-gray-500">{formatDateTime(order.createdAt)}</span>
        <span className="flex items-center gap-1 font-bold text-brand-700">{money(order.totalAmount)} <FiChevronRight className="text-gray-400" /></span>
      </div>
    </Link>
  );
}
