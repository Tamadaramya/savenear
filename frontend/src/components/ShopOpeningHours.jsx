import { FiClock } from 'react-icons/fi';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const currentIndiaDay = () => {
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'Asia/Kolkata' }).format(new Date());
  return DAYS.indexOf(weekday);
};
const currentIndiaTime = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  return Number(parts.find((part) => part.type === 'hour').value) * 60
    + Number(parts.find((part) => part.type === 'minute').value);
};

const formatTime = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  const suffix = hours < 12 ? 'AM' : 'PM';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`;
};

export default function ShopOpeningHours({ hours = [] }) {
  if (!hours.length) {
    return <p className="text-sm text-gray-500">Opening hours not provided</p>;
  }
  const today = currentIndiaDay();
  const ordered = [...hours].sort((a, b) => a.day - b.day);
  const todayHours = ordered.find((entry) => entry.day === today);
  const now = currentIndiaTime();
  const openNow = todayHours && !todayHours.closed
    && now >= Number(todayHours.open.slice(0, 2)) * 60 + Number(todayHours.open.slice(3))
    && now < Number(todayHours.close.slice(0, 2)) * 60 + Number(todayHours.close.slice(3));
  let nextOpening = null;
  for (let offset = 0; offset < 7; offset += 1) {
    const day = (today + offset) % 7;
    const entry = ordered.find((item) => item.day === day);
    if (!entry || entry.closed) continue;
    const start = Number(entry.open.slice(0, 2)) * 60 + Number(entry.open.slice(3));
    if (offset > 0 || start > now) {
      nextOpening = { day, time: entry.open };
      break;
    }
  }
  const summary = openNow
    ? `Open now · until ${formatTime(todayHours.close)} IST`
    : nextOpening
      ? `Closed now · opens ${DAYS[nextOpening.day]} at ${formatTime(nextOpening.time)} IST`
      : 'Closed for the week';

  return (
    <details className="rounded-xl bg-gray-50 p-3 text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold">
        <FiClock className="text-brand-600" />
        {summary}
        <span className="ml-auto text-xs font-medium text-brand-700">Weekly hours</span>
      </summary>
      <ul className="mt-3 space-y-1 border-t border-gray-200 pt-3">
        {ordered.map((entry) => (
          <li key={entry.day} className={`flex justify-between ${entry.day === today ? 'font-semibold text-brand-800' : 'text-gray-600'}`}>
            <span>{DAYS[entry.day]}</span>
            <span>{entry.closed ? 'Closed' : `${formatTime(entry.open)}–${formatTime(entry.close)} IST`}</span>
          </li>
        ))}
        <li className="pt-1 text-xs text-gray-500">Times shown in India Standard Time.</li>
      </ul>
    </details>
  );
}
