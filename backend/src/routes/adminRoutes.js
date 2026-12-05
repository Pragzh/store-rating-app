import { Router } from 'express';
import {
  createStore,
  createUser,
  getDashboardStats,
  getUserById,
  listStores,
  listUsers,
} from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/dashboard', getDashboardStats);
router.get('/users', listUsers);
router.get('/users/:id', getUserById);
router.post('/users', createUser);
router.get('/stores', listStores);
router.post('/stores', createStore);

export default router;
