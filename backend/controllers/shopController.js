import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import Favorite from '../models/Favorite.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { saveImage } from '../services/imageService.js';
import { toPoint, hasCoordInput, validCoords, haversineKm, escapeRegex } from '../utils/geo.js';
import { impactPipeline, impactMetrics } from '../services/impactService.js';

const round2 = (n) => Math.round(n * 100) / 100;

async function withCounts(shops) {
  if (!shops.length) return shops;
  const ids = shops.map((s) => s._id);
  const [counts, ratings] = await Promise.all([
    Product.aggregate([
      { $match: { shop: { $in: ids }, status: 'available', quantity: { $gt: 0 }, expiryDate: { $gt: new Date() } } },
      { $group: { _id: '$shop', n: { $sum: 1 } } },
    ]),
    Review.aggregate([
      { $match: { shop: { $in: ids } } },
      { $group: { _id: '$shop', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
    ]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.n]));
  const ratingMap = new Map(ratings.map((r) => [String(r._id), r]));
  return shops.map((s) => ({
    ...s,
    availableProducts: countMap.get(String(s._id)) || 0,
    averageRating: ratingMap.get(String(s._id))?.averageRating || 0,
    reviewCount: ratingMap.get(String(s._id))?.reviewCount || 0,
  }));
}

const parseOpeningHours = (value) => {
  if (value === undefined) return undefined;
  return typeof value === 'string' ? JSON.parse(value) : value;
};

export const createShop = asyncHandler(async (req, res) => {
  if (await Shop.exists({ owner: req.user._id })) throw new ApiError(409, 'You already have a shop');
  const b = req.body;
  if (!hasCoordInput(b.latitude, b.longitude)) throw new ApiError(422, 'Shop location is required');
  const image = await saveImage(req.file, req, 'savenear/shops');
  const shop = await Shop.create({
    owner: req.user._id, name: b.name, description: b.description, address: b.address, city: b.city,
    state: b.state, pincode: b.pincode, phone: b.phone || req.user.phone, image: image || '', location: toPoint(b.latitude, b.longitude),
    ...(b.openingHours !== undefined ? { openingHours: parseOpeningHours(b.openingHours) } : {}),
  });
  res.status(201).json({ success: true, shop });
});

export const listShops = asyncHandler(async (req, res) => {
  const q = req.query;
  const page = Math.max(1, parseInt(q.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(q.limit) || 12));
  const lat = parseFloat(q.lat);
  const lng = parseFloat(q.lng);
  const radiusKm = parseFloat(q.radius);

  const match = { isActive: true, verificationStatus: 'approved' };
  if (q.q) match.name = new RegExp(escapeRegex(q.q), 'i');
  if (q.location) {
    const r = new RegExp(escapeRegex(q.location), 'i');
    match.$or = [{ city: r }, { state: r }, { pincode: r }, { address: r }];
  }

  let items;
  let total;
  if (validCoords(lat, lng)) {
    const agg = await Shop.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] }, distanceField: 'distance', spherical: true, query: match,
          ...(radiusKm > 0 ? { maxDistance: radiusKm * 1000 } : {}),
        },
      },
      { $facet: { items: [{ $skip: (page - 1) * limit }, { $limit: limit }], total: [{ $count: 'n' }] } },
    ]);
    items = agg[0].items.map((s) => ({ ...s, distanceKm: round2(s.distance / 1000) }));
    total = agg[0].total[0]?.n || 0;
  } else {
    [items, total] = await Promise.all([
      Shop.find(match).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Shop.countDocuments(match),
    ]);
  }
  items = await withCounts(items);
  res.json({ success: true, shops: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getShop = asyncHandler(async (req, res) => {
  const shop = await Shop.findOne({ _id: req.params.id, isActive: true, verificationStatus: 'approved' }).lean();
  if (!shop) throw new ApiError(404, 'Shop not found');
  const [withCount] = await withCounts([shop]);
  withCount.isFavorite = req.user?.role === 'customer'
    ? Boolean(await Favorite.exists({ customer: req.user._id, shop: shop._id }))
    : false;
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  if (validCoords(lat, lng)) {
    withCount.distanceKm = round2(haversineKm(lat, lng, shop.location.coordinates[1], shop.location.coordinates[0]));
  }
  res.json({ success: true, shop: withCount });
});

export const getMyShop = asyncHandler(async (req, res) => {
  res.json({ success: true, shop: req.shop });
});

export const updateShop = asyncHandler(async (req, res) => {
  if (!req.shop._id.equals(req.params.id)) throw new ApiError(403, 'You can only edit your own shop');
  const shop = req.shop;
  const b = req.body;
  ['name', 'description', 'address', 'city', 'state', 'pincode', 'phone'].forEach((f) => {
    if (b[f] !== undefined) shop[f] = b[f];
  });
  if (b.openingHours !== undefined) shop.openingHours = parseOpeningHours(b.openingHours);
  const moved = hasCoordInput(b.latitude, b.longitude);
  if (moved) shop.location = toPoint(b.latitude, b.longitude);
  if (req.file) shop.image = await saveImage(req.file, req, 'savenear/shops');
  await shop.save();

  const sync = {};
  if (b.name !== undefined) sync.shopName = shop.name;
  if (moved) sync.location = { type: 'Point', coordinates: [...shop.location.coordinates] };
  if (Object.keys(sync).length) await Product.updateMany({ shop: shop._id }, { $set: sync });

  res.json({ success: true, shop });
});

export const shopStats = asyncHandler(async (req, res) => {
  const shop = req.shop._id;
  const now = new Date();
  const inDays = (d) => new Date(now.getTime() + d * 86400000);
  const live = { shop, quantity: { $gt: 0 }, expiryDate: { $gt: now } };

  const [total, available, soldOut, expired, expiring7, expiring30, potential, pendingOrders, activeOrders, completed, impactRows] = await Promise.all([
    Product.countDocuments({ shop }),
    Product.countDocuments(live),
    Product.countDocuments({ shop, quantity: { $lte: 0 }, expiryDate: { $gt: now } }),
    Product.countDocuments({ shop, expiryDate: { $lte: now } }),
    Product.countDocuments({ ...live, expiryDate: { $gt: now, $lte: inDays(7) } }),
    Product.countDocuments({ ...live, expiryDate: { $gt: now, $lte: inDays(30) } }),
    Product.aggregate([{ $match: live }, { $group: { _id: null, v: { $sum: { $multiply: ['$discountedPrice', '$quantity'] } } } }]),
    Order.countDocuments({ shop, status: 'pending' }),
    Order.countDocuments({ shop, status: { $in: ['accepted', 'ready'] } }),
    Order.aggregate([{ $match: { shop, status: 'completed' } }, { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } }]),
    Order.aggregate(impactPipeline({ shop })),
  ]);

  res.json({
    success: true,
    stats: {
      totalProducts: total,
      availableProducts: available,
      soldOutProducts: soldOut,
      expiredProducts: expired,
      expiringIn7Days: expiring7,
      expiringIn30Days: expiring30,
      potentialSales: round2(potential[0]?.v || 0),
      pendingOrders,
      activeOrders,
      completedOrders: completed[0]?.count || 0,
      revenue: round2(completed[0]?.revenue || 0),
      impact: impactMetrics(impactRows),
    },
  });
});
