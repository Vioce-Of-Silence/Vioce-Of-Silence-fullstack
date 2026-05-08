# ==============================================================================
#  Voice of Silence — Monorepo Makefile
#  Usage:
#    make          → install deps + start everything in dev mode
#    make dev      → start backend + frontend (deps must be installed)
#    make install  → install dependencies for all packages
#    make backend  → start backend only
#    make web      → start frontend only
#    make stop     → kill node processes
#    make clean    → remove node_modules from all packages
#    make build    → build both apps for production
# ==============================================================================

ifeq ($(OS),Windows_NT)
  KILL_CMD  = taskkill /F /IM node.exe 2>nul || true
  NPM       = npm
else
  KILL_CMD  = pkill -f "nest start" 2>/dev/null; pkill -f "vite" 2>/dev/null; true
  NPM       = npm
endif

.DEFAULT_GOAL := all
.PHONY: all dev install backend web stop clean build help

all: install dev

# ── Run everything in dev mode ────────────────────────────────────────────────
dev:
	@echo ""
	@echo "╔══════════════════════════════════════════════════════╗"
	@echo "║        Voice of Silence — Starting Services          ║"
	@echo "║  Backend  → http://localhost:3000                    ║"
	@echo "║  Frontend → http://localhost:8080                    ║"
	@echo "║  API Docs → http://localhost:3000/api-docs           ║"
	@echo "╚══════════════════════════════════════════════════════╝"
	@echo ""
ifeq ($(OS),Windows_NT)
	start "Backend"  cmd /k "cd apps\backend  && $(NPM) run start:dev"
	start "Frontend" cmd /k "cd apps\web      && $(NPM) run dev"
else
	$(NPM) run start:dev --prefix apps/backend & \
	$(NPM) run dev --prefix apps/web & \
	wait
endif

# ── Install dependencies ──────────────────────────────────────────────────────
install:
	@echo "📦  Installing all workspace dependencies..."
	$(NPM) install
	@echo "✅  All dependencies installed."

# ── Individual services ───────────────────────────────────────────────────────
backend:
	@echo "🚀  Starting NestJS Backend on http://localhost:3000 ..."
	cd apps/backend && $(NPM) run start:dev

web:
	@echo "🚀  Starting React Frontend on http://localhost:8080 ..."
	cd apps/web && $(NPM) run dev

# ── Build ─────────────────────────────────────────────────────────────────────
build:
	@echo "🏗️  Building all apps for production..."
	cd apps/backend && $(NPM) run build
	cd apps/web     && $(NPM) run build
	@echo "✅  Build complete."

# ── Stop all services ────────────────────────────────────────────────────────
stop:
	@echo "🛑  Stopping all Node.js processes..."
	$(KILL_CMD)
	@echo "✅  Done."

# ── Clean ─────────────────────────────────────────────────────────────────────
clean:
	@echo "🧹  Removing node_modules and build artifacts..."
ifeq ($(OS),Windows_NT)
	if exist apps\backend\node_modules  rd /s /q apps\backend\node_modules
	if exist apps\backend\dist          rd /s /q apps\backend\dist
	if exist apps\web\node_modules      rd /s /q apps\web\node_modules
	if exist apps\web\dist              rd /s /q apps\web\dist
	if exist node_modules               rd /s /q node_modules
else
	rm -rf apps/backend/node_modules apps/backend/dist apps/web/node_modules apps/web/dist node_modules
endif
	@echo "✅  Clean complete."

# ── Help ──────────────────────────────────────────────────────────────────────
help:
	@echo ""
	@echo "Voice of Silence — Available make targets:"
	@echo ""
	@echo "  make            Install deps then start all services (default)"
	@echo "  make dev        Start Backend + Frontend in dev mode"
	@echo "  make install    Install npm deps for all workspaces"
	@echo "  make backend    Start NestJS backend only  (port 3000)"
	@echo "  make web        Start React frontend only  (port 8080)"
	@echo "  make build      Build both apps for production"
	@echo "  make stop       Kill all running Node.js processes"
	@echo "  make clean      Delete all node_modules and dist directories"
	@echo "  make help       Show this help message"
	@echo ""
	@echo "Endpoints (development):"
	@echo "  Backend API  → http://localhost:3000/api"
	@echo "  Swagger Docs → http://localhost:3000/api-docs"
	@echo "  Frontend     → http://localhost:8080"
	@echo ""
