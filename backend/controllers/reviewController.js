import Order from '../models/Order.js';
import Review from '../models/Review.js';
import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createReview = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.orderId,
    customer: req.user._id,
    status: 'completed',
  }).select('_id shop');
  if (!order) throw new ApiError(404, 'A review is available only for your completed orders');

  const shop = await Shop.findById(order.shop).populate('owner', 'email').select('owner');
  const sameEmail = shop?.owner?.email?.trim().toLowerCase() === req.user.email?.trim().toLowerCase();
  if (String(shop?.owner?._id || shop?.owner || '') === String(req.user._id) || sameEmail) {
    throw new ApiError(403, 'You cannot review your own shop');
  }

  try {
    const review = await Review.create({
      order: order._id,
      customer: req.user._id,
      shop: order.shop,
      rating: req.body.rating,
      comment: req.body.comment || '',
    });
    res.status(201).json({ success: true, review });
  } catch (error) {
    if (error.code === 11000) throw new ApiError(409, 'You have already reviewed this order');
    throw error;
  }
});

export const myOrderReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({ order: req.params.orderId, customer: req.user._id });
  res.json({ success: true, review });
});

export const shopReviews = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(30, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const filter = { shop: req.params.shopId };
  if (!await Shop.exists({ _id: req.params.shopId, isActive: true, verificationStatus: 'approved' })) {
    throw new ApiError(404, 'Shop not found');
  }
  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('customer', 'name')
      .lean(),
    Review.countDocuments(filter),
  ]);
  res.json({ success: true, reviews, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});
