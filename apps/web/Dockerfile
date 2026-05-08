# =============================================================================
# Voice of Silence — Frontend Dockerfile
# Multi-stage build: Vite compiles the React app, then Nginx serves the static
# bundle. Final image is ~25 MB vs ~800 MB for a node-based dev image.
#
# Stages:
#   deps        → install npm dependencies (cached layer)
#   builder     → run `vite build` to produce /app/dist
#   production  → copy dist into a hardened Nginx image
# =============================================================================

# ── Stage 1: install dependencies ─────────────────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app

# Copy manifests first for optimal layer caching
COPY package.json package-lock.json ./

RUN npm ci --frozen-lockfile

# ── Stage 2: build the React / Vite application ───────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Bring in installed node_modules from the deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# VITE_API_URL is baked into the static bundle at build time.
# Pass it as a Docker build argument so CI/CD can override it:
#   docker build --build-arg VITE_API_URL=https://api.example.com/api .
ARG VITE_API_URL=http://localhost:3000/api
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# ── Stage 3: production — serve with Nginx ────────────────────────────────────
FROM nginx:1.27-alpine AS production

# Remove the default Nginx welcome page
RUN rm -rf /usr/share/nginx/html/*

# Copy compiled static assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy a custom Nginx config that:
#   • Serves index.html for all routes (required for SPA / client-side routing)
#   • Adds sensible cache-control headers
#   • Enables gzip compression
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Nginx listens on port 80 by default
EXPOSE 80

# Health-check so docker compose knows when the container is ready
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://localhost:80 || exit 1

CMD ["nginx", "-g", "daemon off;"]
