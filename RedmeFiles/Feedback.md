## Feedback & Admin AI Summary

Once a user has successfully generated a final video, the system closes the loop by collecting feedback. This feedback is not treated as an afterthought — it is a core part of improving both the product experience and the underlying AI workflows.

The goal of this stage is twofold:

1. Give users a simple way to share their experience
2. Give the product team structured, actionable insights using AI

---

### When Feedback Is Collected

Feedback is requested **only after a successful video generation**.

From a user’s perspective:

* The final video loads
* A feedback dialog appears automatically
* Submitting feedback is optional and skippable

This timing is intentional. Users have the full context of the result and can provide more meaningful input.

---

### Feedback Submission Flow

```
User
 │
 ▼
Feedback Dialog (UI)
 │
 ▼
POST /api/feedback/submit
 │
 ▼
API Server
 │
 ▼
MySQL (feedback table)
```

---

### Feedback API

The feedback is submitted via:

```
POST /api/feedback/submit
```

Request body:

* `videoId`
* `feedback` (free-form text)

Authentication:

* Requires a valid auth cookie
* Feedback is associated with the logged-in user

This ensures feedback is traceable and prevents spam.

---

### How Feedback Is Stored

Feedback is persisted in MySQL with:

* User reference
* Video reference
* Timestamp
* Raw feedback text

Storing raw, unprocessed feedback allows the system to re-run analysis later as models improve.

---

### Admin Review Workflow

Admins have access to an internal dashboard where they can:

* View feedback grouped by date or feature
* Filter feedback by video or user
* Track recurring issues

This raw view is useful for detailed investigation but does not scale well on its own.

---

### AI-Powered Feedback Summarization

To extract insights at scale, the system uses an AI summarization pipeline.

```
Admin Action
 │
 ▼
POST /api/ai/summarize
 │
 ▼
API Server
 │
 ▼
OpenAI API
 │
 ▼
Structured Summary
```

---

### What the AI Summary Produces

The summarization process can generate:

* Common pain points
* Frequently requested features
* Overall sentiment trends
* Actionable improvement suggestions

Instead of reading hundreds of messages, admins get a concise, structured overview.

---

### Why AI Is Used Here

* Feedback volume grows quickly
* Manual review does not scale
* AI helps surface patterns humans might miss

Importantly, AI **assists** decision-making — it does not replace human judgment.

---

### Security & Privacy Considerations

* Feedback endpoints require authentication
* Feedback is never exposed publicly
* AI summaries are generated on-demand
* No feedback is used for model training without consent

---

### Why This Matters Architecturally

This feedback loop:

* Improves the product continuously
* Helps identify failures in AI pipelines
* Informs future roadmap decisions

By integrating feedback directly into the system architecture, the platform stays aligned with real user needs.

---

With feedback collected and insights generated, the system completes a full cycle — from user input to AI processing to product improvement.
