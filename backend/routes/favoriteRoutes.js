import { Router } from 'express';
import validate from '../middleware/validate.js';
import { protect, authorize } from '../middleware/auth.js';
import { idParam } from '../validators/common.js';
import { addFavorite, listFavorites, removeFavorite } from '../controllers/favoriteController.js';

const router = Router();
router.use(protect, authorize('customer'));
router.get('/', listFavorites);
router.put('/:shopId', idParam('shopId'), validate, addFavorite);
router.delete('/:shopId', idParam('shopId'), validate, removeFavorite);
export default router;
