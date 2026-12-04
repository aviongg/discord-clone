# Discord Clone — Full-Stack Communication & Productivity Platform

> An unofficial, high-fidelity academic clone of Discord's modern desktop web application extended with collaborative productivity features: **Collaborative Focus Rooms**, **Grounded AI Chat Assistant**, **Instant Message Translation**, **Anonymous Polls & Suggestions**, and **WebRTC Voice Mesh**.

---

## Academic Project Attribution

- **Project:** Discord Clone — Full-Stack Communication & Productivity Platform
- **Release Candidate:** `v1.0.0-rc1`
- **Sole Student Developer:** Sneha Ali
- **Project Owner / Academic Contributor:** Sneha Ali
- **GitHub Repository Owner:** aviongg ([https://github.com/aviongg/discord-clone](https://github.com/aviongg/discord-clone))
- **Development Environment:** Google Antigravity
- **Submission Deadline:** December 10, 2026

### Academic Notice
This project is an unofficial academic software engineering project created for university evaluation. It is not affiliated with, authorized, maintained, or endorsed by Discord Inc. The GitHub account `aviongg` is used strictly for repository hosting and development management. **Sneha Ali** is the sole student developer.

---

## Architectural Highlights

- **Monorepo**: npm workspaces strictly separating `apps/web` (React 19 + Tailwind CSS v4 + Vite + Zustand), `apps/api` (Node 24 LTS + Express 5 + Socket.IO + Prisma 7), and `packages/shared` (TypeScript schemas, Zod validation, shared constants).
- **Database Engine**: PostgreSQL 18 managed on port `5434` with Prisma ORM 7 (`@prisma/client` + `@prisma/adapter-pg` driver adapter).
- **Real-Time Communication**: Socket.IO bi-directional WebSocket broadcasting for instant messaging, live typing indicators, presence, and synchronized multi-user Pomodoro timers.
- **Voice Communication**: WebRTC encrypted peer-to-peer audio mesh with Socket.IO signaling.
- **Verified Productivity Features**:
  1. **Collaborative Focus Rooms**: Server-authoritative Pomodoro timers (25m Focus / 5m Break / 15m Long Break) with synchronized multi-client countdown state.
  2. **Grounded AI Chat Assistant**: Strictly grounded conversation summarization with Zod schema validation, configurable `GEMINI_MODEL`, and deterministic local demonstration synthesis (returns empty arrays when decisions or tasks are absent; never invents unsupported project claims).
  3. **Instant Message Translation**: On-demand message translation supporting Urdu (with RTL Nastaliq rendering), Arabic (RTL), French, Spanish, and English via Google Cloud Translation API v2 (`GOOGLE_TRANSLATION_API_KEY`) or MyMemory REST API fallback, with PostgreSQL caching and automatic cache invalidation on message edits.
  4. **Anonymous Polls & Suggestions**: Cryptographically anonymous voting utilizing HMAC-SHA256 voter hashes to guarantee ballot secrecy with uniqueness enforcement.
  5. **File Attachments & Previews**: Multipart uploads with size/MIME validation and inline image previews.
  6. **Universal Search & Notifications**: Channel and message query indexing with configurable desktop sound preferences.

> **Feature Scope Reconciliation Notice:** Earlier exploratory planning notes mentioned auxiliary Kanban boards, whiteboards, and study notes. These modules are **not implemented** in this release candidate. The project focuses strictly on the verified core communication stack, WebRTC voice channels, and the five primary productivity extensions listed above.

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

### 2. Database Migration & Realistic Seeding
```bash
# Apply schema migrations
npm run db:migrate

# Seed core evaluation accounts (sneha, hamza, fatima)
npm run db:seed

# (Recommended for Evaluation) Seed rich multi-week Pakistani student community data:
# Realistic campus conversations, 13 student profiles, 6 Pakistani DMs, and FYP Group DM
npm run db:seed:rich
```

### 3. Start Development Servers (Alternative to XAMPP)
```bash
# Start backend API (port 4000) and frontend Vite server (port 5173) concurrently
npm run dev
```
- **Web Application**: `http://localhost:5173`
- **Backend API**: `http://localhost:4000`

---

## Running the Discord Clone with XAMPP

The application is deployed in production mode through **XAMPP Apache HTTP Server** on port **8088**.

### Architecture Summary

- **Web Server:** XAMPP Apache 2.4 (`C:\xampp\apache\bin\httpd.exe`)
- **Document Root:** `C:\xampp\htdocs\discord-clone` (Compiled React 19 production build)
- **Dedicated Configuration:** `C:\xampp\apache\conf\extra\httpd-discord-clone.conf` (Safely included into `httpd.conf` with automatic syntax check and rollback; preserves all other XAMPP vhosts and websites)
- **Reverse Proxy:** Apache routes `/api` and `/socket.io` to Node.js on `http://127.0.0.1:4000`
- **WebSocket Upgrade:** Handled by `mod_proxy_wstunnel` for real-time messaging and WebRTC signaling
- **SPA Routing:** Managed by Apache `mod_rewrite` rules and `.htaccess` fallback to `index.html`
- **Database Engine:** PostgreSQL 18 running on dedicated port `5434`

### Required Apache Modules

Ensure the following modules are enabled in `C:\xampp\apache\conf\httpd.conf`:
- `mod_proxy.so`
- `mod_proxy_http.so`
- `mod_proxy_wstunnel.so`
- `mod_rewrite.so`
- `mod_headers.so`

### Safe One-Command XAMPP Automation Scripts

The project includes hardened PowerShell automation scripts in `deploy/xampp/scripts/`:

```powershell
# 1. Full Safe Production Deployment (Build, Copy to htdocs, Install dedicated conf, Targeted reload)
npm run deploy:xampp

# 2. Start All Services Safely (PostgreSQL 18 + Node.js Backend + Targeted XAMPP Apache)
npm run start:xampp

# 3. Verify Deployment Health & Reverse Proxy Status
npm run verify:xampp

# 4. Safely Stop Only Discord Clone Services (Preserves other Apache sites and database)
npm run stop:xampp
```

### Verified Localhost URLs

- **XAMPP Production Web Application:** [http://localhost:8088/](http://localhost:8088/)
- **Backend Health Through Apache:** [http://localhost:8088/api/health](http://localhost:8088/api/health)
- **Database Readiness Through Apache:** [http://localhost:8088/api/ready](http://localhost:8088/api/ready)

### University Evaluation Notice: Hosting Environment

**Hosting Environment: XAMPP Apache**  
The application is served through XAMPP Apache, with Node.js and PostgreSQL as supporting services. For full architectural details, see [docs/architecture/xampp-deployment.md](docs/architecture/xampp-deployment.md).

---

## Seeded Evaluator Demo Accounts (Password: `demo1234`)

| User | Username | Email | Role / Profile |
|---|---|---|---|
| **Sneha Ali** | `sneha` | `sneha@demo.local` | **Sole Student Developer** / Owner of TUF Study Hub & Developer Community |
| **Hamza Ahmed** | `hamza` | `hamza@demo.local` | Pakistani CS Peer / Backend & DBMS Study Collaborator |
| **Fatima Zahra** | `fatima` | `fatima@demo.local` | Pakistani SE Senior / React & QA Partner |
| *Ayesha Khan* | `ayesha` | `ayesha@demo.local` | Pakistani SE Student / Study Organizer |
| *Bilal Hassan* | `bilal` | `bilal@demo.local` | Pakistani CS Undergrad / Gaming & Voice Regular |
| *Hira Malik* | `hira` | `hira@demo.local` | Pakistani Algorithms TA / Study Group Lead |

*Quick login buttons are available on the login page for instantaneous evaluator access.*

---

## Automated Verification & Testing

```bash
# Run TypeScript compilation check across all 3 workspaces
npm run typecheck

# Run production build across all workspaces
npm run build

# Run all 64 unit, integration, and security authorization tests
npm run test:api

# Run live multi-user real-time Playwright E2E verification (XAMPP Apache Server)
node tests/e2e-xampp-multiuser.mjs

# Verify XAMPP deployment health via PowerShell
npm run verify:xampp
```
