## Video Upload & Processing Flow

This section explains what happens from the moment a user selects a video file to the point where the system has a fully transcribed, editable script.

The most important idea to keep in mind is:

> **The backend never handles raw video files.**

All large media transfers happen directly between the browser and cloud storage, while the backend only coordinates and tracks progress.

---

### Step 1: Requesting an Upload URL

When a user selects a video file, the frontend first requests a presigned upload URL from the backend:

```
POST /api/video/upload-url
```

**What the backend does:**

* Generates a unique `videoId`
* Creates a temporary S3 key (e.g. `temp/raw/<videoId>.mp4`)
* Returns a presigned S3 `PUT` URL

**Why this matters:**

* Large files never touch the backend
* Uploads are fast and reliable
* The backend stays stateless and scalable

---

### Step 2: Direct Upload to S3

The browser uploads the video file directly to S3 using the presigned URL:

```
PUT <uploadUrl>
(binary .mp4 file)
```

At this point:

* The video is safely stored in S3
* The backend has not processed the file yet
* The user can see a local preview immediately

---

### Step 3: Start Processing

Once the upload completes, the frontend notifies the backend:

```
POST /api/video/process
Body: { videoId, key }
```

The backend:

* Validates the S3 key
* Creates a background job in Redis (`process-video`)
* Immediately returns `{ status: "queued" }`

This keeps the UI responsive and avoids long-running HTTP requests.

---

### Step 4: Audio Extraction (FFmpeg)

A background worker picks up the job and:

* Downloads the raw video from S3
* Uses **FFmpeg** to extract audio
* Normalizes the audio format
* Uploads the extracted audio back to S3

Redis is updated with the current state:

```
extracting → audio-ready
```

---

### Step 5: Speech-to-Text (AssemblyAI)

Once audio is ready:

* The worker sends the audio file to **AssemblyAI**
* AssemblyAI processes the audio asynchronously
* A webhook notifies the backend when transcription is complete

The transcript is stored as **segments**, not plain text, enabling precise edits later.

Redis state transitions:

```
audio-ready → transcribing → completed
```

---

### Step 6: Client Polling for Transcript

While transcription is running, the frontend polls:

```
GET /api/video/transcript/:videoId
```

Responses:

* `202 { status: "pending" }` while processing
* `200 { status: "completed", transcriptSegments }` when ready

Once completed, the transcript editor becomes available to the user.

---

### Why This Flow Works Well

* **Non-blocking**: Users never wait on long requests
* **Resilient**: Jobs can be retried if a worker fails
* **Scalable**: Uploads and processing scale independently
* **Cost-aware**: AI services are only called when needed

---

At this point, the system has converted a raw video into an editable script.

Next, we’ll look at **how users edit transcripts in real time and choose AI voices** before exporting the final video.
