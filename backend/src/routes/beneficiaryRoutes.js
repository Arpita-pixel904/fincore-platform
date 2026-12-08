import { Router } from 'express';
import { listBeneficiaries, addBeneficiary } from '../controllers/beneficiaryController.js';

const router = Router();
router.get('/', listBeneficiaries);
router.post('/', addBeneficiary);

export default router;