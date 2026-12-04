export default function StatCard({ icon: Icon, label, value, tone = 'green', hint }) {
  const tones = {
    green: 'bg-brand-100 text-brand-700', red: 'bg-red-100 text-red-700', orange: 'bg-orange-100 text-orange-700',
    blue: 'bg-blue-100 text-blue-700', gray: 'bg-gray-100 text-gray-700', amber: 'bg-amber-100 text-amber-700',
  };
  return (
    <div className="card p-4">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl text-xl ${tones[tone]}`}>{Icon && <Icon />}</div>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      {hint && <p className="mt-1 text-[11px] text-gray-400">{hint}</p>}
    </div>
  );
}
