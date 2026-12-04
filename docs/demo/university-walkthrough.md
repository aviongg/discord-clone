# University Evaluation Demonstration Walkthrough

**Project:** Discord Clone — Full-Stack Communication & Productivity Platform  
**Sole Student Developer:** **Sneha Ali**  
**Official Evaluation URL (XAMPP Apache):** [http://localhost:8088/](http://localhost:8088/)  
**Release Candidate:** `v1.0.0-rc1`  

---

## 1. Quick Startup & Pre-Demo Preparation

### One-Command Full Stack Startup
Open PowerShell in the project root (`C:\Users\PC\Projects\discord-clone`) and run:
```powershell
npm run start:xampp
```
*This powers on PostgreSQL 18 (port 5434), Node.js Express (port 4000), and XAMPP Apache (port 8088).*

### Health & Readiness Verification
```powershell
npm run verify:xampp
```

### (Optional) Refresh Rich Community Demonstration Data
To ensure servers have 750+ multi-week realistic student conversations, active study threads, and DMs:
```powershell
npm run db:seed:rich
```
*(Idempotent: Preserves database integrity and creates zero duplicate rows).*

---

## 2. Seeded Evaluation Demonstration Accounts (Password: `demo1234`)

| Account | Username | Password | Role / Purpose |
|---|---|---|---|
| **Sneha Ali** | `sneha` | `demo1234` | **Sole Student Developer / Admin** (Primary evaluator account) |
| **Hamza Ahmed** | `hamza` | `demo1234` | Pakistani Peer / Backend & Multi-user chat collaborator |
| **Fatima Zahra** | `fatima` | `demo1234` | Pakistani Peer / Voice & QA collaborator |
| **Hira Malik** | `hira` | `demo1234` | Pakistani Community Member / Algorithms TA |
| **Ayesha Khan**| `ayesha`| `demo1234` | Pakistani Community Member / Study Organizer |

*Quick login buttons are available directly on the login page for instantaneous evaluator access.*

---

## 3. 15-Step Evaluator Live Demonstration Script

### Step 1: Open XAMPP-Hosted Application
- Open your browser and navigate to: [http://localhost:8088/](http://localhost:8088/)
- Point out that the application is served directly via **Apache HTTP Server 2.4** through DocumentRoot `C:\xampp\htdocs\discord-clone`.

### Step 2: Log In as Sneha
- On the login screen, click the quick button **"Sneha Ali"** (or enter `sneha` / `demo1234`).
- Highlight that authentication utilizes secure, HTTP-only session cookies (`discord_token`) reverse-proxied transparently through Apache.

### Step 3: Navigate Servers and Channels
- On the 72px left server rail, click between **"TUF Study Hub"** and **"Developer Community"**.
- In **"TUF Study Hub"**, explore text channels: `#announcements`, `#general`, `#resources`, `#assignments`, `#exam-preparation`, and `#group-projects`.
- Point out the active, multi-week message history and natural student dialogues.

### Step 4 & 5: Multi-User Real-Time Messaging
- Open an Incognito / private browser window at [http://localhost:8088/](http://localhost:8088/).
- Log in as **"Hamza Ahmed"** and navigate to `#general`.
- In Browser 1 (Sneha), type in the composer: *"Testing real-time Socket.IO synchronization through Apache reverse proxy!"* and press **Enter**.
- In Browser 2 (Hamza), observe the message appear **instantly without page refresh** via proxied WebSockets (`ws://localhost:8088/socket.io`).
- Refresh both browser windows to verify that messages persist in **PostgreSQL 18** and reload cleanly without 404 errors (SPA rewrite fallback).

### Step 6: WebRTC Real Voice Channel
- In the channel sidebar, click **"General Voice"** or **"Study Lounge"** under `VOICE CHANNELS`.
- Observe the active connection badge: **"Voice Connected"** with ping indicators.
- Show the interactive voice controls in the bottom panel: **Mute Microphone**, **Deafen Audio**, and **Disconnect**.

### Step 7: Upload and Preview an Attachment
- In `#general`, click the paperclip (`+`) icon in the message composer.
- Select an image or document (e.g. sample screenshot or diagram).
- Add an optional caption: *"Sharing project architecture diagram"* and click Send.
- Observe the image render inline with a responsive preview card.

### Step 8 & 9: Collaborative Focus Room (Pomodoro)
- In the channel sidebar under `FOCUS ROOMS`, click **"Exam Focus"**.
- View the 25-minute Pomodoro timer countdown.
- Click **"Join Room"** in both Browser 1 and Browser 2; observe participant avatars update in real time.
- Click **"Start 25m Focus"** (or **"Resume"**) and watch both browser windows tick down in sub-second synchronization.
- Click **"Skip"** to transition to the **"SHORT BREAK"** (5:00) phase.

### Step 10: Anonymous Polls & Suggestions
- In `#general`, locate an active poll or click **"Create Poll"**.
- Submit a vote from Sneha and another from Hamza.
- Point out that vote percentages and counts update immediately, while voter identities remain cryptographically anonymous via HMAC-SHA256 hashes.

### Step 11: Grounded AI Chat Assistant
- In the `#general` header, click the **"✨ AI Summary"** button.
- Click **"Generate Summary"**.
- Review the structured summary output: Overview, Key Discussion Points, Decisions, Action Items, and Open Questions.
- Point out that decisions and action items are strictly grounded in genuine conversation text (empty arrays `[]` when absent; no fabricated project tasks).

### Step 12: Instant Message Translation
- Hover over any message in the chat feed (including Roman Urdu or English sentences).
- Click the **Translate** icon (`🌐`) or select a language (`ur`, `en`, `ar`, `fr`, `es`) from its dropdown.
- Observe the genuine translation with proper RTL (`dir="rtl"`) layout and Urdu Nastaliq typography, powered by Google Cloud Translation API v2 (when `GOOGLE_TRANSLATION_API_KEY` is configured in `apps/api/.env`) or the MyMemory REST Translation API.
- Switch back to original text with **Show Original**, reopen with **(View Translation)**, or switch languages seamlessly.

### Step 13: Notifications & Preferences
- In the bottom user panel, click the notification bell or gear icon.
- Toggle desktop sound effects, unread message badges, and sound pack selections.

### Step 14: Universal Search
- Click the search bar at the top or press `Ctrl + K`.
- Type `"postgres"` or `"prisma"` and observe instant message search filtering across channels.
- Click a search result to navigate directly to that message context.

### Step 15: Academic Attribution & Credits
- Click the gear icon (`⚙️`) in the bottom left, then select **"About & Credits"** (or click the attribution notice in the footer).
- Point out the explicit academic attribution crediting **Sneha Ali** as the sole student developer.
- Review the project details: Repository `aviongg/discord-clone`, submission deadline **December 10, 2026**.

---

## 4. Stopping Services
When evaluation is complete, safely stop the services:
```powershell
npm run stop:xampp
```
*(This gracefully terminates the Apache process on port 8088 and the Express API on port 4000 while preserving database data and unrelated Apache sites).*
