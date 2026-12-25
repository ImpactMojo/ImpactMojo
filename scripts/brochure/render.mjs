/* Print the brochure to PDF.
 * build.py runs this. By hand: node scripts/brochure/render.mjs OUT_DIR
 * Needs playwright-core. Fails if any page holds more than fits, because an
 * overfull page is cut off without a sign in the PDF. */
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function playwright() {
  for (const [from, name] of [[import.meta.url, 'playwright-core'], ['/', 'playwright']]) {
    try { return createRequire(from)(name); } catch (e) { /* try the next */ }
  }
  throw new Error('install playwright-core to print the brochure');
}
const { chromium } = playwright();
const dir = path.resolve(process.argv[2] || '.');
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage();
page.on('console', (m) => console.log('  space left at the foot, mm:', m.text()));
await page.goto(pathToFileURL(path.join(dir, 'brochure.html')).href);
await page.evaluate(() => document.fonts.ready);
const bad = await page.evaluate(() => {
  const mm = 96 / 25.4, out = [];
  document.querySelectorAll('.pg').forEach((p) => {
    const box = p.getBoundingClientRect(), foot = p.querySelector('footer');
    const floor = foot ? foot.getBoundingClientRect().top - 3 * mm : box.bottom - 10 * mm;
    p.querySelectorAll('h1,h2,h3,h4,p,small,li,.qr,.cal,.st,img').forEach((el) => {
      if (el.closest('footer,.dt')) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > floor + 0.5 || r.right > box.right - 8 * mm || r.left < box.left + 8 * mm) out.push(`${p.id}: "${(el.textContent.trim() || el.tagName).slice(0, 50)}" runs past the page by ${((r.bottom - floor) / mm).toFixed(1)} mm`);
    });
    const last = Math.max(...[...p.querySelectorAll('p,li,img,small')].filter((el) => !el.closest('footer,.fan,.dt')).map((el) => el.getBoundingClientRect().bottom));
    console.log(p.id, ((floor - last) / mm).toFixed(0));
  });
  return out;
});
if (bad.length) { console.error('FAIL\n' + bad.join('\n')); await browser.close(); process.exit(1); }
const pdf = path.join(dir, 'impactmojo-brochure.pdf');
await page.pdf({ path: pdf, width: '210mm', height: '297mm', printBackground: true });
await browser.close();
console.log('wrote ' + pdf);
