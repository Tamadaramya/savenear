import { FiLoader, FiAlertTriangle } from 'react-icons/fi';

export const Spinner = ({ className = 'text-xl' }) => <FiLoader className={`animate-spin ${className}`} aria-label="Loading" />;

export const FullPageSpinner = () => (
  <div className="flex min-h-[60vh] items-center justify-center text-brand-600">
    <Spinner className="text-3xl" />
  </div>
);

export const Skeleton = ({ className = 'h-4 w-full' }) => <div className={`skeleton ${className}`} />;

export const ProductSkeleton = () => (
  <div className="card overflow-hidden">
    <div className="skeleton aspect-[4/3] rounded-none" />
    <div className="space-y-2 p-3">
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-3 w-1/2" />
      <Skeleton className="h-5 w-2/3" />
    </div>
  </div>
);

export const EmptyState = ({ icon = '🌿', title, message, action }) => (
  <div className="card flex flex-col items-center px-6 py-12 text-center">
    <div className="text-5xl">{icon}</div>
    <h3 className="mt-3 text-lg font-semibold">{title}</h3>
    {message && <p className="mt-1 max-w-sm text-sm text-gray-500">{message}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div className="card flex flex-col items-center px-6 py-10 text-center">
    <FiAlertTriangle className="text-3xl text-red-500" />
    <p className="mt-3 text-sm text-gray-700">{message || 'Something went wrong'}</p>
    {onRetry && (
      <button className="btn-secondary mt-4" onClick={onRetry}>Try again</button>
    )}
  </div>
);
