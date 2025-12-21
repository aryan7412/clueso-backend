import { PassThrough, Readable } from "stream";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Client } from "./s3.js";
import crypto from "crypto";
import redis from "./redis.js";
import { Upload } from "@aws-sdk/lib-storage";


export async function generateSpeechWithMurf({
  text,
  voiceId,
  videoId,
  segmentId,
}) {
  // Generate a hash for caching based on text and voice
  const hash = crypto.createHash("md5").update(`${text}:${voiceId}`).digest("hex");
  const audioKey = `tts-cache/${hash}.mp3`;

  // Check Redis cache
  const cachedKey = await redis.get(`murf:${hash}`);
  if (cachedKey) {
    // Ideally we should check if S3 object exists, but for performance we trust Redis
    console.log(`Using cached TTS for segment ${segmentId}`);
    return cachedKey;
  }

  // 1️⃣ Call Murf API
  const response = await fetch("https://api.murf.ai/v1/speech/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": process.env.MURF_API_KEY,
    },
    body: JSON.stringify({
      text,
      voiceId,
      format: "mp3",
    }),
  });

  const data = await response.json();

  const audioUrl = data.audioFile || data.audioUrl;

if (!audioUrl) {
  console.error("Murf API Error:", data);
  throw new Error("Murf audio generation failed");
}

  // 2️⃣ Stream Murf audio → S3
  const audioStream = new PassThrough();
  
  const uploader = new Upload({
  client: s3Client,
  params: {
    Bucket: process.env.BUCKET_NAME,
    Key: audioKey,
    Body: audioStream,
    ContentType: "audio/wav",
  },
});

const uploadPromise = uploader.done();


  const murfAudioRes = await fetch(audioUrl);
  if (!murfAudioRes.ok) {
     throw new Error(`Failed to download audio from Murf: ${murfAudioRes.statusText}`);
  }
  
  const nodeStream = Readable.fromWeb(murfAudioRes.body);
nodeStream.pipe(audioStream);


  await uploadPromise;
  
  // Cache for 30 days
  await redis.set(`murf:${hash}`, audioKey, "EX", 60 * 60 * 24 * 30);

  return audioKey;
}
