import { chromium } from 'playwright';

async function testAISummary() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on('console', msg => console.log('LOG:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('ERR:', err.message));

  await page.goto('http://localhost:5173');
  await page.click('text="Sneha Ali"');
  await page.waitForSelector('text="NUST Study Hub"');
  await page.locator('button:has-text("general")').first().click();
  await page.waitForTimeout(1000);

  console.log('Clicking AI Summary button...');
  await page.locator('button[title="Summarize with AI Chat Assistant"]').click();
  await page.waitForTimeout(1500);

  const modalHeader = await page.locator('h2').allInnerTexts();
  console.log('All H2 headers on page:', modalHeader);

  await browser.close();
}

testAISummary().catch(console.error);
