import { Router } from 'express';
import {
  dispatchPaymentEvent,
  getQueueDashboard,
  replayDeadLetterJob,
} from '../controllers/queueController.js';
import { authenticateJWT, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = Router();

router.post(
  '/events',
  authenticateJWT,
  authorizeRoles('CUSTOMER', 'FINANCE_ADMIN'),
  dispatchPaymentEvent
);

router.get(
  '/metrics',
  authenticateJWT,
  authorizeRoles('COMPLIANCE', 'FINANCE_ADMIN', 'CUSTOMER'),
  getQueueDashboard
);

router.post(
  '/dlq/:jobId/replay',
  authenticateJWT,
  authorizeRoles('FINANCE_ADMIN'),
  replayDeadLetterJob
);

export default router;