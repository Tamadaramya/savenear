import { Link } from 'react-router-dom';
import { FiMapPin, FiShoppingBag, FiStar } from 'react-icons/fi';
import { formatDistance } from '../utils/format.js';

export default function ShopCard({ shop }) {
  return (
    <Link to={`/shops/${shop._id}`} className="card flex items-center gap-3 p-3">
      {shop.image ? (
        <img src={shop.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" loading="lazy" />
      ) : (
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-2xl">🏪</div>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold">{shop.name}</h3>
        <p className="flex items-center gap-1 truncate text-xs text-gray-500">
          <FiMapPin className="shrink-0" /> {shop.address}, {shop.city}
        </p>
        <p className="mt-1 flex items-center gap-3 text-xs">
          {shop.distanceKm != null && <span className="font-semibold text-brand-700">{formatDistance(shop.distanceKm)} away</span>}
          <span className="flex items-center gap-1 text-gray-500"><FiShoppingBag /> {shop.availableProducts ?? 0} deals</span>
          {shop.reviewCount > 0 && <span className="flex items-center gap-1 text-amber-700"><FiStar className="fill-current" /> {shop.averageRating.toFixed(1)} ({shop.reviewCount})</span>}
        </p>
      </div>
    </Link>
  );
}
