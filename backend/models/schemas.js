import mongoose from 'mongoose';

// GeoJSON Point: coordinates are [longitude, latitude]
export const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point', required: true },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length === 2 && Math.abs(v[0]) <= 180 && Math.abs(v[1]) <= 90,
        message: 'Location must be valid [longitude, latitude] coordinates',
      },
    },
  },
  { _id: false }
);
