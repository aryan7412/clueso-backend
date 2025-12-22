# Deep Dive: WebSockets (Realtime, Presence, Collaboration)

This section explains how **WebSockets** are used in the system to enable real-time collaboration, live status updates, and user presence — and why they are a critical part of the overall architecture.

WebSockets are not used everywhere. They are introduced **only where real-time guarantees significantly improve user experience**, such as transcript editing and long-running job updates.

---

## Why WebSockets Are Needed

Traditional HTTP request/response works well for most APIs, but it breaks down for:

* Live collaboration
* Multi-user editing
* Streaming status updates

Polling alone would:

* Increase server load
* Introduce latency
* Feel unresponsive to users

WebSockets solve this by creating a **persistent, bidirectional connection** between the client and server.

---

## High-Level WebSocket Architecture

```
Browser Clients
  ├─ User A
  ├─ User B
  └─ User C
       │
       ▼
┌──────────────────┐
│  WebSocket Node  │
│  (Stateless)     │
└────────┬─────────┘
         │ Pub/Sub
         ▼
┌──────────────────┐
│      Redis       │
│   (Pub/Sub)      │
└──────────────────┘
```

Each WebSocket server is stateless. Redis is used to synchronize events across instances.

---

## WebSocket Responsibilities

WebSockets are used for **three primary responsibilities**:

1. Real-time transcript collaboration
2. Presence and awareness
3. Job status notifications

Each responsibility is isolated logically, even though they share the same connection.

---

## 1. Real-Time Transcript Collaboration

When a user edits the transcript:

* Changes are sent immediately over WebSocket
* Other connected users receive the update
* The UI updates without refresh

### Collaboration Flow

```
User A edits text
   │
   ▼
WebSocket Server
   │
   ▼
Redis Pub/Sub
   │
   ▼
Other WebSocket Servers
   │
   ▼
User B & C receive update
```

This fan-out model ensures collaboration works even when users are connected to different server instances.

---

## Conflict Handling Strategy

The system intentionally uses a **simple conflict resolution model**:

* Last-write-wins
* Segment-level granularity

Why this works:

* Transcript edits are short-lived
* Users usually edit different parts of the text
* Complexity of CRDTs is avoided

This is a pragmatic trade-off that keeps the system reliable and understandable.

---

## 2. Presence & Awareness

Presence improves collaboration by answering questions like:

* Who is currently editing this video?
* Who joined or left?

### Presence Tracking

* On WebSocket connect: user is added to `video:<id>:users`
* On disconnect: user is removed
* Presence is stored temporarily in Redis

### Presence Diagram

```
User connects
   │
   ▼
Redis SET video:123:users
   │
   ▼
Broadcast presence update
```

Presence data is ephemeral and does not need to be persisted.

---

## 3. Job Status Notifications

Long-running jobs (transcription, export, rendering) update state in Redis.

WebSockets allow the backend to:

* Push status updates instantly
* Avoid aggressive polling
* Keep the UI responsive

Example events:

* `transcribing`
* `generating-audio`
* `rendering`
* `completed`

---

## Connection Lifecycle

### On Connect

* Authenticate user (if required)
* Associate connection with `videoId`
* Subscribe to Redis channels

### On Message

* Validate payload
* Broadcast or process event

### On Disconnect

* Clean up presence
* Unsubscribe from channels

---

## Scaling WebSockets Horizontally

Because WebSocket servers are stateless:

* Any number of WS servers can be added
* Redis Pub/Sub keeps them in sync

```
Client → WS Server A
Client → WS Server B

Both subscribe to Redis
```

This avoids sticky sessions and simplifies load balancing.

---

## Failure Handling

* If a WebSocket connection drops, the client reconnects
* Presence is recalculated automatically
* State remains consistent in Redis

WebSockets enhance UX but are never the single source of truth.

---

## Why Not CRDTs or OT?

Advanced collaborative models (CRDTs, Operational Transforms) were considered but intentionally avoided:

* Added complexity
* Harder debugging
* Not necessary for the current use case

A simpler model delivers most of the value with far less risk.

---

## Key Takeaways

* WebSockets enable real-time collaboration and feedback
* Redis makes horizontal scaling possible
* Simplicity was chosen over theoretical perfection

This design keeps collaboration fast, reliable, and maintainable.
