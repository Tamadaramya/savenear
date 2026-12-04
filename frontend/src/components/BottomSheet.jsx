import { useEffect, useState } from 'react';
import { FiX } from 'react-icons/fi';

export default function BottomSheet({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-black/40" onClick={onClose} />
      <div className="safe-bottom relative flex max-h-[88vh] w-full animate-slide-up flex-col rounded-t-3xl bg-white shadow-xl md:max-w-lg md:rounded-3xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-full p-2 text-gray-500 hover:bg-gray-100" aria-label="Close"><FiX className="text-xl" /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-gray-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmSheet({ open, onClose, title, message, confirmLabel = 'Confirm', danger, withReason, onConfirm }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setReason(''); }, [open]);

  const go = async () => {
    setBusy(true);
    try {
      await onConfirm(reason.trim() || undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className="flex gap-3">
          <button className="btn-secondary flex-1" onClick={onClose} disabled={busy}>Back</button>
          <button className={`${danger ? 'btn-danger' : 'btn-primary'} flex-1`} onClick={go} disabled={busy}>{busy ? 'Please wait...' : confirmLabel}</button>
        </div>
      }
    >
      <p className="text-sm text-gray-600">{message}</p>
      {withReason && (
        <textarea className="input mt-3" rows={2} maxLength={300} placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
      )}
    </BottomSheet>
  );
}
