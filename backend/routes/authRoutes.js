import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import validate from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import {
  registerRules, loginRules, updateProfileRules, changePasswordRules, forgotPasswordRules, resetPasswordRules,
} from '../validators/authValidators.js';
import {
  register, login, getMe, updateMe, changePassword, requestPasswordReset, resetPassword,
} from '../controllers/authController.js';

const router = Router();
const passwordResetRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many password reset requests. Please try again later.' },
});
const passwordResetVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many code attempts. Please try again later.' },
});
router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);
router.post('/forgot-password', passwordResetRequestLimiter, forgotPasswordRules, validate, requestPasswordReset);
router.post('/reset-password', passwordResetVerifyLimiter, resetPasswordRules, validate, resetPassword);
router.get('/me', protect, getMe);
router.put('/me', protect, updateProfileRules, validate, updateMe);
router.put('/password', protect, changePasswordRules, validate, changePassword);
export default router;
