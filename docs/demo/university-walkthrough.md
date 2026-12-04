# University Evaluation Demonstration Walkthrough

**Project:** Discord Clone — Full-Stack Communication & Productivity Platform  
**Sole Student Developer:** **Sneha Ali**  
**GitHub Repository:** https://github.com/aviongg/discord-clone  
**Official Evaluation Date:** December 10, 2026

---

## 1. Non-Destructive Pre-Demo Readiness Check

Before starting the live demonstration (either via local Vite/Express or XAMPP Apache on `http://localhost:8088/`), run:

```powershell
npm run verify:demo
```

This read-only script verifies:
- All 8 Pakistani student demo accounts (`sneha`, `hamza`, `fatima`, `bilal`, `ayesha`, `hira`, `abdullah`, `mahnoor`) exist cleanly.
- **TUF Study Hub**, core channels (`#general`, `#assignments`, `#General Voice`, `#Study Lounge`), and **Exam Focus** Pomodoro room are accessible.
- Populated message history (~577 reconciled database messages across `TUF Study Hub`, `Developer Community`, 7 1-on-1 DMs, and `FYP Squad (TUF)` Group DM) is intact without duplicate or corrupted rows.
- Backend API `/api/health` and `/api/ready` status and external API provider status (`GEMINI_API_KEY` / `GOOGLE_TRANSLATION_API_KEY` vs MyMemory & grounded local-demonstration fallback).

---

## 2. Demo Credentials (Password: `demo1234`)

| Account | Username | Password | Role / Purpose |
|---|---|---|---|
| **Sneha Ali** | `sneha` | `demo1234` | **Sole Student Developer / Owner** (Primary browser) |
| **Hamza Ahmed** | `hamza` | `demo1234` | Pakistani Peer / Multi-user realtime, DM & Focus collaborator |
| **Fatima Zahra** | `fatima` | `demo1234` | Pakistani Peer / Unread DM badge & QA collaborator |
| **Bilal Hassan** | `bilal` | `demo1234` | Pakistani Peer / Active DM conversation (`38` messages) |
| **Hira Malik** | `hira` | `demo1234` | Algorithms TA / Pakistani peer DM (`30` messages) |
| **Abdullah Raza** | `abdullah` | `demo1234` | CS Senior / Pakistani peer DM (`32` messages) & FYP Squad member |
| **Mahnoor Sheikh** | `mahnoor` | `demo1234` | Data Science Peer / Pakistani peer DM (`28` messages) |

---

## 3. Recommended 8-Step Evaluation Sequence

1. **Authentication & Workspace:** Log in as **Sneha Ali** (`sneha`). Highlight the left Server Rail (corners unread badges + floating tooltips), **TUF Study Hub**, categorized Channel Sidebar, and Member List.
2. **Real-Time Messaging (2 Browsers):** Log in as **Hamza Ahmed** (`hamza`) in an Incognito window at `#general`. Send, reply (click reply spine to jump to parent message), edit (`(edited)` indicator), react, delete, and observe sub-second Socket.IO delivery without duplicates.
3. **Pakistani Direct Messages & Group DM:** Click the Home/DM icon -> open **Hamza Ahmed**, **Bilal Hassan**, or **FYP Squad (TUF)**. Demonstrate natural Roman Urdu + English conversation continuity, unread `NEW` divider, and instant DM typing indicators.
4. **Instant Translation (Urdu RTL + Manual Source + Privacy Notice):** Hover any English or Roman Urdu message, select **Urdu (`ur`)**, point out `dir="rtl"` Nastaliq typography, toggle **Show Original / (View Translation)**, override `From:` manual source language, and highlight the external-provider privacy notice.
5. **Focus Room (Synchronized Pomodoro):** Click **Exam Focus** under `FOCUS ROOMS`. Join from both Sneha and Hamza, click Start/Skip/Pause, and show live server-authoritative countdown sync across browsers and page reloads.
6. **Anonymous Poll:** Open `#general`, click **Create Poll** (or vote on the existing seeded poll from Sneha and Hamza). Explain HMAC-SHA256 voter anonymization preventing duplicate voting.
7. **Grounded AI Chat Assistant:** Click **✨ AI Summary** in `#general`. Show structured Key Points, Decisions, Action Items, and Open Questions — explicitly labeled as **Google Gemini** (if `GEMINI_API_KEY` is set) or grounded **Local Demonstration Summary** (never fabricating tasks).
8. **Voice Channel (WebRTC):** Click **General Voice** in both browser windows (or two devices with microphones). Verify honest status progression (`Signaling Ready • Waiting for Peers` -> `Negotiating WebRTC Peer...` -> `Peer Audio Connected`), microphone permission badge, input device selector, mute/deafen controls, live speaking ring, and clean disconnect/refresh cleanup.

---

## 4. Starting & Stopping Environments

- **Development (Vite `5173` + Express `4000`):** `npm run dev`
- **XAMPP Production Hosting (`http://localhost:8088/`):** `npm run start:xampp` / `npm run verify:xampp` / `npm run stop:xampp`
