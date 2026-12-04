import { Link } from 'react-router-dom';
import { FiMapPin, FiPlus } from 'react-icons/fi';
import ProductImage from './ProductImage.jsx';
import QuantityStepper from './QuantityStepper.jsx';
import { DiscountBadge, ExpiryBadge } from './Badges.jsx';
import { useCart } from '../context/CartContext.jsx';
import { money, formatDistance } from '../utils/format.js';

export default function ProductCard({ product: p }) {
  const { add, setQty, remove, qtyOf, busy } = useCart();
  const inCart = qtyOf(p._id);
  const to = `/products/${p._id}`;
  const shopName = p.shop?.name || p.shopName;

  const change = (n) => (n <= 0 ? remove(p._id) : setQty(p._id, n));

  return (
    <article className="card flex h-full flex-col overflow-hidden">
      <Link to={to} className="relative block">
        <ProductImage src={p.image} alt={p.name} category={p.category} />
        <DiscountBadge pct={p.discountPercentage} className="absolute left-2 top-2" />
        <ExpiryBadge date={p.expiryDate} className="absolute bottom-2 left-2 shadow-sm" />
      </Link>
      <div className="flex flex-1 flex-col p-3">
        <Link to={to}>
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{p.name}</h3>
        </Link>
        <p className="mt-1 flex items-center gap-1 truncate text-xs text-gray-500">
          <FiMapPin className="shrink-0" />
          <span className="truncate">{shopName}</span>
          {p.distanceKm != null && <span className="shrink-0">· {formatDistance(p.distanceKm)}</span>}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-base font-bold text-brand-700">{money(p.discountedPrice)}</span>
              <span className="text-xs text-gray-400 line-through">{money(p.originalPrice)}</span>
            </div>
            <p className="text-[11px] text-gray-500">{p.quantity} left</p>
          </div>
          {inCart > 0 ? (
            <QuantityStepper value={inCart} min={0} max={p.quantity} onChange={change} disabled={busy} />
          ) : (
            <button className="btn-icon shrink-0" onClick={() => add(p._id)} disabled={busy} aria-label={`Add ${p.name} to cart`}>
              <FiPlus />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
