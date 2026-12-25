/* Print scripts/sales/workshop-brief.html to the one-page PDF that
 * workshops.html offers. Run after changing a price or a term on that page:
 *   CHROME=<chromium> node scripts/sales/render-workshop-brief.mjs
 * It stops if the text runs into the footer, which would be cut off in print. */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

function playwright() {
  for (const [from, name] of [[import.meta.url, 'playwright-core'], ['/', 'playwright']]) {
    try { return createRequire(from)(name); } catch (e) { /* try the next */ }
  }
  throw new Error('install playwright-core to print the summary');
}
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '../../assets/downloads/impactmojo-team-workshop.pdf');
const browser = await playwright().chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
await page.goto(pathToFileURL(path.join(here, 'workshop-brief.html')).href);
await page.evaluate(() => document.fonts.ready);
const spare = await page.evaluate(() => document.querySelector('footer').getBoundingClientRect().top - document.querySelector('main').getBoundingClientRect().bottom);
if (spare < 8) { await browser.close(); throw new Error(`text runs into the footer (${Math.round(spare)}px left)`); }
await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true });
await browser.close();
console.log(`wrote ${path.relative(process.cwd(), out)}, ${Math.round(spare)}px spare above the footer`);
