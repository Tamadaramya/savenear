import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { FiMapPin, FiPhone, FiNavigation, FiHeart, FiStar } from 'react-icons/fi';
import PageHeader from '../components/PageHeader.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { EmptyState, ErrorState, FullPageSpinner, ProductSkeleton } from '../components/Feedback.jsx';
import { useUserLocation } from '../context/LocationContext.jsx';
import useFetch from '../hooks/useFetch.js';
import { shopApi, productApi, favoriteApi, reviewApi } from '../services/endpoints.js';
import { formatDistance } from '../utils/format.js';
import ShopOpeningHours from '../components/ShopOpeningHours.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage } from '../utils/errors.js';

export default function ShopDetail() {
  const { id } = useParams();
  const { loc } = useUserLocation();
  const { user } = useAuth();
  const toast = useToast();
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const geo = loc ? { lat: loc.lat, lng: loc.lng } : undefined;
  const shop = useFetch(() => shopApi.get(id, geo), [id, loc?.lat, loc?.lng]);
  const products = useFetch(() => productApi.list({ shopId: id, limit: 40, sort: 'expiry' }), [id]);
  const reviews = useFetch(() => reviewApi.forShop(id, { limit: 10 }), [id]);

  if (shop.loading && !shop.data) return <FullPageSpinner />;
  if (shop.error) return <><PageHeader title="Shop" back="/shops" /><ErrorState message={shop.error} onRetry={shop.reload} /></>;
  const s = shop.data.shop;
  const [lng, lat] = s.location.coordinates;
  const toggleFavorite = async () => {
    if (!user) {
      toast.info('Log in as a customer to save shops');
      return;
    }
    if (user.role !== 'customer') return toast.error('Favorites are available to customer accounts');
    setFavoriteBusy(true);
    try {
      if (s.isFavorite) await favoriteApi.remove(s._id);
      else await favoriteApi.add(s._id);
      shop.reload();
      toast.success(s.isFavorite ? 'Shop removed from favorites' : 'Shop saved to favorites');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setFavoriteBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title={s.name} back />
      <div className="card mb-6 flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
        {s.image ? <img src={s.image} alt="" className="h-24 w-24 rounded-2xl object-cover" /> : <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-brand-100 text-4xl">🏪</div>}
        <div className="flex-1">
          <p className="flex items-start gap-1 text-sm text-gray-600"><FiMapPin className="mt-0.5 shrink-0" /> {s.address}, {s.city}, {s.state} {s.pincode}</p>
          {s.description && <p className="mt-1 text-sm text-gray-500">{s.description}</p>}
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-brand-700">
            {s.distanceKm != null && <span>{formatDistance(s.distanceKm)} away · </span>}
            <span>{s.availableProducts} deals available</span>
            {s.reviewCount > 0 && <span className="flex items-center gap-1 text-amber-700"><FiStar className="fill-current" /> {s.averageRating.toFixed(1)} ({s.reviewCount} reviews)</span>}
          </p>
          <ShopOpeningHours hours={s.openingHours} />
          <div className="mt-3 flex gap-2">
            <a href={`tel:${s.phone}`} className="btn-secondary"><FiPhone /> Call</a>
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`} target="_blank" rel="noreferrer" className="btn-secondary"><FiNavigation /> Directions</a>
            <button type="button" className="btn-secondary" onClick={toggleFavorite} disabled={favoriteBusy}>
              <FiHeart className={s.isFavorite ? 'fill-current text-red-600' : ''} /> {s.isFavorite ? 'Saved' : 'Save shop'}
            </button>
          </div>
        </div>
      </div>
      <h2 className="mb-3 text-lg font-bold">Available deals</h2>
      {products.loading && !products.data ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <ProductSkeleton key={i} />)}</div>
      ) : (products.data?.products || []).length === 0 ? (
        <EmptyState icon="🛒" title="No deals right now" message="This shop has no active near-expiry offers at the moment." />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{products.data.products.map((p) => <ProductCard key={p._id} product={p} />)}</div>
      )}
      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold">Customer reviews</h2>
        {reviews.loading && !reviews.data ? <p className="text-sm text-gray-500">Loading reviews…</p> : (reviews.data?.reviews || []).length === 0 ? (
          <p className="card p-4 text-sm text-gray-500">No reviews yet. Customers can review after a completed order.</p>
        ) : (
          <div className="space-y-3">
            {reviews.data.reviews.map((review) => (
              <article key={review._id} className="card p-4">
                <p className="flex items-center gap-1 font-semibold text-amber-700"><FiStar className="fill-current" /> {review.rating}/5 <span className="font-normal text-gray-600">· {review.customer?.name || 'Customer'}</span></p>
                {review.comment && <p className="mt-2 text-sm text-gray-700">{review.comment}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
