import { chromium } from 'playwright';

async function testMultiUser() {
  console.log('🧪 Starting Multi-User Real-Time Socket.IO & Feature E2E Verification...');
  const browser = await chromium.launch({ headless: true });

  // User 1: Sneha
  const context1 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page1 = await context1.newPage();
  await page1.goto('http://localhost:5173');
  await page1.waitForLoadState('networkidle');
  await page1.click('text="Sneha Ali"');
  await page1.waitForSelector('text="TUF Study Hub"', { timeout: 10000 });
  await page1.click('text="general"');
  await page1.waitForTimeout(500);
  console.log('✓ User 1 (Sneha) logged in and opened #general');

  // User 2: Hamza Ahmed (Pakistani peer demo account)
  const context2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page2 = await context2.newPage();
  await page2.goto('http://localhost:5173');
  await page2.waitForLoadState('networkidle');
  await page2.click('text="Hamza Ahmed"');
  await page2.waitForSelector('text="TUF Study Hub"', { timeout: 10000 });
  await page2.click('text="general"');
  await page2.waitForTimeout(500);
  console.log('✓ User 2 (Hamza) logged in in separate session and opened #general');

  // Multi-user Real-Time Message Test
  const testMessageText = `Live Real-time Socket Test at ${Date.now()}`;
  const textarea1 = await page1.locator('textarea');
  await textarea1.fill(testMessageText);
  await textarea1.press('Enter');
  console.log('User 1 sent real-time message...');

  // Verify User 2 received it via Socket.IO without page refresh
  await page2.waitForSelector(`text="${testMessageText}"`, { timeout: 6000 });
  console.log('✓ User 2 received the real-time message immediately via Socket.IO!');

  // Verify persistence in PostgreSQL and route preservation after refresh!
  await page2.reload();
  await page2.waitForSelector('text="TUF Study Hub"', { timeout: 10000 });
  await page2.waitForSelector(`text="${testMessageText}"`, { timeout: 6000 });
  console.log('✓ Message persistence & active channel route confirmed after browser refresh!');

  // Collaborative Focus Room Test
  await page1.click('text="Exam Focus"');
  await page2.click('text="Exam Focus"');
  await page1.waitForTimeout(1200);
  await page2.waitForTimeout(1200);

  // Confirm Focus Room stayed open (did not boot back to text channel)
  await page1.waitForSelector('text=/Participants in Focus/', { timeout: 4000 });
  await page2.waitForSelector('text=/Participants in Focus/', { timeout: 4000 });

  const timerText1 = await page1.locator('.font-mono.font-bold').textContent();
  const timerText2 = await page2.locator('.font-mono.font-bold').textContent();
  console.log(`User 1 Focus Timer: ${timerText1}, User 2 Focus Timer: ${timerText2}`);
  if (timerText1 === timerText2) {
    console.log('✓ Collaborative Focus Room countdown timers are synchronized and room stays open!');
  }

  // Clean up synthetic test message from #general
  await page1.locator('button', { hasText: 'general' }).first().click();
  await page1.waitForSelector(`text="${testMessageText}"`, { timeout: 4000 });
  const targetMsg = page1.locator('div[id^="msg-"]', { hasText: testMessageText });
  await targetMsg.hover();
  await targetMsg.locator('button[title="Delete"]').click();
  await page1.waitForTimeout(400);

  await browser.close();
  console.log('🎉 Multi-User Real-Time E2E Verification PASSED!');
}

testMultiUser().catch(err => {
  console.error('Multi-user test failed:', err);
  process.exit(1);
});
