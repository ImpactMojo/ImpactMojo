// Print the covers that go inside the PDFs on sale, as A4 pages with live text.
//   node scripts/product-covers/pdf.mjs OUT [--series rows.json] [slug ...]
// Then put them on the files with place-covers.py. The drawing is the product picture's own.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { css, face, paint, second, fit, wrong, covers } from './look.mjs'; import series from './series-101.mjs';
const require = createRequire(import.meta.url), a = process.argv.slice(2), out = a.shift(), k = a.indexOf('--series');
let list = k >= 0 ? series(JSON.parse(fs.readFileSync(a.splice(k, 2)[1], 'utf8'))) : (await covers()).filter(([s]) => /^notes-(?!101)|^assessment-|-annotated$/.test(s));
// The picture on the page sells the kit; the PDF is the question bank alone.
list = list.map((v) => v[0].startsWith('assessment-') ? [v[0], 'Question bank', v[2], `${v[0].endsWith('ai-for-me') ? 499 : 500} multiple-choice questions, with the answer key at the back.`, ...v.slice(4)] : v);
if (a.length) list = list.filter(([s]) => a.includes(s));
fs.mkdirSync(out, { recursive: true });
const Z = 210 / 25.4 * 96 / 600, year = new Date().getFullYear(), legal = (s) => s.startsWith('101-') ? `© ${year} ImpactMojo · CC BY-NC-ND 4.0 · For the personal use of the purchaser` : `© ${year} ImpactMojo · For the personal use of the purchaser · Not for redistribution`;
const { chromium } = require('playwright-core'), b = await chromium.launch({ executablePath: process.env.CHROME || undefined }); let bad = 0;
await Promise.all([0, 1, 2, 3].map(async (w) => { const p = await b.newPage({ viewport: { width: 794, height: 1123 } });
  for (const v of list.filter((_, i) => i % 4 === w)) {
    await p.setContent(`<!DOCTYPE html><html lang="en"><title>${v[2]}</title><style>${css}@page{size:210mm 297mm;margin:0}html{${paint(v)};-webkit-print-color-adjust:exact}body{${paint(v)};height:auto;width:210mm;height:296.9mm}.in{position:absolute;left:0;top:0;width:600px;height:800px;transform:scale(${Z});transform-origin:0 0}.k b{color:${second(v)}}.l{position:absolute;left:48px;top:806px;font:400 10.5px/1.4 Inter}</style><div class="in">${face(v)}<p class="l">${legal(v[0])} · www.impactmojo.in</p></div></html>`);
    await p.evaluate((z) => { window.IMK = z; }, Z); const m = await p.evaluate(fit);
    if (wrong(m)) { bad++; console.log(v[0], JSON.stringify(m)); }
    await p.pdf({ path: path.join(out, v[0] + '.pdf'), width: '210mm', height: '297mm', printBackground: true, preferCSSPageSize: true });
  } }));
await b.close(); console.log(`${list.length} covers printed, ${bad} to look at`); if (bad) process.exitCode = 1;
