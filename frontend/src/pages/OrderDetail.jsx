import { useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { FiCheckCircle, FiMapPin, FiPhone, FiNavigation, FiStar } from 'react-icons/fi';
import PageHeader from '../components/PageHeader.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { StatusBadge } from '../components/Badges.jsx';
import { ConfirmSheet } from '../components/BottomSheet.jsx';
import { ErrorState, FullPageSpinner } from '../components/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useFetch from '../hooks/useFetch.js';
import { orderApi, reviewApi } from '../services/endpoints.js';
import { getErrorMessage } from '../utils/errors.js';
import { money, formatDateTime } from '../utils/format.js';
import { ORDER_STATUS } from '../utils/constants.js';
import ShopOpeningHours from '../components/ShopOpeningHours.jsx';

const NEXT = {
  pending: [['accepted', 'Accept order', 'primary'], ['rejected', 'Reject', 'danger']],
  accepted: [['ready', 'Mark ready for pickup', 'primary'], ['cancelled', 'Cancel order', 'danger']],
  ready: [['completed', 'Mark completed', 'primary'], ['cancelled', 'Cancel order', 'danger']],
};

export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { state } = useLocation();
  const isShop = user?.role === 'shopkeeper';
  const { data, loading, error, reload } = useFetch(() => orderApi.get(id), [id]);
  const review = useFetch(() => reviewApi.forOrder(id), [id], { enabled: Boolean(!isShop && data?.order?.status === 'completed') });
  const [confirm, setConfirm] = useState(null); // {status,label,danger}
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  if (loading && !data) return <FullPageSpinner />;
  if (error) return <><PageHeader title="Order" back={isShop ? '/shop/orders' : '/orders'} /><ErrorState message={error} onRetry={reload} /></>;
  const o = data.order;
  const [lng, lat] = o.shop?.location?.coordinates || [];

  const act = async (status, reason) => {
    try {
      if (isShop) await orderApi.setStatus(o._id, status, reason);
      else await orderApi.cancel(o._id, reason);
      toast.success(`Order ${ORDER_STATUS[status]?.label.toLowerCase() || status}`);
      setConfirm(null);
      reload();
    } catch (e) {
      toast.error(getErrorMessage(e));
      setConfirm(null);
      reload();
    }
  };

  const actions = isShop ? NEXT[o.status] || [] : ['pending', 'accepted'].includes(o.status) ? [['cancelled', 'Cancel order', 'danger']] : [];
  const submitReview = async (event) => {
    event.preventDefault();
    setReviewBusy(true);
    try {
      await reviewApi.create(o._id, { rating, comment });
      setComment('');
      review.reload();
      toast.success('Thank you for reviewing this shop');
    } catch (reviewError) {
      toast.error(getErrorMessage(reviewError));
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={o.orderNumber} subtitle={formatDateTime(o.createdAt)} back={isShop ? '/shop/orders' : '/orders'} action={<StatusBadge status={o.status} />} />

      {state?.placed && !isShop && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-brand-800 ring-1 ring-brand-200">
          <FiCheckCircle className="mt-0.5 text-2xl" />
          <div>
            <p className="font-bold">Order placed!</p>
            <p className="text-sm">The shop will confirm your order. Pick it up and pay at the shop - show order number <b>{o.orderNumber}</b>.</p>
          </div>
        </div>
      )}

      <div className="card divide-y divide-gray-100">
        {o.items.map((i) => (
          <div key={i.product} className="flex gap-3 p-3">
            <div className="w-16 shrink-0 overflow-hidden rounded-xl"><ProductImage src={i.image} alt={i.name} className="aspect-square" /></div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{i.name}</p>
              <p className="text-xs text-gray-500">{money(i.price)} × {i.quantity}</p>
            </div>
            <p className="font-semibold">{money(i.price * i.quantity)}</p>
          </div>
        ))}
        <div className="flex justify-between p-4 text-base font-bold"><span>Total · pay at shop</span><span className="text-brand-700">{money(o.totalAmount)}</span></div>
      </div>

      {o.note && <p className="card mt-3 p-3 text-sm"><span className="font-semibold">Note: </span>{o.note}</p>}
      {o.cancelReason && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">Reason: {o.cancelReason}</p>}
      {o.pickupExpiresAt && ['accepted', 'ready'].includes(o.status) && (
        <p className="mt-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <b>Pickup deadline:</b> {formatDateTime(o.pickupExpiresAt)}. This reservation expires 24 hours after acceptance; items will then be released.
        </p>
      )}

      <div className="card mt-3 p-4 text-sm">
        {isShop ? (
          <>
            <p className="font-semibold">Customer</p>
            <p>{o.customer?.name}</p>
            <a href={`tel:${o.customer?.phone}`} className="mt-2 inline-flex items-center gap-1.5 font-semibold text-brand-700"><FiPhone /> {o.customer?.phone}</a>
          </>
        ) : (
          <>
            <p className="font-semibold">{o.shop?.name}</p>
            <p className="mt-1 flex items-start gap-1 text-gray-600"><FiMapPin className="mt-0.5 shrink-0" /> {o.shop?.address}, {o.shop?.city} {o.shop?.pincode}</p>
            <div className="mt-3"><ShopOpeningHours hours={o.shop?.openingHours} /></div>
            <div className="mt-3 flex gap-2">
              <a href={`tel:${o.shop?.phone}`} className="btn-secondary"><FiPhone /> Call</a>
              {lat != null && <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`} target="_blank" rel="noreferrer" className="btn-secondary"><FiNavigation /> Directions</a>}
            </div>
          </>
        )}
      </div>

      <div className="card mt-3 p-4">
        <p className="mb-3 text-sm font-semibold">Order timeline</p>
        <ol className="space-y-3 border-l-2 border-brand-200 pl-4">
          {o.statusHistory.map((h, i) => (
            <li key={i} className="relative text-sm">
              <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full bg-brand-500" />
              <span className="font-semibold">{ORDER_STATUS[h.status]?.label || h.status}</span>
              <span className="ml-2 text-xs text-gray-500">{formatDateTime(h.at)}</span>
            </li>
          ))}
        </ol>
      </div>

      {!isShop && o.status === 'completed' && (
        <section className="card mt-3 p-4">
          <h2 className="font-semibold">Review this shop</h2>
          {review.error && !review.data ? <ErrorState message={review.error} onRetry={review.reload} /> : review.loading && !review.data ? <p className="mt-2 text-sm text-gray-500">Loading review status…</p> : review.data?.review ? (
            <div className="mt-2">
              <p className="flex items-center gap-1 font-semibold text-amber-700"><FiStar className="fill-current" /> {review.data.review.rating}/5</p>
              {review.data.review.comment && <p className="mt-1 text-sm text-gray-700">{review.data.review.comment}</p>}
              <p className="mt-2 text-xs text-gray-500">You can leave one review for each completed order.</p>
            </div>
          ) : (
            <form onSubmit={submitReview} className="mt-3 space-y-3">
              <div className="flex gap-2" aria-label="Choose a rating">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button key={value} type="button" aria-pressed={rating === value} onClick={() => setRating(value)} aria-label={`${value} star${value === 1 ? '' : 's'}`}>
                    <FiStar className={`h-6 w-6 ${value <= rating ? 'fill-amber-400 text-amber-500' : 'text-gray-300'}`} />
                  </button>
                ))}
              </div>
              <textarea className="input" rows={3} maxLength={500} placeholder="Share your experience (optional)" value={comment} onChange={(event) => setComment(event.target.value)} />
              <button className="btn-primary" disabled={reviewBusy}>{reviewBusy ? 'Submitting…' : 'Submit review'}</button>
            </form>
          )}
        </section>
      )}

      {actions.length > 0 && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          {actions.map(([status, label, kind]) => (
            <button key={status} className={`${kind === 'danger' ? 'btn-danger' : 'btn-primary'} flex-1`} onClick={() => (kind === 'danger' ? setConfirm({ status, label }) : act(status))}>{label}</button>
          ))}
        </div>
      )}

      <ConfirmSheet
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.label}
        message={isShop ? 'The reserved stock will be returned to your listing and the customer will see the status change.' : 'Are you sure you want to cancel this order? The items will be released for others.'}
        confirmLabel={confirm?.label}
        danger
        withReason
        onConfirm={(reason) => act(confirm.status, reason)}
      />
    </div>
  );
}
