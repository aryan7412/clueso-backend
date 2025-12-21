import express from 'express';
import { summarizeText } from '../controllers/summarize.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = express.Router();

// protected (optional)
router.post('/summarize', authMiddleware, summarizeText);

// GET variant: accepts query params and forwards them to controller
router.get('/summarize', authMiddleware, (req, res, next) => {
  req.body = {
    text: req.query.text,
    summary_length: req.query.summary_length,
    output_language: req.query.output_language,
  };
  return summarizeText(req, res, next);
});

export default router;
