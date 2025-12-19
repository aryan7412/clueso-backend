import fetch from "node-fetch";
import { PassThrough } from "stream";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Client } from "./s3.js";

export async function generateSpeechWithMurf({
  text,
  voiceId,
  videoId,
  segmentId,
}) {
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

  if (!data.audioUrl) {
    throw new Error("Murf audio generation failed");
  }

  // 2️⃣ Stream Murf audio → S3
  const audioStream = new PassThrough();
  const audioKey = `temp/tts/${videoId}/${segmentId}.mp3`;

  const uploadPromise = s3Client.send(
    new PutObjectCommand({
      Bucket: process.env.BUCKET_NAME,
      Key: audioKey,
      Body: audioStream,
      ContentType: "audio/mpeg",
    })
  );

  const murfAudioRes = await fetch(data.audioUrl);
  murfAudioRes.body.pipe(audioStream);

  await uploadPromise;

  return audioKey;
}
