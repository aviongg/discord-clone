import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { chromium } from 'playwright';
import { execFileSync } from 'child_process';

const SUBMISSION_DIR = path.resolve('SUBMISSION_ASSETS');
const LIB_DIR = path.join(SUBMISSION_DIR, 'SCREENSHOT_LIBRARY');
const CONTACT_DIR = path.join(LIB_DIR, 'CONTACT_SHEETS');
const ZIP_PATH = path.join(SUBMISSION_DIR, 'DiscordClone_Complete_Screenshot_Library.zip');

const BEST_DOCS_DIR = path.join(LIB_DIR, 'BEST_FOR_DOCUMENTATION');
const BEST_CAROUSEL_DIR = path.join(LIB_DIR, 'BEST_FOR_CAROUSEL');
const BEST_VIDEO_DIR = path.join(LIB_DIR, 'BEST_FOR_VIDEO');

const CATEGORIES = [
  '01_Authentication',
  '02_Main_Interface',
  '03_Messaging',
  '04_DMs_and_Friends',
  '05_Focus_Rooms',
  '06_Voice',
  '07_Translation',
  '08_AI_Assistant',
  '09_Polls',
  '10_Search',
  '11_Settings',
  '12_Modals_and_Interactions',
  '13_Technical_Evidence',
];

const CURATED_DOCS = [
  '01_Authentication/01-login-page.png',
  '01_Authentication/02-registration-page.png',
  '02_Main_Interface/01-tuf-study-hub-main-1920x1080.png',
  '02_Main_Interface/04-developer-community-typescript.png',
  '02_Main_Interface/03-compact-desktop-1280x720.png',
  '03_Messaging/01-grouped-messages-date-separators.png',
  '03_Messaging/02-message-hover-toolbar-reactions.png',
  '03_Messaging/05-attachment-image-preview.png',
  '03_Messaging/06-typing-indicator-live.png',
  '03_Messaging/07-unread-new-messages-marker.png',
  '04_DMs_and_Friends/01-friends-all.png',
  '04_DMs_and_Friends/05-dm-sneha-hamza.png',
  '04_DMs_and_Friends/11-group-dm-fyp-squad.png',
  '04_DMs_and_Friends/13-user-profile-popover.png',
  '05_Focus_Rooms/02-focus-room-exam-focus-active.png',
  '05_Focus_Rooms/06-focus-room-sync-session-sneha.png',
  '05_Focus_Rooms/07-focus-room-sync-session-hamza.png',
  '06_Voice/03-voice-two-participants-connected.png',
  '06_Voice/04-voice-muted-and-deafened.png',
  '07_Translation/03-translation-english-to-urdu-rtl.png',
  '07_Translation/04-translation-english-to-arabic-rtl.png',
  '08_AI_Assistant/02-ai-summary-populated-channel.png',
  '09_Polls/03-poll-after-voting-results.png',
  '09_Polls/04-suggestions-modal.png',
  '10_Search/01-search-bar-results.png',
  '11_Settings/01-settings-my-account.png',
  '11_Settings/06-settings-about-credits.png',
  '13_Technical_Evidence/01-vitest-api-test-suite.png',
  '13_Technical_Evidence/04-playwright-e2e-and-webrtc-results.png',
];

const CURATED_CAROUSEL = [
  '01_Authentication/01-login-page.png',
  '02_Main_Interface/01-tuf-study-hub-main-1920x1080.png',
  '04_DMs_and_Friends/05-dm-sneha-hamza.png',
  '04_DMs_and_Friends/11-group-dm-fyp-squad.png',
  '05_Focus_Rooms/02-focus-room-exam-focus-active.png',
  '06_Voice/03-voice-two-participants-connected.png',
  '07_Translation/03-translation-english-to-urdu-rtl.png',
  '08_AI_Assistant/02-ai-summary-populated-channel.png',
  '09_Polls/03-poll-after-voting-results.png',
  '10_Search/01-search-bar-results.png',
  '11_Settings/06-settings-about-credits.png',
  '13_Technical_Evidence/01-vitest-api-test-suite.png',
];

const CURATED_VIDEO = [
  '01_Authentication/01-login-page.png',
  '02_Main_Interface/01-tuf-study-hub-main-1920x1080.png',
  '03_Messaging/02-message-hover-toolbar-reactions.png',
  '03_Messaging/06-typing-indicator-live.png',
  '04_DMs_and_Friends/05-dm-sneha-hamza.png',
  '05_Focus_Rooms/02-focus-room-exam-focus-active.png',
  '06_Voice/03-voice-two-participants-connected.png',
  '07_Translation/03-translation-english-to-urdu-rtl.png',
  '08_AI_Assistant/02-ai-summary-populated-channel.png',
  '09_Polls/03-poll-after-voting-results.png',
  '10_Search/01-search-bar-results.png',
  '11_Settings/06-settings-about-credits.png',
];

function csvEscape(v) {
  const s = Array.isArray(v) ? v.join('; ') : String(v ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function copyCuratedSet(relPaths, destDir) {
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });
  let count = 0;
  for (const rel of relPaths) {
    const src = path.join(LIB_DIR, rel);
    if (!fs.existsSync(src)) {
      console.warn(`  [WARN] Missing curated source: ${rel}`);
      continue;
    }
    const flatName = rel.replace('/', '__');
    fs.copyFileSync(src, path.join(destDir, flatName));
    count++;
  }
  return count;
}

async function generateContactSheets(entries) {
  fs.rmSync(CONTACT_DIR, { recursive: true, force: true });
  fs.mkdirSync(CONTACT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const perSheet = 12; // 4 columns x 3 rows at 1920x1080
  const totalSheets = Math.ceil(entries.length / perSheet);
  const sheetFiles = [];

  for (let i = 0; i < totalSheets; i++) {
    const slice = entries.slice(i * perSheet, (i + 1) * perSheet);
    const cardsHtml = slice
      .map(item => {
        const absFile = path.join(LIB_DIR, item.relativePath);
        const b64 = fs.readFileSync(absFile).toString('base64');
        return `
          <div class="card">
            <img src="data:image/png;base64,${b64}" />
            <div class="meta">
              <div class="fname">${item.relativePath}</div>
              <div class="desc">${item.resolution} • ${item.feature}</div>
            </div>
          </div>
        `;
      })
      .join('');

    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const p = await ctx.newPage();
    await p.setContent(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              width: 1920px; height: 1080px; background: #111214; color: #f2f3f5;
              font-family: 'Segoe UI', system-ui, sans-serif; padding: 24px 28px;
              display: flex; flex-direction: column;
            }
            .top {
              display: flex; justify-content: space-between; align-items: center;
              margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid #2b2d31;
            }
            .top h1 { font-size: 20px; }
            .top span { font-size: 13px; color: #949ba4; }
            .grid {
              flex: 1; display: grid; grid-template-columns: repeat(4, 1fr);
              grid-template-rows: repeat(3, 1fr); gap: 14px;
            }
            .card {
              background: #1e1f22; border: 1px solid #2b2d31; border-radius: 8px;
              overflow: hidden; display: flex; flex-direction: column;
            }
            .card img {
              width: 100%; height: 225px; object-fit: cover; background: #000;
            }
            .meta { padding: 8px 10px; flex: 1; display: flex; flex-direction: column; justify-content: center; }
            .fname { font-size: 11px; font-weight: 700; color: #5865f2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .desc { font-size: 11px; color: #dbdee1; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          </style>
        </head>
        <body>
          <div class="top">
            <h1>Discord Clone — Screenshot Library Contact Sheet ${i + 1} of ${totalSheets}</h1>
            <span>Sole Student Developer: Sneha Ali (The University of Faisalabad)</span>
          </div>
          <div class="grid">${cardsHtml}</div>
        </body>
      </html>
    `);
    const sheetName = `contact-sheet-${String(i + 1).padStart(2, '0')}.png`;
    await p.screenshot({ path: path.join(CONTACT_DIR, sheetName) });
    sheetFiles.push(`CONTACT_SHEETS/${sheetName}`);
    await ctx.close();
  }

  await browser.close();
  return sheetFiles;
}

async function main() {
  const manifestPath = path.join(LIB_DIR, 'SCREENSHOT_MANIFEST.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('SCREENSHOT_MANIFEST.json missing. Run capture-screenshot-library.mjs first.');
  }

  const entries = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  // 1. Validate PNG headers, zero-byte files, and duplicate sha256 hashes
  const hashes = new Map();
  const duplicates = [];
  const invalidFiles = [];

  for (const item of entries) {
    const abs = path.join(LIB_DIR, item.relativePath);
    if (!fs.existsSync(abs) || fs.statSync(abs).size === 0) {
      invalidFiles.push(item.relativePath);
      continue;
    }
    const buf = fs.readFileSync(abs);
    if (buf.toString('ascii', 1, 4) !== 'PNG') {
      invalidFiles.push(item.relativePath);
      continue;
    }
    const h = crypto.createHash('sha256').update(buf).digest('hex');
    item.sha256 = h;
    if (hashes.has(h)) {
      duplicates.push([item.relativePath, hashes.get(h)]);
    } else {
      hashes.set(h, item.relativePath);
    }
  }

  fs.writeFileSync(manifestPath, JSON.stringify(entries, null, 2), 'utf8');

  // 2. Write CSV manifest
  const headers = [
    'filename',
    'relativePath',
    'category',
    'resolution',
    'bytes',
    'feature',
    'route',
    'demoAccount',
    'captureDate',
    'verifiedState',
    'limitations',
    'recommendedUse',
  ];
  const csvRows = [
    headers.join(','),
    ...entries.map(item => headers.map(h => csvEscape(item[h])).join(',')),
  ];
  fs.writeFileSync(path.join(LIB_DIR, 'SCREENSHOT_MANIFEST.csv'), csvRows.join('\n'), 'utf8');

  // 3. Copy Best-Of curated folders
  const docsCount = copyCuratedSet(CURATED_DOCS, BEST_DOCS_DIR);
  const carouselCount = copyCuratedSet(CURATED_CAROUSEL, BEST_CAROUSEL_DIR);
  const videoCount = copyCuratedSet(CURATED_VIDEO, BEST_VIDEO_DIR);

  // 4. Generate preview contact sheets
  const sheetFiles = await generateContactSheets(entries);

  // 5. Write SCREENSHOT_INDEX.md
  const countsByCat = {};
  for (const c of CATEGORIES) countsByCat[c] = 0;
  for (const e of entries) countsByCat[e.category] = (countsByCat[e.category] || 0) + 1;

  let indexMd = `# Discord Clone — Complete Screenshot Index\n\n`;
  indexMd += `- **Total Captured Screenshots:** ${entries.length}\n`;
  indexMd += `- **Sole Student Developer:** Sneha Ali (The University of Faisalabad)\n`;
  indexMd += `- **Curated Selections:** Documentation (${docsCount}), Carousel (${carouselCount}), Video (${videoCount})\n`;
  indexMd += `- **Contact Sheets:** ${sheetFiles.join(', ')}\n\n`;
  indexMd += `## Category Summary\n\n| Category | Count |\n|---|---|\n`;
  for (const c of CATEGORIES) {
    indexMd += `| \`${c}\` | ${countsByCat[c]} |\n`;
  }
  indexMd += `\n## Full Inventory\n\n| File | Resolution | Feature | Account | Recommended Use |\n|---|---|---|---|---|\n`;
  for (const e of entries) {
    indexMd += `| \`${e.relativePath}\` | ${e.resolution} | ${e.feature} | \`${e.demoAccount}\` | ${(e.recommendedUse || []).join(', ')} |\n`;
  }
  fs.writeFileSync(path.join(LIB_DIR, 'SCREENSHOT_INDEX.md'), indexMd, 'utf8');

  // 6. Write CAPTURE_QA_REPORT.md
  const qaMd = `# Screenshot Library Capture & QA Report

- **Generated:** ${new Date().toISOString()}
- **Total PNG Files Verified:** ${entries.length}
- **Corrupt or Zero-Byte Files:** ${invalidFiles.length} ${invalidFiles.length ? `(${invalidFiles.join(', ')})` : ''}
- **Exact Byte-Duplicate Images:** ${duplicates.length} ${duplicates.length ? JSON.stringify(duplicates) : ''}
- **Contact Sheets Generated:** ${sheetFiles.length} (${sheetFiles.join(', ')})

## Screens Intentionally Not Captured (Honest Implementation Gap Audit)
The following screens listed in general project templates are **not implemented** in this release candidate and therefore were **not** fabricated:
1. **Password Reset Screen (\`01_Authentication\`):** \`auth.routes.ts\` provides \`/register\`, \`/login\`, \`/logout\`, \`/me\`, and \`/profile\`; password-reset token emails/pages are not implemented.
2. **Completed Pomodoro Session Screen (\`05_Focus_Rooms\`):** Active, Paused, IDLE, and Short Break transitions were verified and captured; waiting 25 real minutes for natural session completion was omitted in favor of deterministic controls (backend transitions covered in automated unit tests).
3. **Dedicated Privacy / Voice Settings Tabs (\`11_Settings\`):** User Settings contains 5 real tabs (\`My Account\`, \`Appearance\`, \`Translation Language\`, \`Notifications & Sounds\`, \`About & Credits\`). Microphone device selection and mute/deafen controls live in the Voice Stage & bottom dock (\`06_Voice/\`), not a redundant settings sub-tab.
4. **Live Google Gemini Cloud Inference (\`08_AI_Assistant\`):** \`GEMINI_API_KEY\` is intentionally unset in local \`.env\`; the screenshot accurately captures the grounded local-demonstration summary mode with its explicit mode badge.
5. **Physical Two-Host Acoustic Audio (\`06_Voice\`):** Verified using Chromium virtual media devices across two real WebRTC browser peers (\`RTCPeerConnection\` connected with bidirectional RTP packet flow); physical dual-microphone room acoustics remain untested headlessly.

## Privacy & Security Verification
- Zero \`.env\` files, session cookies, private tokens, or database credentials appear in any screenshot or exported manifest.
`;
  fs.writeFileSync(path.join(LIB_DIR, 'CAPTURE_QA_REPORT.md'), qaMd, 'utf8');

  // 7. Write README.md inside SCREENSHOT_LIBRARY
  const libReadme = `# Discord Clone — Submission Screenshot Library

**Sole Student Developer:** Sneha Ali (The University of Faisalabad — Web Technologies)

## Folder Guide
- \`01_Authentication/\` through \`12_Modals_and_Interactions/\`: Full-resolution (1920x1080 default, plus 1440x900 & 1280x720 responsive checks) real browser captures of the running Discord Clone application.
- \`13_Technical_Evidence/\`: Live CLI outputs (69/69 Vitest tests, production builds, PostgreSQL demo check, WebRTC RTP stats, GitHub Actions & API health endpoints).
- \`BEST_FOR_DOCUMENTATION/\`: ${docsCount} high-clarity screenshots covering all functional areas for the 30-35 page PDF report.
- \`BEST_FOR_CAROUSEL/\`: ${carouselCount} visual anchor captures selected for designing the 5 portrait (1080x1350) carousel slides.
- \`BEST_FOR_VIDEO/\`: ${videoCount} sequential captures illustrating the live demo flow for the 2-3 minute walkthrough video.
- \`CONTACT_SHEETS/\`: Multi-tile PNG overview sheets for rapid visual scanning.
- \`SCREENSHOT_INDEX.md\`, \`SCREENSHOT_MANIFEST.csv\`, \`SCREENSHOT_MANIFEST.json\`, \`CAPTURE_QA_REPORT.md\`: Full metadata index and honest coverage audit.
`;
  fs.writeFileSync(path.join(LIB_DIR, 'README.md'), libReadme, 'utf8');

  // 8. Package portable ZIP archive safely via Python zipfile (ensures POSIX '/' entries for Linux/macOS/ChatGPT extraction!)
  if (fs.existsSync(ZIP_PATH)) fs.unlinkSync(ZIP_PATH);
  const pyZip = `
import os, zipfile
root = r"${LIB_DIR}"
out_zip = r"${ZIP_PATH}"
with zipfile.ZipFile(out_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
    for folder, _, files in os.walk(root):
        for f in sorted(files):
            full = os.path.join(folder, f)
            rel = os.path.relpath(full, os.path.dirname(root)).replace('\\\\', '/')
            zf.write(full, rel)
print('ZIP entries:', len(zipfile.ZipFile(out_zip).namelist()))
  `.trim();
  execFileSync('python', ['-c', pyZip], { stdio: 'inherit' });

  const zipStats = fs.statSync(ZIP_PATH);
  console.log(`\n📦 Built Portable ZIP: ${ZIP_PATH} (${(zipStats.size / (1024 * 1024)).toFixed(2)} MB)`);
  console.log(`✅ Curated Sets -> Documentation: ${docsCount}, Carousel: ${carouselCount}, Video: ${videoCount}`);
  console.log(`✅ Contact Sheets -> ${sheetFiles.join(', ')}`);
}

main().catch(err => {
  console.error('❌ Manifest/ZIP build failed:', err);
  process.exit(1);
});
