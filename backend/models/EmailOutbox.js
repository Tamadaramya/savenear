import mongoose from 'mongoose';

const emailOutboxSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, trim: true },
    subject: { type: String, required: true, maxlength: 200 },
    html: { type: String, required: true },
    text: { type: String, required: true },
    idempotencyKey: { type: String, required: true, unique: true },
    status: { type: String, enum: ['pending', 'processing', 'sent', 'failed'], default: 'pending' },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now },
    lockedAt: { type: Date },
    sentAt: { type: Date },
    lastError: { type: String, maxlength: 500, select: false },
  },
  { timestamps: true }
);

emailOutboxSchema.index({ status: 1, nextAttemptAt: 1, createdAt: 1 });
emailOutboxSchema.index({ status: 1, lockedAt: 1 });

export default mongoose.model('EmailOutbox', emailOutboxSchema);
