import crypto from "crypto";
import videoQueue from "../utils/video.queue.js";
import { putObject, getObjectURL } from "../utils/s3.js";
import redis from "../utils/redis.js";


export const getTranscript = async (req, res) => {
  const { videoId } = req.params;
  if (!videoId) return res.status(400).json({ error: "Missing videoId" });
  const raw = await redis.get(`transcript:${videoId}`);

  if (!raw) {
    return res.status(202).json({ status: "pending" });
  }

  const data = JSON.parse(raw);
  const segments =
    data.segments ??
    (Array.isArray(data.utterances)
      ? data.utterances.map((u, idx) => ({
          id: u.id ?? idx + 1,
          text: u.text,
        }))
      : data.text
      ? [{ id: 1, text: data.text }]
      : []);

  return res.json({ status: "completed", transcriptSegments: segments });
};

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
  const body = req.body || {};
  const { videoId, key } = body;
  
  // Basic validation
  if (!videoId) {
    return res.status(400).json({ error: "Missing videoId" });
  }
  if (!key || !key.startsWith("temp/raw/")) {
    return res.status(400).json({ error: "Invalid video key" });
  }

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

export const exportVideo = async (req, res) => {
  const { videoId, transcriptSegments } = req.body;
  
  if (!videoId || !transcriptSegments || !Array.isArray(transcriptSegments)) {
    return res.status(400).json({ error: "Invalid input" });
  }

  // Infer key from videoId based on upload convention
  const originalVideoKey = `temp/raw/${videoId}.mp4`; 

  await videoQueue.add(
    "export-video",
    { videoId, originalVideoKey, transcriptSegments },
    {
      attempts: 3,
      jobId: `export_${videoId}`,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: true,
    }
  );

  res.json({ status: "exporting" });
};

export const getJobStatus = async (req, res) => {
  const { videoId } = req.params;
  if (!videoId) return res.status(400).json({ error: "Missing videoId" });

  const raw = await redis.get(`job:${videoId}`);
  if (!raw) return res.status(202).json({ status: "pending" });

  try {
    const data = JSON.parse(raw);
    return res.json(data);
  } catch (e) {
    return res.json({ status: raw });
  }
};

export const getFinalVideoUrl = async (req, res) => {
  const { videoId } = req.params;
  if (!videoId) return res.status(400).json({ error: "Missing videoId" });

  const raw = await redis.get(`job:${videoId}`);
  if (!raw) return res.status(202).json({ status: "pending" });

  const data = JSON.parse(raw);
  if (data.status !== "completed" || !data.finalVideoKey) {
    return res.status(202).json({ status: data.status || "processing" });
  }

  const url = await getObjectURL(data.finalVideoKey);
  return res.json({ status: "completed", key: data.finalVideoKey, url });
};
