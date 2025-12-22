# 🎬 Clueso.io clone

## Getting Started (Backend Setup)

This section helps you get the backend up and running locally before diving into how the system works.

### Prerequisites

* Node.js (v18+ recommended)
* Redis (local or Docker)
* MySQL
* AWS account (S3 access)
* API keys for:

  * AssemblyAI
  * Murf AI
  * Apyhub

### Environment Variables

Create a `.env` file in the backend root:

```env
PORT=8000
DB_HOST
DB_USER
DB_PASS
DB_NAME
JWT_SECRET
JWT_EXPIRES_IN
EMAIL_USER
EMAIL_PASS
FRONTEND_URL
ACCESS_KEY_ID
SECRET_ACCESS_KEY
BUCKET_NAME
REGION_NAME
API_SUMMARIZATION
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
API_AUDIO_TRANSCRIPTION
MURF_API_KEY

```

### Install & Run

```bash
bun install
bun run dev
```

The backend should now be running at `http://localhost:8000`.

---

## Project Overview

**Clueso.io clone** is a web-based platform that helps users transform videos using AI — in a way that feels simple, fast, and collaborative.

At a high level, users upload (or record) a video, the system automatically converts spoken audio into editable text, and then lets users regenerate the video using **AI-generated voices**. The final result is a polished video with new speech, without requiring any manual audio or video editing skills.

This project is intentionally designed to reflect **real-world production systems**, where large media files, asynchronous processing, and real-time collaboration must coexist reliably.

---

## What Problems This System Solves

* Editing video audio is traditionally slow and technical
* Re-recording voiceovers is expensive and time-consuming
* Collaboration on video scripts is fragmented
* Scaling video processing is hard with traditional servers

Clueso.io clone solves these problems by treating **text as the source of truth**, while AI and background workers handle the heavy lifting.

---

## Core Features (Human-Friendly)

### 🎥 Upload or Record a Video

Users can upload a video file directly from their browser. The upload goes straight to **AWS S3**, so even large files don’t overload the backend.

(Planned) Users will also be able to **record videos in real time** using their browser camera and microphone.

---

### 🔊 Automatic Audio Extraction

Once a video is uploaded:

* The system extracts audio using **FFmpeg**
* The audio is cleaned and normalized
* This happens asynchronously in background workers

Users don’t have to wait or keep the tab open.

---

### 🧠 Speech to Text (Transcription)

The extracted audio is sent to **AssemblyAI**, which converts speech into text.

* Transcripts are returned in **segments**, not just a wall of text
* Each segment maps back to the original timing
* This makes later edits more accurate

---

### ✍️ Edit the Script Like a Document

Instead of editing waveforms, users simply edit text.

* The transcript appears in an editor
* Multiple users can edit together in real time
* Changes sync instantly using WebSockets

This feels more like Google Docs than video editing software.

---

### 🗣️ Choose an AI Voice

Once the text is ready:

* Users select from multiple AI voices
* Voices differ by gender, tone, and accent
* Voices can be previewed before exporting

The selected voice is applied across the entire video.

---

### 🎞️ Generate the Final Video

When users click **Generate**:

* Text is converted back to speech using **Murf AI**
* The new audio replaces the original audio
* FFmpeg merges everything into a final video

The finished video is stored securely and made available via a download link.

---

### 💬 Feedback & Improvement Loop

After the video is generated:

* Users can leave feedback through a popup
* Feedback is stored for admins to review
* AI tools summarize feedback to spot trends and issues

This helps continuously improve the product experience.

---

## Design Goals

* **Simple UX**: Text-first editing, minimal friction
* **Scalable**: Handles large files and many users
* **Reliable**: Async jobs, retries, and state tracking
* **Collaborative**: Real-time editing and presence
* **Extensible**: Easy to add features like lip-sync or new voices

---

## Who This Project Is For

* Developers building AI-powered media tools
* Teams working on video localization or dubbing
* Engineers preparing for system design interviews
* Startups experimenting with AI-driven workflows

---

This section explains *what* the system does and *why* it exists.

Next sections will explain **how it works internally**.
