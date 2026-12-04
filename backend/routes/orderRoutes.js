import { Router } from 'express';
import validate from '../middleware/validate.js';
import { protect, authorize, requireShop } from '../middleware/auth.js';
import { idParam, pageQuery } from '../validators/common.js';
import { createOrderRules, statusRules, cancelRules } from '../validators/orderValidators.js';
import { createOrder, myOrders, myImpact, shopOrders, getOrder, updateStatus, cancelOrder } from '../controllers/orderController.js';

const router = Router();
router.use(protect);

router.post('/', authorize('customer'), createOrderRules, validate, createOrder);
router.get('/my-orders', authorize('customer'), pageQuery, validate, myOrders);
router.get('/my-impact', authorize('customer'), myImpact);
router.get('/shop-orders', authorize('shopkeeper'), requireShop, pageQuery, validate, shopOrders);
router.get('/:id', idParam(), validate, getOrder);
router.put('/:id/status', authorize('shopkeeper'), requireShop, idParam(), statusRules, validate, updateStatus);
router.put('/:id/cancel', authorize('customer'), idParam(), cancelRules, validate, cancelOrder);
export default router;
