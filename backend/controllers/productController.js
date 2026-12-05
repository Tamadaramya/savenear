import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import Cart from '../models/Cart.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { saveImage } from '../services/imageService.js';
import { CATEGORIES } from '../utils/constants.js';
import { parseExpiry, parseDateOnly } from '../utils/dates.js';
import { toPoint, hasCoordInput, validCoords, haversineKm, escapeRegex, effectiveNearbyRadiusKm } from '../utils/geo.js';
import { notifyShopFollowers } from '../services/notificationService.js';

const round2 = (n) => Math.round(n * 100) / 100;
const SHOP_FIELDS = 'name address city state pincode phone image location isActive verificationStatus';
const SORTS = {
  newest: { createdAt: -1 },
  expiry: { expiryDate: 1 },
  discount: { discountPercentage: -1, expiryDate: 1 },
  price_asc: { discountedPrice: 1 },
  price_desc: { discountedPrice: -1 },
  distance: { distance: 1 },
};
const num = (v) => (v === undefined || v === '' ? NaN : Number(v));

export const requiresLocationForProductSearch = (query, hasGeo, hasPlaceSearch) =>
  !hasGeo && !hasPlaceSearch && !mongoose.isValidObjectId(query.shopId);

async function customerFilter(q) {
  const now = new Date();
  const filter = { status: 'available', quantity: { $gt: 0 }, expiryDate: { $gt: now } };

  const shopCond = { isActive: true, verificationStatus: 'approved' };
  if (q.shop) shopCond.name = new RegExp(escapeRegex(q.shop), 'i');
  if (q.location) {
    const r = new RegExp(escapeRegex(q.location), 'i');
    shopCond.$or = [{ city: r }, { state: r }, { pincode: r }, { address: r }];
  }
  if (q.shopId && mongoose.isValidObjectId(q.shopId)) shopCond._id = new mongoose.Types.ObjectId(q.shopId);
  filter.shop = { $in: await Shop.find(shopCond).distinct('_id') };

  if (q.q) {
    const r = new RegExp(escapeRegex(q.q), 'i');
    filter.$or = [{ name: r }, { brand: r }, { category: r }, { shopName: r }];
  }
  if (q.category) {
    const cats = String(q.category).split(',').filter((c) => CATEGORIES.includes(c));
    if (cats.length) filter.category = { $in: cats };
  }
  const min = num(q.minPrice);
  const max = num(q.maxPrice);
  if (Number.isFinite(min) || Number.isFinite(max)) {
    filter.discountedPrice = {};
    if (Number.isFinite(min)) filter.discountedPrice.$gte = min;
    if (Number.isFinite(max)) filter.discountedPrice.$lte = max;
  }
  const minDiscount = num(q.minDiscount);
  if (Number.isFinite(minDiscount)) filter.discountPercentage = { $gte: minDiscount };

  const within = num(q.expiresWithin);
  if (Number.isFinite(within) && within > 0) filter.expiryDate = { $gt: now, $lte: new Date(now.getTime() + within * 86400000) };
  const before = q.expiryBefore ? parseExpiry(q.expiryBefore) : null;
  if (before) filter.expiryDate = { $gt: now, $lte: before };
  return filter;
}

async function runCustomerQuery(q, user) {
  const query = { ...q };
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 12));
  const hasShopId = mongoose.isValidObjectId(query.shopId);
  let lat = parseFloat(query.lat);
  let lng = parseFloat(query.lng);
  if (!validCoords(lat, lng) && user?.role === 'customer' && user.location?.coordinates) {
    [lng, lat] = user.location.coordinates;
  }
  const hasPlaceSearch = typeof query.location === 'string' && query.location.trim().length >= 3;
  const hasGeo = validCoords(lat, lng) && !hasPlaceSearch && !hasShopId;
  const radiusKm = effectiveNearbyRadiusKm(
    query.radius,
    user?.role === 'customer' ? user.nearbyRadiusKm : undefined
  );
  let sortKey = SORTS[query.sort] ? query.sort : hasGeo ? 'distance' : 'newest';
  if (sortKey === 'distance' && !hasGeo) sortKey = 'newest';

  if (requiresLocationForProductSearch(query, hasGeo, hasPlaceSearch)) {
    return { success: true, products: [], pagination: { page, limit, total: 0, pages: 0 } };
  }

  const filter = await customerFilter(query);
  let items;
  let total;
  if (hasGeo) {
    const agg = await Product.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] }, distanceField: 'distance', spherical: true, query: filter,
          maxDistance: radiusKm * 1000,
        },
      },
      { $sort: SORTS[sortKey] },
      { $facet: { items: [{ $skip: (page - 1) * limit }, { $limit: limit }], total: [{ $count: 'n' }] } },
    ]);
    items = agg[0].items.map((p) => ({ ...p, distanceKm: round2(p.distance / 1000) }));
    total = agg[0].total[0]?.n || 0;
    await Shop.populate(items, { path: 'shop', select: SHOP_FIELDS });
  } else {
    [items, total] = await Promise.all([
      Product.find(filter).sort(SORTS[sortKey]).skip((page - 1) * limit).limit(limit).populate('shop', SHOP_FIELDS).lean(),
      Product.countDocuments(filter),
    ]);
  }
  return { success: true, products: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export const listProducts = asyncHandler(async (req, res) => res.json(await runCustomerQuery(req.query, req.user)));

export const searchProducts = asyncHandler(async (req, res) => res.json(await runCustomerQuery(req.query, req.user)));

export const nearbyProducts = asyncHandler(async (req, res) => {
  if (!validCoords(parseFloat(req.query.lat), parseFloat(req.query.lng))) {
    throw new ApiError(400, 'lat and lng query parameters are required');
  }
  res.json(await runCustomerQuery({ ...req.query, sort: req.query.sort || 'distance' }, req.user));
});

export const getCategories = (req, res) => res.json({ success: true, categories: CATEGORIES });

export const myProducts = asyncHandler(async (req, res) => {
  const q = req.query;
  const page = Math.max(1, parseInt(q.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(q.limit) || 20));
  const now = new Date();
  const filter = { shop: req.shop._id };
  if (q.q) filter.name = new RegExp(escapeRegex(q.q), 'i');
  if (q.category && CATEGORIES.includes(q.category)) filter.category = q.category;
  if (q.status === 'available') Object.assign(filter, { quantity: { $gt: 0 }, expiryDate: { $gt: now } });
  if (q.status === 'sold_out') Object.assign(filter, { quantity: { $lte: 0 }, expiryDate: { $gt: now } });
  if (q.status === 'expired') filter.expiryDate = { $lte: now };
  const within = num(q.expiresWithin);
  if (Number.isFinite(within) && within > 0) {
    filter.expiryDate = { $gt: now, $lte: new Date(now.getTime() + within * 86400000) };
  }
  const sort = SORTS[q.sort] && q.sort !== 'distance' ? SORTS[q.sort] : { createdAt: -1 };

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('shop', SHOP_FIELDS);
  if (!product) throw new ApiError(404, 'Product not found');
  const json = product.toJSON();
  const isOwner = req.user?.role === 'shopkeeper' && String(product.shop?.owner || '') === String(req.user._id);
  let ownsShop = isOwner;
  if (!ownsShop && req.user?.role === 'shopkeeper' && product.shop?._id) {
    ownsShop = Boolean(await Shop.exists({ _id: product.shop._id, owner: req.user._id }));
  }
  if (!ownsShop && (!product.shop?.isActive || product.shop?.verificationStatus !== 'approved')) {
    throw new ApiError(404, 'Product not found');
  }
  if (json.status !== 'available' && !ownsShop) throw new ApiError(404, 'This product is no longer available');

  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  if (validCoords(lat, lng) && product.shop?.location) {
    json.distanceKm = round2(haversineKm(lat, lng, product.shop.location.coordinates[1], product.shop.location.coordinates[0]));
  }
  res.json({ success: true, product: json });
});

export const createProduct = asyncHandler(async (req, res) => {
  const b = req.body;
  const image = await saveImage(req.file, req, 'savenear/products');
  const location = hasCoordInput(b.latitude, b.longitude)
    ? toPoint(b.latitude, b.longitude)
    : { type: 'Point', coordinates: [...req.shop.location.coordinates] };

  const product = await Product.create({
    name: b.name, description: b.description, category: b.category, brand: b.brand, image: image || '',
    originalPrice: b.originalPrice, discountedPrice: b.discountedPrice, quantity: b.quantity,
    expiryDate: parseExpiry(b.expiryDate), manufacturingDate: b.manufacturingDate ? parseDateOnly(b.manufacturingDate) : undefined,
    shop: req.shop._id,
    shopName: req.shop.name,
    location,
    dealAlertPending: Number(b.quantity) > 0,
    dealAlertVersion: Number(b.quantity) > 0 ? 1 : 0,
    dealAlertEmailPending: Number(b.quantity) > 0,
  });
  if (req.shop.isActive && req.shop.verificationStatus === 'approved' && product.status === 'available' && product.quantity > 0) {
    await notifyShopFollowers(req.shop._id, product).catch((error) => {
      console.error('Immediate deal alert delivery failed:', error.message);
    });
  }
  res.status(201).json({ success: true, product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, shop: req.shop._id })
    .select('+dealAlertPending +dealAlertVersion +dealAlertEmailPending');
  if (!product) throw new ApiError(404, 'Product not found in your shop');
  const wasAvailable = product.status === 'available' && product.quantity > 0 && product.expiryDate > new Date();
  const b = req.body;

  ['name', 'description', 'category', 'brand', 'originalPrice', 'discountedPrice', 'quantity'].forEach((f) => {
    if (b[f] !== undefined) product[f] = b[f];
  });
  if (b.expiryDate) product.expiryDate = parseExpiry(b.expiryDate);
  if (b.manufacturingDate !== undefined) product.manufacturingDate = b.manufacturingDate ? parseDateOnly(b.manufacturingDate) : undefined;
  if (b.markSoldOut === true) product.quantity = 0;
  if (hasCoordInput(b.latitude, b.longitude)) product.location = toPoint(b.latitude, b.longitude);
  if (req.file) product.image = await saveImage(req.file, req, 'savenear/products');

  const willBeAvailable = product.quantity > 0 && product.expiryDate > new Date();
  if (!wasAvailable && willBeAvailable) {
    product.dealAlertPending = true;
    product.dealAlertVersion = (product.dealAlertVersion || 0) + 1;
  }
  await product.save();
  if (!wasAvailable && req.shop.isActive && req.shop.verificationStatus === 'approved' && product.status === 'available' && product.quantity > 0) {
    await notifyShopFollowers(req.shop._id, { ...product.toObject(), _id: product._id }).catch((error) => {
      console.error('Immediate deal alert delivery failed:', error.message);
    });
  }
  res.json({ success: true, product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOneAndDelete({ _id: req.params.id, shop: req.shop._id });
  if (!product) throw new ApiError(404, 'Product not found in your shop');
  await Cart.updateMany({}, { $pull: { items: { product: product._id } } });
  res.json({ success: true, message: 'Product deleted' });
});
