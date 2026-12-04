import mongoose from 'mongoose';
import { ORDER_STATUSES } from '../utils/constants.js';

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    items: [
      {
        _id: false,
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: String,
        image: String,
        price: { type: Number, required: true },
        originalPrice: Number,
        quantity: { type: Number, required: true, min: 1 },
      },
    ],
    totalAmount: { type: Number, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
    pickupExpiresAt: { type: Date },
    paymentMethod: { type: String, enum: ['cash_on_pickup'], default: 'cash_on_pickup' },
    note: { type: String, trim: true, maxlength: 300, default: '' },
    cancelReason: { type: String, trim: true, maxlength: 300 },
    statusHistory: [{ _id: false, status: String, by: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ shop: 1, status: 1, createdAt: -1 });

export default mongoose.model('Order', orderSchema);
