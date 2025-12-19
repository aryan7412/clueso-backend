import fetch from "node-fetch";
import fs from "fs";

const API = "https://api.assemblyai.com/v2";

export async function uploadAudioStream(stream) {
  const res = await fetch(`${API}/upload`, {
    method: "POST",
    headers: {
      authorization: process.env.API_AUDIO_TRANSCRIPTION,
    },
    body: stream,
  });

  const data = await res.json();
  return data.upload_url;
}

export async function startTranscription(audioUrl, videoId) {
  const res = await fetch(`${API}/transcript`, {
    method: "POST",
    headers: {
      authorization: process.env.API_AUDIO_TRANSCRIPTION,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      audio_url: audioUrl,
      punctuate: true,
      speaker_labels: true,
      language_detection: true,
      webhook_url: `${process.env.WEBHOOK_URL}/assemblyai`,
      webhook_auth_header_name: "x-video-id",
      webhook_auth_header_value: videoId,
    }),
  });

  return res.json();
}
