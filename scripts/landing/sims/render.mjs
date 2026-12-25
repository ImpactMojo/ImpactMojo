// Draws the pictures on Games/index.html into assets/images/landing/games/.
//   CHROME=<chromium> node scripts/landing/sims/render.mjs [slug ...]
// Then run scripts/landing/build_games_studios.py. Needs playwright-core.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import scenes from './scenes.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const font = readFileSync(root + '/assets/fonts/inter-var.woff2').toString('base64');
const ext = readFileSync(root + '/assets/fonts/inter-var-ext.woff2').toString('base64');
const want = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
const page = await b.newPage({ viewport: { width: 960, height: 480 } });
await page.setContent(`<style>@font-face{font-family:I;font-weight:100 900;src:url(data:font/woff2;base64,${font})}@font-face{font-family:J;font-weight:100 900;src:url(data:font/woff2;base64,${ext})}body{margin:0;font-family:I,J}svg{display:block;width:960px;height:480px}</style><p>a?</p><p style="font-family:J">₹</p><div></div>`);
await page.evaluate(() => document.fonts.ready);
const cdp = await page.context().newCDPSession(page);
for (const [k, svg] of Object.entries(scenes)) {
  if (want.length && !want.includes(k)) continue;
  await page.evaluate((s) => { document.body.innerHTML = s; }, svg);
  const shot = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 88 });
  writeFileSync(`${root}/assets/images/landing/games/${k}.webp`, Buffer.from(shot.data, 'base64'));
}
await b.close();
console.log((want.length || Object.keys(scenes).length) + ' drawn');
