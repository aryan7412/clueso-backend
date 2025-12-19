import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Client } from "./s3.js";
import { PassThrough } from "stream";

ffmpeg.setFfmpegPath(ffmpegPath);

export async function renderFinalVideo({
  videoKey,
  audioKeys,
  videoId,
}) {
  // 1️⃣ Download original video
  const videoObj = await s3Client.send(
    new GetObjectCommand({
      Bucket: process.env.BUCKET_NAME,
      Key: videoKey,
    })
  );

  // 2️⃣ Prepare audio concat input
  const audioInputs = audioKeys.map(
    (key) =>
      s3Client.send(
        new GetObjectCommand({
          Bucket: process.env.BUCKET_NAME,
          Key: key,
        })
      )
  );

  const audioStreams = (await Promise.all(audioInputs)).map(
    (o) => o.Body
  );

  // 3️⃣ Create output stream
  const outputStream = new PassThrough();
  const finalKey = `final/${videoId}.mp4`;

  const uploadPromise = s3Client.send(
    new PutObjectCommand({
      Bucket: process.env.BUCKET_NAME,
      Key: finalKey,
      Body: outputStream,
      ContentType: "video/mp4",
    })
  );

  // 4️⃣ FFmpeg pipeline
  const command = ffmpeg(videoObj.Body);

  audioStreams.forEach((stream) => {
    command.input(stream);
  });

  command
    .outputOptions([
      "-map 0:v:0",
      "-map 1:a:0",
      "-c:v copy",
      "-shortest",
    ])
    .format("mp4")
    .on("end", async () => {
      console.log("✅ Final video rendered");
    })
    .on("error", (err) => {
      throw err;
    })
    .pipe(outputStream);

  await uploadPromise;

  return finalKey;
}
