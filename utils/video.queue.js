import { Queue } from "bullmq";
import redis from "./redis.js";

const videoQueue = new Queue("video-processing", {
  connection: redis,
});

export default videoQueue;
