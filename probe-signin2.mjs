import { chromium } from 'playwright';

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE:', m.text().slice(0, 220)); });
page.on('pageerror', (e) => console.log('PAGEERROR:', String(e).slice(0, 220)));
page.on('popup', async (p) => {
  console.log('POPUP:', p.url().slice(0, 160));
  try { console.log('POPUP TEXT:', (await p.locator('body').innerText({ timeout: 4000 })).slice(0, 400)); } catch (e) {}
});
await page.goto('https://atmos-in-weather.vercel.app/');
await page.waitForTimeout(3500);
console.log('clicking Continue with Google...');
await page.click('#googleBtn');
try {
  await page.waitForURL('**accounts.google.com/**', { timeout: 15000 });
  console.log('NAVIGATED to Google:', page.url().slice(0, 300));
  await page.waitForTimeout(2500);
  const text = await page.locator('body').innerText().catch(() => '');
  console.log('GOOGLE PAGE TEXT:', text.replace(/\s+/g, ' ').slice(0, 500));
  await page.screenshot({ path: 'C:/Users/Akshay/AppData/Local/Temp/opencode/signin-google-page.png' });
} catch (e) {
  console.log('NO NAVIGATION to Google within 15s. URL now:', page.url().slice(0, 200));
  const toast = await page.locator('#toastText').textContent().catch(() => '');
  console.log('toast:', toast);
  await page.screenshot({ path: 'C:/Users/Akshay/AppData/Local/Temp/opencode/signin-stuck.png' });
}
await browser.close();
console.log('done');
