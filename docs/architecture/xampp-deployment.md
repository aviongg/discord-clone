# Discord Clone — XAMPP Apache Deployment Architecture

**Academic Project:** Discord Clone — Full-Stack Communication & Productivity Platform  
**Sole Student Developer:** **Sneha Ali**  
**Official Public Repository:** [https://github.com/aviongg/discord-clone](https://github.com/aviongg/discord-clone)  
**Evaluation Deadline:** December 10, 2026  
**Hosting Environment:** XAMPP Apache HTTP Server 2.4 (Port `8088`)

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

    # Serve real physical files/directories directly
    RewriteCond %{REQUEST_FILENAME} -f [OR]
    RewriteCond %{REQUEST_FILENAME} -d
    RewriteRule ^ - [L]

    # Route all other paths to index.html
    RewriteRule ^ index.html [L]
</Directory>
```

### 3.5 Why PostgreSQL Remains the Primary Database
The application utilizes PostgreSQL 18 on dedicated port `5434`:
- Complete relational schema: Users, Sessions, Servers, ServerMembers, Channels, ChannelReadStates, Messages, MessageReactions, Attachments, Polls, PollVotes, FocusRooms, FocusParticipants, Suggestions, Friendships, FriendRequests.
- Strict foreign-key cascade deletes and ACID transactional guarantees.
- Zero data loss: Preserves all existing seeded accounts (`sneha`, `jordan`, `alex`), server hierarchies, and messages without destructive schema modifications.

### 3.6 Storage of Attachments
Uploaded files and media are staged via Multer and stored safely in `apps/api/uploads/` on the local filesystem outside the Apache document root. Attachments are never exposed via unauthenticated directory browsing; they are streamed through `GET /api/attachments/:id/download`, which validates server and direct-conversation membership before transmitting files.

---

## 4. Local Hosting vs. Internet Production Hosting

| Factor | Local XAMPP Hosting (Current) | Internet Production Deployment |
| :--- | :--- | :--- |
| **Origin URL** | `http://localhost:8088` | `https://discord.example.edu` |
| **SSL / TLS** | Plain HTTP allowed for `localhost` | Mandatory HTTPS via Let's Encrypt / mod_ssl |
| **Microphone Context** | Browser treats `localhost` as a Secure Context | Requires HTTPS for `navigator.mediaDevices` |
| **WebRTC Topology** | Direct P2P via Google Public STUN | Requires Coturn / TURN server for symmetric NATs |
| **Cookie Security** | SameSite=Lax, Secure=false (local HTTP) | SameSite=Lax, Secure=true, HttpOnly=true |

---

## 5. University Evaluation Notice

**Hosting Environment: XAMPP Apache**

- **Apache Version:** Apache 2.4.71 (Win64)
- **Local Port:** `8088`
- **Document Root:** `C:\xampp\htdocs\discord-clone`
- **Reverse Proxy Target:** Node.js Express at `http://127.0.0.1:4000`
- **Database Engine:** PostgreSQL 18 at `localhost:5434`
- **Sole Student Developer:** **Sneha Ali**
- **Hosting Identity:** `aviongg` (GitHub repository hosting)
