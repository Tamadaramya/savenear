import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { pointSchema } from './schemas.js';
import { DEFAULT_NEARBY_RADIUS_KM, MAX_NEARBY_RADIUS_KM, ROLES } from '../utils/constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: [true, 'Email is required'], lowercase: true, trim: true },
    phone: { type: String, required: [true, 'Mobile number is required'], trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    passwordResetOtpHash: { type: String, select: false },
    passwordResetOtpExpiresAt: { type: Date, select: false },
    passwordResetOtpAttempts: { type: Number, select: false },
    passwordResetOtpLastSentAt: { type: Date, select: false },
    passwordResetOtpWindowStartedAt: { type: Date, select: false },
    passwordResetOtpRequestCount: { type: Number, select: false },
    adminLoginOtpHash: { type: String, select: false },
    adminLoginOtpExpiresAt: { type: Date, select: false },
    adminLoginOtpAttempts: { type: Number, select: false },
    adminLoginOtpLastSentAt: { type: Date, select: false },
    adminLoginOtpWindowStartedAt: { type: Date, select: false },
    adminLoginOtpRequestCount: { type: Number, select: false },
    tokenVersion: { type: Number, default: 0 },
    role: { type: String, enum: ROLES, required: true },
    address: { type: String, trim: true, maxlength: 250 },
    city: { type: String, trim: true, maxlength: 80 },
    state: { type: String, trim: true, maxlength: 80 },
    pincode: { type: String, trim: true },
    location: { type: pointSchema },
    nearbyRadiusKm: { type: Number, min: 1, max: MAX_NEARBY_RADIUS_KM, default: DEFAULT_NEARBY_RADIUS_KM },
    emailDealAlerts: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.password;
        delete ret.passwordResetOtpHash;
        delete ret.passwordResetOtpExpiresAt;
        delete ret.passwordResetOtpAttempts;
        delete ret.passwordResetOtpLastSentAt;
        delete ret.passwordResetOtpWindowStartedAt;
        delete ret.passwordResetOtpRequestCount;
        delete ret.adminLoginOtpHash;
        delete ret.adminLoginOtpExpiresAt;
        delete ret.adminLoginOtpAttempts;
        delete ret.adminLoginOtpLastSentAt;
        delete ret.adminLoginOtpWindowStartedAt;
        delete ret.adminLoginOtpRequestCount;
        delete ret.tokenVersion;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.index({ email: 1, role: 1 }, { unique: true });

export default mongoose.model('User', userSchema);
