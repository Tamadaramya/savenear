import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { signToken } from '../utils/token.js';
import { appUrl, emailConfigured, escapeHtml, queueEmail } from '../services/emailService.js';

const adminOtpHash = (userId, email, otp) =>
  createHmac('sha256', process.env.JWT_SECRET)
    .update(`admin-login:${userId}:${email}:${otp}`)
    .digest('hex');

export const requestAdminOtp = asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase().trim();
  const user = await User.findOne({ email, role: 'admin' }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) {
    throw new ApiError(401, 'Incorrect email or password');
  }
  if (!emailConfigured()) throw new ApiError(503, 'Admin email verification is not configured');

  const now = new Date();
  const cooldownCutoff = new Date(now.getTime() - 60 * 1000);
  const windowCutoff = new Date(now.getTime() - 60 * 60 * 1000);
  const otp = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const windowReset = {
    $or: [
      { $eq: [{ $type: '$adminLoginOtpWindowStartedAt' }, 'missing'] },
      { $lte: ['$adminLoginOtpWindowStartedAt', windowCutoff] },
    ],
  };
  const issued = await User.findOneAndUpdate(
    {
      _id: user._id,
      $and: [
        {
          $or: [
            { adminLoginOtpLastSentAt: { $exists: false } },
            { adminLoginOtpLastSentAt: { $lte: cooldownCutoff } },
          ],
        },
        {
          $or: [
            { adminLoginOtpWindowStartedAt: { $exists: false } },
            { adminLoginOtpWindowStartedAt: { $lte: windowCutoff } },
            {
              adminLoginOtpWindowStartedAt: { $gt: windowCutoff },
              adminLoginOtpRequestCount: { $lt: 5 },
            },
          ],
        },
      ],
    },
    [{
      $set: {
        adminLoginOtpWindowStartedAt: {
          $cond: [windowReset, now, '$adminLoginOtpWindowStartedAt'],
        },
        adminLoginOtpRequestCount: {
          $cond: [windowReset, 1, { $add: [{ $ifNull: ['$adminLoginOtpRequestCount', 0] }, 1] }],
        },
        adminLoginOtpLastSentAt: now,
        adminLoginOtpHash: adminOtpHash(user._id, email, otp),
        adminLoginOtpExpiresAt: new Date(now.getTime() + 10 * 60 * 1000),
        adminLoginOtpAttempts: 0,
      },
    }],
    { new: true }
  );
  if (!issued) throw new ApiError(429, 'Too many verification code requests. Please try again later.');

  const loginUrl = appUrl('/admin/login');
  try {
    await queueEmail({
      to: email,
      subject: 'Your SaveNear admin sign-in code',
      html: `<p>Hi ${escapeHtml(user.name)},</p><p>Your SaveNear admin sign-in code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>This code expires in 10 minutes and can be used once. If you did not request it, secure your admin password.</p><p><a href="${loginUrl}">Open admin sign in</a></p>`,
      text: `Hi ${user.name},\n\nYour SaveNear admin sign-in code is ${otp}. It expires in 10 minutes and can be used once.\n\nOpen admin sign in: ${loginUrl}\n\nIf you did not request it, secure your admin password.`,
      idempotencyKey: `admin-login-otp:${user._id}:${now.getTime()}`,
    });
  } catch (error) {
    await User.updateOne(
      { _id: user._id, adminLoginOtpHash: adminOtpHash(user._id, email, otp) },
      { $unset: { adminLoginOtpHash: 1, adminLoginOtpExpiresAt: 1, adminLoginOtpAttempts: 1 } }
    );
    throw error;
  }

  res.json({ success: true, message: 'A verification code has been sent to your admin email.' });
});

export const verifyAdminOtp = asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase().trim();
  const now = new Date();
  const user = await User.findOneAndUpdate(
    {
      email,
      role: 'admin',
      adminLoginOtpHash: { $exists: true },
      adminLoginOtpExpiresAt: { $gt: now },
      adminLoginOtpAttempts: { $lt: 5 },
    },
    { $inc: { adminLoginOtpAttempts: 1 } },
    { new: true }
  ).select('+adminLoginOtpHash +adminLoginOtpExpiresAt +adminLoginOtpAttempts');
  if (!user) throw new ApiError(400, 'Invalid or expired code. Request a new code and try again.');

  const storedHash = Buffer.from(user.adminLoginOtpHash, 'hex');
  const submittedHash = Buffer.from(adminOtpHash(user._id, email, req.body.otp), 'hex');
  const isCorrect = storedHash.length === submittedHash.length && timingSafeEqual(storedHash, submittedHash);
  if (!isCorrect) {
    if (user.adminLoginOtpAttempts >= 5) {
      await User.updateOne(
        { _id: user._id, adminLoginOtpHash: user.adminLoginOtpHash },
        { $unset: { adminLoginOtpHash: 1, adminLoginOtpExpiresAt: 1, adminLoginOtpAttempts: 1 } }
      );
    }
    throw new ApiError(400, 'Invalid or expired code. Request a new code and try again.');
  }

  const consumed = await User.findOneAndUpdate(
    {
      _id: user._id,
      adminLoginOtpHash: user.adminLoginOtpHash,
      adminLoginOtpExpiresAt: { $gt: new Date() },
      adminLoginOtpAttempts: { $lte: 5 },
    },
    {
      $unset: {
        adminLoginOtpHash: 1,
        adminLoginOtpExpiresAt: 1,
        adminLoginOtpAttempts: 1,
      },
    },
    { new: false }
  );
  if (!consumed) throw new ApiError(400, 'Invalid or expired code. Request a new code and try again.');

  res.json({
    success: true,
    token: signToken(user._id, user.tokenVersion, '8h'),
    user,
    shop: null,
  });
});

export const listAdminShops = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const status = req.query.status || 'pending';
  const filter = status === 'all'
    ? {}
    : status === 'pending'
      ? { $or: [{ verificationStatus: 'pending' }, { verificationStatus: { $exists: false } }] }
      : { verificationStatus: status };
  const [shops, total] = await Promise.all([
    Shop.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'name email phone')
      .lean(),
    Shop.countDocuments(filter),
  ]);
  res.json({
    success: true,
    shops: shops.map((shop) => ({ ...shop, verificationStatus: shop.verificationStatus || 'pending' })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const reviewShop = asyncHandler(async (req, res) => {
  const shop = await Shop.findOneAndUpdate(
    { _id: req.params.id },
    {
      $set: {
        verificationStatus: req.body.status,
        reviewedAt: new Date(),
        reviewedBy: req.user._id,
      },
    },
    { new: true }
  );
  if (!shop) throw new ApiError(404, 'Shop not found');
  res.json({ success: true, shop });
});
