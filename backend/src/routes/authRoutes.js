import { Router } from 'express';
import { getMe, login, signup, updatePassword } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.patch('/password', authenticate, updatePassword);

export default router;
