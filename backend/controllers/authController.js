import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { signToken } from '../utils/token.js';
import { toPoint, hasCoordInput } from '../utils/geo.js';
import { appUrl, escapeHtml, queueEmail } from '../services/emailService.js';
import { PUBLIC_ROLES } from '../utils/constants.js';

const withShop = async (user) => (user.role === 'shopkeeper' ? Shop.findOne({ owner: user._id }) : null);
const resetOtpHash = (email, otp) =>
  createHmac('sha256', process.env.JWT_SECRET).update(`${email}:${otp}`).digest('hex');

export const register = asyncHandler(async (req, res) => {
  const { role, name, email, phone, password, address, city, state, pincode, latitude, longitude, shopName, shopDescription } = req.body;
  const location = hasCoordInput(latitude, longitude) ? toPoint(latitude, longitude) : undefined;

  const normalizedEmail = email.toLowerCase().trim();
  if (await User.exists({ email: normalizedEmail, role })) {
    throw new ApiError(409, 'An account with this email and role already exists.');
  }

  let user;
  try {
    user = await User.create({ role, name, email: normalizedEmail, phone, password, address, city, state, pincode, location });
  } catch (error) {
    if (error.code === 11000) throw new ApiError(409, 'An account with this email and role already exists.');
    throw error;
  }
  let shop = null;
  if (role === 'shopkeeper') {
    try {
      shop = await Shop.create({ owner: user._id, name: shopName, description: shopDescription, address, city, state, pincode, phone, location });
    } catch (err) {
      await User.deleteOne({ _id: user._id }); // keep user + shop creation all-or-nothing
      throw err;
    }
  }
  res.status(201).json({ success: true, token: signToken(user._id, user.tokenVersion), user, shop });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body;
  const candidates = role
    ? await User.find({ email, role }).select('+password')
    : await User.find({ email, role: { $in: PUBLIC_ROLES } }).select('+password');
  const matches = (await Promise.all(candidates.map(async (candidate) =>
    (await candidate.comparePassword(password)) ? candidate : null
  ))).filter(Boolean);
  if (matches.length !== 1) throw new ApiError(401, 'Incorrect email or password');
  const user = matches[0];
  res.json({ success: true, token: signToken(user._id, user.tokenVersion), user, shop: await withShop(user) });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user, shop: await withShop(req.user) });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, phone, address, city, state, pincode, latitude, longitude, nearbyRadiusKm, emailDealAlerts } = req.body;
  const u = req.user;
  Object.entries({ name, phone, address, city, state, pincode }).forEach(([k, v]) => {
    if (v !== undefined) u[k] = v;
  });
  if (u.role === 'customer' && nearbyRadiusKm !== undefined) u.nearbyRadiusKm = nearbyRadiusKm;
  if (u.role === 'customer' && emailDealAlerts !== undefined) u.emailDealAlerts = emailDealAlerts;
  if (hasCoordInput(latitude, longitude)) u.location = toPoint(latitude, longitude);
  await u.save();
  res.json({ success: true, user: u });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) throw new ApiError(400, 'Current password is incorrect');
  user.password = req.body.newPassword;
  user.tokenVersion += 1;
  await user.save();
  res.json({
    success: true,
    message: 'Password updated',
    token: signToken(user._id, user.tokenVersion),
    user,
    shop: await withShop(user),
  });
});

export const requestPasswordReset = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email, role: req.body.role });
  if (user) {
    const now = new Date();
    const cooldownCutoff = new Date(now.getTime() - 60 * 1000);
    const windowCutoff = new Date(now.getTime() - 60 * 60 * 1000);
    const otp = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const otpHash = resetOtpHash(user.email, otp);
    const resetWindow = {
      $or: [
        { $eq: [{ $type: '$passwordResetOtpWindowStartedAt' }, 'missing'] },
        { $lte: ['$passwordResetOtpWindowStartedAt', windowCutoff] },
      ],
    };
    const issued = await User.findOneAndUpdate(
      {
        _id: user._id,
        $and: [
          {
            $or: [
              { passwordResetOtpLastSentAt: { $exists: false } },
              { passwordResetOtpLastSentAt: { $lte: cooldownCutoff } },
            ],
          },
          {
            $or: [
              { passwordResetOtpWindowStartedAt: { $exists: false } },
              { passwordResetOtpWindowStartedAt: { $lte: windowCutoff } },
              {
                passwordResetOtpWindowStartedAt: { $gt: windowCutoff },
                passwordResetOtpRequestCount: { $lt: 5 },
              },
            ],
          },
        ],
      },
      [{
        $set: {
          passwordResetOtpWindowStartedAt: {
            $cond: [resetWindow, now, '$passwordResetOtpWindowStartedAt'],
          },
          passwordResetOtpRequestCount: {
            $cond: [resetWindow, 1, { $add: [{ $ifNull: ['$passwordResetOtpRequestCount', 0] }, 1] }],
          },
          passwordResetOtpLastSentAt: now,
          passwordResetOtpHash: otpHash,
          passwordResetOtpExpiresAt: new Date(now.getTime() + 10 * 60 * 1000),
          passwordResetOtpAttempts: 0,
        },
      }],
      { new: true }
    );

    if (issued) {
      const resetUrl = appUrl('/reset-password');
      try {
        await queueEmail({
          to: user.email,
          subject: 'Your SaveNear password reset code',
          html: `<p>Hi ${escapeHtml(user.name)},</p><p>Your password reset code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>Enter this code in SaveNear to choose a new password. It expires in 10 minutes.</p><p><a href="${resetUrl}">Open password reset</a></p><p>If you did not request this, you can ignore this email.</p>`,
          text: `Hi ${user.name},\n\nYour SaveNear password reset code is ${otp}. It expires in 10 minutes.\n\nEnter it here: ${resetUrl}\n\nIf you did not request this, ignore this email.`,
          idempotencyKey: `password-reset-otp:${user._id}:${randomBytes(12).toString('hex')}`,
        });
      } catch (error) {
        console.error(`Could not queue password reset email for user ${user._id}:`, error.message);
      }
    }
  }
  res.json({ success: true, message: 'If an account exists for that email, a reset code will be sent.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const now = new Date();
  const user = await User.findOneAndUpdate(
    {
      email,
      role: req.body.role,
      passwordResetOtpHash: { $exists: true },
      passwordResetOtpExpiresAt: { $gt: now },
      passwordResetOtpAttempts: { $lt: 5 },
    },
    { $inc: { passwordResetOtpAttempts: 1 } },
    { new: true }
  ).select('+passwordResetOtpHash +passwordResetOtpExpiresAt +passwordResetOtpAttempts');
  if (!user) throw new ApiError(400, 'Invalid or expired code. Request a new code and try again.');

  const storedHash = Buffer.from(user.passwordResetOtpHash, 'hex');
  const submittedHash = Buffer.from(resetOtpHash(email, otp), 'hex');
  const isCorrect = storedHash.length === submittedHash.length && timingSafeEqual(storedHash, submittedHash);
  if (!isCorrect) {
    if (user.passwordResetOtpAttempts >= 5) {
      await User.updateOne(
        { _id: user._id, passwordResetOtpHash: user.passwordResetOtpHash },
        { $unset: { passwordResetOtpHash: 1, passwordResetOtpExpiresAt: 1 } }
      );
    }
    throw new ApiError(400, 'Invalid or expired code. Request a new code and try again.');
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const result = await User.updateOne(
    {
      _id: user._id,
      passwordResetOtpHash: user.passwordResetOtpHash,
      passwordResetOtpExpiresAt: { $gt: new Date() },
      passwordResetOtpAttempts: { $lte: 5 },
    },
    {
      $set: { password: passwordHash },
      $unset: {
        passwordResetOtpHash: 1,
        passwordResetOtpExpiresAt: 1,
        passwordResetOtpAttempts: 1,
      },
      $inc: { tokenVersion: 1 },
    }
  );
  if (result.modifiedCount !== 1) throw new ApiError(400, 'Invalid or expired code. Request a new code and try again.');
  res.json({ success: true, message: 'Password reset successfully. Please log in.' });
});
