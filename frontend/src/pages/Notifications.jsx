import { Link } from 'react-router-dom';
import { FiBell, FiCheck } from 'react-icons/fi';
import PageHeader from '../components/PageHeader.jsx';
import { EmptyState, ErrorState, Skeleton } from '../components/Feedback.jsx';
import useFetch from '../hooks/useFetch.js';
import { notificationApi } from '../services/endpoints.js';
import { formatDateTime } from '../utils/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage } from '../utils/errors.js';

export default function Notifications() {
  const { data, loading, error, reload } = useFetch(() => notificationApi.list(), []);
  const toast = useToast();
  const notifications = data?.notifications || [];

  const markAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      reload();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    }
  };

  const markRead = async (id) => {
    try {
      await notificationApi.markRead(id);
      reload();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Deal alerts"
        subtitle="Updates from shops you saved"
        action={Boolean(data?.unreadCount) && <button className="btn-secondary" onClick={markAllRead}><FiCheck /> Mark all read</button>}
      />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : notifications.length ? (
        <ul className="space-y-3">
          {notifications.map((notification) => {
            const productAvailable = notification.product?.status === 'available';
            const to = productAvailable
              ? `/products/${notification.product._id}`
              : `/shops/${notification.shop?._id}`;
            return (
              <li key={notification._id}>
                <Link
                  to={to}
                  onClick={() => { if (!notification.readAt) markRead(notification._id); }}
                  className={`card flex items-start gap-3 p-4 ${notification.readAt ? '' : 'ring-2 ring-brand-200'}`}
                >
                  <FiBell className="mt-1 shrink-0 text-brand-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{notification.message}</span>
                    <span className="mt-1 block text-sm text-gray-500">{notification.shop?.name || 'Saved shop'} · {formatDateTime(notification.createdAt)}</span>
                    {!productAvailable && <span className="mt-1 block text-xs text-gray-500">The deal may no longer be available; view the shop for current offers.</span>}
                  </span>
                  {!notification.readAt && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-600" aria-label="Unread" />}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon="🔔" title="No deal alerts yet" message="Save a shop to get an alert when it lists or restocks a deal." action={<Link to="/shops" className="btn-primary">Explore shops</Link>} />
      )}
    </div>
  );
}
