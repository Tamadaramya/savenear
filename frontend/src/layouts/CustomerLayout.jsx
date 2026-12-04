import { Navigate } from 'react-router-dom';
import { FiHome, FiSearch, FiShoppingCart, FiPackage, FiUser } from 'react-icons/fi';
import AppShell from './AppShell.jsx';
import { FullPageSpinner } from '../components/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const tabs = [
  { to: '/', label: 'Home', icon: FiHome, end: true },
  { to: '/search', label: 'Search', icon: FiSearch },
  { to: '/cart', label: 'Cart', icon: FiShoppingCart, badge: 'cart' },
  { to: '/orders', label: 'Orders', icon: FiPackage },
  { to: '/account', label: 'Account', icon: FiUser },
];

export default function CustomerLayout() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageSpinner />;
  if (user?.role === 'shopkeeper') return <Navigate to="/shop/dashboard" replace />;
  return <AppShell tabs={tabs} home="/" customer />;
}
