# @vos/backend — Voice of Silence API

NestJS backend powering the Voice of Silence Arabic Sign Language translation system.

## Module Architecture

```
src/
├── ai/               ← AI sentence correction (Groq LLaMA 3, Gemini fallback)
│   ├── groq.service.ts
│   └── sentence.service.ts
├── auth/             ← JWT authentication (Passport strategy)
├── chat/             ← Real-time messaging (Socket.IO gateway)
├── common/           ← Shared infrastructure
│   ├── filters/      ← Global HTTP exception filter
│   ├── guards/       ← JWT auth guard
│   ├── interceptors/ ← Request logging interceptor
│   └── pipes/        ← Custom validation pipes
├── config/           ← Configuration module
├── devices/          ← IoT device registration & heartbeat
├── glove/            ← Core gesture processing & speak endpoint
│   ├── dto/          ← Request validation DTOs
│   └── schemas/      ← Mongoose schemas (GestureData)
├── sessions/         ← Usage session tracking & analytics
├── tts/              ← Text-to-Speech orchestrator
│   ├── tts.service.ts        ← Ghaymah + Google TTS fallback
│   └── elevenlabs.service.ts ← ElevenLabs integration
├── users/            ← User profiles & statistics
├── videos/           ← Educational video CRUD & streaming
├── app.module.ts     ← Root module (wires everything together)
├── main.ts           ← Bootstrap, Swagger, CORS, security
└── health.controller.ts ← Health check endpoint
```

## Quick Start

```bash
# From monorepo root
npm install
npm run dev:backend

# Or standalone
cd apps/backend
npm install
npm run start:dev
```

The server starts at `http://localhost:3000` with Swagger docs at `http://localhost:3000/api-docs`.

## Available Scripts

| Script | Description |
|---|---|
| `npm run start:dev` | Start in watch mode (hot reload) |
| `npm run start:debug` | Start in debug mode with inspector |
| `npm run start:prod` | Run production build (`dist/main.js`) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run lint` | Run ESLint with auto-fix |
| `npm run format` | Run Prettier on all source files |
| `npm run test` | Run unit tests (Jest) |
| `npm run test:e2e` | Run end-to-end tests |
| `npm run test:cov` | Generate test coverage report |
| `npm run openapi:export` | Export OpenAPI spec to JSON |

## Environment Variables

The backend reads variables from `.env` in its own directory or from the monorepo root `../../.env`. See the root [`.env.example`](../../.env.example) for all variables.

**Required:**
- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — Secret for signing JWT tokens

**Optional (AI & TTS):**
- `GHAYMAH_API_URL`, `GHAYMAH_API_KEY`, `GHAYMAH_VOICE_ID` — Primary Arabic TTS
- `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` — TTS fallback
- `GEMINI_API_KEY` — Sentence correction fallback
- `HUGGINGFACE_API_TOKEN`, `HUGGINGFACE_MODEL_ID` — Primary sentence correction

## API Overview

All routes are prefixed with `/api`. Authentication uses Bearer JWT tokens.

| Tag | Base Path | Description |
|---|---|---|
| Auth | `/api/auth` | Register, login, profile |
| Users | `/api/users` | Profile management, usage statistics |
| Glove | `/api/glove` | Gesture processing, speak (TTS), history, stats |
| Chat | `/api/chat` | Conversations, messages, send (text/voice/glove) |
| Videos | `/api/videos` | CRUD, streaming, upload (admin) |
| Devices | `/api/devices` | IoT device register, heartbeat, list |
| Sessions | `/api/sessions` | Usage session tracking |
| Health | `/api/health` | Server health check |

For complete request/response schemas, visit the Swagger UI or see [`docs/api/openapi.json`](../../docs/api/openapi.json).

## Key Design Decisions

- **Global prefix** `api` — all routes are under `/api/*`
- **Global validation pipe** — whitelist mode strips unknown properties, auto-transforms types
- **Global exception filter** — consistent JSON error responses with timestamps
- **Request logging** — every request is logged with method, path, status, and duration
- **Rate limiting** — 100 requests per 15 minutes per IP (`@nestjs/throttler`)
- **Security** — Helmet headers, CORS whitelist, compression
- **WebSocket adapter** — Socket.IO for real-time chat via `@nestjs/platform-socket.io`

## Database Schemas

| Collection | Module | Description |
|---|---|---|
| `users` | UsersModule | User identity, hashed password, role, activity timestamps |
| `gesturedata` | GloveModule | Sensor readings, predicted letters, confidence scores |
| `chats` | ChatModule | Messages (text, voice, glove), read status |
| `videos` | VideosModule | Educational content metadata, view counts |
| `devices` | DevicesModule | Registered IoT devices, firmware version, last seen |
| `sessions` | SessionsModule | Usage sessions with start/end timestamps |

## Docker

```bash
# Build standalone
docker build -t vos-backend .

# Or use the monorepo docker-compose
docker compose up backend
```

The Dockerfile uses a multi-stage build: compile TypeScript in a `node:20-alpine` builder, then copy the `dist/` output to a lean production image.
