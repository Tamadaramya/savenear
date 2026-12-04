import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import connectDB from './config/db.js';
import { startExpiryJob } from './services/expiryService.js';
import { backfillPickupDeadlines, startReservationJob } from './services/reservationService.js';
import { startNotificationJob } from './services/notificationService.js';
import { startEmailOutboxJob } from './services/emailService.js';
import { cloudinaryConfigured } from './services/imageService.js';

const required = ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}
if (process.env.NODE_ENV === 'production') {
  if (process.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET must be at least 32 characters in production');
    process.exit(1);
  }
  if (!cloudinaryConfigured()) {
    console.warn('WARNING: Cloudinary is not configured. Uploads go to local disk and may be lost on redeploy.');
  }
}

const PORT = process.env.PORT || 5000;

try {
  await connectDB();
  // Make sure geospatial + lookup indexes exist before serving traffic
  await mongoose.connection.syncIndexes();
  const migratedReservations = await backfillPickupDeadlines();
  if (migratedReservations) console.log(`Added pickup deadlines to ${migratedReservations} existing orders`);
} catch (err) {
  console.error(`MongoDB initialization error: ${err.message}`);
  process.exit(1);
}

const server = app.listen(PORT, () => console.log(`SaveNear API listening on port ${PORT}`));
const expiryTimer = startExpiryJob();
const reservationTimer = startReservationJob();
const notificationTimer = startNotificationJob();
const emailOutboxTimer = startEmailOutboxJob();

const shutdown = (signal) => {
  console.log(`${signal} received, shutting down`);
  clearInterval(expiryTimer);
  clearInterval(reservationTimer);
  clearInterval(notificationTimer);
  clearInterval(emailOutboxTimer);
  server.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};
['SIGINT', 'SIGTERM'].forEach((s) => process.on(s, () => shutdown(s)));
process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));
