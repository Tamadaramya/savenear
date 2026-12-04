const offset = () => process.env.APP_UTC_OFFSET || '+05:30';

// "2026-12-05" -> end of that day in the shop's timezone. Full ISO strings are used as-is.
export const parseExpiry = (v) => {
  if (!v) return null;
  const s = String(v).trim();
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T23:59:59.999${offset()}`) : new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const parseDateOnly = (v) => {
  if (!v) return null;
  const s = String(v).trim();
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00.000${offset()}`) : new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
};
