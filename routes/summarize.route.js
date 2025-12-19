import express from 'express';
import { summarizeText } from '../controllers/summarize.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = express.Router();

// protected (optional)
router.post('/summarize', authMiddleware, summarizeText);

export default router;
