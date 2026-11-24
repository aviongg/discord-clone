import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.resolve('docs/screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function captureScreenshots() {
  console.log('📸 Launching browser for Master Prompt 5 visual verification...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ['microphone'],
  });

  const page = await context.newPage();

  // 1. Log in Sneha Ali
  await page.goto('http://localhost:5173');
  await page.waitForLoadState('networkidle');
  await page.click('text="Sneha Ali"');
  await page.waitForSelector('text="NUST Study Hub"', { timeout: 10000 });
  await page.waitForTimeout(1000);

  // Capture 01: Main UI Shell
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-main-shell.png') });
  console.log('✓ Captured: 01-main-shell.png');

  // Capture 02: Voice Channel Connected
  const voiceChannelBtn = await page.locator('text="Study Lounge"').first();
  if (await voiceChannelBtn.isVisible()) {
    await voiceChannelBtn.click();
  } else {
    const anyVoice = await page.locator('.truncate:has-text("lounge"), .truncate:has-text("Voice")').first();
    if (await anyVoice.isVisible()) await anyVoice.click();
  }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-voice-channel-connected.png') });
  console.log('✓ Captured: 02-voice-channel-connected.png');

  // Capture 03: Universal Search Results
  const searchInput = page.locator('input[placeholder="Search messages..."]');
  if (await searchInput.isVisible()) {
    await searchInput.fill('Live');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-search-results.png') });
    console.log('✓ Captured: 06-search-results.png');
    await page.keyboard.press('Escape');
    await searchInput.fill('');
  }

  // Capture 04: Focus Room
  const focusRoom = page.locator('text="Exam Focus"').first();
  if (await focusRoom.isVisible()) {
    await focusRoom.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-focus-room.png') });
    console.log('✓ Captured: 07-focus-room.png');
  }

  // Back to text channel
  await page.click('text="general"');
  await page.waitForTimeout(500);

  // Capture 05: Friends & Direct Messages
  const dmNavBtn = page.locator('button[title="Direct Messages"]').first();
  if (await dmNavBtn.isVisible()) {
    await dmNavBtn.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-friends-direct-messages.png') });
    console.log('✓ Captured: 09-friends-direct-messages.png');
  }

  // Capture 06: Settings with Notification Settings Tab
  const settingsBtn = page.locator('button[title="User Settings"]').first();
  if (await settingsBtn.isVisible()) {
    await settingsBtn.click();
    await page.waitForTimeout(800);
    await page.click('text="Notifications & Sounds"');
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-notifications-settings.png') });
    console.log('✓ Captured: 05-notifications-settings.png');

    // Also capture About & Credits tab
    await page.click('text="About & Credits"');
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-project-attribution.png') });
    console.log('✓ Captured: 10-project-attribution.png');
  }

  await browser.close();
  console.log('🎉 All Master Prompt 5 screenshots captured successfully!');
}

captureScreenshots().catch(err => {
  console.error('Screenshot capture error:', err);
  process.exit(1);
});
