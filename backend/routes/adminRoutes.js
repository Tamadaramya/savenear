import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParam } from '../validators/common.js';
import {
  adminOtpRequestRules, adminOtpVerifyRules, adminShopListQueryRules, shopApprovalRules,
} from '../validators/adminValidators.js';
import {
  requestAdminOtp, verifyAdminOtp, listAdminShops, reviewShop,
} from '../controllers/adminController.js';

const router = Router();
const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many admin sign-in requests. Please try again later.' },
});
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many code attempts. Please try again later.' },
});

router.post('/auth/request-otp', otpRequestLimiter, adminOtpRequestRules, validate, requestAdminOtp);
router.post('/auth/verify-otp', otpVerifyLimiter, adminOtpVerifyRules, validate, verifyAdminOtp);
router.get('/shops', protect, authorize('admin'), adminShopListQueryRules, validate, listAdminShops);
router.put('/shops/:id/approval', protect, authorize('admin'), idParam(), shopApprovalRules, validate, reviewShop);

export default router;
