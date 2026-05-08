# API & Integration Guide

This document provides a comprehensive reference for integrating with the Voice of Silence backend API.

## Live Documentation

The primary, always-up-to-date API reference is the interactive **Swagger UI**:

🔗 **http://localhost:3000/api-docs**

Use it to browse endpoints, view request/response schemas, and test calls directly from your browser.

The raw OpenAPI 3.0 specification is also available:
- **Live:** `http://localhost:3000/api-docs-json`
- **Static export:** [`openapi.json`](openapi.json)

---

## Base URL

All API endpoints are prefixed with `/api`:

```
http://localhost:3000/api
```

---

## Authentication

The API uses **JWT Bearer tokens**. Include the token in the `Authorization` header for all protected routes.

### Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Ahmed",
  "email": "ahmed@example.com",
  "password": "securepassword123"
}
```

### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "ahmed@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "665a...",
      "name": "Ahmed",
      "email": "ahmed@example.com",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### Using the Token

```http
GET /api/auth/profile
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

---

## Response Envelope

All API responses follow a consistent envelope format:

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully",
  "statusCode": 200,
  "timestamp": "2026-05-08T01:00:00.000Z"
}
```

### Error Response
```json
{
  "success": false,
  "message": "Unauthorized",
  "statusCode": 401,
  "timestamp": "2026-05-08T01:00:00.000Z"
}
```

### Validation Error
```json
{
  "success": false,
  "message": "Bad Request",
  "errors": [
    "email must be an email",
    "password must be longer than or equal to 6 characters"
  ],
  "statusCode": 400,
  "timestamp": "2026-05-08T01:00:00.000Z"
}
```

---

## Endpoint Reference

### Auth (`/api/auth`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/register` | — | Create a new user account |
| `POST` | `/login` | — | Authenticate and receive JWT |
| `GET` | `/profile` | JWT | Get current user's profile |

### Glove (`/api/glove`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/speak` | JWT | Process text → AI correction → TTS → audio |
| `POST` | `/process` | JWT | Save raw gesture data |
| `GET` | `/history` | JWT | Get gesture history for current user |
| `GET` | `/stats` | JWT | Get per-letter usage statistics |

**`POST /api/glove/speak` — Main Endpoint:**
```json
// Request
{
  "text": "مرحبا كف حالك",
  "action": "Text"
}

// Response
{
  "success": true,
  "data": {
    "correctedText": "مرحبا كيف حالك",
    "changed": true,
    "audio": {
      "base64": "SUQzBAAAAAAAI1RTU0UAAAA...",
      "format": "mp3"
    }
  }
}
```

### Chat (`/api/chat`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/conversations` | JWT | List all conversations for current user |
| `GET` | `/messages?userId=<id>` | JWT | Get messages with a specific user |
| `POST` | `/send` | JWT | Send a message (text, voice, or glove) |

**Socket.IO Events (real-time chat):**

| Event | Direction | Payload |
|---|---|---|
| `join` | Client → Server | `userId: string` |
| `sendMessage` | Client → Server | `{ receiverId, message, messageType }` |
| `newMessage` | Server → Client | Full `ChatMessage` object |
| `messageRead` | Server → Client | `{ messageId }` |

### Videos (`/api/videos`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/` | — | List all videos (with pagination) |
| `GET` | `/stream/:id` | — | Stream video file (byte-range supported) |
| `POST` | `/upload` | Admin | Upload a new video (multipart/form-data) |
| `DELETE` | `/:id` | Admin | Delete a video |

### Devices (`/api/devices`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/register` | JWT | Register a new IoT device |
| `POST` | `/heartbeat` | JWT | Send device heartbeat |
| `GET` | `/` | JWT | List registered devices |

### Sessions (`/api/sessions`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/` | JWT | Get usage sessions for current user |

### Users (`/api/users`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/profile/stats` | JWT | Get usage statistics (messages, gestures, practice time) |

### Health (`/api/health`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/` | — | Server health check |

---

## Rate Limiting

The API enforces rate limiting at **100 requests per 15 minutes** per IP address. If exceeded, you'll receive a `429 Too Many Requests` response.

---

## CORS

In development mode, all `localhost` origins are automatically allowed. In production, configure allowed origins via the `CORS_ORIGIN` environment variable (comma-separated list).

---

## Related Documentation

- [Flutter Integration Guide](flutter_integration.md) — Mobile app integration
- [Sharing Guide](../setup/SHARING_GUIDE.md) — Share your local API with teammates
- [Setup Guide](../setup/SETUP.md) — Environment setup instructions
- [OpenAPI Spec](openapi.json) — Machine-readable API specification
