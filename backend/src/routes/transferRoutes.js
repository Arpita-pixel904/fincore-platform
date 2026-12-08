import { Router } from 'express';
import {
  initiateTransfer,
  createPaymentIntent,
  reverseTransaction,
  raiseDispute,
} from '../controllers/transferController.js';
import {
  authenticateJWT,
  authorizeRoles,
  requireStepUpMFA,
} from '../middlewares/authMiddleware.js';

const router = Router();

router.post(
  '/transfers',
  authenticateJWT,
  authorizeRoles('CUSTOMER'),
  requireStepUpMFA,
  initiateTransfer
);

router.post(
  '/payment-intents',
  authenticateJWT,
  authorizeRoles('CUSTOMER'),
  createPaymentIntent
);

router.post(
  '/transfers/:id/reverse',
  authenticateJWT,
  authorizeRoles('FINANCE_ADMIN'),
  reverseTransaction
);

router.post(
  '/disputes',
  authenticateJWT,
  authorizeRoles('CUSTOMER', 'COMPLIANCE', 'FINANCE_ADMIN'),
  raiseDispute
);

export default router;