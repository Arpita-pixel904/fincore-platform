import { Router } from 'express';
import { getStatement } from '../controllers/statementController.js';

const router = Router();
router.get('/', getStatement);

export default router;