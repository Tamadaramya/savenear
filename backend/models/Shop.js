import mongoose from 'mongoose';
import { pointSchema } from './schemas.js';

const shopSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: [true, 'Shop name is required'], trim: true, minlength: 2, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    address: { type: String, required: [true, 'Shop address is required'], trim: true, maxlength: 250 },
    city: { type: String, required: [true, 'City is required'], trim: true },
    state: { type: String, required: [true, 'State is required'], trim: true },
    pincode: { type: String, required: [true, 'PIN code is required'], trim: true },
    phone: { type: String, required: [true, 'Contact number is required'], trim: true },
    image: { type: String, default: '' },
    location: { type: pointSchema, required: [true, 'Shop location is required'] },
    openingHours: {
      type: [{
        _id: false,
        day: { type: Number, min: 0, max: 6, required: true },
        closed: { type: Boolean, default: false },
        open: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
        close: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
      }],
      default: [],
    },
    isActive: { type: Boolean, default: true },
    verificationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    reviewedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

shopSchema.index({ location: '2dsphere' });
shopSchema.index({ city: 1 });
shopSchema.index({ pincode: 1 });
shopSchema.index({ name: 1 });

export default mongoose.model('Shop', shopSchema);
