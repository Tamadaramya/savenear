import { FiMinus, FiPlus } from 'react-icons/fi';

export default function QuantityStepper({ value, onChange, min = 0, max = 99, disabled }) {
  const btn = 'flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white disabled:opacity-40';
  return (
    <div className="inline-flex items-center gap-2">
      <button type="button" className={btn} disabled={disabled || value <= min} onClick={() => onChange(value - 1)} aria-label="Decrease quantity">
        <FiMinus />
      </button>
      <span className="w-6 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" className={btn} disabled={disabled || value >= max} onClick={() => onChange(value + 1)} aria-label="Increase quantity">
        <FiPlus />
      </button>
    </div>
  );
}
