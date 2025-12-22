import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Client, deleteObject } from "./s3.js";
import redis from "./redis.js";
import { PassThrough } from "stream";
import { uploadAudioStream, startTranscription } from "./assemblyai.js";
import videoQueue from "./video.queue.js";
import { generateSpeechWithMurf } from "./murf.js";
import { renderFinalVideo } from "./renderFinalVideo.js";
import { Upload } from "@aws-sdk/lib-storage";


ffmpeg.setFfmpegPath(ffmpegPath);

async function safeSetJobStatus(videoId, payload) {
  const current = await redis.get(`job:${videoId}`);
  if (current) {
    const parsed = JSON.parse(current);
    if (parsed.status === "completed") {
      return; // 🚫 never overwrite completed
    }
  }
  await redis.set(`job:${videoId}`, JSON.stringify(payload));
}


export async function extractAudio(job) {
  const { videoId, key } = job.data;

  console.log(`🔊 Extracting audio for ${videoId}`);
  await safeSetJobStatus(videoId, { status: "extracting" });

  // 1. Get video stream from S3
  const videoObject = await s3Client.send(
    new GetObjectCommand({
      Bucket: process.env.BUCKET_NAME,
      Key: key,
    })
  );

  // 2. Prepare audio stream and S3 upload
  const audioStream = new PassThrough();
  const audioKey = `temp/audio/${videoId}.wav`;
  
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


  // 3. FFmpeg processing (Wrapped in Promise)
  await new Promise((resolve, reject) => {
    ffmpeg(videoObject.Body)
      .noVideo()
      .audioCodec("pcm_s16le")
      .audioFrequency(16000)
      .format("wav")
      .on("error", (err) => {
        console.error("FFmpeg error:", err);
        reject(err);
      })
      .on("end", () => {
        console.log("Audio extraction finished");
        resolve();
      })
      .pipe(audioStream, { end: true });
  });

  // Wait for upload to finish
  await uploadPromise;

  await safeSetJobStatus(videoId, { status: "audio-ready", audioKey });


  // 4. Upload to AssemblyAI
  // We need to read it back or we could have teed the stream. Reading back is safer for now.
  const audioObject = await s3Client.send(
    new GetObjectCommand({
      Bucket: process.env.BUCKET_NAME,
      Key: audioKey,
    })
  );

  console.log("Uploading to AssemblyAI...");
  const audioUrl = await uploadAudioStream(audioObject.Body);
  
  console.log("Starting transcription...");
  const transcript = await startTranscription(audioUrl);

await safeSetJobStatus(videoId, {
  status: "transcribing",
  transcriptId: transcript.id,
});


  // Enqueue polling job to periodically check transcript status
  await videoQueue.add(
    "poll-transcript",
    { videoId, transcriptId: transcript.id },
    {
      attempts: 30,
      backoff: { type: "fixed", delay: 15000 },
      removeOnComplete: true,
    }
  );
}

export async function generateAudioAndRender(job) {
  const { videoId, originalVideoKey, transcriptSegments } = job.data;

  const lockKey = `lock:export:${videoId}`;
  const locked = await redis.set(lockKey, "1", "NX", "EX", 60 * 10);

  if (!locked) {
    console.log(`⏭️ Export already in progress for ${videoId}, skipping`);
    return;
  }

  try {
    console.log(`🎨 Generating audio and rendering video for ${videoId}`);
    console.log(`📝 Segments to process: ${transcriptSegments.length}`);
    
    await safeSetJobStatus(videoId, { status: "generating-audio" });

    // 1️⃣ Generate TTS audio IN PARALLEL
    console.log(`🐢 Starting sequential TTS generation for ${transcriptSegments.length} segments...`);

const audioKeys = [];

for (let index = 0; index < transcriptSegments.length; index++) {
  const segment = transcriptSegments[index];
  const segmentId = segment.id || index + 1;

  try {
    console.log(`➡️ Processing segment ${segmentId}/${transcriptSegments.length}`);

    const audioKey = await generateSpeechWithMurf({
      text: segment.text,
      voiceId: segment.voiceId || "en-US-marcus",
      videoId,
      segmentId,
    });

    audioKeys.push(audioKey);

    // ✅ small safety gap (extra protection)
    await new Promise(res => setTimeout(res, 500));

  } catch (err) {
    console.error(`❌ Failed segment ${segmentId}:`, err.message);

    // ❌ hard fail (current behavior)
    throw err;

    // ✅ OR soft fail (optional):
    // audioKeys.push(null);
  }
}

console.log(`✅ All ${audioKeys.length} audio files generated`);

    
    console.log(`✅ All ${audioKeys.length} audio files generated`);

    // 2️⃣ Update status → rendering
    await safeSetJobStatus(videoId, { status: "rendering" });

    // 3️⃣ Render final video
    const finalVideoKey = await renderFinalVideo({
      videoKey: originalVideoKey,
      audioKeys,
      videoId,
    });

    // 4️⃣ FINAL STATUS
    await redis.set(
      `job:${videoId}`,
      JSON.stringify({
        status: "completed",
        finalVideoKey,
      })
    );

    return finalVideoKey;

  } finally {
    await redis.del(lockKey);
  }
}