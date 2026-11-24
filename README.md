# Discord Clone — Full-Stack Communication & Productivity Platform

> An unofficial, high-fidelity academic clone of Discord's modern desktop web application extended with collaborative productivity features: **Collaborative Focus Rooms**, **AI Chat Assistant**, **Instant Message Translation**, and **Anonymous Polls & Suggestions**.

---

## Academic Project Attribution

- **Project:** Discord Clone — Full-Stack Communication & Productivity Platform
- **Sole Student Developer:** Sneha Ali
- **Project Owner / Academic Contributor:** Sneha Ali
- **GitHub Repository Owner:** aviongg ([https://github.com/aviongg/discord-clone](https://github.com/aviongg/discord-clone))
- **Development Environment:** Google Antigravity
- **Submission Deadline:** December 10, 2026

### Academic Notice
This project is an unofficial academic software engineering project created for university evaluation. It is not affiliated with, authorized, maintained, or endorsed by Discord Inc. The GitHub account `aviongg` is used strictly for repository hosting and development management. Sneha Ali is the sole student developer.

---

## Architectural Highlights

- **Monorepo**: npm workspaces strictly separating `apps/web` (React 19 + Tailwind CSS v4 + Vite + Zustand), `apps/api` (Node 24 LTS + Express 5 + Socket.IO + Prisma 7), and `packages/shared` (TypeScript schemas, Zod validation, shared constants).
- **Database**: PostgreSQL 17 managed on port `5434` with Prisma ORM 7 (`@prisma/client` + `@prisma/adapter-pg` driver adapter).
- **Real-Time Communication**: Socket.IO bi-directional WebSocket broadcasting for instant messaging, live typing indicators, presence, and synchronized multi-user Pomodoro timers.
- **Productivity Extensions**:
  1. **Collaborative Focus Rooms**: Server-authoritative Pomodoro timers (25m Focus / 5m Break / 15m Long Break) with synchronized multi-client countdown state.
  2. **AI Chat Assistant**: Context-aware conversation summarization into structured action items, decisions, and open questions (Google Gemini 1.5 Flash cloud API with labeled local synthesis fallback).
  3. **Instant Message Translation**: On-demand message translation supporting Urdu, Arabic, French, Spanish, and English with database caching (`MessageTranslationCache`).
  4. **Anonymous Polls & Suggestions**: Cryptographically anonymous voting utilizing HMAC-SHA256 voter hashes to guarantee complete ballot secrecy with uniqueness enforcement.

---

## Quick Start & Evaluation Guide

### 1. Installation
```bash
# Clone the official repository
git clone https://github.com/aviongg/discord-clone.git
cd discord-clone

# Install all workspace dependencies
npm install
```

### 2. Database Migration & Idempotent Seeding
```bash
# Apply schema and seed demonstration accounts
npm run db:migrate
npm run db:seed
```

### 3. Start Development Servers
```bash
# Start backend API (port 4000) and frontend Vite server (port 5173) concurrently
npm run dev
```
- **Web Application**: `http://localhost:5173`
- **Backend API**: `http://localhost:4000`

---

## Seeded Evaluator Demo Accounts (Password: `demo1234`)

| User | Username | Email | Role / Profile |
|---|---|---|---|
| **Sneha Ali** | `sneha` | `sneha@demo.local` | **Sole Student Developer** / Owner of NUST Study Hub & Developer Community |
| **Jordan Lee** | `jordan` | `jordan@demo.local` | Fictional Peer / Study collaborator |
| **Alex Chen** | `alex` | `alex@demo.local` | Fictional Peer / QA reviewer |

*Quick login buttons are available on the login page for instantaneous evaluator access.*

---

## Automated Verification & Testing

```bash
# Run TypeScript compilation check across all 3 workspaces
npm run typecheck

# Run production build across all workspaces
npm run build

# Run all 33 unit, integration, and security authorization tests
npm run test:api

# Run live multi-user real-time Playwright E2E verification
node tests/e2e-multiuser.mjs

# Capture verified multi-viewport visual QA screenshots
node tests/capture-screenshots.mjs
```

---

## Branch Architecture

- **`main`**: Stable, production-ready baseline.
- **`Dev/sneha`**: Active development branch maintained by Sneha Ali and Antigravity.
- **`backup/Dev-suleman-retired`**: Preserved historical backend development baseline.
