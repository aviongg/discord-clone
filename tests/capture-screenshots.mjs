import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function run() {
  console.log('🎬 Starting Playwright browser automated screenshot suite...');
  const browser = await chromium.launch({ headless: true });

  // 1. Desktop 1440x900 - Login & Main Server/Channel
  const context1 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page1 = await context1.newPage();
  await page1.goto('http://localhost:5173');
  await page1.waitForLoadState('networkidle');

  // Login as Sneha
  console.log('Logging in as Sneha Ali...');
  await page1.click('text="Sneha Ali"');
  await page1.waitForSelector('text="NUST Study Hub"', { timeout: 10000 });
  await page1.click('text="general"');
  await page1.waitForTimeout(1000);

  // Capture Screenshot 1: Main Server/Channel interface (1440x900)
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '01-server-channel-1440x900.png') });
  console.log('✓ Captured 01-server-channel-1440x900.png');

  // Capture Screenshot 2: Chat with realistic messages (1920x1080)
  const contextFHD = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const pageFHD = await contextFHD.newPage();
  await pageFHD.goto('http://localhost:5173');
  await pageFHD.click('text="Sneha Ali"');
  await pageFHD.waitForSelector('text="NUST Study Hub"', { timeout: 10000 });
  await pageFHD.click('text="general"');
  await pageFHD.waitForTimeout(1000);
  await pageFHD.screenshot({ path: path.join(SCREENSHOT_DIR, '02-chat-messages-1920x1080.png') });
  console.log('✓ Captured 02-chat-messages-1920x1080.png');

  // Capture Screenshot 3: Friends Page (1280x720)
  const contextHD = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pageHD = await contextHD.newPage();
  await pageHD.goto('http://localhost:5173');
  await pageHD.click('text="Sneha Ali"');
  await pageHD.waitForSelector('text="NUST Study Hub"', { timeout: 10000 });
  // Click Discord Home Button on Server Rail
  await pageHD.click('button[title="Direct Messages"]');
  await pageHD.waitForTimeout(800);
  await pageHD.screenshot({ path: path.join(SCREENSHOT_DIR, '03-friends-page-1280x720.png') });
  console.log('✓ Captured 03-friends-page-1280x720.png');

  // Capture Screenshot 4: Direct Message conversation
  const messageBtn = await pageHD.$('button[title="Send Direct Message"]');
  if (messageBtn) {
    await messageBtn.click();
    await pageHD.waitForTimeout(800);
    await pageHD.screenshot({ path: path.join(SCREENSHOT_DIR, '04-direct-messages.png') });
    console.log('✓ Captured 04-direct-messages.png');
  }

  // Switch back to NUST Study Hub
  await page1.locator('button[title="NUST Study Hub"]').click();
  await page1.waitForTimeout(800);

  // Capture Screenshot 5: Collaborative Focus Room
  await page1.locator('button:has-text("Exam Focus")').click();
  await page1.waitForSelector('text="POMODORO"', { timeout: 10000 });
  await page1.waitForTimeout(1000);
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '05-focus-room.png') });
  console.log('✓ Captured 05-focus-room.png');

  // Back to general text channel
  await page1.locator('button:has-text("general")').first().click();
  await page1.waitForSelector('h1:has-text("Welcome to #general")', { timeout: 10000 });
  await page1.waitForTimeout(800);

  // Capture Screenshot 6: Poll Interface & Voting
  const pollOption = page1.locator('text="Collaborative Focus Rooms (Pomodoro)"').first();
  if (await pollOption.isVisible()) {
    await pollOption.click();
    await page1.waitForTimeout(800);
  }
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '06-anonymous-poll.png') });
  console.log('✓ Captured 06-anonymous-poll.png');

  // Capture Screenshot 7: AI Summary Panel
  await page1.locator('button[title="Summarize with AI Chat Assistant"]').click();
  await page1.waitForSelector('text="AI Chat Assistant"', { timeout: 10000 });
  await page1.waitForTimeout(500);
  await page1.locator('button:has-text("Generate Summary")').click();
  await page1.waitForSelector('text="Overview"', { timeout: 10000 });
  await page1.waitForTimeout(1000);
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '07-ai-summary.png') });
  console.log('✓ Captured 07-ai-summary.png');

  // Close AI summary
  await page1.keyboard.press('Escape');
  await page1.waitForTimeout(600);

  // Capture Screenshot 8: Instant Message Translation
  const firstMsg = page1.locator('.group').first();
  await firstMsg.hover();
  await page1.waitForTimeout(400);
  const translateBtn = firstMsg.locator('button[title*="Translate"]');
  if (await translateBtn.isVisible()) {
    await translateBtn.click();
    await page1.waitForTimeout(1000);
  }
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '08-instant-translation.png') });
  console.log('✓ Captured 08-instant-translation.png');

  // Capture Screenshot 9: User Settings Modal
  await page1.locator('button[title="User Settings"]').click();
  await page1.waitForSelector('text="My Account"', { timeout: 10000 });
  await page1.waitForTimeout(800);
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '09-user-settings.png') });
  console.log('✓ Captured 09-user-settings.png');

  await browser.close();
  console.log('🎉 All 9 screenshots captured successfully in docs/screenshots!');
}

run().catch(err => {
  console.error('Screenshot script error:', err);
  process.exit(1);
});
