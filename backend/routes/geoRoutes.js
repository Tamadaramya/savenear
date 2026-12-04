import { Router } from 'express';
import { geocode, reverseGeocode } from '../controllers/geoController.js';

const router = Router();
router.get('/geocode', geocode);
router.get('/reverse', reverseGeocode);
export default router;
