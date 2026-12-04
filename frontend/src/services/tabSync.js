import { useEffect, useRef } from 'react';

const DATA_CHANGED_EVENT = 'savenear:data-changed';
const channel = typeof BroadcastChannel === 'undefined'
  ? null
  : new BroadcastChannel('savenear:data-changed');

channel?.addEventListener('message', () => {
  window.dispatchEvent(new Event(DATA_CHANGED_EVENT));
});

export function publishDataChanged() {
  window.dispatchEvent(new Event(DATA_CHANGED_EVENT));
  channel?.postMessage('changed');
}

export function useDataChanged(callback) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    const onDataChanged = () => callbackRef.current();
    window.addEventListener(DATA_CHANGED_EVENT, onDataChanged);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, onDataChanged);
  }, []);
}
