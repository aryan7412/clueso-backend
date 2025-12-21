import express from "express";
import {
  getTranscript,
  getVideoUploadUrl,
  processVideo,
  exportVideo,
  getJobStatus,
  getFinalVideoUrl
} from "../controllers/video.controller.js";

const router = express.Router();

router.post("/upload-url", getVideoUploadUrl);
router.post("/process", processVideo);
router.post("/export", exportVideo);
router.get("/transcript/:videoId", getTranscript);
router.get("/status/:videoId", getJobStatus);
router.get("/final/:videoId", getFinalVideoUrl);

export default router;
