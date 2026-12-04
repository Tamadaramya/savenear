import { body } from 'express-validator';
import { PUBLIC_ROLES } from '../utils/constants.js';

const coord = (name, max) =>
  body(name).custom((v, { req }) => {
    const empty = v === undefined || v === null || v === '';
    if (empty) {
      if (req.body.role === 'shopkeeper') throw new Error(`Shop ${name} is required`);
      return true;
    }
    const n = Number(v);
    if (!Number.isFinite(n) || Math.abs(n) > max) throw new Error(`Invalid ${name}`);
    return true;
  });

const phone = (field = 'phone') =>
  body(field).isString().trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit mobile number');

const password = (field = 'password') =>
  body(field)
    .isString().withMessage('Password is required')
    .isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/\d/).withMessage('Password must contain a number');

export const openingHoursRules = (field = 'openingHours') =>
  body(field).optional().custom((value) => {
    let hours = value;
    if (typeof hours === 'string') {
      try {
        hours = JSON.parse(hours);
      } catch {
        throw new Error('Opening hours must be valid JSON');
      }
    }
    if (!Array.isArray(hours) || hours.length !== 7) {
      throw new Error('Provide opening hours for all seven days');
    }
    const days = new Set();
    for (const entry of hours) {
      if (!entry || !Number.isInteger(entry.day) || entry.day < 0 || entry.day > 6 || days.has(entry.day)) {
        throw new Error('Opening hours must contain one entry for each weekday');
      }
      days.add(entry.day);
      if (typeof entry.closed !== 'boolean') throw new Error('Each day must specify whether the shop is closed');
      if (!entry.closed) {
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(entry.open || '') || !/^([01]\d|2[0-3]):[0-5]\d$/.test(entry.close || '')) {
          throw new Error('Open days need valid opening and closing times');
        }
        if (entry.open >= entry.close) throw new Error('Closing time must be after opening time');
      }
    }
    return true;
  });

export const registerRules = [
  body('role').isIn(PUBLIC_ROLES).withMessage('Role must be customer or shopkeeper'),
  body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('email').isString().trim().isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  phone(),
  password(),
  body('confirmPassword').custom((v, { req }) => v === req.body.password).withMessage('Passwords do not match'),
  body('city').isString().trim().notEmpty().withMessage('City is required'),
  body('state').isString().trim().notEmpty().withMessage('State is required'),
  body('pincode').isString().trim().matches(/^\d{6}$/).withMessage('Enter a valid 6-digit PIN code'),
  body('shopName').if(body('role').equals('shopkeeper')).isString().trim().isLength({ min: 2, max: 100 }).withMessage('Shop name is required'),
  body('address').if(body('role').equals('shopkeeper')).isString().trim().isLength({ min: 5, max: 250 }).withMessage('Shop address is required'),
  coord('latitude', 90),
  coord('longitude', 180),
];

export const loginRules = [
  body('email').isString().trim().isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().notEmpty().withMessage('Password is required'),
  body('role').optional().isIn(PUBLIC_ROLES).withMessage('Invalid role'),
];

export const updateProfileRules = [
  body('name').optional().isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('phone').optional().isString().trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit mobile number'),
  body('city').optional().isString().trim().notEmpty().withMessage('City is required'),
  body('state').optional().isString().trim().notEmpty().withMessage('State is required'),
  body('pincode').optional().isString().trim().matches(/^\d{6}$/).withMessage('Enter a valid 6-digit PIN code'),
  body('address').optional().isString().trim().isLength({ max: 250 }),
  body('nearbyRadiusKm').optional().isInt({ min: 1, max: 100 }).withMessage('Nearby radius must be a whole number from 1 to 100 km'),
  body('emailDealAlerts').optional().isBoolean().withMessage('Email deal alerts must be true or false').toBoolean(),
  body('latitude').optional({ values: 'falsy' }).isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
  body('longitude').optional({ values: 'falsy' }).isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
];

export const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  password('newPassword'),
];

export const forgotPasswordRules = [
  body('email').isString().trim().isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  body('role').isIn(PUBLIC_ROLES).withMessage('Choose customer or shopkeeper'),
];

export const resetPasswordRules = [
  body('email').isString().trim().isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  body('role').isIn(PUBLIC_ROLES).withMessage('Choose customer or shopkeeper'),
  body('otp').isString().isNumeric().isLength({ min: 6, max: 6 }).withMessage('Enter the six-digit code from your email'),
  password(),
];

export const shopRules = [
  body('name').optional().isString().trim().isLength({ min: 2, max: 100 }).withMessage('Shop name must be 2-100 characters'),
  body('description').optional().isString().trim().isLength({ max: 500 }).withMessage('Description is too long'),
  body('address').optional().isString().trim().isLength({ min: 5, max: 250 }).withMessage('Enter a valid address'),
  body('city').optional().isString().trim().notEmpty().withMessage('City is required'),
  body('state').optional().isString().trim().notEmpty().withMessage('State is required'),
  body('pincode').optional().isString().trim().matches(/^\d{6}$/).withMessage('Enter a valid 6-digit PIN code'),
  body('phone').optional().isString().trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit contact number'),
  body('latitude').optional({ values: 'falsy' }).isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
  body('longitude').optional({ values: 'falsy' }).isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
  openingHoursRules(),
];
