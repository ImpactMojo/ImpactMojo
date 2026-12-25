/* Print the brochure to PDF.
 *   CHROME=/path/to/chromium node scripts/brochure/render.mjs OUT_DIR
 * Needs playwright-core. Fails if any panel holds more than fits, because an
 * overfull panel is cut off without a sign in the PDF. */
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const dir = path.resolve(process.argv[2] || '.');
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
const page = await browser.newPage();
await page.goto(pathToFileURL(path.join(dir, 'brochure.html')).href);
await page.evaluate(() => document.fonts.ready);
const bad = await page.evaluate(() => {
  const mm = 96 / 25.4, out = [];
  document.querySelectorAll('.pn').forEach((p) => {
    const box = p.getBoundingClientRect(), name = p.className;
    p.querySelectorAll('h1,h2,h3,p,small,li,.qr,.cal,.st').forEach((el) => {
      const r = el.getBoundingClientRect();
      const gap = Math.min(r.left - box.left, box.right - r.right, r.top - box.top, box.bottom - r.bottom) / mm;
      if (gap < 6) out.push(`${name}: "${el.textContent.trim().slice(0, 40)}" is ${gap.toFixed(1)} mm from the edge of its panel`);
    });
  });
  // On the first panel inside, the list must end above the two figures under it.
  const list = document.querySelector('.cg').getBoundingClientRect(), two = document.querySelector('.two').getBoundingClientRect();
  if (list.bottom > two.top) out.push('the course list runs into the figures under it');
  return out;
});
if (bad.length) { console.error('FAIL\n' + bad.join('\n')); await browser.close(); process.exit(1); }
const pdf = path.join(dir, 'impactmojo-brochure.pdf');
await page.pdf({ path: pdf, width: '297mm', height: '210mm', printBackground: true });
await browser.close();
console.log('wrote ' + pdf);
