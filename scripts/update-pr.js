const { execSync } = require('child_process');
const https = require('https');

let creds = '';
try {
  creds = execSync('git credential fill', { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8' });
} catch (e) {
  console.error('Failed to get credentials', e);
  process.exit(1);
}

const passwordLine = creds.split('\n').find(l => l.startsWith('password='));
const token = passwordLine ? passwordLine.replace('password=', '').trim() : '';

if (!token) {
  console.error('No token found');
  process.exit(1);
}

const prBody = `# Discord Clone — Release Candidate 1 (v1.0.0-rc1)

## Academic Attribution
- **Project:** Discord Clone — Full-Stack Communication & Productivity Platform
- **Sole Student Developer:** **Sneha Ali**
- **GitHub Repository Owner:** aviongg (Repository hosting & administration)
- **Evaluation Deadline:** December 10, 2026
- **Hosting Environment:** XAMPP Apache 2.4 (Port 8088)

---

## Key Release Candidate Highlights

### 1. Hardened Safe XAMPP Apache Hosting
- Deployed through Apache 2.4 at \`http://localhost:8088/\`.
- Dedicated virtual host file \`conf/extra/httpd-discord-clone.conf\` preserving existing shared \`httpd-vhosts.conf\`.
- Safe Include with backup and automatic syntax rollback on syntax error.
- Targeted process reload targeting only the Apache process on port 8088 (preserves unrelated Apache instances).
- Reverse proxies \`/api\` to Express and \`/socket.io\` to Socket.IO with WebSocket tunnel upgrades.

### 2. Grounded AI Chat Assistant
- Updated for modern Google Gemini API with configurable \`GEMINI_MODEL\` (defaults to \`gemini-2.5-flash\`).
- Zod schema validation on provider responses.
- Strictly grounded deterministic local synthesis: returns empty arrays \`[]\` when decisions or tasks are absent; never asserts ungrounded project deliverables.

### 3. Verified Message Translation Engine
- On-demand translation with database caching (\`MessageTranslationCache\`).
- Cache invalidation on message edits and deletions.
- Honest reporting: returns \`unsupported: true\` without fabricating translations with fake language labels.

### 4. Rich Community Population (750+ Messages)
- Deterministic idempotent seed script (\`npm run db:seed:rich\`).
- 13 distinct student personalities with realistic avatars, statuses, and writing styles.
- Chronological timeline spanning 4 weeks with realistic conversation threads, replies, and emoji reactions.

### 5. Automated CI & Expanded Test Baseline
- **57 passing automated tests** across 5 test suites in Vitest (unit, integration, authorization, AI grounding, and translation).
- GitHub Actions CI workflow added at \`.github/workflows/ci.yml\` for automated PR validation.
- Live Playwright multi-user E2E verification across 1440x900, 1920x1080, and 1280x720 viewports.

### 6. Scope Reconciliation
- Core productivity features verified: Focus Rooms (Pomodoro), Anonymous Polls & Suggestions, AI Summaries, Translation, WebRTC Voice, Attachments, Notifications, and Search.
- Reconciled exploratory planning notes: Kanban Task Board, Collaborative Whiteboard, and Markdown Study Notes are formally noted as Not Implemented in this release.
`;

const payload = JSON.stringify({
  title: 'feat: Discord Clone v1.0.0-rc1 — XAMPP safe hosting, grounded AI, rich demo data & CI',
  body: prBody
});

const req = https.request('https://api.github.com/repos/aviongg/discord-clone/pulls/1', {
  method: 'PATCH',
  headers: {
    'User-Agent': 'Node.js',
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload)
  }
}, res => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Update PR #1 response status:', res.statusCode);
    const updated = JSON.parse(data);
    console.log('Updated PR #1 title:', updated.title);
    console.log('PR #1 URL:', updated.html_url);
  });
});

req.on('error', console.error);
req.write(payload);
req.end();
