import { useNavigate } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';

export default function PageHeader({ title, subtitle, back, action }) {
  const navigate = useNavigate();
  return (
    <div className="mb-4 flex items-center gap-3">
      {back && (
        <button onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))} className="-ml-2 rounded-full p-2 hover:bg-gray-100" aria-label="Go back">
          <FiArrowLeft className="text-xl" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl font-bold">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
