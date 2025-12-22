## Transcript Editing & Voice Selection

Once the video has been uploaded and successfully transcribed, the workflow moves into the most important and user-facing phase of the product: **editing the script and choosing how the final video will sound**.

This stage is intentionally designed to feel simple, familiar, and empowering — even though there is a lot of technical complexity happening behind the scenes.

At the heart of this design is one guiding principle:

> **Text is the source of truth for the video.**

Users never have to touch audio waveforms, timelines, or video editors. They work entirely with text, and the system handles everything else.

---

### Loading the Transcript

Once transcription is complete, the frontend fetches the transcript using:

```
GET /api/video/transcript/:videoId
```

The backend returns an array of transcript segments. Each segment includes:

* A stable `id`
* The transcribed `text`
* Optional metadata (such as voice configuration)

Although the backend works with segments for accuracy and rendering purposes, the frontend intentionally presents the transcript as **a single, continuous block of text**. This avoids overwhelming users with implementation details and makes editing feel natural.

---

### Text-First Editing Experience

Users edit the transcript just like they would edit a document:

* Typing updates the text instantly
* There is no explicit save step
* The editor feels responsive and lightweight

Behind the scenes:

* The edited text is redistributed across existing transcript segments
* Segment IDs remain stable
* This preserves timing alignment for later audio generation

This design choice prioritizes **usability over technical exposure**. Most users care about words, not timestamps.

---

### Real-Time Collaboration

Transcript editing supports real-time collaboration using WebSockets.

When multiple users are connected to the same video:

* Edits made by one user are broadcast instantly
* Other users see changes appear without refreshing
* Everyone stays in sync automatically

Redis is used as a Pub/Sub layer to fan out updates efficiently, allowing WebSocket servers to scale horizontally.

This enables collaborative workflows similar to shared document editors.

---

### Managing Transcript Segments Internally

Even though users see a single text editor, the system maintains transcript segments internally:

* Each segment maps back to a portion of the original audio
* Segment boundaries are preserved across edits
* This ensures accurate audio regeneration later

When users edit the full text, the system redistributes words across segments while keeping their identities intact. This approach balances **editing simplicity** with **rendering precision**.

---

### Voice Selection

Once the script is finalized, users choose how the video should sound.

The platform integrates **Murf AI** to offer multiple high-quality synthetic voices. Users can select from:

* Male and female voices
* Different accents and tones
* Consistent pacing and pronunciation

Voice selection is applied at the video level, ensuring the final output sounds coherent and professional.

---

### Voice Preview

Before exporting the final video, users can preview the selected AI voice.

This step is important because:

* It avoids unnecessary full video renders
* It helps users confidently choose the right tone
* It reduces wasted AI processing costs

Voice previews make the workflow faster and more forgiving.

---

### Why This Design Works

This approach provides several key benefits:

* **Low learning curve**: Editing text is intuitive for everyone
* **Creative control**: Users can iterate quickly without re-recording
* **Collaboration-friendly**: Teams can work together in real time
* **Technically robust**: Segment-based internals ensure accurate rendering

By combining a simple editing experience with a powerful backend pipeline, the system makes advanced video manipulation accessible to non-technical users.

---

Once the transcript is finalized and a voice is selected, the system is ready to generate speech and render the final video.

The next step in the flow is **Export, Rendering, and Final Video Delivery**.
