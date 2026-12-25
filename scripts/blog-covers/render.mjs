#!/usr/bin/env node
// Draws the blog covers in covers.mjs to assets/images/blog/<slug>/cover.jpg, and writes their alt text
// onto the cards in blog.html.
//   CHROME=/path/to/chrome node scripts/blog-covers/render.mjs [slug ...]
// Needs playwright. The font is the one in the posts' figures.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { covers, tint } from './covers.mjs';
import { W, H, defs } from './kit.mjs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const root = new URL('../../', import.meta.url).pathname;
const face = (f, r) => `@font-face{font-family:Ro;font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(new URL('../blog-figures/fonts/' + f, import.meta.url)).toString('base64')}) format('woff2');unicode-range:${r}}`;
const css = face('roboto-latin-wght-normal.woff2', 'U+0000-00FF,U+2000-206F') + face('roboto-latin-ext-wght-normal.woff2', 'U+0100-02BA,U+20A0-20C0');
const want = process.argv.slice(2);
const b = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 1200, height: 660 } });
for (const slug of Object.keys(covers)) {
  if (want.length && !want.includes(slug)) continue;
  await p.setContent(`<style>${css}body{margin:0;font-family:Ro}svg{display:block}</style><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><rect width="${W}" height="${H}" fill="${tint(covers[slug].hue)}"/>${covers[slug].draw()}</svg>`);
  await p.evaluate(() => document.fonts.ready);
  mkdirSync(`${root}assets/images/blog/${slug}`, { recursive: true });
  await p.screenshot({ path: `${root}assets/images/blog/${slug}/cover.jpg`, type: 'jpeg', quality: 88 });
  console.log('drew', slug);
}
await b.close();
const file = `${root}blog.html`;
let html = readFileSync(file, 'utf8');
for (const [slug, c] of Object.entries(covers)) html = html.replace(new RegExp(`(<img[^>]*blog/${slug}/cover\\.jpg[^>]*? alt=")[^"]*"`), (_, a) => `${a}${c.alt}"`);
writeFileSync(file, html);
