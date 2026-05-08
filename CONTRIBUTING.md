# Contributing to Voice of Silence

Thank you for your interest in contributing! This guide covers the project setup, conventions, and workflow.

---

## Project Setup

1. **Fork & clone** the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy environment config:
   ```bash
   cp .env.example .env
   ```
4. Start development servers:
   ```bash
   make dev
   ```

For detailed setup instructions, see [docs/setup/SETUP.md](docs/setup/SETUP.md).

---

## Monorepo Structure

This project uses **npm workspaces**. All packages share a single `node_modules` at the root.

| Workspace | Package Name | Description |
|---|---|---|
| `apps/backend` | `@vos/backend` | NestJS API server |
| `apps/web` | `@vos/web` | React frontend (Vite) |
| `packages/shared` | `@vos/shared` | Shared TypeScript types & constants |

### Adding Dependencies

```bash
# Add to a specific workspace
npm install <package> --workspace=apps/backend
npm install <package> --workspace=apps/web

# Add to the root (dev tools, scripts)
npm install -D <package> --workspace=.
```

---

## Code Style

### General
- **TypeScript** for all source code (strict mode)
- **EditorConfig** enforces consistent formatting (see `.editorconfig`)
- **ESLint** + **Prettier** for linting and formatting

### Backend (NestJS)
- One module per feature domain (e.g., `auth/`, `chat/`, `glove/`)
- Each module contains: `*.module.ts`, `*.controller.ts`, `*.service.ts`
- DTOs in `dto/` subdirectories with class-validator decorators
- Mongoose schemas in `schemas/` subdirectories
- Use `@nestjs/swagger` decorators for API documentation

### Frontend (React)
- Functional components with hooks
- Zustand for global state (one store per concern)
- shadcn/ui for UI primitives
- TanStack Query for server state
- File naming: PascalCase for components, camelCase for utilities

---

## Branch Naming

```
feature/<short-description>    ← new features
fix/<short-description>        ← bug fixes
docs/<short-description>       ← documentation changes
refactor/<short-description>   ← code restructuring
```

Examples:
- `feature/offline-mode`
- `fix/tts-fallback-timeout`
- `docs/update-api-guide`

---

## Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

Types: feat, fix, docs, style, refactor, test, chore
Scopes: backend, web, shared, hardware, docs, root
```

Examples:
- `feat(backend): add device heartbeat endpoint`
- `fix(web): fix glove calibration reset`
- `docs: update API guide with new endpoints`
- `chore(root): update dependencies`

---

## Pull Request Process

1. Create a feature branch from `main`
2. Make your changes with clear, focused commits
3. Ensure the code builds: `npm run build`
4. Run linting: `npm run lint`
5. Open a PR with a description of what changed and why
6. Request review from a maintainer

---

## Running Tests

```bash
# Backend unit tests
npm run test --workspace=apps/backend

# Backend e2e tests
npm run test:e2e --workspace=apps/backend

# Lint all workspaces
npm run lint
```

---

## Documentation

When making changes that affect the public API or user-facing behavior:
- Update the relevant docs in `docs/`
- Add Swagger decorators to new/modified endpoints
- Update the root `README.md` if the project structure changes

---

## Need Help?

- Check the [Setup Guide](docs/setup/SETUP.md) for environment issues
- Browse the [API Guide](docs/api/API_GUIDE.md) for endpoint reference
- Review the [Architecture Docs](docs/architecture/README.md) for system design
