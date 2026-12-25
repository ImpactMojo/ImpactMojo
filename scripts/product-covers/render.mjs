// node scripts/product-covers/render.mjs [slug ...]   draws assets/images/products/<slug>.webp
// With --series it draws the 101 Course Notes covers from series-101.json, as products/101/<slug>.webp.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { root, css, face, paint, second, fit, wrong, covers } from './look.mjs'; import series from './series-101.mjs';
const require = createRequire(import.meta.url), args = process.argv.slice(2), s101 = args[0] === '--series' && !!args.shift();
const here = path.dirname(new URL(import.meta.url).pathname), all = s101 ? series(JSON.parse(fs.readFileSync(path.join(here, 'series-101.json'), 'utf8'))) : await covers(), dir = path.join(root, 'assets/images/products', s101 ? '101' : '');
fs.mkdirSync(dir, { recursive: true });
const only = args, list = all.filter(([s]) => !only.length || only.includes(s));
const { chromium } = require('playwright-core'), b = await chromium.launch({ executablePath: process.env.CHROME || undefined }); let bad = 0;
await Promise.all([0, 1, 2, 3].map(async (w) => {
  const p = await b.newPage({ viewport: { width: 600, height: 800 }, deviceScaleFactor: 2.4 });
  for (const v of list.filter((_, i) => i % 4 === w)) {
    const slug = v[0];
    await p.setContent(`<style>${css}body{${paint(v)}}.k b{color:${second(v)}}</style>${face(v)}`);
    const m = await p.evaluate(fit);
    if (wrong(m)) { bad++; console.log(slug, JSON.stringify(m)); }
    const png = await p.screenshot({ type: 'png' });
    const url = await p.evaluate(async ([s, W]) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = document.createElement('canvas'); k.width = W; k.height = W / 3 * 4; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, W, W / 3 * 4); return k.toDataURL('image/webp', .8); }, [png.toString('base64'), s101 ? 600 : 720]);
    fs.writeFileSync(path.join(dir, slug.replace(/^101-/, '') + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
  }
}));
await b.close(); console.log(`${list.length} covers drawn, ${bad} to look at`); if (bad) process.exitCode = 1;
