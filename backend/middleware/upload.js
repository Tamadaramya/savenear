import multer from 'multer';
import ApiError from '../utils/ApiError.js';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    /^image\/(jpe?g|png|webp|gif)$/.test(file.mimetype)
      ? cb(null, true)
      : cb(new ApiError(400, 'Only JPG, PNG, WEBP or GIF images are allowed')),
});
