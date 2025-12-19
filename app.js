import express from 'express';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.route.js';
import corsMiddleware from './middlewares/cors.middleware.js';
import securityMiddleware from './middlewares/security.middleware.js';
import rateLimiter from './middlewares/rateLimiter.middleware.js';
import passwordRoutes from './routes/password.routes.js';
import summarizeRoutes from "./routes/summarize.route.js"
import videoRoutes from "./routes/video.route.js";
import webhookRoutes from "./routes/webhook.route.js"

import './utils/db.js';

const app = express();

// Core middlewares
app.use(express.json());
app.use(cookieParser());
app.use(corsMiddleware);
app.use(securityMiddleware);
app.use(rateLimiter);

app.use('/api/auth', authRoutes);

// Health check
app.get('/', (req, res) => {
  res.send('API running securely');
});

app.use('/api/password', passwordRoutes);
app.use('/api/ai', summarizeRoutes);
app.use("/api/video", videoRoutes);
app.use("/webhook", webhookRoutes);

export default app;
