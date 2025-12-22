# Future Extensions: Lip Sync & Real-Time Recording

This document outlines **planned and feasible future extensions** to the system architecture. These features are intentionally designed to fit into the existing pipeline with minimal disruption, leveraging the same principles of asynchronous processing, stateless services, and cloud-native workflows.

The two major extensions covered here are:

1. AI-powered lip sync using **Akool**
2. Real-time video recording and upload from the browser

---

## 1. Lip Sync with Akool (AI Video Dubbing)

### Problem This Solves

After replacing the original audio with AI-generated speech, the speaker’s lip movements may no longer align perfectly with the new voice. Lip sync addresses this by adjusting facial movements to match the regenerated audio.

This is especially important for:

* Dubbing videos into new languages
* Replacing voices entirely
* Professional, high-quality outputs

---

### Where Lip Sync Fits in the Existing Pipeline

Lip sync is introduced **after text-to-speech generation** and **before final rendering**.

```
Transcript
   │
   ▼
Text → Speech (Murf AI)
   │
   ▼
Lip Sync (Akool API)
   │
   ▼
FFmpeg Final Render
   │
   ▼
Final Video (S3)
```

This placement ensures:

* Audio is finalized before lip sync
* Lip sync is applied only once
* No reprocessing of transcription or editing is required

---

### Lip Sync Job Flow

```
Export Job Created
   │
   ▼
Generate Audio (Murf AI)
   │
   ▼
Send Video + Audio to Akool
   │
   ▼
Receive Lip-Synced Video
   │
   ▼
FFmpeg Post-Processing
```

Akool is called from a background worker, keeping the API layer stateless.

---

### Why Akool (Design Decision)

* High-quality facial animation
* Cloud-based API (no ML infra needed)
* Scales independently from our system

**Trade-off:**

* External dependency
* Additional processing latency

This trade-off is acceptable for a premium feature.

---

## 2. Real-Time Video Recording & Upload

### Problem This Solves

Not all users want to upload pre-recorded files. Real-time recording enables:

* Faster content creation
* Better mobile support
* Seamless in-browser workflows

---

### High-Level Recording Architecture

```
Browser MediaRecorder
   │
   ▼
Chunked Upload
   │
   ▼
S3 Multipart Upload
   │
   ▼
Finalize Upload
   │
   ▼
Existing Processing Pipeline
```

---

### How Recording Works

* The browser uses the MediaRecorder API
* Video is split into small chunks
* Chunks are uploaded directly to S3 using multipart upload
* Upload can resume if interrupted

The backend only:

* Issues presigned multipart URLs
* Tracks upload completion

---

### Why Multipart Upload

* Handles unstable networks
* Supports large files
* Avoids single large uploads

This approach works well on both desktop and mobile devices.

---

## Shared Architectural Principles

Both extensions follow the same principles as the rest of the system:

* **Async by default**: no blocking requests
* **Direct-to-S3**: backend never handles media
* **Worker-based processing**: scalable and isolated
* **Composable pipeline**: new steps fit cleanly

---

## Failure Handling & Recovery

* Lip sync jobs can be retried independently
* Recording uploads can resume mid-stream
* Partial failures do not corrupt existing data

Because raw media is always stored in S3, recovery is straightforward.

---

## Why These Extensions Don’t Break the System

* No changes required to auth model
* No changes to core API contracts
* No coupling to frontend internals

Both features are **additive**, not disruptive.

---

## Summary

These future extensions demonstrate that the current architecture:

* Anticipates growth
* Supports advanced AI features
* Can evolve without rewrites

By designing for extensibility early, the system remains flexible and future-proof.
