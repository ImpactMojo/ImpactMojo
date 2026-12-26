// The top bar is the same on every page: items, order, typeface, colours, and it
// stays at the top when the page scrolls. Faults of 25 December 2026 (#1537).
//   python3 -m http.server 8231 &   node tests/bar-consistency.mjs
import { createRequire } from 'module';
const need = createRequire(import.meta.url);
let pw; try { pw = need('playwright'); } catch { try { pw = need('playwright-core'); } catch { pw = createRequire('/')('playwright'); } }
const BASE = process.env.BAR_URL || 'http://localhost:8231';
const PAGES = ['/', '/blog.html', '/about.html', '/catalog.html', '/field-radio.html', '/premium.html', '/coaching.html', '/products.html',
  '/Games/', '/Games/commons-crisis-game.html', '/courses/mel/', '/101-courses/dev-economics.html', '/Labs/', '/BookSummaries/',
  '/DeepDives/', '/impactlex/', '/explorers.html', '/nfhs.html', '/theories/', '/fundamentals/', '/timelines/', '/handouts.html', '/law-guides/', '/404.html'];
const browser = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const seen = {}, bad = [];
const jobs = PAGES.flatMap(p => ['light', 'dark'].map(t => [p, t]));
await Promise.all([...Array(6)].map(async () => {
  for (let j; (j = jobs.shift());) {
    const [path, theme] = j;
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 720 }, colorScheme: theme });
    const page = await ctx.newPage();
    try {
      await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForSelector('.im-sc-bar', { timeout: 15000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      await page.evaluate(() => window.scrollTo(0, 700));
      // The current page's item is marked. Measure every item at rest, so an item
      // with a colour of its own (Products) is compared on its own page as well.
      await page.evaluate(() => document.querySelectorAll('.im-sc-nav [data-current], .im-sc-nav [aria-current]').forEach(e => { e.removeAttribute('data-current'); e.removeAttribute('aria-current'); }));
      await page.waitForTimeout(400);
      const got = await page.evaluate(() => {
        const bar = document.querySelector('.im-sc-bar');
        const look = e => { const s = getComputedStyle(e); return [s.fontFamily.split(',')[0], s.fontSize, s.fontWeight].join(' '); };
        const items = [...bar.querySelectorAll('.im-sc-nav > *')].map(e => (e.querySelector('button') || e));
        const ink = e => getComputedStyle(e).color;
        return { top: Math.round(bar.getBoundingClientRect().top), wide: bar.scrollWidth > bar.clientWidth, look: JSON.stringify({
          items: items.map(e => e.textContent.trim() + ' ' + look(e)),
          inks: [...items, bar.querySelector('.im-sc-crumb'), bar.querySelector('.im-sc-acct')].map(ink).filter((v, i, a) => a.indexOf(v) === i) }) };
      });
      if (got.top !== 0) bad.push(`${path} ${theme}: the bar is ${got.top}px from the top after scrolling`);
      if (got.wide) bad.push(`${path} ${theme}: the bar is wider than the window`);
      if (!seen[theme]) seen[theme] = {};
      (seen[theme][got.look] ||= []).push(path);
    } catch (e) { bad.push(`${path} ${theme}: ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
}));
await browser.close();
for (const t in seen) {
  const kinds = Object.entries(seen[t]).sort((a, b) => b[1].length - a[1].length);
  kinds.slice(1).forEach(([look, pages]) => bad.push(`${t}: ${pages.join(', ')} differ\n   ${look}\n   most pages: ${kinds[0][0]}`));
}
if (bad.length) { console.error('FAIL\n' + bad.join('\n')); process.exit(1); }
console.log(`PASS: the bar is the same on ${PAGES.length} pages in both themes`);
