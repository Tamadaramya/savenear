import Favorite from '../models/Favorite.js';
import Shop from '../models/Shop.js';
import Review from '../models/Review.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ customer: req.user._id })
    .sort({ createdAt: -1 })
    .populate({ path: 'shop', match: { isActive: true, verificationStatus: 'approved' } })
    .lean();
  const shops = favorites.map((favorite) => favorite.shop).filter(Boolean);
  const ratings = await Review.aggregate([
    { $match: { shop: { $in: shops.map((shop) => shop._id) } } },
    { $group: { _id: '$shop', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
  ]);
  const byShop = new Map(ratings.map((rating) => [String(rating._id), rating]));
  res.json({
    success: true,
    shops: shops.map((shop) => ({
      ...shop,
      isFavorite: true,
      averageRating: byShop.get(String(shop._id))?.averageRating || 0,
      reviewCount: byShop.get(String(shop._id))?.reviewCount || 0,
    })),
  });
});

export const addFavorite = asyncHandler(async (req, res) => {
  const shop = await Shop.findOne({ _id: req.params.shopId, isActive: true, verificationStatus: 'approved' }).select('_id');
  if (!shop) throw new ApiError(404, 'Shop not found');
  try {
    await Favorite.updateOne(
      { customer: req.user._id, shop: shop._id },
      { $setOnInsert: { customer: req.user._id, shop: shop._id } },
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
  res.status(200).json({ success: true, isFavorite: true });
});

export const removeFavorite = asyncHandler(async (req, res) => {
  await Favorite.deleteOne({ customer: req.user._id, shop: req.params.shopId });
  res.json({ success: true, isFavorite: false });
});
