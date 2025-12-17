import express from 'express';
import { signup } from '../controllers/auth.controller.js';
import { signupValidator } from '../validators/auth.validator.js';
import { login } from '../controllers/auth.controller.js';
import { loginValidator } from '../validators/auth.validator.js';
import { logout } from '../controllers/auth.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';
import authRateLimiter from '../middlewares/authRateLimiter.middleware.js';

const router = express.Router();

router.post('/signup', authRateLimiter, signupValidator, signup);
router.post('/login', authRateLimiter, loginValidator, login);
router.get('/profile', authMiddleware, (req, res) => {
  res.json({
    message: 'Protected route accessed',
    user: req.user
  });
});
router.post('/logout', authMiddleware, logout);

export default router;
