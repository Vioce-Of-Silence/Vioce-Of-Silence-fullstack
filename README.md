# Voice of Silence 🤟

> **Arabic Sign Language Smart Glove System**  
> A full-stack IoT + AI platform that translates Arabic Sign Language gestures into spoken speech in real time.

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
- [Known Limitations & Roadmap](#known-limitations--roadmap)

---

## Overview

**Voice of Silence** gives people with hearing or speech impairments a voice.  
A custom-built smart glove equipped with 7 flex sensors (5 fingers + 2 position sensors) reads hand gestures. The frontend predicts the Arabic letter in real time, accumulates a sentence, then sends it to the backend where:

1. **AI Sentence Correction** (3-tier: Hugging Face → Gemini → local Trie)
2. **Text-to-Speech synthesis** (Ghaymah → ElevenLabs → Google Translate fallback)
3. **Audio playback** directly in the browser

Additional features include an **educational video library**, a **real-time chat** system (text + voice, powered by Socket.io), and a **user profile dashboard** with usage statistics.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Browser (React)                        │
│  ┌──────────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐  │
│  │  Speak Page  │  │  Chat    │  │ Videos   │  │Profile │  │
│  └──────┬───────┘  └────┬─────┘  └──────────┘  └────────┘  │
│         │ Web Serial API│ Socket.io                          │
│  ┌──────▼───────────────▼──────────────────────────────┐    │
│  │              Zustand State + API Layer               │    │
│  └──────────────────────┬───────────────────────────────┘   │
└─────────────────────────┼───────────────────────────────────┘
                          │ REST / WebSocket
┌─────────────────────────▼───────────────────────────────────┐
│                   Backend (Node.js / Express)                │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐  │
│  │  /glove  │  │  /chat   │  │ /videos  │  │/auth/users │  │
│  └────┬─────┘  └────┬─────┘  └──────────┘  └────────────┘  │
│       │             │                                        │
│  ┌────▼─────────────▼──────────────────────────────────┐    │
│  │  Services: TTS · SentenceService · GeminiService    │    │
│  │            HuggingFace · ArabicTextService (Trie)   │    │
│  └──────────────────────┬───────────────────────────────┘   │
└─────────────────────────┼───────────────────────────────────┘
                          │ Mongoose ODM
┌─────────────────────────▼───────────────────────────────────┐
│                        MongoDB                              │
│  Users · GestureData · Chats · Videos · Devices · Sessions  │
└─────────────────────────────────────────────────────────────┘
```

**Sensor → Letter mapping:**

| Sensors | Role |
|---|---|
| A1 – A5 (5 flex) | Active finger index → selects letter group |
| A6 (B1) | Position bit 1 (binary: 0 or 1) |
| A7 (B2) | Position bit 2 (ternary: 0, 1, or 2) |

`fingerIndex × 6 + (b1 × 3 + b2)` selects 1 of 36 Arabic characters (including SPACE and UNDO).

---

## Project Structure

```
voice-of-silence/                  ← monorepo root
├── Backend/                       ← Node.js / Express / TypeScript
│   ├── controllers/               ← Route handlers
│   ├── data/
│   │   └── arabic_dictionary.txt  ← Trie spell-checker corpus
│   ├── middleware/                ← auth, file upload
│   ├── models/                    ← Mongoose schemas
│   ├── routes/                    ← Express routers
│   ├── scripts/                   ← Utility & seed scripts
│   ├── services/                  ← Business logic (TTS, AI, Trie…)
│   ├── utils/                     ← Logger, Swagger, response helpers
│   ├── .env.example               ← ← copy to .env and fill in values
│   ├── Dockerfile
│   ├── nodemon.json
│   ├── package.json
│   ├── server.ts                  ← Entry point
│   └── tsconfig.json
│
├── FrontEnd/                      ← React 18 / Vite / TypeScript
│   ├── src/
│   │   ├── components/
│   │   │   ├── 3d/                ← Three.js scene components
│   │   │   ├── glove/             ← Sensor display & guide
│   │   │   └── ui/                ← shadcn/ui + custom components
│   │   ├── config/
│   │   │   └── glove-config.ts    ← Tunable timing & threshold constants
│   │   ├── hooks/                 ← Custom React hooks
│   │   ├── lib/
│   │   │   ├── api.ts             ← Typed fetch wrapper
│   │   │   ├── glove-logic.ts     ← Sensor discretisation & letter mapping
│   │   │   └── utils.ts
│   │   ├── pages/                 ← Auth · Index · Speak · Chat · Videos · Profile
│   │   └── stores/                ← Zustand global state
│   ├── .env.example               ← ← copy to .env and fill in values
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   └── vite.config.ts
│
├── docs/                          ← Architecture & design docs
│   ├── API_GUIDE.md
│   ├── flutter_integration.md
│   └── swagger.json
│
├── Book/                          ← UML & system design diagrams
├── .env.example                   ← Root env template (all variables)
├── .gitignore
├── docker-compose.yml             ← Production orchestration
├── Makefile                       ← Dev convenience commands
├── start.bat                      ← Windows one-click launcher
└── README.md                      ← You are here
```

---

## Prerequisites

| Tool | Minimum version | Notes |
|---|---|---|
| Node.js | 18 LTS | Use [nvm](https://github.com/nvm-sh/nvm) to manage versions |
| npm | 9 | Comes bundled with Node 18 |
| MongoDB | 6 | Local install **or** free [Atlas](https://www.mongodb.com/atlas) cluster |
| Git | any | |
| Arduino IDE | 2.x | Only needed for firmware flashing |

Optional (for Docker deployment):

| Tool | Minimum version |
|---|---|
| Docker | 24 |
| Docker Compose | v2 (plugin) |

---

## Quick Start

### 1. Clone & setup environment

```bash
git clone https://github.com/your-org/voice-of-silence.git
cd voice-of-silence

# Backend
cp Backend/.env.example Backend/.env
# → open Backend/.env and fill in at minimum:
#     MONGODB_URI, JWT_SECRET

# Frontend
cp FrontEnd/.env.example FrontEnd/.env
# → VITE_API_URL=http://localhost:3000/api  (default is fine for local dev)
```

### 2a. Run with Make (recommended)

```bash
# Install all dependencies + start both services
make

# Or step by step:
make install   # npm install for Backend & FrontEnd
make dev       # start both in dev mode (separate terminals)
make backend   # backend only  → http://localhost:3000
make frontend  # frontend only → http://localhost:8080
```

### 2b. Run on Windows (no Make)

Double-click **`start.bat`** — it installs dependencies if needed and opens each service in its own terminal window.

### 2c. Run with Docker Compose

```bash
# Copy the root .env.example and fill in secrets
cp .env.example .env

# Build and start all services (MongoDB + Backend + Frontend)
docker compose up --build -d

# View logs
docker compose logs -f backend

# Stop everything
docker compose down
```

Services will be available at:

| Service | URL |
|---|---|
| Frontend | http://localhost:8080 |
| Backend API | http://localhost:3000/api |
| Swagger UI | http://localhost:3000/api-docs |
| MongoDB Express (optional) | http://localhost:8081 |

To start Mongo Express:
```bash
docker compose --profile tools up -d
```

---

## Environment Variables

### Backend (`Backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | No | `development` (default) or `production` |
| `PORT` | No | HTTP port (default: `3000`) |
| `CORS_ORIGIN` | Yes | Comma-separated list of allowed frontend origins |
| `MONGODB_URI` | **Yes** | MongoDB connection string |
| `JWT_SECRET` | **Yes** | Long random string for signing JWT tokens |
| `JWT_EXPIRE` | No | Token lifetime (default: `7d`) |
| `GHAYMAH_API_URL` | No | Primary Arabic TTS endpoint |
| `GHAYMAH_API_KEY` | No | Ghaymah API key |
| `ELEVENLABS_API_KEY` | No | ElevenLabs API key (TTS fallback 1) |
| `GEMINI_API_KEY` | No | Google Gemini API key (sentence correction fallback) |
| `HUGGINGFACE_API_TOKEN` | No | HF token (primary sentence correction) |
| `LOG_LEVEL` | No | `info` (default), `debug`, `error` … |

Generate a secure `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Frontend (`FrontEnd/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | **Yes** | Backend API base URL (no trailing slash) |

---

## API Documentation

Interactive Swagger UI is served at **http://localhost:3000/api-docs** when the backend is running.

Key endpoints:

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/login` | No | Get JWT token |
| GET | `/api/auth/profile` | JWT | Get current user |
| POST | `/api/glove/speak` | JWT | Gesture text → Arabic TTS |
| POST | `/api/glove/process` | JWT | Save gesture data |
| GET | `/api/glove/history` | JWT | Gesture history |
| GET | `/api/glove/stats` | JWT | Per-letter statistics |
| GET | `/api/chat/conversations` | JWT | List conversations |
| GET | `/api/chat/messages?userId=` | JWT | Messages with a user |
| POST | `/api/chat/send` | JWT | Send text or voice message |
| GET | `/api/videos` | No | List educational videos |
| GET | `/api/videos/stream/:id` | No | Stream a video file |
| POST | `/api/videos/upload` | Admin | Upload a new video |
| GET | `/api/users/profile/stats` | JWT | Usage statistics |
| GET | `/api/health` | No | Server health check |

---

## Hardware Setup

### Glove Wiring

| Arduino Pin | Sensor | Role |
|---|---|---|
| A0 | Flex 1 (Thumb) | Finger group selector |
| A1 | Flex 2 (Index) | Finger group selector |
| A2 | Flex 3 (Middle) | Finger group selector |
| A3 | Flex 4 (Ring) | Finger group selector |
| A4 | Flex 5 (Pinky) | Finger group selector |
| A5 | Flex 6 (B1) | Position bit 1 (binary) |
| A6 | Flex 7 (B2) | Position bit 2 (ternary) |

### Arduino Sketch

The sketch should print comma-separated ADC values at **9600 baud**:

```cpp
void loop() {
  Serial.print(analogRead(A0)); Serial.print(",");
  Serial.print(analogRead(A1)); Serial.print(",");
  Serial.print(analogRead(A2)); Serial.print(",");
  Serial.print(analogRead(A3)); Serial.print(",");
  Serial.print(analogRead(A4)); Serial.print(",");
  Serial.print(analogRead(A5)); Serial.print(",");
  Serial.println(analogRead(A6));  // println adds \n — required by parser
  delay(50);  // ~20 Hz sampling rate
}
```

Connect via **USB** and use the **Speak** page to calibrate, then start collecting.

### Connecting via the Web UI

1. Open **http://localhost:8080/speak**
2. Click **Connect Glove** — your browser will show a serial port picker
3. Select the Arduino COM port
4. Wait for the "Success! Glove is sending data" toast
5. Click **Start Collecting** and begin signing

> **Note:** Web Serial API is only available in Chromium-based browsers (Chrome, Edge, Opera). Firefox and Safari are not supported.

---

## Tech Stack

### Backend
- **Runtime:** Node.js 20 + TypeScript
- **Framework:** Express 4
- **Database:** MongoDB 7 + Mongoose 8
- **Auth:** JWT (jsonwebtoken) + bcryptjs
- **Real-time:** Socket.io 4
- **TTS:** Ghaymah API → ElevenLabs → Google Translate (fallback chain)
- **AI/NLP:** Hugging Face Inference API → Google Gemini → local Trie
- **Docs:** Swagger / OpenAPI 3.0

### Frontend
- **Framework:** React 18 + TypeScript
- **Build:** Vite 5 + SWC
- **Styling:** Tailwind CSS 3 + shadcn/ui
- **3D:** Three.js + @react-three/fiber + @react-three/drei
- **Animation:** Framer Motion + GSAP
- **State:** Zustand (persisted)
- **Data fetching:** TanStack Query v5
- **Routing:** React Router v6

### Infrastructure
- **Container:** Docker + Docker Compose
- **Web server:** Nginx (serves the production SPA)
- **CI-ready:** Makefile + npm workspaces

---

## Known Limitations & Roadmap

### Current Limitations
- **Web Serial only** — Chrome/Edge required; no mobile browser support
- **Backend prediction unused** — `arabicPredictionService.ts` exists but all letter prediction runs client-side in `glove-logic.ts`
- **No refresh-token flow** — JWT expiry forces re-login; a refresh-token endpoint is planned
- **Video streaming** — basic byte-range support; no HLS/DASH adaptive streaming

### Roadmap
- [ ] Mobile app (Flutter) — see `docs/flutter_integration.md`
- [ ] Offline mode (service worker + cached model)
- [ ] ML-based letter prediction model (replace rule-based discretisation)
- [ ] Admin dashboard for video management and user analytics
- [ ] Multi-language support (Egyptian Arabic, Gulf Arabic dialects)
- [ ] Haptic feedback via glove actuators

---

## License

MIT © Voice of Silence Team