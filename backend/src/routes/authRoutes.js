import { Router } from 'express';
import { forgotPassword, getCurrentUser, login, register } from '../controllers/authController.js';
import { authMiddleware } from '../middleware/auth.js';
import { loginRateLimit } from '../middleware/loginRateLimit.js';

const router = Router();

router.post('/register', register);
router.post('/login', loginRateLimit, login);
router.post('/forgot-password', loginRateLimit, forgotPassword);
router.get('/me', authMiddleware, getCurrentUser);

export default router;
