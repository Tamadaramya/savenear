import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { placeOrder, restockOrder, SHOP_TRANSITIONS, CUSTOMER_CANCELLABLE } from '../services/orderService.js';
import { ORDER_STATUSES } from '../utils/constants.js';
import Shop from '../models/Shop.js';
import { impactPipeline, impactMetrics } from '../services/impactService.js';
import { pickupExpiry } from '../services/reservationService.js';

const populateOrder = (q) =>
  q.populate('shop', 'name address city state pincode phone image location openingHours').populate('customer', 'name phone email');

const paginate = (req) => ({
  page: Math.max(1, parseInt(req.query.page) || 1),
  limit: Math.min(50, Math.max(1, parseInt(req.query.limit) || 10)),
});

export const createOrder = asyncHandler(async (req, res) => {
  let lines = req.body.items?.map((i) => ({ productId: i.productId, quantity: i.quantity }));
  const fromCart = !lines;
  if (fromCart) {
    const cart = await Cart.findOne({ user: req.user._id });
    lines = (cart?.items || []).map((i) => ({ productId: String(i.product), quantity: i.quantity }));
  }
  const orders = await placeOrder(req.user, lines, req.body.note || '');

  if (fromCart) await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  else {
    const ids = lines.map((l) => l.productId);
    await Cart.updateOne({ user: req.user._id }, { $pull: { items: { product: { $in: ids } } } });
  }
  const populated = await populateOrder(Order.find({ _id: { $in: orders.map((o) => o._id) } }));
  res.status(201).json({ success: true, orders: populated });
});

export const myOrders = asyncHandler(async (req, res) => {
  const { page, limit } = paginate(req);
  const filter = { customer: req.user._id };
  if (req.query.status === 'active') filter.status = { $in: ['pending', 'accepted', 'ready'] };
  else if (req.query.status === 'past') filter.status = { $in: ['completed', 'rejected', 'cancelled'] };
  else if (ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const [orders, total] = await Promise.all([
    populateOrder(Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const myImpact = asyncHandler(async (req, res) => {
  const rows = await Order.aggregate(impactPipeline({ customer: req.user._id }));
  res.json({ success: true, impact: impactMetrics(rows) });
});

export const shopOrders = asyncHandler(async (req, res) => {
  const { page, limit } = paginate(req);
  const filter = { shop: req.shop._id };
  if (req.query.status === 'active') filter.status = { $in: ['pending', 'accepted', 'ready'] };
  else if (ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const [orders, total] = await Promise.all([
    populateOrder(Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await populateOrder(Order.findById(req.params.id));
  if (!order) throw new ApiError(404, 'Order not found');
  let allowed = false;
  if (req.user.role === 'customer') allowed = String(order.customer._id) === String(req.user._id);
  else allowed = Boolean(await Shop.exists({ _id: order.shop._id, owner: req.user._id }));
  if (!allowed) throw new ApiError(404, 'Order not found'); // do not leak existence
  res.json({ success: true, order });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  const allowedFrom = Object.entries(SHOP_TRANSITIONS).filter(([, to]) => to.includes(status)).map(([from]) => from);
  if (!allowedFrom.length) throw new ApiError(400, 'Invalid status');

  const update = {
    $set: { status, ...(reason && ['rejected', 'cancelled'].includes(status) ? { cancelReason: reason } : {}) },
    $push: { statusHistory: { status, by: 'shop', at: new Date() } },
  };
  if (status === 'accepted') update.$set.pickupExpiresAt = pickupExpiry();
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, shop: req.shop._id, status: { $in: allowedFrom } },
    update,
    { new: true }
  );
  if (!order) {
    const exists = await Order.exists({ _id: req.params.id, shop: req.shop._id });
    throw new ApiError(exists ? 409 : 404, exists ? `This order cannot be changed to "${status}" right now` : 'Order not found');
  }
  if (['rejected', 'cancelled'].includes(status)) await restockOrder(order);
  res.json({ success: true, order: await populateOrder(Order.findById(order._id)) });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, customer: req.user._id, status: { $in: CUSTOMER_CANCELLABLE } },
    {
      $set: { status: 'cancelled', cancelReason: req.body.reason || 'Cancelled by customer' },
      $push: { statusHistory: { status: 'cancelled', by: 'customer', at: new Date() } },
    },
    { new: true }
  );
  if (!order) {
    const exists = await Order.exists({ _id: req.params.id, customer: req.user._id });
    throw new ApiError(exists ? 409 : 404, exists ? 'This order can no longer be cancelled' : 'Order not found');
  }
  await restockOrder(order);
  res.json({ success: true, order: await populateOrder(Order.findById(order._id)) });
});
