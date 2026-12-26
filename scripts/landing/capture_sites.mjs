// Takes the pictures of the sites on live-projects.html again, from the live sites.
//   node scripts/landing/capture_sites.mjs [name ...]      e.g. devdata-practice
// Each address is read from live-projects.html. The top bar comes from js/site-chrome.js
// here, so a menu change shows before the sister sites are deployed. Needs playwright-core,
// and CHROME when Chromium is not where it is looked for. Look at every picture afterwards.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const html = readFileSync(join(root, 'live-projects.html'), 'utf8');
const only = process.argv.slice(2);
const sites = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>\s*<img [^>]*src="\/?assets\/images\/sites\/([\w-]+)\.webp/g)]
  .map((m) => ({ url: new URL(m[1], 'https://www.impactmojo.in/').href, name: m[2] }))
  .filter((s) => !only.length || only.includes(s.name));
if (!sites.length) throw new Error('no site matched');

const bar = readFileSync(join(root, 'js/site-chrome.js'), 'utf8');
const proxy = process.env.HTTPS_PROXY;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', ...(proxy && { proxy: { server: proxy } }) });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1080 }, colorScheme: 'light', serviceWorkers: 'block' });
await ctx.addInitScript(() => { try { localStorage.setItem('im-analytics-consent', 'denied'); } catch (e) {} });
await ctx.route(/\/site-chrome\.js(\?|$)/, (r) => r.fulfill({ body: bar, contentType: 'text/javascript' }));
let failed = 0, next = 0;
await Promise.all([...Array(5)].map(async () => {
  while (next < sites.length) {
    const s = sites[next++], page = await ctx.newPage();
    try {
      const r = await page.goto(s.url, { waitUntil: 'load', timeout: 40000 });
      if (!r.ok()) throw new Error('answered ' + r.status());
      await page.waitForSelector('.im-sc-bar', { timeout: 10000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(4000);
      const cdp = await ctx.newCDPSession(page);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 82, clip: { x: 0, y: 0, width: 1440, height: 1080, scale: 1200 / 1440 } });
      writeFileSync(join(root, 'assets/images/sites', s.name + '.webp'), Buffer.from(shot.data, 'base64'));
      console.log(s.name, page.url());
    } catch (e) { failed++; console.log('FAIL', s.name, e.message.split('\n')[0]); }
    await page.close();
  }
}));
await browser.close();
process.exit(failed ? 1 : 0);
