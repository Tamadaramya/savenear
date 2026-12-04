import { Link } from 'react-router-dom';
import { FiHeart } from 'react-icons/fi';
import PageHeader from '../components/PageHeader.jsx';
import ShopCard from '../components/ShopCard.jsx';
import { EmptyState, ErrorState, Skeleton } from '../components/Feedback.jsx';
import useFetch from '../hooks/useFetch.js';
import { favoriteApi } from '../services/endpoints.js';

export default function Favorites() {
  const { data, loading, error, reload } = useFetch(() => favoriteApi.list(), []);
  const shops = data?.shops || [];

  return (
    <div>
      <PageHeader title="Saved shops" subtitle="Get in-app alerts when these shops add deals" />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : shops.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shops.map((shop) => <ShopCard key={shop._id} shop={shop} />)}</div>
      ) : (
        <EmptyState icon="♡" title="No saved shops yet" message="Open a shop page and tap Save shop to get notified about new deals." action={<Link to="/shops" className="btn-primary"><FiHeart /> Browse shops</Link>} />
      )}
    </div>
  );
}
