import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/endpoints.js';
import { TOKEN_KEY } from '../utils/constants.js';
import { useDataChanged } from '../services/tabSync.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(Boolean(sessionStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!sessionStorage.getItem(TOKEN_KEY)) return;
    authApi
      .me()
      .then((d) => {
        setUser(d.user);
        setShop(d.shop);
      })
      .catch(() => sessionStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      sessionStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setShop(null);
    };
    window.addEventListener('savenear:unauthorized', onUnauthorized);
    return () => window.removeEventListener('savenear:unauthorized', onUnauthorized);
  }, []);

  useDataChanged(() => {
    if (user?.role !== 'shopkeeper' || !sessionStorage.getItem(TOKEN_KEY)) return;
    authApi.me()
      .then((d) => {
        setUser(d.user);
        setShop(d.shop);
      })
      .catch((error) => {
        if (error.response?.status !== 401) {
          console.error('Could not sync shop account status:', error.message);
        }
      });
  });

  const persist = useCallback((d) => {
    sessionStorage.setItem(TOKEN_KEY, d.token);
    setUser(d.user);
    setShop(d.shop || null);
    return d.user;
  }, []);

  const value = useMemo(
    () => ({
      user, shop, loading, setUser, setShop,
      login: async (creds) => persist(await authApi.login(creds)),
      acceptSession: persist,
      register: async (body) => persist(await authApi.register(body)),
      logout: () => {
        sessionStorage.removeItem(TOKEN_KEY);
        setUser(null);
        setShop(null);
      },
    }),
    [user, shop, loading, persist]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
