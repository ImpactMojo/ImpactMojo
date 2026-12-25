#!/usr/bin/env node
// Draws the figures in figures.mjs to assets/images/blog/<slug>/figure-N.webp.
//   CHROME=/path/to/chrome node scripts/blog-figures/render.mjs [slug or slug/figure-N ...]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { figures } from './figures.mjs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const root = new URL('../../', import.meta.url).pathname;
const face = (f, r) => `@font-face{font-family:Ro;font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(new URL('fonts/' + f, import.meta.url)).toString('base64')}) format('woff2');unicode-range:${r}}`;
const css = face('roboto-latin-wght-normal.woff2', 'U+0000-00FF,U+2000-206F') + face('roboto-latin-ext-wght-normal.woff2', 'U+0100-02BA,U+20A0-20C0')
  + `*{margin:0;box-sizing:border-box}body{width:720px}svg text{font-family:Ro}#fig{width:720px;padding:46px 40px 44px;background:#fff;color:#444;font:400 29px/1.3 Ro}
  h1{font:700 42px/1.18 Ro;text-align:center;margin:0 0 34px;text-wrap:balance}b{font-weight:600;font-size:34px;line-height:1.2}b+p{margin-top:4px}.row{display:flex;flex-direction:column;justify-content:center}.note{font-size:28px;margin-top:24px;text-align:center;color:#555}`;
const want = process.argv.slice(2);
const b = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 720, height: 900 }, deviceScaleFactor: 2 });
let bad = 0;
for (const [k, { draw }] of Object.entries(figures)) {
  if (want.length && !want.some(w => k === w || k.startsWith(w + '/'))) continue;
  await p.setContent(`<style>${css}</style>${draw()}`);
  await p.evaluate(() => document.fonts.ready);
  // Text that runs out of its picture, or type too small for a phone, stops the run.
  const faults = await p.evaluate(() => {
    const out = [], f = document.getElementById('fig').getBoundingClientRect();
    const w = document.createTreeWalker(document.getElementById('fig'), NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      if (!w.currentNode.textContent.trim()) continue;
      const e = w.currentNode.parentElement, r = document.createRange(); r.selectNodeContents(w.currentNode);
      const q = r.getBoundingClientRect(), t = w.currentNode.textContent.trim().slice(0, 40);
      if (q.left < f.left + 20 || q.right > f.right - 20 || q.bottom > f.bottom) out.push('runs out: ' + t);
      if (parseFloat(getComputedStyle(e).fontSize) < 28) out.push('too small: ' + t);
    }
    document.querySelectorAll('.row').forEach(r => { if (r.scrollHeight > r.clientHeight + 1 || [...r.children].reduce((a, c) => a + c.offsetHeight, 0) > r.clientHeight - 4) out.push('row too tall: ' + r.textContent.slice(0, 40)); });
    return out;
  });
  if (faults.length) { bad++; console.log('FAULT', k, faults.join(' | ')); }
  const png = (await p.locator('#fig').screenshot()).toString('base64');
  const [webp, w, h] = await p.evaluate(async d => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return [c.toDataURL('image/webp', .86).split(',')[1], i.width, i.height]; }, png);
  const out = `${root}assets/images/blog/${k}.webp`; mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(webp, 'base64'));
  console.log(k, `${w}x${h}`, Math.round(webp.length * .75 / 1024) + 'KB');
}
await b.close();
process.exit(bad ? 1 : 0);
