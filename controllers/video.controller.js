import crypto from "crypto";
import videoQueue from "../utils/video.queue.js";
import { putObject } from "../utils/s3.js";

export const getVideoUploadUrl = async (req, res) => {
  const videoId = crypto.randomUUID();
  const key = `temp/raw/${videoId}.mp4`;

  const uploadUrl = await putObject(key, "video/mp4");

  res.json({
    videoId,
    uploadUrl,
    key,
  });
};

export const processVideo = async (req, res) => {
  const { videoId, key } = req.body;

  await videoQueue.add(
    "process-video",
    { videoId, key },
    {
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: true,
    }
  );

  res.json({ status: "queued" });
};
