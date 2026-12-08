import { Router } from 'express';
import {
  triggerReconciliationRun,
  listAuditHistory,
  exportLatestAuditCSV,
} from '../controllers/reconciliationController.js';
import { authenticateJWT, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = Router();

router.post(
  '/run',
  authenticateJWT,
  authorizeRoles('COMPLIANCE', 'FINANCE_ADMIN'),
  triggerReconciliationRun
);

router.get(
  '/reports',
  authenticateJWT,
  authorizeRoles('COMPLIANCE', 'FINANCE_ADMIN'),
  listAuditHistory
);

router.get(
  '/export/csv',
  authenticateJWT,
  authorizeRoles('COMPLIANCE', 'FINANCE_ADMIN'),
  exportLatestAuditCSV
);

export default router;