import { FiGrid, FiBox, FiClipboard, FiShoppingBag } from 'react-icons/fi';
import AppShell from './AppShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const tabs = [
  { to: '/shop/dashboard', label: 'Dashboard', icon: FiGrid },
  { to: '/shop/products', label: 'Products', icon: FiBox },
  { to: '/shop/orders', label: 'Orders', icon: FiClipboard },
  { to: '/shop/profile', label: 'My shop', icon: FiShoppingBag },
];

export default function ShopLayout() {
  const { shop } = useAuth();
  const notice = shop?.verificationStatus === 'pending'
    ? <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Your shop is awaiting approval. Customers won’t see your products until it is approved.</div>
    : shop?.verificationStatus === 'rejected'
      ? <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">Your shop was not approved. Please contact SaveNear support for help.</div>
      : null;
  return <AppShell tabs={tabs} home="/shop/dashboard" notice={notice} />;
}
