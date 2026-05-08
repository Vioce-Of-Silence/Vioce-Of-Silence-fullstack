# =============================================================================
# Voice of Silence — NestJS Backend Dockerfile
# Multi-stage build for minimal production image
# =============================================================================

# ── Build stage ──────────────────────────────────────────────────────────────
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ── Production stage ─────────────────────────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

# Install only production dependencies
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy built output
COPY --from=build /app/dist ./dist
COPY --from=build /app/data ./data

# Create directories for uploads and logs
RUN mkdir -p uploads/videos public/audio logs

# Non-root user for security
RUN addgroup -g 1001 -S nodejs && adduser -S nestjs -u 1001
USER nestjs

EXPOSE 3000

CMD ["node", "dist/main.js"]
