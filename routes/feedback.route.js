import express from 'express';
import { submitFeedback, getAllFeedbacks, getFeedbackDetails } from '../controllers/feedback.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';
import adminMiddleware from '../middlewares/admin.middleware.js';

const router = express.Router();

// User submits feedback (protected)
router.post('/submit', authMiddleware, submitFeedback);

// Admin gets all feedbacks (protected + admin only)
router.get('/all', authMiddleware, adminMiddleware, getAllFeedbacks);

// Admin gets detailed feedback (protected + admin only)
router.get('/:id', authMiddleware, adminMiddleware, getFeedbackDetails);

export default router;