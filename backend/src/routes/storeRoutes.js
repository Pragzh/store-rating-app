import { Router } from 'express';
import { listStoresForUser, upsertStoreRating } from '../controllers/storeController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorizeRoles('USER'));

router.get('/', listStoresForUser);
router.post('/:storeId/rating', upsertStoreRating);
router.put('/:storeId/rating', upsertStoreRating);

export default router;
