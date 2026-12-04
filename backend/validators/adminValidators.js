import { body, query } from 'express-validator';

export const adminOtpRequestRules = [
  body('email').isString().trim().isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().isLength({ min: 1, max: 72 }).withMessage('Password must be 1-72 characters'),
];

export const adminOtpVerifyRules = [
  body('email').isString().trim().isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  body('otp').isString().isNumeric().isLength({ min: 6, max: 6 }).withMessage('Enter the six-digit code from your email'),
];

export const adminShopListQueryRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be between 1 and 50'),
  query('status').optional().isIn(['all', 'pending', 'approved', 'rejected']).withMessage('Invalid shop status'),
];

export const shopApprovalRules = [
  body('status').isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected'),
];
