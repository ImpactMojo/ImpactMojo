// node scripts/product-covers/render.mjs [slug ...]   draws assets/images/products/<slug>.webp
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { E } from './kit.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), require = createRequire(import.meta.url);
const sheets = fs.readdirSync(here).filter((f) => f.endsWith('.mjs') && !['kit.mjs', 'render.mjs'].includes(f)).sort();
const all = (await Promise.all(sheets.map((f) => import(path.join(here, f))))).flatMap((m) => m.default);
// ground, ink, second ink
const G = { pink: ['#F3BACB', '#38202A', '#8E1744'], green: ['#D2E7CD', '#1D3A2B', '#8A3414'], peach: ['#F2C6B4', '#3A241D', '#8A2B12'], lilac: ['#DCD0EC', '#2C2342', '#8A1F5C'],
  yellow: ['#F0D994', '#3A2C10', '#9A2F0F'], mint: ['#C7E3DB', '#17383A', '#96371A'], sky: ['#C5DCEF', '#1A2F47', '#A02C22'], stone: ['#E7DFD0', '#332C22', '#9A3412'] };
const font = (n) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'assets/fonts', n)).toString('base64')}) format('woff2')`;
const css = `@font-face{font-family:Fraunces;src:${font('fraunces-var.woff2')};font-weight:100 900}@font-face{font-family:Inter;src:${font('inter-var.woff2')};font-weight:100 900}
@font-face{font-family:SS;src:${font('source-serif-4-var.woff2')};font-weight:200 900}@font-face{font-family:Fraunces;font-style:italic;src:${font('fraunces-var-italic.woff2')};font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:600px;height:800px;position:relative;overflow:hidden}svg{position:absolute;inset:0}
.k{position:absolute;left:48px;right:48px;top:44px;font:700 13px/1 Inter;letter-spacing:.09em;text-transform:uppercase;display:flex;justify-content:space-between}
h1{position:absolute;left:46px;top:78px;width:506px;font:650 52px/1.02 Fraunces;letter-spacing:-.022em;text-wrap:balance}
.s{position:absolute;left:48px;width:440px;font:400 19px/1.35 SS;text-wrap:pretty}.r{position:absolute;left:48px;right:48px;top:712px;border-top:1.4px solid}
.c{position:absolute;left:48px;width:500px;top:725px;font:italic 420 15px/1.4 Fraunces}`;
const only = process.argv.slice(2), list = all.filter(([s]) => !only.length || only.includes(s));
const { chromium } = require('playwright-core'), b = await chromium.launch({ executablePath: process.env.CHROME || undefined }); let bad = 0;
await Promise.all([0, 1, 2, 3].map(async (w) => {
  const p = await b.newPage({ viewport: { width: 600, height: 800 }, deviceScaleFactor: 2.4 });
  for (const [slug, kick, title, sub, ground, draw, cap] of list.filter((_, i) => i % 4 === w)) {
    const [bg, c, d] = G[ground];
    await p.setContent(`<style>${css}body{background:${bg};color:${c}}.k b{color:${d}}</style><svg viewBox="0 0 600 800">${draw(c, d, bg)}</svg><div class="k"><b>${E(kick)}</b><span>ImpactMojo</span></div><h1>${E(title)}</h1><p class="s">${E(sub)}</p><div class="r"></div><p class="c">${E(cap)}</p>`);
    const m = await p.evaluate(async () => { await document.fonts.ready; const h = document.querySelector('h1'), s = document.querySelector('.s'); let z = 52; while (h.offsetHeight > 165 && z > 34) h.style.fontSize = --z + 'px'; s.style.top = h.offsetTop + h.offsetHeight + 14 + 'px';
      const top = Math.min(...[...document.querySelectorAll('svg path:not(clipPath path),svg text')].filter((e) => !e.closest('g[clip-path]')).map((e) => e.getBoundingClientRect().top)), t = [...document.querySelectorAll('svg text')].map((e) => e.getBoundingClientRect());
      return { gap: Math.round(top - s.offsetTop - s.offsetHeight), cap: document.querySelector('.c').offsetHeight, side: t.some((r) => r.left < 30 || r.right > 572), low: t.some((r) => r.bottom > 706) }; });
    if (m.gap < 8 || m.cap > 66 || m.side || m.low) { bad++; console.log(slug, JSON.stringify(m)); }
    const png = await p.screenshot({ type: 'png' });
    const url = await p.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = document.createElement('canvas'); k.width = 720; k.height = 960; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 720, 960); return k.toDataURL('image/webp', .8); }, png.toString('base64'));
    fs.writeFileSync(path.join(root, 'assets/images/products', slug + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
  }
}));
await b.close(); console.log(`${list.length} covers drawn, ${bad} to look at`); if (bad) process.exitCode = 1;
