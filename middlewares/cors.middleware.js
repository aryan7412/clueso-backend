import cors from 'cors';

const corsMiddleware = cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
});

export default corsMiddleware;
