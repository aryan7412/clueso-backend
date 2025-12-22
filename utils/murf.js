import { PassThrough, Readable } from "stream";
import { PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { s3Client } from "./s3.js";
import crypto from "crypto";
import redis from "./redis.js";


export async function generateSpeechWithMurf({
  text,
  voiceId,
  videoId,
  segmentId,
}) {
  const hash = crypto.createHash("md5").update(`${text}:${voiceId}`).digest("hex");
  const audioKey = `tts-cache/${hash}.mp3`;

  // Check Redis cache AND verify S3 file exists
  const cachedKey = await redis.get(`murf:${hash}`);
  if (cachedKey) {
    try {
      await s3Client.send(
        new HeadObjectCommand({
          Bucket: process.env.BUCKET_NAME,
          Key: cachedKey,
        })
      );
      console.log(`✅ Using cached TTS for segment ${segmentId}`);
      return cachedKey;
    } catch (err) {
      console.log(`⚠️ Cached key exists but file missing, regenerating segment ${segmentId}`);
      await redis.del(`murf:${hash}`);
    }
  }

  console.log(`🎙️ Generating TTS for segment ${segmentId}: "${text.substring(0, 50)}..."`);

  // Call Murf API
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

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Murf API Error:", errorText);
    throw new Error(`Murf API failed: ${response.status}`);
  }

  const data = await response.json();
  const audioUrl = data.audioFile || data.audioUrl;

  if (!audioUrl) {
    console.error("Murf API Response:", data);
    throw new Error("Murf audio generation failed - no audio URL");
  }

  console.log(`📥 Downloading audio from Murf...`);

  // Download audio from Murf
  const murfAudioRes = await fetch(audioUrl);
  if (!murfAudioRes.ok) {
    throw new Error(`Failed to download audio from Murf: ${murfAudioRes.statusText}`);
  }

  const audioBuffer = Buffer.from(await murfAudioRes.arrayBuffer());
  
  console.log(`📤 Uploading to S3: ${audioKey} (${(audioBuffer.length / 1024).toFixed(2)} KB)`);

  // Upload to S3
  await s3Client.send(
    new PutObjectCommand({
      Bucket: process.env.BUCKET_NAME,
      Key: audioKey,
      Body: audioBuffer,
      ContentType: "audio/mpeg",
    })
  );

  console.log(`✅ Audio uploaded: ${audioKey}`);

  // Cache for 30 days
  await redis.set(`murf:${hash}`, audioKey, "EX", 60 * 60 * 24 * 30);

  return audioKey;
}