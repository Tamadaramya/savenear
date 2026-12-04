import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { cartApi } from '../services/endpoints.js';
import { getErrorMessage } from '../utils/errors.js';
import { useDataChanged } from '../services/tabSync.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);
const EMPTY = { items: [], count: 0, total: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [cart, setCart] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const isCustomer = user?.role === 'customer';

  const refresh = useCallback(async () => {
    if (!isCustomer) return setCart(EMPTY);
    try {
      setCart((await cartApi.get()).cart);
    } catch {
      /* keep previous cart */
    }
    return undefined;
  }, [isCustomer]);

  useEffect(() => {
    refresh();
  }, [refresh]);
  useDataChanged(refresh);

  const run = async (fn, okMsg) => {
    setBusy(true);
    try {
      const d = await fn();
      setCart(d.cart);
      if (okMsg) toast.success(okMsg);
      return true;
    } catch (e) {
      toast.error(getErrorMessage(e));
      refresh();
      return false;
    } finally {
      setBusy(false);
    }
  };

  const guard = () => {
    if (isCustomer) return true;
    if (user) toast.error('Please use a customer account to shop');
    else {
      toast.info('Log in to add items to your cart');
      navigate('/login', { state: { from: location } });
    }
    return false;
  };

  const value = useMemo(
    () => ({
      cart, busy, refresh,
      qtyOf: (id) => cart.items.find((i) => i.product._id === id)?.quantity || 0,
      add: (id, qty = 1) => guard() && run(() => cartApi.add(id, qty), 'Added to cart'),
      setQty: (id, qty) => run(() => cartApi.setQty(id, qty)),
      remove: (id) => run(() => cartApi.remove(id)),
      clear: () => run(() => cartApi.clear()),
      reset: () => setCart(EMPTY),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cart, busy, refresh, isCustomer, user, location]
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
