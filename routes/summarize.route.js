import express from 'express';
import { summarizeText } from '../controllers/summarize.controller.js';

const router = express.Router();

// POST variant
router.post('/summarize', summarizeText);

// GET variant: accepts query params and forwards them to controller
router.get('/summarize', (req, res, next) => {
  req.body = {
    text: req.query.text,
    summary_length: req.query.summary_length,
    output_language: req.query.output_language,
  };
  return summarizeText(req, res, next);
});

export default router;
