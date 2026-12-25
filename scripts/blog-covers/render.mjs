#!/usr/bin/env node
// Draws the blog covers in covers.mjs to assets/images/blog/<slug>/cover.jpg.
//   CHROME=/path/to/chrome node scripts/blog-covers/render.mjs [slug ...]
// Needs playwright. Fonts are read from assets/fonts, so nothing is fetched.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { covers, svg } from './covers.mjs';
import './covers-earlier.mjs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const root = new URL('../../', import.meta.url).pathname;
const b64 = f => readFileSync(`${root}assets/fonts/${f}`).toString('base64');
const face = (n, f, w, r) => `@font-face{font-family:'${n}';font-weight:${w};src:url(data:font/woff2;base64,${b64(f)}) format('woff2');${r ? 'unicode-range:' + r : ''}}`;
const css = face('Bricolage Grotesque', 'bricolage-grotesque-var.woff2', '500 800', 'U+0000-00FF,U+2000-206F')
  + face('Bricolage Grotesque', 'bricolage-grotesque-var-ext.woff2', '500 800', 'U+0100-02BA,U+20A0-20C0');
const want = process.argv.slice(2);
const b = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 1200, height: 660 } });
for (const slug of Object.keys(covers)) {
  if (want.length && !want.includes(slug)) continue;
  await p.setContent(`<style>${css}body{margin:0}svg{display:block}</style>${svg(slug)}`);
  await p.evaluate(() => document.fonts.ready);
  mkdirSync(`${root}assets/images/blog/${slug}`, { recursive: true });
  await p.screenshot({ path: `${root}assets/images/blog/${slug}/cover.jpg`, type: 'jpeg', quality: 84 });
  console.log('drew', slug);
}
await b.close();
