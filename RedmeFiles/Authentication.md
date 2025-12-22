## Authentication Flow

Authentication is the foundation of the platform. It ensures that users can safely access their data, collaborate on videos, and submit feedback, while keeping the system secure and scalable.

The system uses **JWT-based authentication stored in HTTP-only cookies**, which strikes a balance between security, simplicity, and scalability.

---

### Why This Auth Design?

We intentionally chose this approach for a few reasons:

* **Security-first**: HTTP-only cookies protect tokens from XSS attacks
* **Stateless backend**: No server-side sessions to manage
* **Scales horizontally**: Any API instance can validate a request
* **Frontend-friendly**: Works naturally with Next.js and SSR

---

### Authentication Lifecycle (High Level)

```
User → Signup/Login
   ↓
Backend issues JWT
   ↓
JWT stored in HttpOnly cookie
   ↓
Cookie sent automatically on each request
   ↓
Auth middleware validates user
```

The frontend never manually handles tokens — the browser manages cookies automatically.

---

### Signup (`POST /api/auth/signup`)

**What happens:**

1. User submits name, email, and password
2. Backend validates input
3. Password is hashed securely
4. User record is created in MySQL
5. Success response returned

This endpoint does **not** expose sensitive data and follows standard password security practices.

---

### Login (`POST /api/auth/login`)

**What happens:**

1. User submits email and password
2. Credentials are validated
3. Backend signs a JWT
4. JWT is sent as an **HTTP-only cookie**
5. Client is now authenticated

Because the cookie is HTTP-only, JavaScript cannot read or modify it.

---

### Authenticated Requests

For protected routes:

* The browser automatically sends the auth cookie
* `authMiddleware` verifies the JWT
* The decoded user is attached to the request

If validation fails, the request is rejected with a 401 response.

---

### Get Profile (`GET /api/auth/profile`)

This endpoint is often used to:

* Restore user session on page refresh
* Display user info in the UI

**Flow:**

```
Browser → GET /profile (with cookie)
Backend → validates JWT
Backend → returns user info
```

---

### Logout (`POST /api/auth/logout`)

Logging out is handled by:

* Clearing the authentication cookie
* Invalidating the session on the client

This ensures the token can no longer be used.

---

### Password Recovery

#### Forgot Password (`POST /api/password/forgot-password`)

* User submits email
* Backend generates a secure reset token
* Token is emailed to the user
* Token is time-limited

#### Reset Password (`POST /api/password/reset-password`)

* User submits reset token and new password
* Token is validated
* Password is re-hashed and updated

This flow ensures passwords are never exposed or stored in plain text.

---

### Where Auth Is Used in the System

Authentication gates:

* User profiles
* Feedback submission
* AI summarization endpoints
* (Future) team collaboration & roles

Video upload and processing endpoints are intentionally kept **public**, since uploads rely on presigned URLs rather than direct access.

---

### Security Considerations

* Passwords are hashed (never stored raw)
* JWT secrets are kept server-side
* Cookies are HTTP-only
* Rate limiting can be applied via Redis

---

This authentication layer provides a secure base for all higher-level features.

Next, we’ll walk through **how a video moves through the system**, starting from upload to transcription.
