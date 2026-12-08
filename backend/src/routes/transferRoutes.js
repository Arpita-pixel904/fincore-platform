import { Router } from 'express';
import {
  initiateTransfer,
  createPaymentIntent,
  reverseTransaction,
  raiseDispute,
} from '../controllers/transferController.js';

const router = Router();
router.post('/transfers', initiateTransfer);
router.post('/payment-intents', createPaymentIntent);
router.post('/transfers/:id/reverse', reverseTransaction);
router.post('/disputes', raiseDispute);

export default router;