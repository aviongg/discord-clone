# University Evaluation Demonstration Walkthrough

This guide provides a repeatable 5-minute live demonstration for university evaluators and reviewers.

---

## Quick Setup
1. Ensure PostgreSQL is running (`port 5434`):
   ```bash
   npm run db:up   # Or local PostgreSQL instance
   ```
2. Apply database migrations & seed demo data:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
3. Start frontend and backend concurrently:
   ```bash
   npm run dev
   ```
   - **Frontend**: `http://localhost:5173`
   - **Backend API**: `http://localhost:4000`

---

## Seeded Evaluator Accounts (Local Demo Only)
| User | Username | Demo Password | Role |
|---|---|---|---|
| **Sneha Ali** | `sneha` | `demo1234` | **Sole Student Developer** / Owner of NUST Study Hub & Developer Community |
| **Jordan Lee** | `jordan` | `demo1234` | Fictional Peer / Study collaborator |
| **Alex Chen** | `alex` | `demo1234` | Fictional Peer / QA reviewer |

---

## 16-Step Live Demonstration Walkthrough

1. **Launch App**: Open `http://localhost:5173` in Browser 1.
2. **Demo Login**: On the login page, click the quick button **"Sneha Ali"** (or enter `sneha` / `demo1234`).
3. **Inspect Shell Proportions**: Point out the pixel-accurate Discord desktop layout:
   - 72px server navigation rail with Discord Home icon and active white pill indicator.
   - 240px channel sidebar with collapsible categories (`TEXT CHANNELS`, `FOCUS ROOMS`, `VOICE CHANNELS`).
   - Bottom user profile panel with live status dot, display name, mic/headphone/settings toggles.
4. **Server Switching**: Click **"Developer Community"** on the server rail, then switch back to **"NUST Study Hub"**.
5. **Channel Navigation**: Click `#welcome`, `#announcements`, `#rules`, and `#general`.
6. **Chat Messages & Reactions**: Scroll through realistic student conversations. Click on an existing reaction (e.g. `🔥 1`) to toggle it to `2`.
7. **Multi-User Real-Time Test**:
   - Open a second browser window (or Incognito window) at `http://localhost:5173`.
   - Click the quick button **"Jordan Lee"** to log in.
   - Navigate to `#general` in NUST Study Hub.
   - In Browser 1 (Sneha), type a message in the composer: *"Testing real-time Socket.IO synchronization!"* and press Enter.
   - Verify that Browser 2 (Jordan) receives and renders the message **instantly without page refresh**.
   - Refresh both browsers and verify message persistence in PostgreSQL.
8. **Instant Message Translation**:
   - Hover over any message in the chat.
   - Click the **Translate** icon (`🌐`).
   - Observe the translated text card with original/translated toggle button.
9. **AI Chat Assistant Summary**:
   - In the `#general` header, click the **"✨ AI Summary"** button.
   - Select message range (e.g. 30 messages) and click **"Generate Summary"**.
   - Show the structured summary containing Overview, Key Discussion Points, Important Decisions, Action Items, and Open Questions.
   - Click **"Copy Summary"** to copy the markdown to clipboard.
10. **Collaborative Focus Rooms (Pomodoro)**:
    - In the channel sidebar, click **"Exam Focus"** under `FOCUS ROOMS`.
    - Point out the large 25-minute Pomodoro countdown timer.
    - Click **"Join Room"** from both Browser 1 and Browser 2. Notice participant avatars update in real time.
    - Click **"Start 25m Focus"** (or **"Resume Session"**).
    - Observe that both browser windows tick in perfect synchronization.
    - Click **"Skip"** to transition into the **"SHORT BREAK"** phase.
11. **Anonymous Polls**:
    - In `#general`, locate the seeded poll: *"Which productivity feature should we demonstrate first for the university evaluation?"*
    - In Browser 1, vote for *"Collaborative Focus Rooms"*.
    - In Browser 2, vote for *"AI Chat Assistant Summary"*.
    - Notice vote counters and percentage bars update immediately across both clients.
    - Highlight that voter identities remain cryptographically anonymous.
12. **Anonymous Suggestions**:
    - Click the server name dropdown header in the channel sidebar and select **"Server Suggestions"**.
    - Review the community suggestions board with filter tabs (`All`, `Open`, `Approved`).
    - Click the **Thumbs Up** button on a suggestion to upvote it anonymously.
    - Click **"New Suggestion"** and submit an idea.
13. **Direct Messages & Friends View**:
    - Click the Discord Home icon at the top of the server rail.
    - View the Friends management tab (`Online`, `All`, `Pending`, `Add Friend`).
    - Click on a friend to open a 1-on-1 Direct Message conversation.
14. **User Settings**:
    - Click the gear icon at the bottom of the sidebar.
    - Change display name or custom status, test theme switching (`Dark` vs `Midnight AMOLED`), and select preferred translation language.
    - Press `ESC` or click the close button to return to chat.
