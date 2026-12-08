import { Router } from 'express';
import { getAccountById, getWalletSummary } from '../controllers/accountController.js';

const router = Router();
router.get('/:id', getAccountById);
router.get('/:id/wallet', getWalletSummary);

export default router;