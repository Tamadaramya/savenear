import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { assertCustomerCanPurchaseFromShop } from '../services/purchaseRules.js';

const PRODUCT_FIELDS = 'name image discountedPrice originalPrice discountPercentage quantity expiryDate status shop shopName';

async function buildCart(userId) {
  const cart = (await Cart.findOne({ user: userId }).populate('items.product', PRODUCT_FIELDS)) || { items: [] };
  const live = cart.items.filter((i) => i.product);
  if (cart.items.length !== live.length) {
    await Cart.updateOne({ user: userId }, { $set: { items: live.map((i) => ({ product: i.product._id, quantity: i.quantity })) } });
  }
  const shopIds = [...new Set(live.map((i) => String(i.product.shop)))];
  const approvedShops = new Set((await Shop.find({
    _id: { $in: shopIds },
    isActive: true,
    verificationStatus: 'approved',
  }).distinct('_id')).map(String));
  let total = 0;
  let count = 0;
  const items = live.map((i) => {
    const p = i.product.toJSON();
    let issue = null;
    if (!approvedShops.has(String(p.shop))) issue = 'Shop is not currently approved';
    else if (p.status !== 'available') issue = p.status === 'expired' ? 'Expired' : 'Sold out';
    else if (i.quantity > p.quantity) issue = `Only ${p.quantity} left`;
    if (!issue) total += p.discountedPrice * i.quantity;
    count += i.quantity;
    return { product: p, quantity: i.quantity, issue };
  });
  return { items, count, total: Math.round(total * 100) / 100 };
}

async function loadAvailable(productId) {
  const p = await Product.findById(productId);
  if (!p || p.toJSON().status !== 'available') throw new ApiError(409, 'This product is no longer available');
  const shop = await Shop.findById(p.shop).select('isActive verificationStatus');
  if (!shop?.isActive || shop.verificationStatus !== 'approved') {
    throw new ApiError(409, 'This shop is not currently approved for purchases');
  }
  return p;
}

export const getCart = asyncHandler(async (req, res) => res.json({ success: true, cart: await buildCart(req.user._id) }));

export const addItem = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const product = await loadAvailable(productId);
  const shop = await Shop.findById(product.shop).select('owner isActive verificationStatus').populate('owner', 'email');
  assertCustomerCanPurchaseFromShop(req.user, shop);
  const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
  const existing = cart.items.find((i) => String(i.product) === String(productId));
  const next = (existing?.quantity || 0) + quantity;
  if (next > product.quantity) throw new ApiError(409, `Only ${product.quantity} available`);
  if (existing) existing.quantity = next;
  else cart.items.push({ product: productId, quantity });
  await cart.save();
  res.json({ success: true, cart: await buildCart(req.user._id) });
});

export const setQuantity = asyncHandler(async (req, res) => {
  const product = await loadAvailable(req.params.productId);
  const shop = await Shop.findById(product.shop).select('owner isActive verificationStatus').populate('owner', 'email');
  assertCustomerCanPurchaseFromShop(req.user, shop);
  if (req.body.quantity > product.quantity) throw new ApiError(409, `Only ${product.quantity} available`);
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.find((i) => String(i.product) === req.params.productId);
  if (!item) throw new ApiError(404, 'Item not in cart');
  item.quantity = req.body.quantity;
  await cart.save();
  res.json({ success: true, cart: await buildCart(req.user._id) });
});

export const removeItem = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $pull: { items: { product: req.params.productId } } });
  res.json({ success: true, cart: await buildCart(req.user._id) });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.json({ success: true, cart: { items: [], count: 0, total: 0 } });
});
