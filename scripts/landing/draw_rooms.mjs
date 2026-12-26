// Draws the covers and sheets that scripts/landing/build_rooms.py asks for.
//   node scripts/landing/draw_rooms.mjs
// Needs playwright-core, and CHROME when Chromium is not where it is looked for.
// A picture's name holds a hash of its drawing, so only new or changed ones are
// drawn, and a file no page asks for is deleted. A handout is printed to PDF and one
// page of it is kept, which needs pdftoppm (poppler-utils).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const pics = JSON.parse(execFileSync('python3', [join(root, 'scripts/landing/build_rooms.py'), '--art'], { maxBuffer: 1 << 28 }));
const wanted = new Set(pics.map((p) => p.file));
const dir = 'assets/images/landing/rooms';
let gone = 0;
for (const kind of existsSync(join(root, dir)) ? readdirSync(join(root, dir)) : [])
  for (const f of readdirSync(join(root, dir, kind)))
    if (!wanted.has(`${dir}/${kind}/${f}`)) { unlinkSync(join(root, dir, kind, f)); gone++; }

const todo = pics.filter((p) => !existsSync(join(root, p.file)));
if (todo.length) {
  const font = (family, file) => `@font-face{font-family:"${family}";font-weight:200 900;src:url(data:font/woff2;base64,${readFileSync(join(root, 'assets/fonts', file)).toString('base64')})}`;
  const css = font('Book', 'amaranth-700.woff2') + font('BookX', 'inter-var-ext.woff2') +
    font('Label', 'inter-var.woff2') + font('LabelX', 'inter-var-ext.woff2') +
    'body{margin:0}svg{display:block;width:100%;height:100%;font-family:Book,BookX}.an{font-family:Label,LabelX}#p{overflow:hidden}';
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  await page.setContent(`<style>${css}</style><div id="p"></div>${['Book', 'BookX', 'Label', 'LabelX'].map((f) => `<p style="font-family:${f}">a\u0101</p>`).join('')}`);
  await page.evaluate(() => document.fonts.ready);
  const cdp = await page.context().newCDPSession(page);
  // Print the handouts first, several at a time, from the files on disk.
  const sheets = todo.filter((p) => p.sheet), tmp = mkdtempSync(join(tmpdir(), 'sheets-'));
  const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', woff2: 'font/woff2', json: 'application/json', png: 'image/png', webp: 'image/webp' };
  const site = await browser.newContext();
  await site.route('**/*', (r) => {
    const u = new URL(r.request().url()), f = join(root, decodeURIComponent(u.pathname));
    if (u.host !== 'sheet.test' || !f.startsWith(root) || !existsSync(f)) return r.abort();
    return r.fulfill({ body: readFileSync(f), contentType: types[f.split('.').pop()] || 'application/octet-stream' });
  });
  let next = 0;
  await Promise.all([...Array(6)].map(async () => {
    const tab = await site.newPage();
    while (next < sheets.length) {
      const p = sheets[next++], pdf = join(tmp, `${next}.pdf`);
      await tab.goto('https://sheet.test/' + encodeURI(p.sheet), { waitUntil: 'load' });
      await tab.evaluate(() => document.fonts.ready);
      await tab.pdf({ path: pdf, format: 'A4', preferCSSPageSize: true, printBackground: true });
      execFileSync('pdftoppm', ['-f', String(p.page), '-l', String(p.page), '-singlefile', '-png', '-scale-to-x', String(p.w * 2), '-scale-to-y', String(p.h * 2), pdf, pdf]);
      p.svg = `<img style="display:block;width:100%;height:100%" src="data:image/png;base64,${readFileSync(pdf + '.png').toString('base64')}">`;
    }
  }));
  rmSync(tmp, { recursive: true });
  for (const p of todo) {
    await page.evaluate((q) => { const e = document.getElementById('p'); e.style.cssText = `width:${q.w}px;height:${q.h}px`; e.innerHTML = q.svg; return Promise.all([...e.querySelectorAll('img')].map((i) => i.decode())); }, p);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 80, clip: { x: 0, y: 0, width: p.w, height: p.h, scale: 1 } });
    mkdirSync(dirname(join(root, p.file)), { recursive: true });
    writeFileSync(join(root, p.file), Buffer.from(shot.data, 'base64'));
  }
  await browser.close();
}
console.log(`${todo.length} drawn, ${gone} deleted, ${pics.length} in use`);
