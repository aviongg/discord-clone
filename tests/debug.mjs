import { chromium } from 'playwright';

async function debug() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on('request', req => console.log('REQ:', req.method(), req.url()));
  page.on('response', res => console.log('RES:', res.status(), res.url()));
  page.on('console', msg => console.log('BROWSER LOG:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('BROWSER ERROR:', err.message));

  await page.goto('http://localhost:5173');
  await page.waitForTimeout(1000);
  console.log('Current URL:', page.url());

  console.log('Clicking Sneha Ali button...');
  await page.click('text="Sneha Ali"');
  await page.waitForTimeout(3000);

  const bodyText = await page.locator('body').innerText();
  console.log('BODY TEXT PREVIEW:');
  console.log(bodyText.slice(0, 400));

  await browser.close();
}

debug().catch(console.error);
