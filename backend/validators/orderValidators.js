import { body } from 'express-validator';

export const createOrderRules = [
  body('items').optional().isArray({ min: 1, max: 50 }).withMessage('items must be a non-empty array'),
  body('items.*.productId').isMongoId().withMessage('Invalid product id'),
  body('items.*.quantity').isInt({ min: 1, max: 100 }).withMessage('Quantity must be between 1 and 100').toInt(),
  body('note').optional().isString().trim().isLength({ max: 300 }).withMessage('Note must be 300 characters or less'),
];

export const statusRules = [
  body('status').isIn(['accepted', 'rejected', 'ready', 'completed', 'cancelled']).withMessage('Invalid status'),
  body('reason').optional().isString().trim().isLength({ max: 300 }),
];

export const cancelRules = [body('reason').optional().isString().trim().isLength({ max: 300 })];

export const cartRules = [
  body('productId').isMongoId().withMessage('Invalid product id'),
  body('quantity').optional().isInt({ min: 1, max: 100 }).withMessage('Quantity must be between 1 and 100').toInt(),
];

export const cartQtyRules = [body('quantity').isInt({ min: 1, max: 100 }).withMessage('Quantity must be between 1 and 100').toInt()];
