import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import Order from '../models/Order.js';
import ApiError from '../utils/ApiError.js';
import { assertCustomerCanPurchaseFromShop } from './purchaseRules.js';

const orderNumber = () => `SN-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

export const transactionUnsupported = (e) =>
  e?.code === 20 || /Transaction numbers are only allowed|replica set|does not support transactions/i.test(e?.message || '');

async function rollback(reserved) {
  for (const l of reserved) {
    await Product.updateOne({ _id: l.productId }, { $inc: { quantity: l.quantity } });
    await Product.updateOne(
      { _id: l.productId, status: 'sold_out', quantity: { $gt: 0 }, expiryDate: { $gt: new Date() } },
      { $set: { status: 'available' } }
    );
  }
}

/**
 * Validates + reserves stock + creates one order per shop.
 * Stock is decremented with an atomic conditional update ({quantity >= requested}), so overselling is
 * impossible even without transactions. When a session is supplied everything also commits/aborts together.
 */
async function placeLines(customer, lines, note, session) {
  const sess = session || undefined;
  const reserved = [];
  try {
    const products = await Product.find({ _id: { $in: lines.map((l) => l.productId) } }).session(sess || null);
    const byId = new Map(products.map((p) => [String(p._id), p]));

    const shopIds = [...new Set(products.map((p) => String(p.shop)))];
    const shops = await Shop.find({ _id: { $in: shopIds } })
      .select('isActive verificationStatus owner')
      .populate('owner', 'email')
      .session(sess || null);
    const activeShops = new Set(shops.filter((s) => s.isActive && s.verificationStatus === 'approved').map((s) => String(s._id)));
    const shopsById = new Map(shops.map((shop) => [String(shop._id), shop]));

    for (const l of lines) {
      const p = byId.get(l.productId);
      if (!p) throw new ApiError(404, 'A product in your order no longer exists');
      if (p.status !== 'available' || new Date(p.expiryDate) <= new Date() || !activeShops.has(String(p.shop))) {
        throw new ApiError(409, `"${p.name}" is no longer available`);
      }
      assertCustomerCanPurchaseFromShop(customer, shopsById.get(String(p.shop)));
      if (l.quantity > p.quantity) throw new ApiError(409, `Only ${p.quantity} of "${p.name}" left in stock`);
    }

    for (const l of lines) {
      const updated = await Product.findOneAndUpdate(
        { _id: l.productId, status: 'available', expiryDate: { $gt: new Date() }, quantity: { $gte: l.quantity } },
        { $inc: { quantity: -l.quantity } },
        { new: true, session: sess }
      );
      if (!updated) throw new ApiError(409, `"${byId.get(l.productId).name}" is no longer available in the requested quantity`);
      reserved.push(l);
      if (updated.quantity <= 0) {
        await Product.updateOne({ _id: l.productId, quantity: { $lte: 0 } }, { $set: { status: 'sold_out' } }, { session: sess });
      }
    }

    const groups = new Map();
    for (const l of lines) {
      const p = byId.get(l.productId);
      const key = String(p.shop);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({
        product: p._id,
        name: p.name,
        image: p.image,
        price: p.discountedPrice,
        originalPrice: p.originalPrice,
        quantity: l.quantity,
      });
    }

    const docs = [...groups.entries()].map(([shop, items]) => ({
      orderNumber: orderNumber(),
      customer: customer._id,
      shop,
      items,
      totalAmount: Math.round(items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100,
      note,
      statusHistory: [{ status: 'pending', by: 'customer', at: new Date() }],
    }));

    return await Order.create(docs, sess ? { session: sess, ordered: true } : { ordered: true });
  } catch (err) {
    if (!sess) await rollback(reserved).catch((e) => console.error('Stock rollback failed:', e));
    throw err;
  }
}

export async function placeOrder(customer, rawLines, note = '') {
  const merged = new Map();
  for (const l of rawLines) merged.set(String(l.productId), (merged.get(String(l.productId)) || 0) + Number(l.quantity));
  const lines = [...merged.entries()].map(([productId, quantity]) => ({ productId, quantity }));
  if (!lines.length) throw new ApiError(400, 'Your cart is empty');

  const session = await mongoose.startSession();
  try {
    let orders;
    await session.withTransaction(async () => {
      orders = await placeLines(customer, lines, note, session);
    });
    return orders;
  } catch (err) {
    if (transactionUnsupported(err)) return placeLines(customer, lines, note, null);
    throw err;
  } finally {
    session.endSession();
  }
}

export async function restockOrder(order, session) {
  const options = session ? { session } : undefined;
  for (const item of order.items) {
    await Product.updateOne({ _id: item.product }, { $inc: { quantity: item.quantity } }, options);
    await Product.updateOne(
      { _id: item.product, status: 'sold_out', quantity: { $gt: 0 }, expiryDate: { $gt: new Date() } },
      { $set: { status: 'available' } },
      options
    );
  }
}

export const SHOP_TRANSITIONS = {
  pending: ['accepted', 'rejected'],
  accepted: ['ready', 'cancelled'],
  ready: ['completed', 'cancelled'],
};

export const CUSTOMER_CANCELLABLE = ['pending', 'accepted'];
