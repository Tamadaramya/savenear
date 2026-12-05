import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import { UPLOADS_DIR } from '../config/paths.js';
import ApiError from '../utils/ApiError.js';

export const cloudinaryConfigured = () =>
  Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

/** Saves an uploaded image (multer memory file) and returns its public URL. */
export async function saveImage(file, req, folder = 'savenear') {
  if (!file) return null;

  if (cloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    return new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder, resource_type: 'image', transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto' }] },
          (err, result) => (err ? reject(err) : resolve(result.secure_url))
        )
        .end(file.buffer);
    });
  }

  if (process.env.NODE_ENV === 'production') {
    throw new ApiError(503, 'Image storage is not configured. Please contact support.');
  }

  await fs.promises.mkdir(UPLOADS_DIR, { recursive: true });
  const name = `${crypto.randomUUID()}${EXT[file.mimetype] || '.jpg'}`;
  await fs.promises.writeFile(path.join(UPLOADS_DIR, name), file.buffer);
  const base = process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
  return `${base.replace(/\/$/, '')}/uploads/${name}`;
}
