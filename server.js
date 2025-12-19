import dotenv from 'dotenv';
import { initSocket } from "./utils/socket.js";
import app from './app.js';

dotenv.config();

initSocket(app);
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server + WS running on port ${PORT}`);
});
