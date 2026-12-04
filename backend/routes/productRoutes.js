import { Router } from 'express';
import validate from '../middleware/validate.js';
import { upload } from '../middleware/upload.js';
import { protect, optionalAuth, authorize, requireShop } from '../middleware/auth.js';
import { productRules } from '../validators/productValidators.js';
import { idParam, pageQuery } from '../validators/common.js';
import {
  listProducts, searchProducts, nearbyProducts, myProducts, getCategories, getProduct,
  createProduct, updateProduct, deleteProduct,
} from '../controllers/productController.js';

const router = Router();
const owner = [protect, authorize('shopkeeper'), requireShop];

router.get('/', optionalAuth, pageQuery, validate, listProducts);
router.get('/nearby', optionalAuth, pageQuery, validate, nearbyProducts);
router.get('/search', optionalAuth, pageQuery, validate, searchProducts);
router.get('/categories', getCategories);
router.get('/my-products', ...owner, pageQuery, validate, myProducts);
router.post('/', ...owner, upload.single('image'), productRules(true), validate, createProduct);
router.get('/:id', optionalAuth, idParam(), validate, getProduct);
router.put('/:id', ...owner, idParam(), upload.single('image'), productRules(false), validate, updateProduct);
router.delete('/:id', ...owner, idParam(), validate, deleteProduct);
export default router;
