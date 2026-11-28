# Discord Clone — System Architecture Overview

## Academic Project Context
- **Project:** Discord Clone — Full-Stack Communication & Productivity Platform
- **Sole Student Developer:** Sneha Ali
- **GitHub Repository Owner:** aviongg (`https://github.com/aviongg/discord-clone`)
- **Deadline:** December 10, 2026

This software engineering project implements a high-fidelity desktop web clone of Discord extended with four collaborative productivity features:
1. **Collaborative Focus Rooms** (Server-authoritative synchronized Pomodoro sessions)
2. **AI Chat Assistant** (Context-aware conversation summarization into structured action items, decisions, and open questions)
3. **Instant Message Translation** (On-demand message translation with database caching)
4. **Anonymous Polls & Suggestions** (Cryptographically anonymous voting with uniqueness protection)

---

## 1. Monorepo Structure
The repository uses **npm workspaces** to strictly decouple presentation, backend services, and shared contracts:

```text
discord-clone/
├── apps/
│   ├── web/          # React 19, Vite, Tailwind CSS v4, Zustand, Socket.IO Client
│   └── api/          # Node 24 LTS, Express, Socket.IO, Prisma 7, PostgreSQL
├── packages/
│   └── shared/       # TypeScript types, Zod schemas, socket events, constants
├── docs/             # Architecture, API contracts, testing, demo scripts
└── compose.yaml      # Docker Compose configuration for PostgreSQL 17
```

---

## 2. Frontend Architecture
- **Framework**: React 19 with Vite for ultra-fast HMR and optimized production bundles.
- **Styling**: Tailwind CSS v4 with custom Discord design tokens (`--bg-primary: #313338`, `--bg-secondary: #2b2d31`, `--bg-tertiary: #1e1f22`, `--brand-primary: #5865f2`).
- **State Management**: Zustand stores:
  - `authStore`: Current user session, authentication status, profile updates.
  - `uiStore`: Selected server, selected channel, active focus room, modal management, preferred translation language.
  - `chatStore`: Real-time message stream, typing indicators, translation cache, and Socket.IO listeners.
- **Client Proportions**:
  - Server Navigation Rail: `72px`
  - Channel / Direct Messages Sidebar: `240px`
  - Main Conversation View: Flexible width (`flex-1`)
  - Member List Sidebar: `240px` (Collapsible)
  - Channel Header: `48px`
  - User Control Panel: `53px`

---

## 3. Backend & Database Architecture
- **Runtime**: Node.js 24 LTS with Express and TypeScript.
- **Database**: PostgreSQL 17 with Prisma ORM 7 (`@prisma/client` + `@prisma/adapter-pg`).
- **Persistence Source of Truth**: All state (users, sessions, servers, channels, messages, focus room deadlines, polls, votes, translations) is persisted in PostgreSQL.
- **Authentication**: HTTP-only secure cookie sessions with database session records, preventing credential theft through XSS.
- **Validation**: Strict server-side Zod schemas for all endpoints before processing.

---

## 4. Real-Time Architecture (Socket.IO)
- Socket connections are authenticated using session cookies on handshake.
- Channels, servers, focus rooms, and DM threads use isolated socket rooms (`channel:<id>`, `server:<id>`, `focus:<id>`, `dm:<id>`).
- Authoritative database operations occur before broadcasting events to room members.
