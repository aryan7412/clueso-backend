import express from 'express';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.route.js';
import corsMiddleware from './middlewares/cors.middleware.js';
import securityMiddleware from './middlewares/security.middleware.js';
import rateLimiter from './middlewares/rateLimiter.middleware.js';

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

export default app;
