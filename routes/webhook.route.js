import express from "express";
import redis from "../utils/redis.js";

const router = express.Router();

router.post("/assemblyai", async (req, res) => {
  const videoId = req.headers["x-video-id"];
  const data = req.body;

  if (data.status === "completed") {
    await redis.set(
      `transcript:${videoId}`,
      JSON.stringify(data)
    );
  }

  res.sendStatus(200);
});

export default router;
