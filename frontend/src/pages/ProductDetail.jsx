import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiMapPin, FiPhone, FiNavigation, FiMessageCircle, FiClock, FiBox } from 'react-icons/fi';
import ProductImage from '../components/ProductImage.jsx';
import QuantityStepper from '../components/QuantityStepper.jsx';
import BottomSheet from '../components/BottomSheet.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { DiscountBadge } from '../components/Badges.jsx';
import { EmptyState, ErrorState, FullPageSpinner } from '../components/Feedback.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useUserLocation } from '../context/LocationContext.jsx';
import useFetch from '../hooks/useFetch.js';
import { productApi } from '../services/endpoints.js';
import { money, formatDate, daysLeft, expiryTone, expiryLabel, formatDistance, TONE_CLASSES } from '../utils/format.js';

export default function ProductDetail() {
  const { id } = useParams();
  const { loc } = useUserLocation();
  const { add, qtyOf, busy } = useCart();
  const [qty, setQty] = useState(1);
  const [contact, setContact] = useState(false);
  const { data, loading, error, reload } = useFetch(() => productApi.get(id, loc ? { lat: loc.lat, lng: loc.lng } : undefined), [id, loc?.lat, loc?.lng]);

  if (loading && !data) return <FullPageSpinner />;
  if (error) {
    return (
      <>
        <PageHeader title="Product" back="/" />
        <EmptyState icon="🕒" title="This deal is no longer available" message={error} action={<Link to="/search" className="btn-primary">Browse other deals</Link>} />
      </>
    );
  }
  const p = data.product;
  const shop = p.shop;
  const days = daysLeft(p.expiryDate);
  const inCart = qtyOf(p._id);
  const maxQty = Math.max(0, p.quantity - inCart);
  const phone = shop?.phone;
  const [lng, lat] = shop?.location?.coordinates || [];

  return (
    <div className="mx-auto max-w-4xl pb-24 md:pb-0">
      <PageHeader title="Product details" back />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card relative overflow-hidden">
          <ProductImage src={p.image} alt={p.name} category={p.category} className="aspect-square md:aspect-[4/3]" />
          <DiscountBadge pct={p.discountPercentage} className="absolute left-3 top-3 text-sm" />
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{p.category}{p.brand ? ` · ${p.brand}` : ''}</p>
            <h1 className="mt-1 text-2xl font-bold leading-tight">{p.name}</h1>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-brand-700">{money(p.discountedPrice)}</span>
              <span className="text-gray-400 line-through">{money(p.originalPrice)}</span>
              <span className="text-sm font-semibold text-red-600">Save {money(p.originalPrice - p.discountedPrice)}</span>
            </div>
          </div>

          <div className={`flex items-center gap-3 rounded-2xl p-4 ${TONE_CLASSES[expiryTone(days)]}`}>
            <FiClock className="text-2xl" />
            <div>
              <p className="font-bold">{expiryLabel(days)}</p>
              <p className="text-sm opacity-80">Expires on {formatDate(p.expiryDate)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="card flex items-center gap-2 p-3"><FiBox className="text-brand-600" /><span><b>{p.quantity}</b> in stock</span></div>
            <div className="card flex items-center gap-2 p-3"><FiMapPin className="text-brand-600" /><span>{p.distanceKm != null ? `${formatDistance(p.distanceKm)} away` : 'Set location for distance'}</span></div>
          </div>

          {p.description && <p className="text-sm leading-relaxed text-gray-700">{p.description}</p>}

          <div className="card p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-xl">🏪</div>
              <div className="min-w-0 flex-1">
                <Link to={`/shops/${shop?._id}`} className="font-semibold hover:text-brand-700">{p.shopName || shop?.name}</Link>
                <p className="text-sm text-gray-500">{shop?.address}, {shop?.city}, {shop?.state} {shop?.pincode}</p>
                {phone && <p className="mt-1 text-sm text-gray-600">Phone: {phone}</p>}
              </div>
            </div>
            <button className="btn-secondary mt-3 w-full" onClick={() => setContact(true)}><FiPhone /> Contact shopkeeper</button>
          </div>

          <p className="text-xs text-gray-500">Pickup from the shop. Pay at the shop (cash on pickup).</p>

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white p-3 safe-bottom md:static md:z-auto md:border-0 md:bg-transparent md:p-0">
            <div className="mx-auto flex max-w-4xl items-center gap-3">
              {maxQty > 0 && <QuantityStepper value={qty} min={1} max={maxQty} onChange={setQty} />}
              <button
                className="btn-primary flex-1"
                disabled={busy || maxQty === 0}
                onClick={async () => { if (await add(p._id, Math.min(qty, maxQty))) setQty(1); }}
              >
                {maxQty === 0 ? 'Maximum quantity in cart' : `Add to cart · ${money(p.discountedPrice * Math.min(qty, maxQty))}`}
              </button>
            </div>
            {inCart > 0 && <p className="mt-1 text-center text-xs text-gray-500 md:text-left">{inCart} already in your <Link to="/cart" className="font-semibold text-brand-700">cart</Link></p>}
          </div>
        </div>
      </div>

      <BottomSheet open={contact} onClose={() => setContact(false)} title={`Contact ${p.shopName || 'shop'}`}>
        <div className="space-y-3">
          {phone && <a href={`tel:${phone}`} className="btn-primary w-full"><FiPhone /> Call {phone}</a>}
          {phone && <a href={`https://wa.me/91${phone}?text=${encodeURIComponent(`Hi, is "${p.name}" still available?`)}`} target="_blank" rel="noreferrer" className="btn-secondary w-full"><FiMessageCircle /> WhatsApp</a>}
          {lat != null && <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`} target="_blank" rel="noreferrer" className="btn-secondary w-full"><FiNavigation /> Get directions</a>}
        </div>
      </BottomSheet>
      {!data && <ErrorState onRetry={reload} />}
    </div>
  );
}
