import express from "express";
import {
  getVideoUploadUrl,
  processVideo,
} from "../controllers/video.controller.js";

const router = express.Router();

router.post("/upload-url", getVideoUploadUrl);
router.post("/process", processVideo);

export default router;
