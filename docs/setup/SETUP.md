# Setup & Configuration Guide

Step-by-step instructions for setting up the Voice of Silence development environment.

---

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| **Node.js** | ≥ 18 LTS | [nvm](https://github.com/nvm-sh/nvm) (macOS/Linux) or [nvm-windows](https://github.com/coreybutler/nvm-windows) |
| **npm** | ≥ 9 | Bundled with Node.js 18+ |
| **MongoDB** | ≥ 6 | [Download](https://www.mongodb.com/try/download/community) or use [Atlas](https://www.mongodb.com/atlas) |
| **Git** | any | [Download](https://git-scm.com/downloads) |
| **Make** | any | Pre-installed on macOS/Linux. Windows: install via [Chocolatey](https://chocolatey.org/) (`choco install make`) or use npm scripts directly |

---

## 1. Clone the Repository

```bash
git clone https://github.com/Vioce-Of-Silence/Vioce-Of-Silence-fullstack.git
cd Vioce-Of-Silence-fullstack
```

---

## 2. Configure Environment Variables

Copy the root environment template:

```bash
cp .env.example .env
```

Open `.env` and set at minimum:

```env
# Required — MongoDB connection
MONGODB_URI=mongodb://localhost:27017/voice-of-silence

# Required — JWT signing secret (generate a strong random string)
JWT_SECRET=your-secure-random-string-here

# Required — Frontend API URL
VITE_API_URL=http://localhost:3000/api
```

Generate a secure JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

> **Tip:** The backend reads `.env` from both `apps/backend/.env` and the monorepo root `../../.env`. Using a single root `.env` is recommended for simplicity.

For all available variables, see the [.env.example](../../.env.example) file (fully documented).

---

## 3. Install MongoDB

### Option A: Local Installation

**Windows:**
1. Download from https://www.mongodb.com/try/download/community
2. Install and run as a Windows service, or start manually:
   ```bash
   mongod --dbpath=C:\data\db
   ```

**macOS (Homebrew):**
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

**Linux (Ubuntu/Debian):**
```bash
# Follow the official guide:
# https://www.mongodb.com/docs/manual/tutorial/install-mongodb-on-ubuntu/
sudo systemctl start mongod
```

### Option B: MongoDB Atlas (Cloud — Free Tier)

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a database user and whitelist your IP
3. Copy the connection string and update `.env`:
   ```env
   MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/voice-of-silence
   ```

---

## 4. Install Dependencies

```bash
# Install all workspace dependencies (backend + frontend + shared)
npm install
```

This uses npm workspaces to install dependencies for all packages in a single `node_modules` at the root.

---

## 5. Start the Development Servers

### Using Make (recommended)

```bash
make          # Install deps + start both services
make dev      # Start both services (deps must be installed)
make backend  # Backend only  → http://localhost:3000
make web      # Frontend only → http://localhost:8080
make help     # Show all available targets
```

### Using npm

```bash
npm run dev          # Start both services
npm run dev:backend  # Backend only
npm run dev:web      # Frontend only
```

### Expected Output

**Backend:**
```
[Nest] LOG  🚀 Server running in development on port 3000
[Nest] LOG  📚 Swagger docs: http://localhost:3000/api-docs
```

**Frontend:**
```
VITE v5.x.x  ready in X ms
➜  Local:   http://localhost:8080/
```

---

## 6. Verify the Setup

### Health Check

```bash
curl http://localhost:3000/api/health
```

Expected response:
```json
{ "status": "ok" }
```

### Swagger UI

Open http://localhost:3000/api-docs in your browser. You should see the full interactive API documentation.

### Register a Test User

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'
```

### Open the Frontend

Navigate to http://localhost:8080 — you should see the landing page with the 3D glove model.

---

## Common Issues & Solutions

### MongoDB Connection Error

**Error:** `MongoServerSelectionError: connect ECONNREFUSED`

**Solutions:**
- Ensure MongoDB is running: `mongod` (local) or check Atlas dashboard
- Verify `MONGODB_URI` in your `.env` is correct
- If using Atlas, ensure your IP is whitelisted

### Port Already in Use

**Error:** `EADDRINUSE: address already in use :::3000`

**Solutions:**
- Stop the other process using the port
- Change `PORT` in `.env` to a different value (e.g., `5000`)
- On Windows: `netstat -ano | findstr :3000` then `taskkill /PID <pid> /F`

### Module Not Found

**Error:** `Cannot find module 'xyz'`

**Solution:**
```bash
npm install
```

### NestJS Build Errors

**Error:** TypeScript compilation errors

**Solutions:**
```bash
# Clean and reinstall
make clean
npm install

# Or manually
rm -rf apps/backend/dist
cd apps/backend && npm run build
```

---

## Docker Setup (Alternative)

If you prefer Docker, the entire stack can be started with:

```bash
cp .env.example .env
# Fill in JWT_SECRET at minimum

docker compose up --build -d
```

This starts:
- **MongoDB** on port 27017 (internal)
- **Backend (NestJS)** on port 3000
- **Frontend (Nginx)** on port 8080

Optional DB admin UI:
```bash
docker compose --profile tools up -d
# → Mongo Express at http://localhost:8081
```

Stop everything:
```bash
docker compose down        # Stop containers
docker compose down -v     # Stop + delete volumes (clears DB)
```

---

## Project Status

### ✅ Fully Implemented
- NestJS API with full Swagger documentation
- JWT authentication & role-based authorization
- Gesture recognition & letter prediction (client-side)
- Multi-tier AI sentence correction (Groq → Gemini → fuzzy match)
- Multi-tier TTS (Ghaymah → ElevenLabs → Google Translate)
- Real-time chat with Socket.IO (text, voice, glove messages)
- Educational video library with streaming
- IoT device management (register, heartbeat)
- Usage session tracking & statistics
- Docker Compose production deployment
- Monorepo with npm workspaces

### ⚙️ Requires Configuration
- MongoDB connection (local or Atlas)
- JWT secret (must be set)
- AI/TTS API keys (optional — features degrade gracefully without them)

---

## Next Steps

1. ✅ Clone repository
2. ✅ Configure `.env`
3. ✅ Install MongoDB
4. ✅ Run `npm install`
5. ✅ Start dev servers (`make dev`)
6. ✅ Verify with health check and Swagger UI
7. ⭐ Configure AI API keys for sentence correction
8. ⭐ Configure TTS API keys for Arabic speech synthesis
9. ⭐ Connect the hardware glove (see [hardware/README.md](../../hardware/README.md))
