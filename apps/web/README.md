# @vos/web — Voice of Silence Frontend

React single-page application for the Voice of Silence Arabic Sign Language translation system. Built with Vite, TypeScript, Tailwind CSS, and shadcn/ui.

## Pages

| Page | Route | Description |
|---|---|---|
| **Index** | `/` | Landing page with 3D glove model, particle effects, and scroll-driven animations |
| **Auth** | `/auth` | Login and registration forms |
| **Speak** | `/speak` | Core glove interface — connect hardware, calibrate, collect gestures, TTS playback |
| **Chat** | `/chat` | Real-time messaging with text, voice, and glove-generated messages |
| **Videos** | `/videos` | Educational sign language video library with upload support |
| **Profile** | `/profile` | User dashboard with usage statistics (messages sent, gestures, practice time) |

## Quick Start

```bash
# From monorepo root
npm install
npm run dev:web

# Or standalone
cd apps/web
npm install
npm run dev
```

The dev server starts at `http://localhost:8080` (configured in `vite.config.ts`).

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start Vite dev server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run build:dev` | Development build (unminified) |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |

## Environment Variables

Create a `.env` file (or rely on the monorepo root `.env`):

```env
VITE_API_URL=http://localhost:3000/api
```

> Variables must be prefixed with `VITE_` to be exposed to the browser bundle.

## Architecture

### State Management (Zustand)

| Store | File | Responsibility |
|---|---|---|
| `useAuthStore` | `stores/useAuthStore.ts` | JWT token, user profile, login/logout |
| `useGloveStore` | `stores/useGloveStore.ts` | Serial port connection, sensor data, calibration, collecting state |
| `useScrollStore` | `stores/useScrollStore.ts` | Scroll position for 3D scene animations |
| `useTheme` | `stores/useTheme.ts` | Dark/light theme toggle |

### Key Libraries

| Library | Purpose |
|---|---|
| `@react-three/fiber` + `drei` | 3D glove model rendering and scene management |
| `framer-motion` + `gsap` | Page transitions and scroll-driven animations |
| `@tanstack/react-query` | Server state management and API data caching |
| `react-hook-form` + `zod` | Form validation (auth, video upload, chat) |
| `sonner` | Toast notifications |
| `recharts` | Profile page usage charts |
| `lucide-react` | Icon library |

### Glove Connection Flow

The Speak page uses the **Web Serial API** to communicate with the Arduino hardware:

```
Browser ─── Web Serial API ──→ USB ──→ Arduino
   │
   ├─ Parse CSV sensor values (comma-separated integers)
   ├─ Apply EMA smoothing & calibration (min/max normalization)
   ├─ Discretize to binary finger states + ternary position states
   ├─ Map to Arabic letter via LETTER_GROUPS matrix
   ├─ Accumulate letters into a sentence buffer
   └─ On timeout/manual trigger → POST /api/glove/speak
       └─ Backend returns corrected text + TTS audio → playback
```

> **Browser Requirement:** Web Serial API is only available in Chromium-based browsers (Chrome, Edge, Opera). Firefox and Safari are not supported.

### Component Organization

```
components/
├── 3d/                     ← Three.js scene components
│   ├── Scene3D.tsx         ← Main canvas wrapper
│   ├── GloveModel.tsx      ← GLTF glove model loader
│   ├── ParticleField.tsx   ← Background particle system
│   ├── CameraController.tsx← Scroll-driven camera movement
│   └── PostProcessing.tsx  ← Bloom, vignette effects
├── glove/
│   ├── SensorDisplay.tsx   ← Real-time sensor value visualization
│   └── GloveGuide.tsx      ← Visual calibration guide
├── ui/                     ← shadcn/ui + custom components
│   ├── Navigation.tsx      ← App navigation bar
│   ├── Footer.tsx          ← App footer
│   ├── SceneOverlay.tsx    ← HUD overlay on 3D scene
│   └── ...                 ← 40+ shadcn/ui primitives
├── LoadingScreen.tsx       ← App loading splash screen
├── ScrollContainer.tsx     ← Scroll-driven animation container
├── VideoPlayerModal.tsx    ← Video playback modal
└── VideoUploadModal.tsx    ← Admin video upload form
```

## Docker

```bash
# Build standalone
docker build -t vos-frontend \
  --build-arg VITE_API_URL=http://your-api-url:3000/api .

# Or use the monorepo docker-compose
docker compose up frontend
```

The Dockerfile uses a multi-stage build: compile with Vite in a Node.js builder, then serve the static `dist/` output via Nginx. The `nginx.conf` handles SPA routing (fallback to `index.html`).
