# Discord Clone — XAMPP Apache Production Deployment

This directory contains the production configuration and automation scripts for deploying the Discord Clone platform via **XAMPP Apache HTTP Server**.

---

## 1. Architecture Overview

```
                      Browser Client
                            |
                     (Port 8088 HTTP)
                            v
              +----------------------------+
              |     XAMPP Apache 2.4       |
              | DocumentRoot:              |
              | C:\xampp\htdocs\discord... |
              +----------------------------+
                 |            |          |
      Static Files / SPA      |          |
      (HTML, JS, CSS, Assets) |          |
                              |          |
                   /api/*     |          | /socket.io/*
               (ProxyPass)    |          | (WSTunnel / Upgrade)
                              v          v
              +----------------------------+
              |    Node.js Express Backend |
              |      (Port 4000 Loopback)  |
              +----------------------------+
                            |
                     (Database Port 5434)
                            v
              +----------------------------+
              |       PostgreSQL 18        |
              |   Database: discord_clone  |
              +----------------------------+
```

### Key Technical Characteristics

1. **Apache Serves Production Bundle**: The React 19 single-page application is compiled with Vite into pure static assets (`dist/`) and copied to `C:\xampp\htdocs\discord-clone`.
2. **Reverse Proxying**: Apache reverse-proxies `/api` requests to `http://127.0.0.1:4000/api` and `/socket.io` requests to `http://127.0.0.1:4000/socket.io`.
3. **WebSocket Support**: `mod_proxy_wstunnel` automatically handles `Upgrade: websocket` requests for Socket.IO real-time channels and WebRTC signaling.
4. **Client-Side SPA Routing**: Deep routes (e.g. `/channels/@me`, `/login`, `/register`) fallback seamlessly to `/index.html` via `mod_rewrite` without generating Apache 404 errors.
5. **Database Preservation**: The system connects to the existing PostgreSQL 18 database running on port 5434.

---

## 2. Directory Structure

```
deploy/
  xampp/
    README.md                      # This documentation
    apache/
      discord-clone-vhost.conf     # Version-controlled VirtualHost configuration
    scripts/
      deploy.ps1                   # Build & deploy frontend + configure Apache
      start.ps1                    # Start DB, Backend, and Apache services
      stop.ps1                     # Safely stop web services
      verify.ps1                   # Full health & reverse proxy test script
```

---

## 3. Automation Scripts & npm Commands

The project defines one-command npm scripts in `package.json`:

| Command | Script Executed | Description |
| :--- | :--- | :--- |
| `npm run deploy:xampp` | `deploy\xampp\scripts\deploy.ps1` | Builds React app, copies to `htdocs`, updates vhost, tests config, and starts Apache. |
| `npm run start:xampp` | `deploy\xampp\scripts\start.ps1` | Starts PostgreSQL, Node.js API, and Apache httpd, then verifies health. |
| `npm run stop:xampp` | `deploy\xampp\scripts\stop.ps1` | Safely terminates Apache and Express processes. |
| `npm run verify:xampp` | `deploy\xampp\scripts\verify.ps1` | Smoke-tests frontend, API proxy, database, Socket.IO, and SPA fallback. |

---

## 4. Academic Notice & Attribution

- **Project:** Discord Clone — Full-Stack Communication & Productivity Platform
- **Sole Student Developer:** **Sneha Ali**
- **Hosting Identity:** `aviongg` (GitHub repository hosting)
- **Evaluation Deadline:** December 10, 2026
