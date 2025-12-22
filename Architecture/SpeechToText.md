# Deep Dive: Video → Audio → Text Pipeline

This document explains, in detail, how a raw video uploaded by a user is transformed into a structured, editable transcript. This pipeline is the **foundation of the entire product**, because every downstream feature (editing, voice replacement, rendering) depends on its correctness and reliability.

The pipeline is intentionally designed to be:

* Asynchronous
* Fault-tolerant
* Horizontally scalable
* Independent of user-facing APIs

---

## High-Level Pipeline Overview

```
Raw Video (.mp4)
   │
   ▼
AWS S3 (temp/raw)
   │
   ▼
FFmpeg Worker
   │   (extract audio)
   ▼
AWS S3 (audio/)
   │
   ▼
AssemblyAI (Speech → Text)
   │
   ▼
Webhook Callback
   │
   ▼
MySQL (Transcript Segments)
```

This entire flow runs **outside the request/response lifecycle** of the API.

---

## Step 1: Raw Video Ingestion

### Design Choice: Direct-to-S3 Upload

Users upload videos directly to AWS S3 using presigned URLs. The backend never receives the binary video data.

**Why this matters:**

* Prevents large files from overwhelming API servers
* Enables uploads of large videos
* Makes uploads resumable and reliable

The uploaded video is stored under:

```
temp/raw/<videoId>.mp4
```

This location clearly indicates that the file is not yet processed.

---

## Step 2: Job Creation & Orchestration

Once the upload completes, the client notifies the backend:

```
POST /api/video/process
```

The backend:

* Validates the S3 key
* Creates a `process-video` job in Redis
* Initializes processing state

The request returns immediately. All heavy work happens asynchronously.

---

## Step 3: Audio Extraction (FFmpeg)

A background worker picks up the `process-video` job and begins audio extraction.

### Why FFmpeg?

FFmpeg is:

* Battle-tested
* Highly configurable
* Extremely efficient

The worker:

* Downloads the raw video from S3
* Extracts the audio track
* Normalizes format (sample rate, channels)
* Uploads the audio back to S3

Audio is stored separately:

```
audio/<videoId>.wav
```

---

## Step 4: Audio Normalization & Quality Control

Before transcription, audio is normalized to ensure:

* Consistent loudness
* Compatible encoding
* Predictable transcription quality

This step significantly improves speech-to-text accuracy.

---

## Step 5: Speech-to-Text (AssemblyAI)

Once audio is ready, the worker sends it to **AssemblyAI**.

### Why AssemblyAI?

* High transcription accuracy
* Supports long-form audio
* Returns structured, time-aligned results

AssemblyAI processes audio asynchronously and returns results via a webhook.

---

## Step 6: Webhook Handling

When transcription completes, AssemblyAI sends a webhook to the backend.

The webhook handler:

* Verifies the request
* Parses the transcript
* Converts raw output into internal transcript segments

Each segment contains:

* A stable ID
* Text content
* Timing metadata

---

## Step 7: Persisting Transcript Segments

Transcript segments are stored in MySQL.

**Why MySQL?**

* Durable storage
* Queryable and auditable
* Supports future analytics

Redis is updated to reflect the completed state:

```
transcribing → completed
```

---

## State Tracking Throughout the Pipeline

Redis tracks the current processing state:

```
uploaded → extracting → audio-ready → transcribing → completed
```

This explicit state machine enables:

* Progress visibility
* Failure recovery
* Debugging clarity

---

## Failure Handling

The pipeline is designed to fail safely:

* FFmpeg failures retry automatically
* AI API failures are retried with backoff
* Partial progress is preserved

Because raw data lives in S3, jobs can be re-queued without re-uploading.

---

## Why This Pipeline Design Works

* **Asynchronous**: no user-facing blocking
* **Scalable**: workers scale independently
* **Reliable**: durable storage at each stage
* **Extensible**: easy to insert new steps (e.g. lip-sync)

This pipeline forms the backbone of the system and enables all higher-level features.

---

In the next section, we’ll explore **future extensions**, including lip-sync integration and real-time recording pipelines.
