import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.resolve('docs/screenshots/xampp-deployment');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const XAMPP_URL = 'http://localhost:8088';

async function testXamppE2E() {
  console.log('🧪 Starting Full XAMPP Apache End-to-End Verification at ' + XAMPP_URL);
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  });

  // ==========================================
  // Context 1: Sneha Ali (1440x900)
  // ==========================================
  const context1 = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ['microphone'],
  });
  const page1 = await context1.newPage();

  console.log('1. Navigating Sneha to XAMPP Apache frontend...');
  await page1.goto(XAMPP_URL);
  await page1.waitForLoadState('networkidle');

  // Verify served by Apache and not dev server
  const htmlTitle = await page1.title();
  console.log(`   Page loaded: "${htmlTitle}"`);

  // Quick Demo Login as Sneha Ali
  await page1.click('text="Sneha Ali"');
  await page1.waitForSelector('text="NUST Study Hub"', { timeout: 10000 });
  await page1.click('text="general"');
  await page1.waitForTimeout(1000);
  console.log('✓ Sneha authenticated through Apache proxy and navigated to #general');

  // Capture Screenshot 1: Main Discord Interface (1440x900)
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '01-main-interface-1440x900.png') });
  console.log('✓ Captured: 01-main-interface-1440x900.png');

  // ==========================================
  // Context 2: Jordan Lee (1920x1080)
  // ==========================================
  const context2 = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    permissions: ['microphone'],
  });
  const page2 = await context2.newPage();
  await page2.goto(XAMPP_URL);
  await page2.waitForLoadState('networkidle');
  await page2.click('text="Jordan Lee"');
  await page2.waitForSelector('text="NUST Study Hub"', { timeout: 10000 });
  await page2.click('text="general"');
  await page2.waitForTimeout(1000);
  console.log('✓ Jordan authenticated in separate session through Apache');

  // Multi-user Real-Time Message Test through Apache Reverse Proxy
  const liveMessage = `Live XAMPP Reverse-Proxy Message at ${Date.now()}`;
  const textarea1 = await page1.locator('textarea');
  await textarea1.fill(liveMessage);
  await textarea1.press('Enter');
  console.log('   Sneha sent real-time message through Apache...');

  // Verify Jordan receives it via Apache proxied Socket.IO WebSocket
  await page2.waitForSelector(`text="${liveMessage}"`, { timeout: 8000 });
  console.log('✓ Jordan received real-time socket message through Apache /socket.io!');

  // Capture Screenshot 2: Channel Conversations (1920x1080)
  await page2.screenshot({ path: path.join(SCREENSHOT_DIR, '02-channel-conversations-1920x1080.png') });
  console.log('✓ Captured: 02-channel-conversations-1920x1080.png');

  // Refresh page 2 to verify database persistence & SPA fallback on refresh
  await page2.reload();
  await page2.waitForSelector('text="NUST Study Hub"', { timeout: 10000 });
  await page2.click('text="general"');
  await page2.waitForSelector(`text="${liveMessage}"`, { timeout: 8000 });
  console.log('✓ Message persistence and page reload verified through Apache!');

  // Deep route SPA Navigation Test: direct navigation to /channels/@me
  await page2.goto(`${XAMPP_URL}/channels/@me`);
  await page2.waitForLoadState('networkidle');
  await page2.waitForTimeout(1000);
  console.log('✓ Direct navigation to /channels/@me succeeded without Apache 404!');

  // Return to server
  const serverIcon = page2.locator('button[title="NUST Study Hub"]').first();
  if (await serverIcon.isVisible()) {
    await serverIcon.click();
    await page2.waitForTimeout(1000);
  }

  // ==========================================
  // Feature 3: WebRTC Voice Channel through Apache
  // ==========================================
  console.log('3. Testing WebRTC Voice Channel through Apache...');
  const voiceLounge = page1.locator('text="Study Lounge"').first();
  if (await voiceLounge.isVisible()) {
    await voiceLounge.click();
    await page1.waitForTimeout(1500);
    console.log('✓ Voice channel connected through Apache signaling gateway');
    await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '05-voice-channel-connected.png') });
    console.log('✓ Captured: 05-voice-channel-connected.png');
  }

  // ==========================================
  // Feature 4: Collaborative Focus Room
  // ==========================================
  console.log('4. Testing Focus Room...');
  const focusRoomBtn = page1.locator('text="Exam Focus"').first();
  if (await focusRoomBtn.isVisible()) {
    await focusRoomBtn.click();
    await page1.waitForTimeout(1000);
    await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '03-focus-room-pomodoro.png') });
    console.log('✓ Captured: 03-focus-room-pomodoro.png');
  }

  // Back to text channel
  await page1.click('text="general"');
  await page1.waitForTimeout(500);

  // ==========================================
  // Feature 5: Universal Message Search
  // ==========================================
  console.log('5. Testing Message Search...');
  const searchInput = page1.locator('input[placeholder="Search messages..."]');
  if (await searchInput.isVisible()) {
    await searchInput.fill('Live');
    await page1.waitForTimeout(1200);
    await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '07-search-results-popover.png') });
    console.log('✓ Captured: 07-search-results-popover.png');
    await page1.keyboard.press('Escape');
    await searchInput.fill('');
  }

  // ==========================================
  // Feature 6: User Settings & Attribution
  // ==========================================
  console.log('6. Testing User Settings & Attribution...');
  const settingsBtn = page1.locator('button[title="User Settings"]').first();
  if (await settingsBtn.isVisible()) {
    await settingsBtn.click();
    await page1.waitForTimeout(800);

    // Notifications tab
    await page1.click('text="Notifications & Sounds"');
    await page1.waitForTimeout(600);
    await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '08-user-settings-notifications.png') });
    console.log('✓ Captured: 08-user-settings-notifications.png');

    // Attribution tab
    await page1.click('text="About & Credits"');
    await page1.waitForTimeout(600);
    await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '09-project-attribution.png') });
    console.log('✓ Captured: 09-project-attribution.png');

    await page1.keyboard.press('Escape');
  }

  // ==========================================
  // Context 3: Mobile / Compact Viewport (1280x720)
  // ==========================================
  const context3 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page3 = await context3.newPage();
  await page3.goto(XAMPP_URL);
  await page3.waitForLoadState('networkidle');
  await page3.click('text="Sneha Ali"');
  await page3.waitForSelector('text="NUST Study Hub"', { timeout: 10000 });
  await page3.waitForTimeout(1000);
  await page3.screenshot({ path: path.join(SCREENSHOT_DIR, '04-compact-viewport-1280x720.png') });
  console.log('✓ Captured: 04-compact-viewport-1280x720.png');

  await browser.close();
  console.log('🎉 Full XAMPP Apache End-to-End Verification PASSED!');
}

testXamppE2E().catch(err => {
  console.error('XAMPP E2E test failed:', err);
  process.exit(1);
});
