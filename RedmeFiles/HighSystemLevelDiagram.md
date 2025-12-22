## High-Level System Diagram

Before diving into individual APIs and internal components, it’s important to understand how the system fits together at a **high level**.

At its core, AI Video Studio is built around a simple idea:

> **The frontend handles user interaction, the backend orchestrates workflows, and background workers do all heavy processing.**

Large media files never flow through the backend directly. Instead, the system relies on cloud storage, asynchronous jobs, and real-time messaging to stay fast and scalable.

---

### Overall Architecture Diagram

```
┌──────────────────┐
│      Browser     │
│    (Next.js)     │
└────────┬─────────┘
         │ HTTPS / WebSocket
         ▼
┌──────────────────┐        ┌──────────────────┐
│    API Server    │◄──────►│  WebSocket Layer │
│   (Node.js)      │        │ (Realtime Sync)  │
└────────┬─────────┘        └──────────────────┘
         │
         ▼
┌──────────────────┐
│   MySQL     │
│ (Users, Videos,  │
│  Segments,       │
│  Feedback)       │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐        ┌──────────────────┐
│      Redis       │◄──────►│     Workers      │
│ (Queues, State,  │        │ (FFmpeg + AI)    │
│  Pub/Sub)        │        └──────────────────┘
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│      AWS S3      │
│ (Raw / Audio /   │
│  Final Videos)   │
└──────────────────┘
```

---

### How to Read This Diagram

The diagram is intentionally layered from **top to bottom**, following the path of a user action.

1. **Browser (Next.js)**

   * Handles UI, video preview, transcript editing, and voice selection
   * Uploads videos directly to S3 using presigned URLs
   * Communicates with the backend via REST and WebSockets

2. **API Server (Node.js)**

   * Acts as the control plane
   * Validates requests and permissions
   * Creates and tracks background jobs
   * Never processes video or audio directly

3. **WebSocket Layer**

   * Keeps clients in sync in real time
   * Broadcasts transcript edits
   * Sends job status updates (transcribing, rendering, completed)

4. **MySQL**

   * Stores durable application data
   * Users, authentication data
   * Video metadata and transcript segments
   * Feedback submitted by users

5. **Redis**

   * Acts as the system’s real-time backbone
   * Job queues for async processing
   * State machine for video processing
   * Pub/Sub for WebSocket fan-out

6. **Worker Pool**

   * Stateless background workers
   * Run FFmpeg and call external AI APIs
   * Can scale horizontally based on load

7. **AWS S3**

   * Stores all media assets
   * Raw uploaded videos
   * Extracted audio
   * Final rendered videos

---

### Why This Architecture Works Well

* **Scales naturally**: API servers and workers can be scaled independently
* **Fault-tolerant**: Failed jobs can be retried without affecting users
* **Cost-efficient**: No long-running media processing on web servers
* **Real-time friendly**: WebSockets + Redis keep users in sync

This separation of concerns keeps the system maintainable as features grow.

---

In the next section, we’ll zoom in on **authentication and user identity**, and explain how sessions, cookies, and protected routes work together.
