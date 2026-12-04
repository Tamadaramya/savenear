import { Router } from 'express';
import validate from '../middleware/validate.js';
import { protect, authorize } from '../middleware/auth.js';
import { idParam, pageQuery } from '../validators/common.js';
import { reviewRules } from '../validators/reviewValidators.js';
import { createReview, myOrderReview, shopReviews } from '../controllers/reviewController.js';

const router = Router();

router.get('/shops/:shopId', idParam('shopId'), pageQuery, validate, shopReviews);
router.get('/orders/:orderId', protect, authorize('customer'), idParam('orderId'), validate, myOrderReview);
router.post('/orders/:orderId', protect, authorize('customer'), idParam('orderId'), reviewRules, validate, createReview);

export default router;
