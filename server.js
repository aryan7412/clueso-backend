import { initSocket } from "./utils/socket.js";
import app from './app.js';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server + WS running on port ${PORT}`);
});

initSocket(server);
