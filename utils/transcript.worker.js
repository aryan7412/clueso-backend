import { pollTranscript } from "../utils/assemblyai.js";
import redis from "../utils/redis.js";

export default async function transcriptPollWorker(job) {
  const { videoId, transcriptId } = job.data;

  const data = await pollTranscript(transcriptId);

  if (data.status === "completed") {
    await redis.set(
      `transcript:${videoId}`,
      JSON.stringify(data)
    );

   const current = await redis.get(`job:${videoId}`);
if (current) {
  const parsed = JSON.parse(current);
  if (parsed.status === "completed") {
    return true; // 🚫 do not overwrite final state
  }
}

await redis.set(
  `job:${videoId}`,
  JSON.stringify({ status: "transcribed" })
);


    return true;
  }

  if (data.status === "error") {
    throw new Error(data.error || "AssemblyAI error");
  }

  // Not ready → force Bull retry
  throw new Error("Transcript not ready");
}
