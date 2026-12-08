import { Router } from 'express';
import {
  streamNotifications,
  listNotifications,
  triggerTestAlert,
  markNotificationRead,
} from '../controllers/notificationController.js';
import { authenticateJWT, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = Router();

// SSE live stream endpoint
router.get('/stream', streamNotifications);

// REST endpoints for notification center
router.get('/', authenticateJWT, listNotifications);
router.post(
  '/simulate',
  authenticateJWT,
  authorizeRoles('CUSTOMER', 'COMPLIANCE', 'FINANCE_ADMIN'),
  triggerTestAlert
);
router.patch('/:id/read', authenticateJWT, markNotificationRead);

export default router;