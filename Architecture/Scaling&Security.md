# Failure Handling, Scaling & Security (System-Wide)

This document consolidates three critical architectural concerns into a single, cohesive view:

1. **Failure Handling, Retries & Idempotency**
2. **Scaling Considerations & Bottlenecks**
3. **Security Model & Threat Mitigation**

These aspects are often what separate a prototype from a production-grade system. The goal here is not theoretical perfection, but **predictable, debuggable, and resilient behavior at scale**.

---

## 1. Failure Handling, Retries & Idempotency

Failure is expected in distributed systems — especially when working with large media files and external AI APIs. The system is designed so that failures are **isolated, recoverable, and observable**.

---

### Where Failures Can Occur

Failures are categorized by layer:

* **Client-side**: network drops, page refreshes
* **API layer**: invalid requests, auth failures
* **Worker layer**: FFmpeg crashes, AI timeouts
* **External services**: AssemblyAI, Murf, Akool outages
* **Infrastructure**: Redis restarts, instance crashes

Each category is handled differently.

---

### Retry Strategy

Retries are handled almost entirely in the **worker layer**, not the API.

* Redis queues (BullMQ) automatically retry failed jobs
* Retries use exponential backoff
* Maximum retry limits prevent infinite loops

```
Job Failed → Retry → Retry → Mark Failed
```

Transient failures (network, rate limits) usually recover automatically.

---

### Idempotency Guarantees

Idempotency ensures the same job can run more than once **without corrupting state**.

Key techniques used:

* Stable `videoId` as the primary key
* Deterministic S3 object keys
* Audio caching keyed by `(text + voiceId)`
* Redis locks to prevent concurrent execution

If a worker crashes mid-job, the same job can safely be retried.

---

### Partial Progress Preservation

Progress is preserved at each stage:

* Raw video persists in S3
* Extracted audio persists in S3
* Transcript segments persist in MySQL

This avoids expensive recomputation and improves recovery time.

---

### Client Resilience

* Uploads are resumable (S3 multipart)
* Polling endpoints are idempotent
* WebSocket reconnects are safe

The user never loses progress due to a refresh or disconnect.

---

## 2. Scaling Considerations & Bottlenecks

The system is intentionally designed to scale **along multiple independent axes**.

---

### Horizontal Scaling Model

```
Load Increase
   │
   ├─ Add API instances
   ├─ Add WebSocket servers
   └─ Add Worker processes
```

Because services are stateless, scaling is linear.

---

### Identified Bottlenecks

#### 1. AI API Throughput

* External rate limits
* Variable latency

Mitigations:

* Audio caching
* Job batching (future)
* Graceful degradation

---

#### 2. FFmpeg CPU Usage

* Video rendering is CPU-intensive

Mitigations:

* Dedicated worker pools
* Autoscaling by queue depth
* Job prioritization

---

#### 3. Redis Memory

* Redis is memory-bound

Mitigations:

* TTLs on ephemeral keys
* Separate Redis instances (future)
* Monitoring & eviction policies

---

#### 4. WebSocket Fan-Out

* Many concurrent editors

Mitigations:

* Redis Pub/Sub
* Event throttling
* Read-only viewers (future)

---

### Database Scaling

MySQL is used only for durable metadata:

* Low write amplification
* Indexed by videoId and userId

Future options:

* Read replicas
* Partitioning by videoId

---

## 3. Security Model & Threat Mitigation

Security is layered and defensive. No single mechanism is trusted alone.

---

### Authentication & Session Security

* JWTs stored in HTTP-only cookies
* Short-lived tokens
* Secure cookie flags in production

Prevents:

* XSS token theft
* Session fixation

---

### Authorization

* User identity attached via middleware
* Ownership checks on protected routes
* Admin-only access for AI summaries

Prevents:

* Horizontal privilege escalation

---

### Media Access Control

* All S3 access via presigned URLs
* Time-limited permissions
* Scoped to a single object

Prevents:

* Unauthorized media access
* Bucket scraping

---

### API Protection

* Rate limiting via Redis
* Payload validation
* Size limits

Prevents:

* Brute-force attacks
* Resource exhaustion

---

### WebSocket Security

* Optional auth on connect
* Event validation
* Server-side filtering

Prevents:

* Event injection
* Unauthorized collaboration

---

### External AI Safety

* No secrets exposed to client
* AI calls only from workers
* Sanitized input/output

Prevents:

* API key leakage
* Prompt injection risks

---

## Threat Model Summary

| Threat          | Mitigation                 |
| --------------- | -------------------------- |
| XSS             | HTTP-only cookies          |
| CSRF            | SameSite cookies + headers |
| Data leaks      | Presigned URLs             |
| DoS             | Rate limiting              |
| Job duplication | Idempotency + locks        |

---

## Final Takeaway

The system is designed to:

* Fail safely
* Recover automatically
* Scale predictably
* Defend itself by default

These qualities make the architecture suitable not just for demos, but for **real production workloads** handling media, AI, and collaboration at scale.
