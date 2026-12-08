import { Router } from 'express';
import {
  initiateLogin,
  verifyLoginMFA,
  createTransactionChallenge,
} from '../controllers/authController.js';
import { authenticateJWT } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/login', initiateLogin);
router.post('/verify-mfa', verifyLoginMFA);
router.post('/mfa/challenge', authenticateJWT, createTransactionChallenge);

export default router;