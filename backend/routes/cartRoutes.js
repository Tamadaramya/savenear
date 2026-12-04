import { Router } from 'express';
import validate from '../middleware/validate.js';
import { protect, authorize } from '../middleware/auth.js';
import { idParam } from '../validators/common.js';
import { cartRules, cartQtyRules } from '../validators/orderValidators.js';
import { getCart, addItem, setQuantity, removeItem, clearCart } from '../controllers/cartController.js';

const router = Router();
router.use(protect, authorize('customer'));

router.get('/', getCart);
router.post('/items', cartRules, validate, addItem);
router.put('/items/:productId', idParam('productId'), cartQtyRules, validate, setQuantity);
router.delete('/items/:productId', idParam('productId'), validate, removeItem);
router.delete('/', clearCart);
export default router;
