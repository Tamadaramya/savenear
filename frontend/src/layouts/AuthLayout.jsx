import { Navigate, Outlet } from 'react-router-dom';
import { GiFallingLeaf } from 'react-icons/gi';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { FullPageSpinner } from '../components/Feedback.jsx';

export default function AuthLayout() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageSpinner />;
  if (user) {
    const home = user.role === 'admin' ? '/admin/shops' : user.role === 'shopkeeper' ? '/shop/dashboard' : '/';
    return <Navigate to={home} replace />;
  }
  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-700 via-brand-600 to-brand-50">
      <div className="safe-top mx-auto max-w-md px-4 pb-10 pt-8">
        <Link to="/" className="mb-6 flex flex-col items-center text-white">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 text-3xl"><GiFallingLeaf /></span>
          <span className="mt-2 text-2xl font-extrabold">SaveNear</span>
          <span className="text-sm text-brand-100">Save food. Save money.</span>
        </Link>
        <div className="card p-5 shadow-lg"><Outlet /></div>
      </div>
    </div>
  );
}
