# Discord Clone + Collaborative Productivity Features

> An unofficial, high-fidelity academic clone of Discord's modern desktop web application extended with collaborative productivity features: **Collaborative Focus Rooms**, **AI Chat Assistant**, **Instant Message Translation**, and **Anonymous Polls & Suggestions**.

---

## Academic Notice
This project is an unofficial academic software engineering project created for university evaluation. It is not affiliated with, authorized, maintained, or endorsed by Discord Inc.

---

## Architectural Highlights
- **Monorepo**: npm workspaces separating `apps/web` (React 19 + Tailwind v4 + Vite), `apps/api` (Node 24 LTS + Express + Socket.IO + Prisma 7), and `packages/shared` (TypeScript schemas & contracts).
- **Database**: PostgreSQL 17 managed via Docker Compose (`port 5434`) and Prisma ORM 7.
- **Real-Time Communication**: Socket.IO for live messaging, typing indicators, presence, and synchronized Focus Room countdown timers.
- **Productivity Extensions**:
  1. **Collaborative Focus Rooms**: Server-authoritative Pomodoro timers (25m Focus / 5m Break / 15m Long Break) with synchronized multi-client state.
  2. **AI Chat Assistant**: Modular AI summary adapter for summarizing recent channel conversations into Action Items, Decisions, and Open Questions.
  3. **Instant Message Translation**: On-demand message translation with server-side caching.
  4. **Anonymous Polls & Suggestions**: Cryptographically anonymous voting with uniqueness protection.
