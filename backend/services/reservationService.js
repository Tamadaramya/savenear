import mongoose from 'mongoose';
import Order from '../models/Order.js';
import { restockOrder, transactionUnsupported } from './orderService.js';

export const PICKUP_HOLD_MS = 24 * 60 * 60 * 1000;

export const pickupExpiry = (acceptedAt = new Date()) =>
  new Date(acceptedAt.getTime() + PICKUP_HOLD_MS);

export async function backfillPickupDeadlines() {
  const cursor = Order.find({
    status: { $in: ['accepted', 'ready'] },
    pickupExpiresAt: { $exists: false },
  })
    .select('statusHistory updatedAt createdAt')
    .cursor();
  let updated = 0;
  let operations = [];
  const flush = async () => {
    if (!operations.length) return;
    const result = await Order.bulkWrite(operations);
    updated += result.modifiedCount || 0;
    operations = [];
  };
  for await (const order of cursor) {
    const acceptedAt = order.statusHistory.find((entry) => entry.status === 'accepted')?.at
      || order.updatedAt
      || order.createdAt
      || new Date();
    operations.push({
      updateOne: {
        filter: {
          _id: order._id,
          status: { $in: ['accepted', 'ready'] },
          pickupExpiresAt: { $exists: false },
        },
        update: { $set: { pickupExpiresAt: pickupExpiry(new Date(acceptedAt)) } },
      },
    });
    if (operations.length >= 500) await flush();
  }
  await flush();
  return updated;
}

export async function expirePickupReservations(now = new Date(), batchSize = 100) {
  const expired = await Order.find({
    status: { $in: ['accepted', 'ready'] },
    pickupExpiresAt: { $lte: now },
  })
    .sort({ pickupExpiresAt: 1 })
    .limit(batchSize)
    .select('_id');

  let count = 0;
  for (const candidate of expired) {
    const filter = {
      _id: candidate._id,
      status: { $in: ['accepted', 'ready'] },
      pickupExpiresAt: { $lte: now },
    };
    const update = {
      $set: { status: 'cancelled', cancelReason: 'Pickup window expired' },
      $push: { statusHistory: { status: 'cancelled', by: 'system', at: now } },
    };
    const session = await mongoose.startSession();
    let expiredOrder;
    let needsFallback = false;
    try {
      await session.withTransaction(async () => {
        const order = await Order.findOneAndUpdate(filter, update, { new: true, session });
        if (!order) return;
        await restockOrder(order, session);
        expiredOrder = order;
      });
    } catch (error) {
      if (!transactionUnsupported(error)) throw error;
      needsFallback = true;
    } finally {
      await session.endSession();
    }

    if (needsFallback) {
      const order = await Order.findOneAndUpdate(filter, update, { new: true });
      if (order) {
        await restockOrder(order);
        expiredOrder = order;
      }
    }
    if (expiredOrder) count += 1;
  }
  return count;
}

export function startReservationJob(intervalMs = 60 * 1000) {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await expirePickupReservations();
    } catch (error) {
      console.error('Pickup reservation expiry job failed:', error.message);
    } finally {
      running = false;
    }
  };
  run();
  const timer = setInterval(run, intervalMs);
  timer.unref();
  return timer;
}
