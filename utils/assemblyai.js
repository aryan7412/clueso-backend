const API = "https://api.assemblyai.com/v2";

export async function uploadAudioStream(stream) {
  const res = await fetch(`${API}/upload`, {
    method: "POST",
    headers: {
      authorization: process.env.API_AUDIO_TRANSCRIPTION,
    },
    body: stream,
    duplex: "half",
  });

  const data = await res.json();
  return data.upload_url;
}

export async function startTranscription(audioUrl) {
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
    }),
  });

  return res.json(); // contains { id }
}

export async function pollTranscript(transcriptId) {
  const res = await fetch(`${API}/transcript/${transcriptId}`, {
    headers: {
      authorization: process.env.API_AUDIO_TRANSCRIPTION,
    },
  });

  return res.json();
}
