import { Worker } from "bullmq";
import redis from "./redis.js";
import { extractAudio, generateAudioAndRender } from "./video.processor.js";
import transcriptPollWorker from "./transcript.worker.js";

const worker = new Worker(
  "video-processing",
  async (job) => {
    console.log(`🎬 Processing job ${job.id}: ${job.name}`);
    
    try {
      switch (job.name) {
        case "process-video":
          await extractAudio(job);
          break;
        
        case "export-video":
          await generateAudioAndRender(job);
          break;
        
        case "poll-transcript":
          await transcriptPollWorker(job);
          break;
          
        default:
          console.warn(`⚠️ Unknown job name: ${job.name}`);
      }
    } catch (error) {
      console.error(`❌ Job ${job.id} failed:`, error);
      throw error; // Let BullMQ handle retry
    }
  },
  {
    connection: {
  host: process.env.REDIS_HOST || "127.0.0.1",
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  tls: process.env.REDIS_TLS === "true" ? {} : undefined,
},
 // Use a separate connection for the worker
    concurrency: 5, // Process up to 5 videos concurrently (adjust based on CPU/RAM)
    limiter: {
      max: 10,
      duration: 1000
    }
  }
);

worker.on("completed", (job) => {
  console.log(`✅ Job ${job.id} completed`);
});

worker.on("failed", (job, err) => {
  console.error(`❌ Job ${job.id} failed with ${err.message}`);
});

export default worker;
