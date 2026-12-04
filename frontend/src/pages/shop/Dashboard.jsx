import { Link } from 'react-router-dom';
import { FiBox, FiCheckCircle, FiSlash, FiAlertOctagon, FiClock, FiCalendar, FiTrendingUp, FiPlus, FiClipboard, FiDollarSign } from 'react-icons/fi';
import PageHeader from '../../components/PageHeader.jsx';
import StatCard from '../../components/StatCard.jsx';
import { ErrorState, Skeleton } from '../../components/Feedback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { shopApi } from '../../services/endpoints.js';
import { money } from '../../utils/format.js';

export default function Dashboard() {
  const { shop } = useAuth();
  const { data, loading, error, reload } = useFetch(() => shopApi.stats(), []);
  const s = data?.stats;

  return (
    <div>
      <PageHeader title={shop?.name || 'Dashboard'} subtitle="Your shop at a glance" action={<Link to="/shop/products/new" className="btn-primary"><FiPlus /> Add product</Link>} />

      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !s ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : (
        <>
          {s.pendingOrders > 0 && (
            <Link to="/shop/orders?status=pending" className="mb-4 flex items-center justify-between rounded-2xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-200">
              <span className="flex items-center gap-2 font-semibold"><FiClipboard /> {s.pendingOrders} new order{s.pendingOrders === 1 ? '' : 's'} waiting for your response</span>
              <span className="text-sm font-bold">Review</span>
            </Link>
          )}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard icon={FiBox} label="Total listed products" value={s.totalProducts} tone="blue" />
            <StatCard icon={FiCheckCircle} label="Available products" value={s.availableProducts} tone="green" />
            <StatCard icon={FiSlash} label="Sold-out products" value={s.soldOutProducts} tone="gray" />
            <StatCard icon={FiAlertOctagon} label="Expired products" value={s.expiredProducts} tone="red" />
            <StatCard icon={FiClock} label="Expiring within 7 days" value={s.expiringIn7Days} tone="orange" />
            <StatCard icon={FiCalendar} label="Expiring within 30 days" value={s.expiringIn30Days} tone="amber" />
            <StatCard icon={FiTrendingUp} label="Potential discounted sales" value={money(s.potentialSales)} tone="green" hint="Available stock × discounted price" />
            <StatCard icon={FiDollarSign} label="Revenue (completed orders)" value={money(s.revenue)} tone="blue" hint={`${s.completedOrders} completed · ${s.activeOrders} in progress`} />
            <StatCard icon={FiCheckCircle} label="Items collected" value={s.impact.itemsCollected} tone="green" hint={`${s.impact.completedOrders} completed orders`} />
            <StatCard icon={FiDollarSign} label="Customer savings" value={money(s.impact.moneySaved)} tone="green" hint="From completed orders only" />
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Link to="/shop/products" className="card p-4 font-semibold hover:ring-brand-300">Manage products →</Link>
            <Link to="/shop/orders" className="card p-4 font-semibold hover:ring-brand-300">View orders →</Link>
            <Link to="/shop/profile" className="card p-4 font-semibold hover:ring-brand-300">Edit shop profile →</Link>
          </div>
        </>
      )}
    </div>
  );
}
