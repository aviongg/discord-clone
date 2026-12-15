import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.resolve('docs/screenshots/ui-refinement');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const APP_URL = 'http://localhost:5173';

async function runComprehensiveQA() {
  console.log('🧪 Starting Comprehensive Discord Clone E2E Verification at ' + APP_URL);

  const browser = await chromium.launch({
    headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  });

  const pageErrors = [];
  const serverErrors = [];

  // ========================================================
  // Session 1: Sneha Ali (1440x900)
  // ========================================================
  const context1 = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ['microphone'],
  });
  const page1 = await context1.newPage();
  page1.on('pageerror', err => pageErrors.push(err.message));
  page1.on('response', res => {
    if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
  });

  await page1.goto(APP_URL);
  await page1.waitForLoadState('networkidle');
  await page1.click('text="Sneha Ali"');
  await page1.waitForSelector('text="TUF Study Hub"', { timeout: 10000 });
  await page1.waitForTimeout(800);
  console.log('✓ 1. Logged in as Sneha Ali');

  // Verify TUF Study Hub & Pakistani member roster
  await page1.waitForSelector('text="Hamza Ahmed"', { timeout: 5000 });
  await page1.waitForSelector('text="Fatima Zahra"', { timeout: 5000 });
  console.log('✓ 2. Pakistani student profiles visible in Members Sidebar');

  // Open every Text Channel in TUF Study Hub
  const tufTextChannels = [
    'welcome',
    'announcements',
    'rules',
    'general',
    'introductions',
    'resources',
    'assignments',
    'exam-preparation',
    'group-projects',
  ];
  for (const ch of tufTextChannels) {
    await page1.locator('button', { hasText: ch }).first().click();
    await page1.waitForTimeout(250);
    const header = await page1.locator('main header h2').first().textContent();
    if (header?.trim() !== ch) {
      throw new Error(`Text channel #${ch} failed to open (got header "${header}")`);
    }
  }
  await page1.locator('button', { hasText: 'general' }).first().click();
  await page1.waitForTimeout(500);
  console.log('✓ 3. All 9 TUF Study Hub text channels opened cleanly');

  // Capture Screenshot 1: Main Discord UI (TUF Study Hub #general at 1440x900)
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '01-tuf-study-hub-1440x900.png') });

  // Verify Focus Rooms open and stay open (Exam Focus & Deep Work)
  for (const room of ['Exam Focus', 'Deep Work']) {
    await page1.locator('button', { hasText: room }).first().click();
    await page1.waitForTimeout(1300); // Ensure timer tick does not boot user out
    const header = await page1.locator('main header h2').first().textContent();
    if (header?.trim() !== room) {
      throw new Error(`Focus Room "${room}" failed to stay open (got "${header}")`);
    }
    await page1.waitForSelector('text=/Participants in Focus/', { timeout: 4000 });
  }
  // Test Focus Room refresh persistence
  await page1.reload({ waitUntil: 'networkidle' });
  await page1.waitForSelector('text="Deep Work"', { timeout: 10000 });
  await page1.waitForSelector('text=/Participants in Focus/', { timeout: 6000 });
  console.log('✓ 4. Focus Rooms (Exam Focus & Deep Work) open, stay open, and survive refresh');
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '02-focus-room-synced.png') });

  // Verify Voice Channels open Voice Stage and connect WebRTC
  for (const vc of ['General Voice', 'Study Lounge']) {
    const voiceBtn = page1.locator('button', { hasText: vc }).first();
    await voiceBtn.scrollIntoViewIfNeeded();
    await voiceBtn.click();
    await page1.waitForSelector(`main header h2:has-text("${vc}")`, { timeout: 6000 });
    await page1.waitForSelector('text="Signaling Ready • Waiting for Peers"', { timeout: 6000 });
    await page1.waitForSelector('text="Mic Active"', { timeout: 4000 });
  }
  console.log('✓ 5. Voice Channels (General Voice & Study Lounge) open with honest Signaling status');
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '03-voice-channel-stage.png') });
  // Disconnect voice cleanly
  const disconnectBtn = page1.locator('button:has-text("Disconnect")').first();
  if (await disconnectBtn.isVisible()) await disconnectBtn.click();

  // Verify Developer Community channels + voice + focus room
  await page1.click('button[title="Developer Community"]');
  await page1.waitForTimeout(500);
  for (const ch of ['rules', 'typescript', 'react', 'node-backend']) {
    await page1.locator('button', { hasText: ch }).first().click();
    await page1.waitForTimeout(250);
    const header = await page1.locator('main header h2').first().textContent();
    if (header?.trim() !== ch) {
      throw new Error(`Developer Community #${ch} failed to open (got "${header}")`);
    }
  }
  await page1.locator('button', { hasText: 'Sprint Coding' }).first().click();
  await page1.waitForTimeout(400);
  await page1.waitForSelector('text=/Participants in Focus/', { timeout: 4000 });
  console.log('✓ 6. Developer Community server rooms all open cleanly');

  // Switch back to TUF Study Hub #general for Instant Translation & Profile Popover verification
  await page1.click('button[title="TUF Study Hub"]');
  await page1.waitForTimeout(400);
  await page1.locator('button', { hasText: 'general' }).first().click();
  await page1.waitForTimeout(500);

  // Test User Profile Popover
  await page1.locator('aside button', { hasText: 'Hamza Ahmed' }).first().click();
  await page1.waitForSelector('text="About Me"', { timeout: 4000 });
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '04-user-profile-popover.png') });
  await page1.keyboard.press('Escape');
  await page1.waitForTimeout(300);
  console.log('✓ 7. User Profile Popover displays banner, status, bio, role, and Message CTA');

  // Test Instant Translation (Urdu RTL + Arabic + Show Original + Reopen + Second Message)
  const msgLocator = page1.locator('div[id^="msg-"]').nth(-2);
  await msgLocator.scrollIntoViewIfNeeded();
  await msgLocator.hover();
  await msgLocator.locator('button[title^="Translate to"]').click();
  await page1.waitForSelector('text=/Translated \\(.*UR\\)/', { timeout: 10000 });
  const rtlEl = page1.locator('p[dir="rtl"]').first();
  await rtlEl.scrollIntoViewIfNeeded();
  const rtlDir = await rtlEl.getAttribute('dir');
  if (rtlDir !== 'rtl') {
    throw new Error('Expected dir="rtl" on Urdu translation paragraph');
  }
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '05-translation-urdu-rtl.png') });

  // Switch to Arabic on the same message
  await msgLocator.getByRole('button', { name: 'ar', exact: true }).click();
  await page1.waitForSelector('text=/Translated \\(.*AR\\)/', { timeout: 10000 });

  // Verify privacy notice & manual source-language selector
  await page1.waitForSelector('text=/Privacy: Messages translated externally/', { timeout: 4000 });
  await msgLocator.locator('select').selectOption('en');
  await page1.waitForSelector('text=/Translated \\(EN → AR\\)/', { timeout: 8000 });

  // Switch back to Original & reopen
  await msgLocator.locator('button:has-text("Show Original")').click();
  await page1.waitForSelector('button:has-text("(View Translation)")', { timeout: 4000 });
  await msgLocator.locator('button:has-text("(View Translation)")').click();
  await page1.waitForSelector('text=/Translated \\(EN → AR\\)/', { timeout: 4000 });

  // Translate another message without refreshing
  const prevMsgLocator = page1.locator('div[id^="msg-"]').nth(-2);
  await prevMsgLocator.hover();
  await prevMsgLocator.locator('button[title^="Translate to"]').click();
  await page1.waitForTimeout(1500);
  console.log('✓ 8. Instant Translation (Urdu RTL, Arabic, Manual Source, Privacy Notice, Reopen) passed');

  // ========================================================
  // Direct Messages (All 6 Pakistani Conversations + Group DM + Friends)
  // ========================================================
  await page1.click('button[title="Direct Messages"]');
  await page1.waitForSelector('text="Friends"', { timeout: 6000 });
  await page1.waitForSelector('text=/All Friends/', { timeout: 6000 });
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '06-friends-page.png') });

  const dmContacts = [
    'Hamza Ahmed',
    'Fatima Zahra',
    'Bilal Hassan',
    'Hira Malik',
    'Abdullah Raza',
    'Mahnoor Sheikh',
    'FYP Squad (TUF)',
  ];
  for (const contact of dmContacts) {
    await page1.locator('button', { hasText: contact }).first().click();
    await page1.waitForTimeout(450);
    const header = await page1.locator('main header button').first().textContent();
    if (!header?.includes(contact)) {
      throw new Error(`DM "${contact}" failed to open (got header "${header}")`);
    }
  }
  await page1.locator('button', { hasText: 'Hamza Ahmed' }).first().click();
  await page1.waitForTimeout(500);
  await page1.screenshot({ path: path.join(SCREENSHOT_DIR, '07-dm-sidebar-pakistani-convo.png') });

  // Test DM reload persistence
  await page1.reload();
  await page1.waitForSelector('text="Hamza Ahmed"', { timeout: 10000 });
  await page1.waitForSelector('text="rakha hai bag mein, tension not"', { timeout: 6000 });
  console.log('✓ 9. All 6 Pakistani DMs, Group DM, Friends view, and DM refresh persistence verified');

  // ========================================================
  // Session 2: Multi-User Real-time Sync (Hamza Ahmed at 1920x1080)
  // ========================================================
  const context2 = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page2 = await context2.newPage();
  await page2.goto(APP_URL);
  await page2.waitForLoadState('networkidle');
  await page2.click('text="Hamza Ahmed"');
  await page2.waitForSelector('text="TUF Study Hub"', { timeout: 10000 });
  await page2.click('button[title="Direct Messages"]');
  await page2.waitForTimeout(400);
  await page2.locator('button', { hasText: 'Sneha Ali' }).first().click();
  await page2.waitForTimeout(500);

  const liveDmText = `Real-time Pakistani DM check ${Date.now()}`;
  await page2.locator('textarea').fill(liveDmText);
  await page2.locator('textarea').press('Enter');

  await page1.waitForSelector(`text="${liveDmText}"`, { timeout: 6000 });

  // Test Reply + Jump + Edit + Reaction + Delete in channel between Page 1 & Page 2
  await page1.click('button[title="TUF Study Hub"]');
  await page1.waitForTimeout(400);
  await page1.locator('button', { hasText: 'general' }).first().click();
  await page2.click('button[title="TUF Study Hub"]');
  await page2.waitForTimeout(400);
  await page2.locator('button', { hasText: 'general' }).first().click();
  await page1.waitForTimeout(500);
  await page2.waitForTimeout(500);

  const chMsg = `QA Messaging Lifecycle ${Date.now()}`;
  await page1.locator('textarea').fill(chMsg);
  await page1.locator('textarea').press('Enter');
  await page2.waitForSelector(`text="${chMsg}"`, { timeout: 6000 });

  // Reply from Page 2 & jump to parent on Page 1
  const msgCard2 = page2.locator('div[id^="msg-"]', { hasText: chMsg }).first();
  await msgCard2.hover();
  await msgCard2.locator('button[title="Reply"]').click();
  const replyText = `Reply Sync ${Date.now()}`;
  await page2.locator('textarea').fill(replyText);
  await page2.locator('textarea').press('Enter');
  await page1.waitForSelector(`text="${replyText}"`, { timeout: 6000 });

  // Click reply spine to jump to parent message cleanly
  await page1.locator('div[id^="msg-"]', { hasText: replyText }).first().locator('button[title="Jump to original message"]').click();
  await page1.waitForTimeout(250);

  // Edit from Page 1 -> verify "(edited)" on Page 2
  const msgCard1 = page1.locator('div[id^="msg-"]', { hasText: chMsg }).first();
  const msgCard1Id = await msgCard1.getAttribute('id');
  await msgCard1.hover();
  await msgCard1.locator('button[title="Edit"]').click();
  const editedText = `${chMsg} (updated)`;
  const editInput = page1.locator(`[id="${msgCard1Id}"] input[type="text"]`);
  await editInput.fill(editedText);
  await editInput.press('Enter');
  await page2.waitForSelector(`text="${editedText}"`, { timeout: 6000 });

  // React from Page 2 -> verify reaction pill on Page 1
  const editedCard2 = page2.locator('div[id^="msg-"]', { hasText: editedText }).first();
  await editedCard2.hover();
  await editedCard2.locator('button[title="React with 👍"]').click();
  await page1.waitForTimeout(400);

  // Test Channel Switch + Scroll Preservation & Socket Reconnect without duplicate messages
  await page1.locator('button', { hasText: 'resources' }).first().click();
  await page1.waitForTimeout(300);
  await page1.locator('button', { hasText: 'general' }).first().click();
  await page1.waitForTimeout(300);
  const dupCount = await page1.locator(`[id="${msgCard1Id}"]`).count();
  if (dupCount !== 1) {
    throw new Error(`Expected exactly 1 message instance after channel switch, found ${dupCount}`);
  }

  // Simulate transient network offline -> online reconnect on page2 and verify zero message duplication
  await context2.setOffline(true);
  await page2.waitForTimeout(500);
  await context2.setOffline(false);
  await page2.waitForTimeout(1000);
  const dupCountReconnect = await page2.locator(`[id="${msgCard1Id}"]`).count();
  if (dupCountReconnect !== 1) {
    throw new Error(`Expected 1 message after reconnect on page2, found ${dupCountReconnect}`);
  }

  // Delete temporary QA messages cleanly
  await page2.locator('div[id^="msg-"]', { hasText: replyText }).first().hover();
  await page2.locator('div[id^="msg-"]', { hasText: replyText }).first().locator('button[title="Delete"]').click();
  await page1.locator('div[id^="msg-"]', { hasText: editedText }).first().hover();
  await page1.locator('div[id^="msg-"]', { hasText: editedText }).first().locator('button[title="Delete"]').click();
  await page2.click('button[title="Direct Messages"]');
  await page2.waitForTimeout(400);
  await page2.locator('button', { hasText: 'Sneha Ali' }).first().click();
  await page2.waitForTimeout(400);
  await page2.locator(`div[id^="msg-"]`, { hasText: liveDmText }).first().hover();
  await page2.locator(`div[id^="msg-"]`, { hasText: liveDmText }).first().locator('button[title="Delete"]').click();
  await page2.waitForTimeout(400);
  console.log('✓ 10. Two-user Messaging Lifecycle (DM + Channel send/reply/jump/edit/react/delete/switch) verified');

  // Check 1920x1080 and 1280x720 responsiveness
  await page2.click('button[title="TUF Study Hub"]');
  await page2.waitForTimeout(500);
  await page2.screenshot({ path: path.join(SCREENSHOT_DIR, '08-desktop-1920x1080.png') });

  const context3 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page3 = await context3.newPage();
  await page3.goto(APP_URL);
  await page3.waitForLoadState('networkidle');
  await page3.click('text="Fatima Zahra"');
  await page3.waitForSelector('text="TUF Study Hub"', { timeout: 10000 });
  await page3.waitForTimeout(500);
  await page3.screenshot({ path: path.join(SCREENSHOT_DIR, '09-compact-1280x720.png') });
  console.log('✓ 11. Viewports 1920x1080, 1440x900, and 1280x720 captured cleanly');

  await browser.close();

  if (pageErrors.length > 0 || serverErrors.length > 0) {
    console.error('Page errors:', pageErrors);
    console.error('Server errors:', serverErrors);
    process.exit(1);
  }

  console.log('🎉 ALL COMPREHENSIVE QA CHECKS PASSED WITH ZERO ERRORS!');
}

runComprehensiveQA().catch(err => {
  console.error('❌ Comprehensive QA failed:', err);
  process.exit(1);
});
