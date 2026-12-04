import { body } from 'express-validator';

export const reviewRules = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5').toInt(),
  body('comment').optional().isString().trim().isLength({ max: 500 }).withMessage('Review must be 500 characters or less'),
];
