# Discord Clone — XAMPP Apache Deployment Architecture

**Academic Project:** Discord Clone — Full-Stack Communication & Productivity Platform  
**Sole Student Developer:** **Sneha Ali**  
**Official Public Repository:** [https://github.com/aviongg/discord-clone](https://github.com/aviongg/discord-clone)  
**Evaluation Deadline:** December 10, 2026  
**Hosting Environment:** XAMPP Apache HTTP Server 2.4 (Port `8088`)  
**Release Candidate:** `v1.0.0-rc1`  

---

## 1. Executive Summary

This architecture satisfies the university requirement to host the application through **XAMPP Apache** while maintaining the modern, high-concurrency, real-time reactive technology stack: React 19, Express, Socket.IO, WebRTC, and PostgreSQL 18.

Rather than rewriting a complex real-time application in PHP or degrading database integrity to MySQL/MariaDB, XAMPP Apache acts as the **primary edge web server and reverse proxy**.

---

## 2. System Architecture

```
                          End-User Browser
                                 |
                          (Port 8088 HTTP)
                                 v
            +-----------------------------------------+
            |            XAMPP Apache 2.4             |
            |   ServerRoot: C:\xampp\apache           |
            |   DocumentRoot:                         |
            |   C:\xampp\htdocs\discord-clone         |
            |   Dedicated Conf:                       |
            |   conf/extra/httpd-discord-clone.conf   |
            +-----------------------------------------+
               |                  |                 |
        Static Assets             |                 |
        (HTML/JS/CSS/SVGs)        |                 |
                                  |                 |
                         /api/*   |                 | /socket.io/*
                     (mod_proxy_http)               | (mod_proxy_wstunnel)
                                  v                 v
            +-----------------------------------------+
            |         Node.js Express Backend         |
            |       Port 4000 (Loopback Only)         |
            |   - Real-time signaling gateway         |
            |   - Multer attachment storage           |
            |   - Session & authentication engine     |
            +-----------------------------------------+
                                  |
                           (Port 5434 TCP)
                                  v
            +-----------------------------------------+
            |              PostgreSQL 18              |
            |         Database: discord_clone         |
            +-----------------------------------------+
```

---

## 3. Core Architectural Decisions

### 3.1 Why Apache Serves the React Application
In a production deployment, developers do not expose development servers (such as Vite) directly to clients. The React frontend is compiled into optimized, minified production assets (`index.html`, JavaScript chunks, CSS, and media) placed into `C:\xampp\htdocs\discord-clone`. XAMPP Apache serves these static assets with high efficiency, native file caching, and standard HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`).

### 3.2 Why Node.js Remains Responsible for Backend Processing
Modern team communication platforms like Discord rely heavily on event-driven asynchronous architectures:
- Persistent bi-directional WebSocket connections.
- WebRTC voice signaling (offer/answer/ICE candidate relays).
- Server-authoritative Pomodoro countdown loops for Collaborative Focus Rooms.
- Real-time typing indicators and live notification broadcasts.

These real-time capabilities require an event loop runtime (Node.js). Traditional PHP execution models spawn ephemeral processes per request, making persistent stateful signaling impractical without external daemons. Apache acts as the stable frontend and reverse-proxy, delegating stateful real-time events to Node.js.

### 3.3 How Apache Proxies API and WebSocket Upgrades
Apache's `mod_proxy`, `mod_proxy_http`, and `mod_proxy_wstunnel` modules are configured to seamlessly route backend traffic:
```apache
# WebSocket Upgrade for real-time Socket.IO communication
RewriteEngine On
RewriteCond %{HTTP:Upgrade} =websocket [NC]
RewriteCond %{HTTP:Connection} upgrade [NC]
RewriteRule ^/socket.io/(.*) ws://127.0.0.1:4000/socket.io/$1 [P,L]

# HTTP Fallback for Socket.IO polling transport
ProxyPass /socket.io http://127.0.0.1:4000/socket.io
ProxyPassReverse /socket.io http://127.0.0.1:4000/socket.io

# REST API Routing
ProxyPass /api http://127.0.0.1:4000/api
ProxyPassReverse /api http://127.0.0.1:4000/api
```

### 3.4 Client-Side SPA Routing Fallback
Because the frontend utilizes React Router with client-side history navigation, refreshing or directly bookmarking deep links (such as `/channels/@me` or `/channels/:serverId/:channelId`) would normally result in an Apache 404 (Not Found) error. To resolve this without intercepting API calls, the Apache configuration and `.htaccess` file implement a fallback rewrite rule:
```apache
<Directory "C:/xampp/htdocs/discord-clone">
    Options -Indexes +FollowSymLinks
    AllowOverride All
    Require all granted

    RewriteEngine On
    RewriteBase /

    # Exclude API and Socket.IO endpoints
    RewriteRule ^api/ - [L]
    RewriteRule ^socket\.io/ - [L]

    # Serve static assets directly if they exist
    RewriteCond %{REQUEST_FILENAME} -f [OR]
    RewriteCond %{REQUEST_FILENAME} -d
    RewriteRule ^ - [L]

    # Fallback to SPA root
    RewriteRule ^ index.html [L]
</Directory>
```

### 3.5 Safe Configuration & Process Isolation
To prevent corrupting unrelated websites or services hosted on the evaluator's XAMPP installation:
1. **Dedicated Configuration File:** The VirtualHost is placed in `C:\xampp\apache\conf\extra\httpd-discord-clone.conf`, leaving the shared `httpd-vhosts.conf` intact.
2. **Safe Include with Rollback:** `deploy.ps1` creates a backup `httpd.conf.bak` before appending the include directive and runs `httpd.exe -t` syntax validation. If validation fails, it automatically rolls back the change.
3. **Targeted Process Management:** `stop.ps1` and `deploy.ps1` identify the specific PID listening on port `8088` and verify it belongs to Apache before stopping it. Unrelated Apache instances on ports 80, 443, or 8080 are untouched.

---

## 4. Feature Scope Reconciliation

| Feature | Architecture Status | Verification Detail |
|---|---|---|
| **Text Messaging & Channels** | **Implemented** | Socket.IO real-time delivery, typing, presence, reactions, replies |
| **Direct Messaging & Friends** | **Implemented** | 1-on-1 private conversations with full authorization isolation |
| **WebRTC Voice Channels** | **Implemented** | Encrypted peer-to-peer audio mesh with Socket.IO signaling |
| **Collaborative Focus Rooms** | **Implemented** | Server-authoritative Pomodoro timers (25m / 5m / 15m) |
| **Anonymous Polls & Suggestions**| **Implemented** | HMAC-SHA256 voter hashing guaranteeing secret ballot integrity |
| **Grounded AI Chat Assistant** | **Implemented** | Google Gemini cloud API + strictly grounded local synthesis fallback |
| **Instant Message Translation**| **Implemented** | Database-cached multi-language translation (Urdu, Arabic, French, Spanish, English) |
| **File Attachments & Previews** | **Implemented** | Multipart uploads with size/MIME validation and preview rendering |
| **Universal Message Search** | **Implemented** | Indexed PostgreSQL search with popover search UI |
| *Kanban Task Board* | *Not Implemented* | Reconciled: corrected from earlier exploratory planning drafts |
| *Collaborative Whiteboard* | *Not Implemented* | Reconciled: corrected from earlier exploratory planning drafts |
| *Markdown Study Notes* | *Not Implemented* | Reconciled: corrected from earlier exploratory planning drafts |

---

## 5. Automated Verification Gates

1. `npm run typecheck` — 0 TypeScript errors across monorepo
2. `npm run build` — Successful production bundling in ~3.5s
3. `npm run test:api` — 57 passing automated unit, integration, and security tests
4. `npm run verify:xampp` — 6 automated Apache reverse proxy health verifications
5. `node tests/e2e-xampp-multiuser.mjs` — Live Playwright multi-user E2E tests through Apache on port 8088
