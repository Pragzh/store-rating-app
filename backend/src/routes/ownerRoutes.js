import { Router } from 'express';
import { getOwnerDashboard } from '../controllers/ownerController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorizeRoles('STORE_OWNER'));

router.get('/dashboard', getOwnerDashboard);

export default router;
