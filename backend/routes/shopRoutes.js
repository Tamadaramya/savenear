import { Router } from 'express';
import validate from '../middleware/validate.js';
import { upload } from '../middleware/upload.js';
import { protect, optionalAuth, authorize, requireShop } from '../middleware/auth.js';
import { shopRules } from '../validators/authValidators.js';
import { idParam, pageQuery } from '../validators/common.js';
import { createShop, listShops, getShop, getMyShop, updateShop, shopStats } from '../controllers/shopController.js';

const router = Router();
const owner = [protect, authorize('shopkeeper')];

router.get('/', pageQuery, validate, listShops);
router.post('/', ...owner, upload.single('image'), shopRules, validate, createShop);
router.get('/me', ...owner, requireShop, getMyShop);
router.get('/me/stats', ...owner, requireShop, shopStats);
router.get('/:id', optionalAuth, idParam(), validate, getShop);
router.put('/:id', ...owner, requireShop, idParam(), upload.single('image'), shopRules, validate, updateShop);
export default router;
