## Export, Render & Final Video Delivery

Once the transcript has been finalized and an AI voice has been selected, the system moves into the **export and rendering phase**. This is where text is converted back into speech, merged with the original video, and delivered as a final output.

This phase is intentionally **fully asynchronous**. Users never wait on a long HTTP request — instead, they receive live status updates while heavy processing runs in the background.

---

### High-Level Export Architecture

```
User Action
   │
   ▼
POST /api/video/export
   │
   ▼
API Server (validation & orchestration)
   │
   ▼
Redis Queue (export-video)
   │
   ▼
Worker Pool
 ├─ Text → Speech (Murf AI)
 ├─ Cache audio (Redis + S3)
 ├─ Video + Audio merge (FFmpeg)
 └─ Upload final video to S3
   │
   ▼
Redis State Updated
   │
   ▼
Client polls / receives updates
```

---

### Step 1: User Triggers Export

When the user clicks **Generate / Export**, the frontend sends:

```
POST /api/video/export
Body: { videoId, transcriptSegments }
```

Each transcript segment contains:

* A stable `id`
* The final edited `text`
* The selected `voiceId`

At this point, the system has everything it needs to generate the final video.

---

### Step 2: Backend Validation & Job Creation

The API server performs lightweight checks:

* Ensures the video exists
* Validates transcript structure
* Confirms a voice is selected

The backend then:

* Creates an `export-video` job in Redis
* Initializes a state machine for the video
* Immediately returns `{ status: "exporting" }`

This keeps the UI responsive and avoids request timeouts.

---

### Step 3: Text-to-Speech Generation (Murf AI)

A background worker picks up the export job and begins speech generation.

For each transcript segment:

* Text is sent to **Murf AI**
* The selected voice is applied
* High-quality audio is returned

To optimize performance and cost:

* Generated audio is cached in Redis
* Audio files are stored in S3 for reuse

This ensures the same text and voice combination is never regenerated unnecessarily.

---

### Text-to-Speech Subsystem Diagram

```
Transcript Segments
   │
   ▼
Murf AI API
   │
   ▼
Generated Audio
   │
   ├─ Cache Key → Redis
   └─ Audio File → S3
```

---

### Step 4: Video Rendering (FFmpeg)

Once all audio segments are ready:

* The worker downloads the original video from S3
* The generated audio is stitched together
* **FFmpeg** replaces the original audio track
* Timing alignment is preserved

The result is a single, fully rendered video file.

---

### Rendering Architecture Diagram

```
Original Video (S3)
        │
        ▼
FFmpeg Render Worker
        │
        ▼
Final Video File
        │
        ▼
S3 (final/)
```

---

### Step 5: State Tracking with Redis

Throughout the export process, Redis acts as a **state machine**:

```
generating-audio → rendering → completed
```

Each state update is written to:

```
job:<videoId>
```

This allows:

* Reliable progress tracking
* Recovery if a worker crashes
* Stateless API servers

---

### Step 6: Client Status Updates

The frontend monitors progress by calling:

```
GET /api/video/status/:videoId
```

Possible responses include:

* `{ status: "generating-audio" }`
* `{ status: "rendering" }`
* `{ status: "completed", finalVideoKey }`

Once completed, the frontend requests the final video.

---

### Step 7: Final Video Delivery

To deliver the finished video:

```
GET /api/video/final/:videoId
```

The backend:

* Verifies the job is completed
* Generates a presigned S3 GET URL
* Returns the download URL to the client

The video is streamed directly from S3 to the user.

---

### Final Delivery Diagram

```
Browser
   │
   ▼
Presigned GET URL
   │
   ▼
AWS S3 (Final Video)
```

---

### Why This Design Works

* **Fully async**: No long-running requests
* **Scalable**: Workers can scale independently
* **Cost-efficient**: Audio caching reduces AI calls
* **Reliable**: Redis-backed state machine
* **User-friendly**: Clear progress feedback

---

At this point, the user has a fully rendered, AI-generated video.

The next logical step is collecting **user feedback** and closing the improvement loop.
