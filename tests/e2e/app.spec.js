import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

const fixture = (name) => readFileSync(new URL(`../fixtures/${name}.json`, import.meta.url), 'utf8');
const AQ = fixture('air-quality');

async function mockApis(page, forecastFixture) {
  const json = (body) => ({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body });
  await page.route('**tile.openstreetmap.org/**', (r) => r.abort());
  await page.route('**tilecache.rainviewer.com/**', (r) => r.abort());
  await page.route('**api.rainviewer.com/**', (r) => r.fulfill(json('{"radar":{"past":[],"nowcast":[]}}')));
  await page.route('**://air-quality-api.open-meteo.com/**', (r) => r.fulfill(json(AQ)));
  await page.route('**://geocoding-api.open-meteo.com/**', (r) =>
    r.fulfill(json('{"results":[{"name":"Berlin","latitude":52.52,"longitude":13.41,"country":"Germany"}]}'))
  );
  await page.route('**://api.open-meteo.com/**', (r) => r.fulfill(json(forecastFixture)));
  await page.route('**/api/auth**', (r) => {
    const u = r.request().url();
    if (u.includes('action=config')) return r.fulfill(json('{"clientId":"test-client-id"}'));
    if (u.includes('action=stats')) return r.fulfill(json('{"total":1001,"base":1000}'));
    if (u.includes('action=prefs')) return r.fulfill(json('{"prefs":null}'));
    if (r.request().method() === 'POST') return r.fulfill(json('{"ok":true}'));
    return r.fulfill({
      status: 401,
      contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: '{"error":"not signed in"}'
    });
  });
  await page.route('**/api/trip-plan', (r) =>
    r.fulfill(
      json(
        JSON.stringify({
          plan: '## Day 1 in Berlin\nArrive and settle in; light rain eases by evening.\n\n- Pack layers for cool mornings\n- Keep the umbrella handy'
        })
      )
    )
  );
  await page.route('**/api/trip-pdf', (r) =>
    r.fulfill({
      contentType: 'application/pdf',
      headers: { 'Content-Disposition': 'attachment; filename="atmos-trip-berlin.pdf"' },
      body: '%PDF-1.4 fake'
    })
  );
}

const skyClass = (page) => page.evaluate(() => document.getElementById('sky').className);
const shot = (page, name) => page.screenshot({ path: `media/${name}.png` });

test('sunny day scene (Los Angeles fixture)', async ({ page }) => {
  await mockApis(page, fixture('sun'));
  await page.goto('/?lat=34.05&lon=-118.24&name=Los%20Angeles');
  await expect(page.locator('#locName')).toHaveText('Los Angeles');
  await expect(page.locator('#condText')).toHaveText('Clear sky');
  expect(await skyClass(page)).toMatch(/sky-clear-(day|dusk)/);
  await shot(page, 'sun');
});

test('rain scene (Rovaniemi fixture)', async ({ page }) => {
  await mockApis(page, fixture('rain'));
  await page.goto('/?lat=66.5&lon=25.7&name=Rovaniemi');
  await expect(page.locator('#condText')).toHaveText('Light rain');
  expect(await skyClass(page)).toContain('sky-rain');
  await shot(page, 'rain');
});

test('snow scene (Juneau fixture)', async ({ page }) => {
  await mockApis(page, fixture('snow'));
  await page.goto('/?lat=58.3&lon=-134.42&name=Juneau');
  await expect(page.locator('#condText')).toHaveText('Light snow');
  expect(await skyClass(page)).toContain('sky-snow');
  await shot(page, 'snow');
});

test('clear night + moon scene (Mumbai fixture)', async ({ page }) => {
  await mockApis(page, fixture('night'));
  await page.goto('/?lat=19.076&lon=72.8777&name=Mumbai');
  await expect(page.locator('#condText')).toHaveText('Clear sky');
  expect(await skyClass(page)).toContain('sky-clear-night');
  await expect(page.locator('#moonInfo')).not.toHaveText('—');
  await shot(page, 'night');
});

test('mobile 390px: no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApis(page, fixture('night'));
  await page.goto('/?lat=19.076&lon=72.8777&name=Mumbai');
  await expect(page.locator('#condText')).toHaveText('Clear sky');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await shot(page, 'mobile-390');
});

test('a11y: no critical/serious axe violations (night scene)', async ({ page }) => {
  await mockApis(page, fixture('night'));
  await page.goto('/?lat=19.076&lon=72.8777&name=Mumbai');
  await expect(page.locator('#condText')).toHaveText('Clear sky');
  // Wait for entrance animations to settle (mid-transition opacity skews contrast).
  await page.waitForFunction(() => document.querySelectorAll('.reveal:not(.in)').length === 0);
  await page.waitForTimeout(1000);
  // Radar map internals (Leaflet) are third-party DOM — excluded.
  const results = await new AxeBuilder({ page }).exclude('#radarMap').analyze();
  const blocking = results.violations.filter((v) => ['critical', 'serious'].includes(v.impact));
  expect(blocking.map((v) => v.id)).toEqual([]);
});

test('help popover opens from info button and closes', async ({ page }) => {
  await mockApis(page, fixture('night'));
  await page.goto('/?lat=19.076&lon=72.8777&name=Mumbai');
  await expect(page.locator('#condText')).toHaveText('Clear sky');
  await page.locator('[data-help="radar"]').click();
  await expect(page.locator('#helpModal')).toBeVisible();
  await expect(page.locator('#helpTitle')).toHaveText('Rain radar');
  await expect(page.locator('#helpBody')).toContainText('Click anywhere');
  await page.click('#helpClose');
  await expect(page.locator('#helpModal')).toBeHidden();
});

test('google button and signed-up counter render', async ({ page }) => {
  await mockApis(page, fixture('night'));
  await page.goto('/?lat=19.076&lon=72.8777&name=Mumbai');
  await expect(page.locator('#condText')).toHaveText('Clear sky');
  await expect(page.locator('#googleBtn')).toBeVisible();
  await expect(page.locator('#userCount')).toHaveText('1,001');
});

test('smart-alert prefs save locally; trip planner renders days', async ({ page }) => {
  await mockApis(page, fixture('night'));
  await page.goto('/?lat=19.076&lon=72.8777&name=Mumbai');
  await expect(page.locator('#condText')).toHaveText('Clear sky');
  await page.fill('#wakeTime', '06:30');
  await page.click('#setHomeBtn');
  await page.fill('#workCity', 'Berlin');
  await page.click('#setWorkSearchBtn');
  await expect(page.locator('#workName')).toHaveText('Berlin');
  await page.click('#savePrefsBtn');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('atmos-alert-prefs')));
  expect(saved.wake).toBe('06:30');
  expect(saved.home?.name).toBe('Mumbai');
  expect(saved.work?.name).toBe('Berlin');
  await page.fill('#tripCity', 'Berlin');
  await expect(page.locator('#tripResults .result[data-i="0"]')).toBeVisible();
  await page.locator('#tripResults .result[data-i="0"]').click();
  await expect(page.locator('#tripCity')).toHaveValue(/Berlin/);
  await page.click('#tripGenBtn');
  await expect(page.locator('.trip-day')).toHaveCount(3);
  await expect(page.locator('#tripOut')).toContainText('Pack:');
  await expect(page.locator('#tripAI h2')).toContainText('Day 1 in Berlin');
  await expect(page.locator('#tripAI li').first()).toContainText('Pack layers for cool mornings');
  await expect(page.locator('.print-btn')).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('.print-btn').click()]);
  expect(download.suggestedFilename()).toBe('atmos-trip-berlin.pdf');
  await shot(page, 'trip');
});
