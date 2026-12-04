import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const readToken = (req) => {
  const h = req.headers.authorization;
  return h && h.startsWith('Bearer ') ? h.slice(7) : null;
};

export const protect = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw new ApiError(401, 'Authentication required');
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again.');
  }
  const user = await User.findById(payload.id);
  if (!user) throw new ApiError(401, 'Account no longer exists');
  if ((payload.version ?? 0) !== user.tokenVersion) throw new ApiError(401, 'Your session has expired. Please log in again.');
  req.user = user;
  next();
});

// Attaches req.user when a valid token is present, but never blocks the request.
export const optionalAuth = async (req, res, next) => {
  try {
    const token = readToken(req);
    if (token) {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.id);
      if (user && (payload.version ?? 0) === user.tokenVersion) req.user = user;
    }
  } catch {
    /* ignore invalid tokens on public routes */
  }
  next();
};

export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role)
    ? next()
    : next(new ApiError(403, 'You do not have permission to perform this action'));

export const requireShop = asyncHandler(async (req, res, next) => {
  const shop = await Shop.findOne({ owner: req.user._id });
  if (!shop) throw new ApiError(404, 'Shop profile not found');
  req.shop = shop;
  next();
});
