import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FiMapPin, FiShoppingCart, FiLogIn, FiChevronDown, FiHeart, FiBell } from 'react-icons/fi';
import { GiFallingLeaf } from 'react-icons/gi';
import Footer from '../components/Footer.jsx';
import LocationSheet from '../components/LocationSheet.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useUserLocation } from '../context/LocationContext.jsx';
import useFetch from '../hooks/useFetch.js';
import { notificationApi } from '../services/endpoints.js';

export function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20"><GiFallingLeaf /></span>
      SaveNear
    </Link>
  );
}

export default function AppShell({ tabs, home, customer, notice }) {
  const { user } = useAuth();
  const { cart } = useCart();
  const { loc, openSheet } = useUserLocation();
  const navigate = useNavigate();
  const notifications = useFetch(() => notificationApi.list(), [], { enabled: customer && user?.role === 'customer' });

  const badge = (tab) => (tab.badge === 'cart' ? cart.count : 0);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="safe-top sticky top-0 z-30 bg-gradient-to-r from-brand-700 to-brand-600 text-white shadow">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Logo to={home} />
          <nav className="ml-6 hidden items-center gap-1 md:flex">
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-white/20' : 'hover:bg-white/10'}`}>
                {t.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {customer && (
              <button onClick={openSheet} className="flex max-w-[11rem] items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium" aria-label="Change location">
                <FiMapPin className="shrink-0" /> <span className="truncate">{loc?.label || 'Set location'}</span> <FiChevronDown className="shrink-0" />
              </button>
            )}
            {customer && (
              <Link to="/cart" className="relative hidden rounded-full p-2 hover:bg-white/10 md:block" aria-label="Cart">
                <FiShoppingCart className="text-xl" />
                {cart.count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-amber-400 px-1 text-[11px] font-bold text-gray-900">{cart.count}</span>}
              </Link>
            )}
            {customer && user?.role === 'customer' && (
              <>
                <Link to="/favorites" className="rounded-full p-2 hover:bg-white/10" aria-label="Saved shops"><FiHeart className="text-xl" /></Link>
                <Link to="/notifications" className="relative rounded-full p-2 hover:bg-white/10" aria-label="Deal alerts">
                  <FiBell className="text-xl" />
                  {notifications.data?.unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[11px] font-bold text-gray-900">{notifications.data.unreadCount}</span>}
                </Link>
              </>
            )}
            {!user && (
              <button onClick={() => navigate('/login')} className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-brand-700">
                <FiLogIn /> Log in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-8 pt-4 max-md:pb-6">
        {notice}
        <Outlet />
      </main>

      <div className="max-md:mb-16"><Footer /></div>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white md:hidden" aria-label="Main">
        <ul className="flex">
          {tabs.map(({ to, label, icon: Icon, end, ...t }) => (
            <li key={to} className="flex-1">
              <NavLink to={to} end={end} className={({ isActive }) => `relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${isActive ? 'text-brand-600' : 'text-gray-500'}`}>
                <Icon className="text-xl" />
                {label}
                {badge(t) > 0 && <span className="absolute right-1/4 top-2 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{badge(t)}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {customer && <LocationSheet />}
    </div>
  );
}
