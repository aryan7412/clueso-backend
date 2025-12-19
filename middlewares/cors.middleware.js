import cors from 'cors';

const corsMiddleware = cors({
  origin: ['http://localhost:7412', 'http://localhost:3000'],
  credentials: true,
});

export default corsMiddleware;
