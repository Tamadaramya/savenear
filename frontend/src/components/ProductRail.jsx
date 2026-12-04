import { Link } from 'react-router-dom';
import ProductCard from './ProductCard.jsx';
import { ProductSkeleton, ErrorState } from './Feedback.jsx';
import useFetch from '../hooks/useFetch.js';
import { productApi } from '../services/endpoints.js';

/** Horizontally scrolling section of products, used on the home page. */
export default function ProductRail({ title, params, to, emptyText = 'Nothing here yet - check back soon.' }) {
  const key = JSON.stringify(params);
  const { data, loading, error, reload } = useFetch(() => productApi.list({ limit: 8, ...params }), [key]);
  const products = data?.products || [];

  return (
    <section>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-lg font-bold">{title}</h2>
        {to && <Link to={to} className="text-sm font-semibold text-brand-700">See all</Link>}
      </div>
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
          {[0, 1, 2].map((i) => <div key={i} className="w-44 shrink-0 sm:w-52"><ProductSkeleton /></div>)}
        </div>
      ) : products.length === 0 ? (
        <p className="card px-4 py-6 text-center text-sm text-gray-500">{emptyText}</p>
      ) : (
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {products.map((p) => <div key={p._id} className="w-44 shrink-0 snap-start sm:w-52"><ProductCard product={p} /></div>)}
        </div>
      )}
    </section>
  );
}
