import Product from '../models/Product.js';

// Queries already exclude expired items; this keeps stored status in sync for dashboards/reports.
export async function markExpiredProducts() {
  const res = await Product.updateMany(
    { status: { $ne: 'expired' }, expiryDate: { $lte: new Date() } },
    { $set: { status: 'expired' } }
  );
  return res.modifiedCount || 0;
}

export function startExpiryJob(intervalMs = 10 * 60 * 1000) {
  const run = () => markExpiredProducts().catch((e) => console.error('Expiry job failed:', e.message));
  run();
  const timer = setInterval(run, intervalMs);
  timer.unref();
  return timer;
}
