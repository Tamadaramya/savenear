import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiLogOut, FiMapPin } from 'react-icons/fi';
import { Spinner } from '../../components/Feedback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { adminApi } from '../../services/endpoints.js';
import { useDataChanged } from '../../services/tabSync.js';
import { getErrorMessage } from '../../utils/errors.js';

const PAGE_SIZE = 10;
const FILTERS = [
  ['pending', 'Pending'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['all', 'All shops'],
];
const STATUS_STYLE = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-700',
};

export default function AdminShops() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [shops, setShops] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('pending');
  const [busy, setBusy] = useState(false);
  const [reviewing, setReviewing] = useState('');
  const [error, setError] = useState('');

  const loadShops = useCallback(async (requestedPage) => {
    setBusy(true);
    setError('');
    try {
      const result = await adminApi.shops({ page: requestedPage, limit: PAGE_SIZE, status });
      const lastPage = Math.max(1, result.pagination.pages);
      if (requestedPage > lastPage) {
        setPage(lastPage);
        return;
      }
      setShops(result.shops);
      setPagination(result.pagination);
      setPage(requestedPage);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setBusy(false);
    }
  }, [status]);

  useEffect(() => {
    loadShops(page);
  }, [loadShops, page]);

  const refresh = useCallback(() => loadShops(page), [loadShops, page]);
  useDataChanged(refresh);

  const review = async (shop, status) => {
    if (
      status === 'rejected'
      && shop.verificationStatus === 'approved'
      && !window.confirm(`Reject ${shop.name}? Customers will no longer see or buy its products.`)
    ) return;
    setReviewing(shop._id);
    setError('');
    try {
      await adminApi.reviewShop(shop._id, status);
      toast.success(status === 'approved' ? `${shop.name} approved.` : `${shop.name} rejected.`);
    } catch (reviewError) {
      setError(getErrorMessage(reviewError));
    } finally {
      setReviewing('');
    }
  };

  const signOut = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-brand-700 text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-lg font-extrabold">SaveNear Admin</p>
            <p className="text-sm text-brand-100">Shop management</p>
          </div>
          <button onClick={signOut} className="flex items-center gap-2 rounded-lg bg-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/20">
            <FiLogOut /> Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Shops</h1>
            <p className="mt-1 text-sm text-gray-600">Review applications and change approval for any shop.</p>
          </div>
          <Link to="/" className="text-sm font-semibold text-brand-700">View marketplace</Link>
        </div>

        <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter shops by approval status">
          {FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={status === value}
              onClick={() => { setStatus(value); setPage(1); }}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${status === value ? 'bg-brand-700 text-white' : 'bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        {busy ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : shops.length === 0 ? (
          <div className="card p-8 text-center">
            <h2 className="font-semibold text-gray-900">No {status === 'all' ? '' : `${status} `}shops found</h2>
            <p className="mt-1 text-sm text-gray-600">Choose another status filter to view more shops.</p>
          </div>
        ) : (
          <ul className="space-y-4">
            {shops.map((shop) => (
              <li key={shop._id} className="card p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-gray-900">{shop.name}</h2>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_STYLE[shop.verificationStatus]}`}>
                        {shop.verificationStatus}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-600">{shop.description || 'No description provided.'}</p>
                    <p className="mt-3 flex items-start gap-2 text-sm text-gray-700">
                      <FiMapPin className="mt-0.5 shrink-0" />
                      <span>{shop.address}, {shop.city}, {shop.state} {shop.pincode}</span>
                    </p>
                    <div className="mt-3 space-y-1 text-sm text-gray-600">
                      <p>Owner: {shop.owner?.name || 'Unknown'}</p>
                      <p>Email: {shop.owner?.email || 'Unavailable'}</p>
                      <p>Shop phone: {shop.phone} · Owner phone: {shop.owner?.phone || 'Unavailable'}</p>
                      <p>Applied: {new Date(shop.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
                    {shop.verificationStatus !== 'approved' && (
                      <button
                        className="btn-primary min-w-28"
                        disabled={Boolean(reviewing)}
                        onClick={() => review(shop, 'approved')}
                      >
                        {reviewing === shop._id ? <Spinner /> : 'Approve'}
                      </button>
                    )}
                    {shop.verificationStatus !== 'rejected' && (
                      <button
                        className="min-w-28 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        disabled={Boolean(reviewing)}
                        onClick={() => review(shop, 'rejected')}
                      >
                        {reviewing === shop._id ? <Spinner /> : 'Reject'}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {pagination.pages > 1 && (
          <div className="mt-5 flex items-center justify-between">
            <button className="btn-secondary" disabled={busy || page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <span className="text-sm text-gray-600">Page {page} of {pagination.pages}</span>
            <button className="btn-secondary" disabled={busy || page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</button>
          </div>
        )}
      </main>
    </div>
  );
}
