# Architecture Overview & Principles

This document explains **how the system is designed internally**, why specific architectural decisions were made, and how the different components work together to support scalability, reliability, and real‑time collaboration.

Unlike the README, which focuses on user-facing behavior, this document focuses on **engineering intent and system design reasoning**.

---

## Architectural Goals

The architecture of AI Video Studio is guided by a small set of clear goals:

1. **Scalability by default** – video and audio processing must scale independently from the API layer
2. **Asynchronous first** – long-running work should never block user requests
3. **Stateless services** – API servers must be horizontally scalable
4. **Text-first workflows** – treat text as the primary control surface
5. **Human-in-the-loop AI** – automation supports, but does not replace, user control

Every major design decision maps back to at least one of these goals.

---

## High-Level Architecture Layers

The system is intentionally divided into distinct layers, each with a single responsibility.

```
┌────────────────────────┐
│        Client          │
│  (Next.js / Browser)   │
└──────────┬─────────────┘
           │
           ▼
┌────────────────────────┐
│     API & WS Layer     │
│ (Node.js + WebSocket)  │
└──────────┬─────────────┘
           │
           ▼
┌────────────────────────┐
│     Data Layer         │
│ (MySQL + Redis)     │
└──────────┬─────────────┘
           │
           ▼
┌────────────────────────┐
│   Async Processing     │
│   (Worker Pool)        │
└──────────┬─────────────┘
           │
           ▼
┌────────────────────────┐
│   External Services    │
│ (S3, AI Providers)     │
└────────────────────────┘
```

This separation makes the system easier to reason about, debug, and scale.

---

## Client Layer (Next.js)

The client layer is responsible only for:

* User interaction
* File selection and preview
* Text editing
* Displaying real-time updates

It does **not**:

* Process video or audio
* Store sensitive credentials
* Perform AI operations

The client uploads media directly to S3 using presigned URLs and communicates with the backend via REST and WebSockets.

---

## API & WebSocket Layer

The API layer acts as the **control plane** of the system.

Responsibilities include:

* Authentication and authorization
* Request validation
* Job orchestration
* State exposure (status endpoints)

The WebSocket layer is colocated logically with the API but serves a different purpose:

* Real-time transcript updates
* Presence information
* Job progress notifications

Both layers are stateless and can scale horizontally.

---

## Data Layer

The data layer is split intentionally between **durable state** and **ephemeral state**.

### MySQL (Durable State)

Stores:

* Users and auth metadata
* Video records
* Transcript segments
* Feedback

This data must survive restarts and be queryable long-term.

### Redis (Ephemeral + Realtime State)

Used for:

* Job queues (BullMQ)
* Video processing state machines
* WebSocket Pub/Sub
* Presence and locks

Redis acts as the backbone of coordination between stateless services.

---

## Async Processing Layer (Workers)

All heavy work is handled by stateless workers:

* FFmpeg audio extraction and rendering
* Speech-to-text requests
* Text-to-speech generation

Workers:

* Pull jobs from Redis queues
* Perform a single responsibility
* Update state back into Redis

This allows processing capacity to scale independently from user traffic.

---

## External Services Layer

The system integrates with multiple external services, each isolated behind workers:

* **AWS S3** – media storage
* **AssemblyAI** – speech to text
* **Murf AI** – text to speech
* **OpenAI** – feedback summarization

External dependencies are never called directly from the client or API layer.

---

## Control Plane vs Data Plane

A key architectural distinction:

* **Control Plane**: API + WebSockets + Redis state
* **Data Plane**: S3 + audio/video binaries

```
Control Plane: metadata, jobs, states
Data Plane: large media files
```

This separation prevents large files from overwhelming application servers.

---

## Event-Driven State Model

The system uses an explicit state machine for long-running processes.

Example (video export):

```
queued → generating-audio → rendering → completed
```

State transitions are stored in Redis and exposed via status endpoints.

This model provides:

* Transparency for users
* Recoverability after failures
* Clear debugging signals

---

## Key Architectural Trade-offs

| Decision           | Benefit       | Cost                  |
| ------------------ | ------------- | --------------------- |
| Async workers      | Scales well   | Eventual consistency  |
| External AI APIs   | Fast to build | Vendor dependency     |
| Redis coordination | Low latency   | Memory bound          |
| Stateless APIs     | Easy scaling  | Requires shared state |

These trade-offs are intentional and aligned with the project’s goals.

---

## Assumptions

* Video processing is asynchronous
* Temporary inconsistency is acceptable
* Users value speed and simplicity over manual control
* AI services are treated as replaceable components

---

This architectural foundation supports the current feature set and allows future extensions such as lip-sync, real-time recording, and advanced collaboration without major redesigns.
