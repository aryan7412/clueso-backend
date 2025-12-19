import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Client } from "./s3.js";
import redis from "./redis.js";
import { PassThrough } from "stream";
import { uploadAudioStream, startTranscription } from "./assemblyai.js";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { generateSpeechWithMurf } from "./murf.js";
import { renderFinalVideo } from "./renderFinalVideo.js";
import { deleteObject } from "./s3.js";

ffmpeg.setFfmpegPath(ffmpegPath);

export async function extractAudio(job) {
  const { videoId, key } = job.data;

  // 1️⃣ Update progress
  await redis.set(`job:${videoId}`, JSON.stringify({ status: "extracting" }));

  // 2️⃣ Get video stream from S3
  const videoStream = await s3Client.send(
    new GetObjectCommand({
      Bucket: process.env.BUCKET_NAME,
      Key: key,
    })
  );

  // 3️⃣ Prepare audio stream
  const audioStream = new PassThrough();

  // 4️⃣ Upload stream to S3
  const audioKey = `temp/audio/${videoId}.wav`;
  const uploadPromise = s3Client.send(
    new PutObjectCommand({
      Bucket: process.env.BUCKET_NAME,
      Key: audioKey,
      Body: audioStream,
      ContentType: "audio/wav",
    })
  );

  // 5️⃣ FFmpeg stream processing
  ffmpeg(videoStream.Body)
    .noVideo()
    .audioCodec("pcm_s16le")
    .audioFrequency(16000)
    .format("wav")
    .on("progress", async (p) => {
      await redis.set(
        `job:${videoId}`,
        JSON.stringify({ status: "extracting", progress: p.percent || 0 })
      );
    })
    .on("end", async () => {
      await redis.set(
        `job:${videoId}`,
        JSON.stringify({ status: "audio-ready", audioKey })
      );
    })
    .on("error", (err) => {
      throw err;
    })
    .pipe(audioStream);

  await uploadPromise;
}

const audioObject = await s3Client.send(
  new GetObjectCommand({
    Bucket: process.env.BUCKET_NAME,
    Key: audioKey,
  })
);

const audioUrl = await uploadAudioStream(audioObject.Body);

await startTranscription(audioUrl, videoId);

await redis.set(
  `job:${videoId}`,
  JSON.stringify({ status: "transcribing" })
);

for (const segment of transcriptSegments) {
  const audioKey = await generateSpeechWithMurf({
    text: segment.text,
    voiceId: segment.voiceId,
    videoId,
    segmentId: segment.id,
  });

  segment.audioKey = audioKey;
}

import { renderFinalVideo } from "./renderFinalVideo.js";
import { deleteObject } from "./s3.js";

export async function exportFinalVideo({
  videoId,
  originalVideoKey,
  transcriptSegments,
}) {
  // Render final video
  const finalVideoKey = await renderFinalVideo({
    videoKey: originalVideoKey,
    audioKeys: transcriptSegments.map(s => s.audioKey),
    videoId,
  });

  await deleteObject(originalVideoKey);

  for (const seg of transcriptSegments) {
    await deleteObject(seg.audioKey);
  }

  return finalVideoKey;
}
