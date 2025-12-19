import { Worker } from "bullmq";
import redis from "./redis.js";

new Worker(
  "video-processing",
  async (job) => {
    console.log("🎬 Processing video job:", job.id, job.data);
    // FFmpeg + transcription comes next
  },
  {
    connection: redis,
  }
);

new Worker(
  "video-processing",
  async (job) => {
    if (job.name === "export-video") {
      await exportFinalVideo(job.data);
    }
  },
  { connection: redis }
);
