import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { FiCheckCircle, FiAlertCircle, FiInfo } from 'react-icons/fi';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

const STYLE = {
  success: ['bg-brand-700', FiCheckCircle],
  error: ['bg-red-600', FiAlertCircle],
  info: ['bg-gray-800', FiInfo],
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const id = useRef(0);

  const push = useCallback((type, message) => {
    const key = ++id.current;
    setToasts((t) => [...t.slice(-2), { key, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.key !== key)), 3500);
  }, []);

  const api = useMemo(
    () => ({ success: (m) => push('success', m), error: (m) => push('error', m), info: (m) => push('info', m) }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="safe-top pointer-events-none fixed inset-x-0 top-2 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => {
          const [bg, Icon] = STYLE[t.type];
          return (
            <div key={t.key} className={`pointer-events-auto flex max-w-md animate-toast-in items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${bg}`}>
              <Icon className="shrink-0 text-lg" />
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
