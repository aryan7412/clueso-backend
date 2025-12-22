# Deep Dive: Redis (Queues, State Machines, Locks)

Redis plays a **central role** in the system’s architecture. It is not just a cache — it is the **coordination backbone** that enables asynchronous processing, real-time collaboration, and reliable state tracking across a distributed system.

This document explains **how Redis is used**, **why it was chosen**, and the **trade-offs involved**.

---

## Why Redis?

Redis was chosen because it provides:

* Extremely low-latency reads and writes
* Built-in support for queues and pub/sub
* Simple primitives for locks and ephemeral state
* Proven reliability in production systems

Most importantly, Redis allows the system to remain **stateless at the API and WebSocket layers**, which is critical for horizontal scalability.

---

## Redis Responsibilities at a Glance

Redis is used for four main purposes:

1. Job queues (background processing)
2. State machines (video processing lifecycle)
3. Distributed locks (coordination & safety)
4. Real-time Pub/Sub (WebSockets)

Each use case is isolated by key design and naming conventions.

---

## 1. Job Queues (Async Processing)

Long-running tasks such as video processing, transcription, and rendering are executed asynchronously using **Redis-backed queues** (BullMQ).

### Why Queues Are Necessary

* Video and audio processing can take minutes
* AI API calls are slow and unreliable
* HTTP requests must remain fast

Queues allow work to be retried, delayed, and distributed across multiple workers.

---

### Queue Architecture

```
API Server
   │
   ▼
Redis Queue
   │
   ▼
Worker Pool
   ├─ FFmpeg tasks
   ├─ AssemblyAI calls
   └─ Murf AI calls
```

Workers pull jobs when capacity is available, making the system naturally backpressure-aware.

---

### Example Queues

* `process-video`
* `export-video`
* `summarize-feedback`

Each queue has:

* Retry logic
* Failure tracking
* Idempotent job handlers

---

## 2. State Machines (Video Lifecycle)

Redis is also used to track **where a video is in its lifecycle**.

Instead of inferring state from logs or database records, the system maintains an explicit state machine.

### Example: Export Flow State Machine

```
queued → generating-audio → rendering → completed
```

Each state is written to Redis under:

```
job:<videoId>
```

---

### Why State Lives in Redis (Not MySQL)

* State changes frequently
* Needs low-latency reads
* Is ephemeral by nature

MySQL stores durable metadata, while Redis stores **current reality**.

---

## 3. Distributed Locks

Certain operations must not run concurrently.

Examples:

* Two workers rendering the same video
* Multiple users editing the same transcript segment

Redis provides simple locking primitives to coordinate this safely.

---

### Lock Pattern

```
SETNX lock:video:<id> <workerId> EX 60
```

* `SETNX` ensures only one owner
* Expiration prevents deadlocks
* Locks are released explicitly on success

---

### Why Simple Locks Are Enough

* Operations are short-lived
* Failures are retried
* Full consensus algorithms are unnecessary

This keeps the system understandable and reliable.

---

## 4. Pub/Sub for Realtime Events

Redis Pub/Sub is used to broadcast events between:

* WebSocket servers
* API servers
* Workers

### Example Events

* Transcript updates
* Presence changes
* Job state transitions

---

### Pub/Sub Flow

```
Worker updates state
   │
   ▼
Redis Pub/Sub channel
   │
   ▼
WebSocket servers
   │
   ▼
Clients
```

This ensures real-time updates without tight coupling between services.

---

## Key Naming Conventions

Consistent naming prevents collisions and simplifies debugging:

* `job:<videoId>` – video processing state
* `queue:<name>` – BullMQ queues
* `lock:<resource>` – distributed locks
* `video:<id>:users` – presence

---

## Failure Handling & Recovery

Redis enables robust recovery patterns:

* Jobs are retried automatically
* Failed jobs are logged and inspected
* State can be re-derived or reset

If Redis restarts:

* Durable data remains in MySQL
* Media remains in S3
* Jobs can be re-queued safely

---

## Trade-offs & Limitations

| Benefit              | Trade-off                 |
| -------------------- | ------------------------- |
| Very fast            | Memory-bound              |
| Simple primitives    | No strong consistency     |
| Central coordination | Single logical dependency |

These trade-offs are acceptable for a system that prioritizes speed and UX.

---

## Why Not Kafka or a DB Queue?

* Kafka adds operational complexity
* Database queues increase load and latency
* Redis fits the problem size and team velocity

Redis is the right tool **for this stage of the system**.

---

## Key Takeaways

* Redis is the system’s coordination layer
* Queues enable async processing
* State machines provide transparency
* Locks ensure safety
* Pub/Sub powers real-time UX

Together, these patterns make the system scalable, responsive, and resilient.
