import mongoose from 'mongoose';
import { pointSchema } from './schemas.js';
import { CATEGORIES, PRODUCT_STATUSES } from '../utils/constants.js';

export const computeStatus = (p) => {
  if (new Date(p.expiryDate) <= new Date()) return 'expired';
  if (p.quantity <= 0) return 'sold_out';
  return 'available';
};

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    category: { type: String, enum: { values: CATEGORIES, message: 'Invalid category' }, required: [true, 'Category is required'] },
    brand: { type: String, trim: true, maxlength: 60, default: '' },
    image: { type: String, default: '' },
    originalPrice: { type: Number, required: [true, 'Original price is required'], min: [0.01, 'Price must be greater than zero'] },
    discountedPrice: { type: Number, required: [true, 'Discounted price is required'], min: [0.01, 'Price must be greater than zero'] },
    discountPercentage: { type: Number, default: 0 },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' },
    },
    expiryDate: { type: Date, required: [true, 'Expiry date is required'] },
    manufacturingDate: { type: Date },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    shopName: { type: String, trim: true },
    dealAlertPending: { type: Boolean, default: false, select: false },
    dealAlertVersion: { type: Number, default: 0, select: false },
    dealAlertEmailPending: { type: Boolean, default: false, select: false },
    status: { type: String, enum: PRODUCT_STATUSES, default: 'available' },
    location: { type: pointSchema, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.status = computeStatus(ret); // always reflect expiry in real time
        delete ret.dealAlertPending;
        delete ret.dealAlertVersion;
        delete ret.dealAlertEmailPending;
        delete ret.__v;
        return ret;
      },
    },
  }
);

productSchema.pre('validate', function derive(next) {
  if (this.discountedPrice >= this.originalPrice) {
    this.invalidate('discountedPrice', 'Discounted price must be less than original price');
  }
  if (this.isNew && this.expiryDate && this.expiryDate <= new Date()) {
    this.invalidate('expiryDate', 'Expired products cannot be listed as offers');
  }
  if (this.manufacturingDate && this.expiryDate && this.manufacturingDate > this.expiryDate) {
    this.invalidate('manufacturingDate', 'Manufacturing date must be before the expiry date');
  }
  if (this.originalPrice > 0 && this.discountedPrice > 0) {
    this.discountPercentage = Math.round(((this.originalPrice - this.discountedPrice) / this.originalPrice) * 100);
  }
  this.status = computeStatus(this);
  next();
});

productSchema.index({ location: '2dsphere' });
productSchema.index({ status: 1, expiryDate: 1 });
productSchema.index({ shop: 1, createdAt: -1 });
productSchema.index({ category: 1 });
productSchema.index({ discountPercentage: -1 });
productSchema.index({ name: 1 });

export default mongoose.model('Product', productSchema);
