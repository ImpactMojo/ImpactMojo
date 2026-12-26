/* Take the pictures for walkthrough.html, write the page and print its PDF.
 *
 *   node scripts/walkthrough/capture.mjs [BASE]        everything
 *   node scripts/walkthrough/capture.mjs [BASE] --pdf  the page and the PDF, with the pictures as they are
 *
 * BASE is a server of this repository, http://localhost:8231 by default. Needs
 * playwright-core or playwright. Each picture is taken in both themes. */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function playwright() {
  for (const [from, name] of [[import.meta.url, 'playwright-core'], ['/', 'playwright']]) {
    try { return createRequire(from)(name); } catch (e) { /* try the next */ }
  }
  throw new Error('install playwright-core to take the pictures');
}
const { chromium } = playwright();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SHOTS = path.join(ROOT, 'assets/images/walkthrough');
const PDF = path.join(ROOT, 'assets/downloads/impactmojo-walkthrough.pdf');
const args = process.argv.slice(2);
const BASE = args.find((a) => a.startsWith('http')) || 'http://localhost:8231';
const python = (...a) => execFileSync('python3', [path.join(ROOT, 'scripts/build-walkthrough.py'), ...a], { encoding: 'utf8' });

/* name, page and size of the picture. `at` is what to bring to the top, `slide` the
   heading of the slide to show (its left half, so that it can be read), and `bare` hides the site's bar. */
const PAGES = [
  { name: 'home', url: '/', w: 1600, h: 1000 },
  { name: 'law', url: '/law-guides/', w: 1600, h: 1000 },
  { name: 'shelf', url: '/BookSummaries/', w: 1600, h: 540, at: 'main img.cov', bare: true },
  { name: 'deck-1', url: '/101-courses/survey-design.html', w: 1280, h: 880, slide: 'A questionnaire has a beginning' },
  { name: 'deck-2', url: '/101-courses/causal-inference.html', w: 1280, h: 880, slide: 'bicycles for girls' },
];

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
async function open(theme, width, height, scale) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: theme, reducedMotion: 'reduce' });
  await ctx.addInitScript((t) => {
    localStorage.setItem('im-analytics-consent', 'denied');
    for (const k of ['im-theme', 'impactmojo-theme', 'theme', 'imx_theme']) localStorage.setItem(k, t);
  }, theme);
  return ctx;
}
async function webp(page, png) {
  const b64 = await page.evaluate(async (src) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + src; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    c.getContext('2d').drawImage(im, 0, 0);
    return c.toDataURL('image/webp', 0.82).split(',')[1];
  }, png.toString('base64'));
  return Buffer.from(b64, 'base64');
}

if (!args.includes('--pdf')) {
  mkdirSync(SHOTS, { recursive: true });
  for (const p of PAGES) for (const theme of ['light', 'dark']) {
    const ctx = await open(theme, 1280, p.slide ? 800 : Math.round(1280 * p.h / p.w), p.slide ? 2 : p.w / 1280);
    const page = await ctx.newPage();
    const res = await page.goto(BASE + p.url, { waitUntil: 'load' });
    if (!res.ok()) throw new Error(`${p.url} answered ${res.status()}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);
    if (p.bare || p.slide) await page.addStyleTag({ content: 'body>header,.im-sc-bar,#nav{display:none!important}' });
    let clip;
    if (p.at) {
      const y = await page.evaluate((s) => { const el = document.querySelector(s); return el ? el.getBoundingClientRect().top + scrollY : -1; }, p.at);
      if (y < 0) throw new Error(`${p.url} has nothing matching ${p.at}`);
      await page.evaluate((v) => scrollTo(0, v), y - 34);
      await page.waitForTimeout(500);
    }
    if (p.slide) {
      clip = await page.evaluate(({ find, h }) => {
        const all = [...document.querySelectorAll('.slide')], s = all.find((x) => x.textContent.includes(find));
        if (!s) return null;
        all.forEach((x) => x.classList.toggle('active', x === s));
        const c = s.querySelector('.slide-content').getBoundingClientRect();
        const w = c.width / 2;
        return { x: c.x, y: c.y, width: w, height: w * h / 1280 };
      }, { find: p.slide, h: p.h });
      if (!clip) throw new Error(`${p.url} has no slide headed "${p.slide}"`);
      await page.waitForTimeout(500);
    }
    const png = await page.screenshot(clip ? { clip } : {});
    const blank = await ctx.newPage();
    writeFileSync(path.join(SHOTS, `${p.name}-${theme}.webp`), await webp(blank, png));
    console.log(`  ${p.name}-${theme}.webp`);
    await ctx.close();
  }
}

process.stdout.write(python());
const ctx = await open('light', 1280, 800, 1);
const page = await ctx.newPage();
await page.goto(`${BASE}/walkthrough.html`, { waitUntil: 'load' });
await page.emulateMedia({ media: 'print', colorScheme: 'light' });
/* Pictures wait until they are scrolled to, so ask for the light ones now. */
await page.evaluate(async () => {
  const im = [...document.querySelectorAll('.slide img:not(.s-dark)')];
  im.forEach((i) => { i.loading = 'eager'; });
  await Promise.all([...im.map((i) => i.decode()), document.fonts.ready]);
});
const over = await page.evaluate(() => [...document.querySelectorAll('.slide')].flatMap((s) => {
  const b = s.getBoundingClientRect();
  return [...s.querySelectorAll('h1,h2,h3,p,li,dt,dd,td,th,svg')].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width && (r.bottom > b.bottom - 14 || r.top < b.top + 10 || r.right > b.right + 1);
  }).map((e) => `${s.id}: ${(e.textContent.trim() || e.tagName).slice(0, 50)}`);
}));
if (over.length) { console.error('FAIL - these run past the slide:\n  ' + over.join('\n  ')); await browser.close(); process.exit(1); }
mkdirSync(path.dirname(PDF), { recursive: true });
await page.pdf({ path: PDF, width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });
await browser.close();
const pdf = createHash('sha256').update(readFileSync(PDF)).digest('hex').slice(0, 16);
writeFileSync(path.join(ROOT, 'scripts/walkthrough/pdf.json'), JSON.stringify({ slides: python('--mark').trim(), pdf }) + '\n');
console.log(`wrote ${path.relative(ROOT, PDF)} (${Math.round(readFileSync(PDF).length / 1024)} KB)`);
process.stdout.write(python('--check'));
