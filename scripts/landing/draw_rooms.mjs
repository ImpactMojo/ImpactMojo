// Draws the covers and sheets that scripts/landing/build_rooms.py asks for.
//   node scripts/landing/draw_rooms.mjs
// Needs playwright-core, and CHROME when Chromium is not where it is looked for.
// A picture's name holds a hash of its drawing, so only new or changed ones are
// drawn, and a file no page asks for is deleted.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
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
  const css = font('Book', 'source-serif-4-var.woff2') + font('BookX', 'source-serif-4-var-ext.woff2') +
    font('Label', 'inter-var.woff2') + font('LabelX', 'inter-var-ext.woff2') +
    'body{margin:0}svg{display:block;width:100%;height:100%;font-family:Book,BookX}.an{font-family:Label,LabelX}#p{overflow:hidden}';
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  await page.setContent(`<style>${css}</style><div id="p"></div>${['Book', 'BookX', 'Label', 'LabelX'].map((f) => `<p style="font-family:${f}">a\u0101</p>`).join('')}`);
  await page.evaluate(() => document.fonts.ready);
  const cdp = await page.context().newCDPSession(page);
  for (const p of todo) {
    await page.evaluate((q) => { const e = document.getElementById('p'); e.style.cssText = `width:${q.w}px;height:${q.h}px`; e.innerHTML = q.svg; }, p);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 80, clip: { x: 0, y: 0, width: p.w, height: p.h, scale: 1 } });
    mkdirSync(dirname(join(root, p.file)), { recursive: true });
    writeFileSync(join(root, p.file), Buffer.from(shot.data, 'base64'));
  }
  await browser.close();
}
console.log(`${todo.length} drawn, ${gone} deleted, ${pics.length} in use`);
