import { body } from 'express-validator';
import { CATEGORIES } from '../utils/constants.js';
import { parseExpiry, parseDateOnly } from '../utils/dates.js';

export const productRules = (isCreate) => {
  const req = (chain) => (isCreate ? chain : chain.optional());
  return [
    req(body('name')).isString().trim().isLength({ min: 2, max: 120 }).withMessage('Product name must be 2-120 characters'),
    body('description').optional().isString().trim().isLength({ max: 1000 }).withMessage('Description is too long'),
    req(body('category')).isIn(CATEGORIES).withMessage('Choose a valid category'),
    body('brand').optional().isString().trim().isLength({ max: 60 }).withMessage('Brand name is too long'),
    req(body('originalPrice')).isFloat({ gt: 0 }).withMessage('Original price must be greater than zero').toFloat(),
    req(body('discountedPrice'))
      .isFloat({ gt: 0 }).withMessage('Discounted price must be greater than zero').toFloat()
      .custom((v, { req: r }) => {
        const original = Number(r.body.originalPrice);
        if (Number.isFinite(original) && v >= original) throw new Error('Discounted price must be less than original price');
        return true;
      }),
    req(body('quantity')).isInt({ min: isCreate ? 1 : 0 }).withMessage(isCreate ? 'Quantity must be at least 1' : 'Quantity cannot be negative').toInt(),
    req(body('expiryDate')).custom((v) => {
      const d = parseExpiry(v);
      if (!d) throw new Error('Expiry date must be a valid date');
      if (isCreate && d <= new Date()) throw new Error('Expired products cannot be listed as offers');
      return true;
    }),
    body('manufacturingDate').optional({ values: 'falsy' }).custom((v) => {
      if (!parseDateOnly(v)) throw new Error('Manufacturing date must be a valid date');
      return true;
    }),
    body('markSoldOut').optional().isBoolean().withMessage('markSoldOut must be true or false').toBoolean(),
    body('latitude').optional({ values: 'falsy' }).isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
    body('longitude').optional({ values: 'falsy' }).isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
  ];
};
