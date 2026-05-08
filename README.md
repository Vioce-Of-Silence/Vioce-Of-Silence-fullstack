# Voice of Silence 🤟

> **Arabic Sign Language Smart Glove System**
> A full-stack IoT + AI platform that translates Arabic Sign Language gestures into spoken speech in real time.

[![Node.js](https://img.shields.io/badge/Node.js-≥18-339933?logo=nodedotjs&logoColor=fff)](https://nodejs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=fff)](https://nestjs.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=000)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?logo=mongodb&logoColor=fff)](https://mongodb.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Hardware Setup](#hardware-setup)
- [Tech Stack](#tech-stack)
- [Documentation Index](#documentation-index)
- [Known Limitations & Roadmap](#known-limitations--roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

**Voice of Silence** gives people with hearing or speech impairments a voice.
A custom-built smart glove equipped with flex sensors (5 finger sensors + 2 position sensors) reads hand gestures. The client app predicts the corresponding Arabic letter in real time, accumulates a sentence, then sends it to the backend where:

1. **AI Sentence Correction** — multi-tier: Groq (LLaMA 3) → Google Gemini → local fuzzy match
2. **Text-to-Speech Synthesis** — cascading: Ghaymah → ElevenLabs → Google Translate TTS
3. **Audio Playback** — directly in the browser or mobile app

Additional features include an **educational video library**, a **real-time chat** system (text + voice + glove-generated messages via Socket.IO), a **user profile dashboard** with usage statistics, and **IoT device management**.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Browser (React + Vite)                       │
│  ┌──────────────┐  ┌──────────┐  ┌──────────┐  ┌────────────────┐  │
│  │  Speak Page  │  │  Chat    │  │  Videos  │  │  Profile       │  │
│  └──────┬───────┘  └────┬─────┘  └──────────┘  └────────────────┘  │
│         │ Web Serial    │ Socket.IO                                 │
│  ┌──────▼───────────────▼──────────────────────────────────────┐   │
│  │              Zustand State  +  API Layer                     │   │
│  └──────────────────────┬──────────────────────────────────────┘   │
└─────────────────────────┼──────────────────────────────────────────┘
                          │ REST / WebSocket
┌─────────────────────────▼──────────────────────────────────────────┐
│                   Backend (NestJS + TypeScript)                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │  Glove   │  │  Chat    │  │  Videos  │  │ Auth / Users     │   │
│  └────┬─────┘  └────┬─────┘  └──────────┘  └──────────────────┘   │
│       │              │                                              │
│  ┌────▼──────────────▼──────────────────────────────────────────┐  │
│  │  Services: TTS · SentenceService · GroqService               │  │
│  │            ElevenLabs · Devices · Sessions                   │  │
│  └──────────────────────┬───────────────────────────────────────┘  │
└─────────────────────────┼──────────────────────────────────────────┘
                          │ Mongoose ODM
┌─────────────────────────▼──────────────────────────────────────────┐
│                           MongoDB                                   │
│  Users · GestureData · Chats · Videos · Devices · Sessions          │
└─────────────────────────────────────────────────────────────────────┘
```

**Sensor → Letter Mapping:**

| Sensors | Role |
|---|---|
| A0 – A4 (5 flex) | Active finger index → selects letter group |
| A5 (B1) | Position bit 1 (binary: 0 or 1) |
| A6 (B2) | Position bit 2 (ternary: 0, 1, or 2) |

`fingerIndex × 6 + (b1 × 3 + b2)` selects 1 of 36 Arabic characters (including SPACE and UNDO).

---

## Project Structure

```
voice-of-silence/                    ← monorepo root (npm workspaces)
├── apps/
│   ├── backend/                     ← NestJS API (TypeScript)
│   │   ├── src/
│   │   │   ├── ai/                  ← Groq & sentence correction services
│   │   │   ├── auth/                ← JWT authentication (Passport)
│   │   │   ├── chat/                ← Real-time messaging (Socket.IO)
│   │   │   ├── common/              ← Filters, guards, interceptors, pipes
│   │   │   ├── config/              ← App configuration
│   │   │   ├── devices/             ← IoT device registration & heartbeat
│   │   │   ├── glove/               ← Gesture processing & speak endpoint
│   │   │   ├── sessions/            ← Usage session tracking
│   │   │   ├── tts/                 ← TTS orchestrator (Ghaymah, ElevenLabs)
│   │   │   ├── users/               ← User profiles & statistics
│   │   │   ├── videos/              ← Educational video CRUD & streaming
│   │   │   ├── app.module.ts        ← Root NestJS module
│   │   │   └── main.ts              ← Bootstrap & Swagger setup
│   │   ├── test/                    ← E2E tests
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   └── web/                         ← React SPA (Vite + TypeScript)
│       ├── src/
│       │   ├── components/
│       │   │   ├── 3d/              ← Three.js scene (glove model, particles)
│       │   │   ├── glove/           ← Sensor display & calibration guide
│       │   │   └── ui/              ← shadcn/ui component library
│       │   ├── config/
│       │   │   └── glove-config.ts  ← Tunable timing & threshold constants
│       │   ├── hooks/               ← Custom React hooks
│       │   ├── lib/
│       │   │   ├── api.ts           ← Typed fetch wrapper
│       │   │   ├── glove-logic.ts   ← Sensor discretisation & letter mapping
│       │   │   └── elevenlabs-tts.ts← Client-side TTS fallback
│       │   ├── pages/               ← Auth · Index · Speak · Chat · Videos · Profile
│       │   └── stores/              ← Zustand global state
│       ├── Dockerfile
│       ├── nginx.conf
│       └── package.json
│
├── packages/
│   └── shared/                      ← Shared types & constants (@vos/shared)
│       └── src/
│           ├── types/index.ts       ← ApiResponse, ChatMessage, GestureResult…
│           └── constants/index.ts   ← ElevenLabs IDs, Arabic letter groups
│
├── docs/                            ← Project documentation
│   ├── api/                         ← API guide, Flutter integration, OpenAPI spec
│   ├── architecture/                ← UML & system design diagrams (Mermaid)
│   └── setup/                       ← Setup & sharing guides
│
├── hardware/                        ← Arduino firmware sketches
│   ├── arduino_1_5sensors/          ← 5 flex-sensor glove (fingers)
│   └── arduino_2_2sensors/          ← 2 position-sensor module (B1, B2)
│
├── scripts/                         ← Utility scripts (mongo-init, test-services)
├── .env.example                     ← Root env template (all variables)
├── .editorconfig                    ← Code style consistency
├── .gitignore
├── docker-compose.yml               ← Production orchestration
├── Makefile                         ← Dev convenience commands
├── package.json                     ← Workspace root
└── README.md                        ← You are here
```

---

## Prerequisites

| Tool | Minimum Version | Notes |
|---|---|---|
| **Node.js** | 18 LTS | Use [nvm](https://github.com/nvm-sh/nvm) to manage versions |
| **npm** | 9 | Bundled with Node 18+ |
| **MongoDB** | 6 | Local install **or** free [Atlas](https://www.mongodb.com/atlas) cluster |
| **Git** | any | |
| **Arduino IDE** | 2.x | Only needed for firmware flashing |

Optional (for Docker deployment):

| Tool | Minimum Version |
|---|---|
| Docker | 24 |
| Docker Compose | v2 (plugin) |

---

## Quick Start

### 1. Clone & Configure

```bash
git clone https://github.com/Vioce-Of-Silence/Vioce-Of-Silence-fullstack.git
cd Vioce-Of-Silence-fullstack

# Copy the root environment template and fill in your secrets
cp .env.example .env
# → At minimum set: MONGODB_URI, JWT_SECRET
```

### 2a. Run with Make (recommended)

```bash
# Install all dependencies + start both services
make

# Or step by step:
make install   # npm install for all workspaces
make dev       # start backend + frontend in dev mode
make backend   # backend only  → http://localhost:3000
make web       # frontend only → http://localhost:8080
make help      # show all available targets
```

### 2b. Run with npm Workspaces

```bash
# Install all workspace dependencies
npm install

# Start both services
npm run dev

# Or individually:
npm run dev:backend   # → http://localhost:3000
npm run dev:web       # → http://localhost:8080
```

### 2c. Run with Docker Compose

```bash
# Build and start all services (MongoDB + Backend + Frontend)
docker compose up --build -d

# View logs
docker compose logs -f backend

# Stop everything
docker compose down

# Optional: start Mongo Express (DB admin UI)
docker compose --profile tools up -d
```

### Service URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:8080 |
| Backend API | http://localhost:3000/api |
| Swagger UI | http://localhost:3000/api-docs |
| MongoDB Express | http://localhost:8081 *(tools profile)* |

---

## Environment Variables

All variables are documented in [`.env.example`](.env.example). Key variables:

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `development` / `production` / `test` |
| `PORT` | No | `3000` | Backend HTTP port |
| `CORS_ORIGIN` | No | `http://localhost:8080` | Allowed frontend origins (comma-separated) |
| `MONGODB_URI` | **Yes** | — | MongoDB connection string |
| `JWT_SECRET` | **Yes** | — | Secret for signing JWT tokens |
| `JWT_EXPIRE` | No | `7d` | Token lifetime (`7d`, `24h`, `60m`) |
| `GHAYMAH_API_URL` | No | — | Primary Arabic TTS endpoint |
| `GHAYMAH_API_KEY` | No | — | Ghaymah API key |
| `GHAYMAH_VOICE_ID` | No | — | Ghaymah voice profile ID |
| `ELEVENLABS_API_KEY` | No | — | ElevenLabs API key (TTS fallback 1) |
| `ELEVENLABS_VOICE_ID` | No | — | ElevenLabs voice ID |
| `GEMINI_API_KEY` | No | — | Google Gemini (sentence correction fallback) |
| `HUGGINGFACE_API_TOKEN` | No | — | HuggingFace token (primary sentence correction) |
| `HUGGINGFACE_MODEL_ID` | No | — | HuggingFace model for Arabic correction |
| `LOG_LEVEL` | No | `info` | `error` / `warn` / `info` / `debug` / `verbose` |
| `VITE_API_URL` | **Yes** | — | Backend API base URL for the frontend |

Generate a secure `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## API Documentation

Interactive Swagger UI is served at **http://localhost:3000/api-docs** when the backend is running. The OpenAPI 3.0 spec is also available as a static export in [`docs/api/openapi.json`](docs/api/openapi.json).

### Key Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | — | Create account |
| `POST` | `/api/auth/login` | — | Get JWT token |
| `GET` | `/api/auth/profile` | JWT | Get current user profile |
| `POST` | `/api/glove/speak` | JWT | Sentence → AI correction → TTS → audio |
| `POST` | `/api/glove/process` | JWT | Save gesture data |
| `GET` | `/api/glove/history` | JWT | Gesture history |
| `GET` | `/api/glove/stats` | JWT | Per-letter statistics |
| `GET` | `/api/chat/conversations` | JWT | List conversations |
| `GET` | `/api/chat/messages?userId=` | JWT | Messages with a user |
| `POST` | `/api/chat/send` | JWT | Send text/voice/glove message |
| `GET` | `/api/videos` | — | List educational videos |
| `GET` | `/api/videos/stream/:id` | — | Stream a video file |
| `POST` | `/api/videos/upload` | Admin | Upload a new video |
| `POST` | `/api/devices/register` | JWT | Register IoT device |
| `POST` | `/api/devices/heartbeat` | JWT | Device heartbeat |
| `GET` | `/api/sessions` | JWT | Get usage sessions |
| `GET` | `/api/users/profile/stats` | JWT | Usage statistics |
| `GET` | `/api/health` | — | Server health check |

> For detailed request/response schemas, see [docs/api/API_GUIDE.md](docs/api/API_GUIDE.md) or the live Swagger UI.

---

## Hardware Setup

### Glove Wiring

The system uses two Arduino boards communicating via USB Serial:

| Board | Arduino Pin | Sensor | Role |
|---|---|---|---|
| **Board 1** (5 sensors) | A0 | Flex 1 (Thumb) | Finger group selector |
| | A1 | Flex 2 (Index) | Finger group selector |
| | A2 | Flex 3 (Middle) | Finger group selector |
| | A3 | Flex 4 (Ring) | Finger group selector |
| | A4 | Flex 5 (Pinky) | Finger group selector |
| **Board 2** (2 sensors) | A0 | Flex 6 (B1) | Position bit 1 (binary) |
| | A1 | Flex 7 (B2) | Position bit 2 (ternary) |

Both boards use **EMA (Exponential Moving Average)** smoothing with `α = 0.15` to eliminate electrical jitter while maintaining responsiveness.

### Connecting via the Web UI

1. Open **http://localhost:8080/speak**
2. Click **Connect Glove** — your browser will show a serial port picker
3. Select the Arduino COM port
4. Wait for the "Success! Glove is sending data" toast
5. Click **Start Collecting** and begin signing

> **Note:** Web Serial API is only available in Chromium-based browsers (Chrome, Edge, Opera). Firefox and Safari are not supported.

For detailed hardware documentation, see [hardware/README.md](hardware/README.md).

---

## Tech Stack

### Backend (`apps/backend`)
- **Runtime:** Node.js 18+ with TypeScript 5
- **Framework:** NestJS 11
- **Database:** MongoDB 7 + Mongoose 9
- **Auth:** JWT (Passport) + bcryptjs
- **Real-time:** Socket.IO 4 (via `@nestjs/platform-socket.io`)
- **TTS:** Ghaymah API → ElevenLabs → Google Translate (fallback chain)
- **AI/NLP:** Groq (LLaMA 3) → Google Gemini → local fuzzy match
- **Validation:** class-validator + class-transformer
- **Security:** Helmet, CORS, rate limiting (`@nestjs/throttler`)
- **Docs:** Swagger / OpenAPI 3.0 (`@nestjs/swagger`)
- **Logging:** Winston

### Frontend (`apps/web`)
- **Framework:** React 18 + TypeScript
- **Build:** Vite 5 + SWC
- **Styling:** Tailwind CSS 3 + shadcn/ui (Radix primitives)
- **3D:** Three.js + @react-three/fiber + @react-three/drei
- **Animation:** Framer Motion + GSAP
- **State:** Zustand (persisted)
- **Data Fetching:** TanStack Query v5
- **Routing:** React Router v6
- **Forms:** React Hook Form + Zod validation

### Shared (`packages/shared`)
- **Package:** `@vos/shared`
- **Contains:** TypeScript interfaces, API response types, Arabic letter group constants

### Infrastructure
- **Container:** Docker + Docker Compose (multi-service)
- **Reverse Proxy:** Nginx (serves production SPA)
- **Build System:** npm workspaces + Makefile
- **Code Style:** EditorConfig + ESLint + Prettier

---

## Documentation Index

| Document | Description |
|---|---|
| [API Guide](docs/api/API_GUIDE.md) | Endpoint reference, auth flow, response format |
| [Flutter Integration](docs/api/flutter_integration.md) | Mobile app integration guide |
| [OpenAPI Spec](docs/api/openapi.json) | Machine-readable API specification |
| [Setup Guide](docs/setup/SETUP.md) | Detailed environment setup instructions |
| [Sharing Guide](docs/setup/SHARING_GUIDE.md) | How to share your local API (ngrok, LAN, deploy) |
| [Architecture Overview](docs/architecture/README.md) | Index of all architecture diagrams |
| [System Architecture](docs/architecture/System_Architecture.md) | High-level system diagram |
| [AI Architecture](docs/architecture/AI_Architecture.md) | Multi-tier AI pipeline documentation |
| [Letter Prediction](docs/architecture/Letter_Prediction.md) | Sensor-to-letter mapping algorithm |
| [Sentence Processing](docs/architecture/Sentence_Processing.md) | Grammar correction pipeline |
| [Text-to-Speech](docs/architecture/Text_To_Speech.md) | TTS fallback chain |
| [Sequence Diagram](docs/architecture/Sequence_Diagram.md) | Gesture-to-speech communication flow |
| [Activity Diagram](docs/architecture/Activity_Diagram.md) | Recognition workflow states |
| [Class Diagram](docs/architecture/Class_Diagram.md) | Data models & state management |
| [Data Flow Diagram](docs/architecture/Data_Flow_Diagram.md) | Data movement through the system |
| [Use Case Diagram](docs/architecture/Use_Case_Diagram.md) | Functional requirements & actors |
| [Hardware Guide](hardware/README.md) | Arduino wiring, firmware, calibration |
| [Contributing](CONTRIBUTING.md) | Contribution guidelines & conventions |

---

## Known Limitations & Roadmap

### Current Limitations
- **Web Serial only** — Chrome/Edge required for glove connection; no mobile browser support
- **No refresh-token flow** — JWT expiry forces re-login; a refresh-token endpoint is planned
- **Video streaming** — basic byte-range support; no HLS/DASH adaptive streaming
- **Single-language UI** — interface is English-only; Arabic UI localization planned

### Roadmap
- [ ] Mobile app (Flutter) — see [docs/api/flutter_integration.md](docs/api/flutter_integration.md)
- [ ] Offline mode (service worker + cached model)
- [ ] ML-based letter prediction model (replace rule-based discretisation)
- [ ] Admin dashboard for video management and user analytics
- [ ] Multi-dialect support (Egyptian Arabic, Gulf Arabic)
- [ ] Haptic feedback via glove actuators
- [ ] Refresh-token authentication flow

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on project setup, code style, and pull request process.

---

## License

MIT © Voice of Silence Team