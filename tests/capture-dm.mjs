import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:5173');
  await page.click('text="Sneha Ali"');
  await page.waitForSelector('text="NUST Study Hub"');
  await page.click('button[title="Direct Messages"]');
  await page.waitForTimeout(800);
  const msgButton = page.locator('button[title="Send Direct Message"]').first();
  if (await msgButton.isVisible()) {
    await msgButton.click();
    await page.waitForTimeout(1000);
  }
  await page.screenshot({ path: 'docs/screenshots/04-direct-messages.png' });
  console.log('✓ Captured 04-direct-messages.png');
  await browser.close();
}

run().catch(console.error);
