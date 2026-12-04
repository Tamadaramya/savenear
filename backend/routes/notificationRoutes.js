import { Router } from 'express';
import validate from '../middleware/validate.js';
import { protect, authorize } from '../middleware/auth.js';
import { idParam } from '../validators/common.js';
import { listNotifications, markAllNotificationsRead, markNotificationRead } from '../controllers/notificationController.js';

const router = Router();
router.use(protect, authorize('customer'));
router.get('/', listNotifications);
router.put('/read-all', markAllNotificationsRead);
router.put('/:id/read', idParam(), validate, markNotificationRead);
export default router;
