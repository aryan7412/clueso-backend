import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import fs from "fs";
import path from "path";
import os from "os";
import { Upload } from "@aws-sdk/lib-storage";
import { s3Client, getObjectURL } from "./s3.js";

ffmpeg.setFfmpegPath(ffmpegPath);

export async function renderFinalVideo({ videoKey, audioKeys, videoId }) {
  console.log(`🎬 Rendering final video for ${videoId}`);

  const videoUrl = await getObjectURL(videoKey);
  const audioUrls = await Promise.all(audioKeys.map(getObjectURL));

  const tempFile = path.join(os.tmpdir(), `${videoId}.mp4`);
  const finalKey = `final/${videoId}.mp4`;

  await new Promise((resolve, reject) => {
    const command = ffmpeg(videoUrl);

    // Add all audio inputs with proper buffering
    audioUrls.forEach((url) => {
      command.input(url).inputOptions(["-thread_queue_size 1024"]);
    });

    // Build filter: resample each audio to 44100Hz, then concat
    const audioInputs = audioUrls
      .map((_, i) => `[${i + 1}:a]aresample=44100[a${i}]`)
      .join(";");
    
    const concatInputs = audioUrls
      .map((_, i) => `[a${i}]`)
      .join("");

    const filter = `${audioInputs};${concatInputs}concat=n=${audioUrls.length}:v=0:a=1[aout]`;

    command
      .complexFilter(filter)
      .outputOptions([
        "-map", "0:v",
        "-map", "[aout]",
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "44100",
        "-ac", "2",
        "-shortest",
      ])
      .format("mp4")  // Explicitly set format
      .on("start", (cmd) => console.log("FFmpeg cmd:", cmd))
      .on("stderr", (line) => {
        // Only log errors, not progress
        if (line.includes("Error") || line.includes("Invalid")) {
          console.error("FFmpeg:", line);
        }
      })
      .on("end", () => {
        console.log("✅ FFmpeg finished");
        resolve();
      })
      .on("error", (err) => {
        console.error("❌ FFmpeg error:", err.message);
        reject(err);
      })
      .save(tempFile);  // Save to file, NOT pipe
  });

  // Upload to S3
  const fileStream = fs.createReadStream(tempFile);
  const uploader = new Upload({
    client: s3Client,
    params: {
      Bucket: process.env.BUCKET_NAME,
      Key: finalKey,
      Body: fileStream,
      ContentType: "video/mp4",
    },
  });

  await uploader.done();

  // Cleanup
  fs.unlinkSync(tempFile);
  console.log("✅ Final video uploaded:", finalKey);

  return finalKey;
}