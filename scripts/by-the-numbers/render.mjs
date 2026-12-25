#!/usr/bin/env node
// Draw the two pictures of every By the numbers figure in data/by-the-numbers/cards.json.
//
//   python3 scripts/by-the-numbers/build.py   # works out each figure and writes its page
//   node scripts/by-the-numbers/render.mjs    # draws the missing pictures, deletes orphans
//
// Each figure has a portrait PNG of 1080x1350, which is the one people download,
// and a landscape JPEG of 1200x630 for link previews. Both use the drawing on the
// figure's page and the colours in css/by-the-numbers.css. A file name carries a
// hash of what the picture shows, so only a changed figure is drawn again. If the
// layout here changes, raise LAYOUT in build.py so that every name changes.
// FORCE=1 draws all of them. Uses the playwright-core in node_modules, or one
// installed on the machine; CHROME names a Chromium to use.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

function browserType() {
  for (const [from, name] of [[import.meta.url, 'playwright-core'], [import.meta.url, 'playwright'], ['/', 'playwright']]) {
    try { return createRequire(from)(name).chromium; } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
  }
  throw new Error('playwright-core is not installed: npm i --no-save playwright-core@1.56.1');
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'by-the-numbers', 'cards.json'), 'utf8'));
const OUT = path.join(ROOT, 'assets', 'by-the-numbers');
const FONTS = pathToFileURL(path.join(ROOT, 'assets', 'fonts')).href;
const LOGO = pathToFileURL(path.join(ROOT, 'assets', 'images', 'ImpactMojo Logo.png')).href;
const CSS = fs.readFileSync(path.join(ROOT, 'css', 'by-the-numbers.css'), 'utf8');

fs.mkdirSync(OUT, { recursive: true });
const wanted = new Set(cards.flatMap(c => [c.png, c.jpg]).map(f => path.basename(f)));
let removed = 0;
for (const f of fs.readdirSync(OUT)) {
  if (/\.(png|jpg)$/.test(f) && !wanted.has(f)) { fs.unlinkSync(path.join(OUT, f)); removed++; }
}
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const keep = s => esc(s).replace(/(\d{4}-\d{2})(?!\d)/g, '<span style="white-space:nowrap">$1</span>');

function drawing(c) {
  const html = fs.readFileSync(path.join(ROOT, 'by-the-numbers', c.id + '.html'), 'utf8');
  const m = html.match(/id="st-pix">(<svg[\s\S]*?<\/svg>)<\/div>/);
  if (!m) throw new Error(`${c.id}: no drawing on its page`);
  return m[1];
}

function card(c, wide) {
  const [w, h] = wide ? [1200, 630] : [1080, 1350];
  return `<!doctype html><html data-theme="light"><head><meta charset="utf-8"><style>
@font-face{font-family:Inter;src:url('${FONTS}/inter-var.woff2') format('woff2');font-weight:100 900}
@font-face{font-family:Inter;src:url('${FONTS}/inter-var-ext.woff2') format('woff2');font-weight:100 900;unicode-range:U+0100-024F,U+20A0-20CF}
@font-face{font-family:Amaranth;src:url('${FONTS}/amaranth-700.woff2') format('woff2');font-weight:700}
${CSS}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${w}px;height:${h}px;overflow:hidden}
#c{width:${w}px;height:${h}px;display:flex;font-family:Inter,sans-serif;overflow:hidden}
#c.tall{flex-direction:column;padding:70px 72px 0}
#p{flex:1;min-height:0;min-width:0;display:flex;align-items:center;justify-content:center}
#p svg{width:100%;height:100%;max-height:none}
.at{font-weight:600;color:var(--fg2)}
.n{font-family:Amaranth,Inter,sans-serif;font-weight:700;line-height:.95;letter-spacing:-.02em}
.s{font-weight:500;line-height:1.32;text-wrap:pretty}
.y{color:var(--fg2);line-height:1.42}
.tall .at{font-size:30px;margin-top:44px}.tall .n{font-size:${c.big.length > 9 ? 124 : 158}px;margin-top:12px}.tall .s{font-size:41px;margin-top:20px}.tall .y{font-size:25px;margin-top:20px}
.foot{display:flex;justify-content:space-between;align-items:center;gap:30px;background:#fff;color:#0f172a}
.tall .foot{margin:34px -72px 0;padding:24px 72px;font-size:22px;line-height:1.4}
.brand{display:flex;align-items:center;gap:12px;font-weight:700;white-space:nowrap}
.brand img{width:44px;height:44px;border-radius:9px}
.tall .brand{font-size:28px}
.wide{padding:0}
.wide #p{flex:none;width:610px;padding:44px 0 44px 48px}
.wide .r{flex:1;min-width:0;display:flex;flex-direction:column;padding:48px 52px 34px 52px}
.wide .mid{margin:auto 0}
.wide .at{font-size:24px}.wide .n{font-size:${c.big.length > 9 ? 74 : c.big.length > 6 ? 88 : 112}px;margin-top:10px}.wide .s{font-size:30px;margin-top:16px}
.wide .brand{font-size:24px}.wide .brand img{width:40px;height:40px;background:#fff}
</style></head><body><div id="c" class="${wide ? 'wide' : 'tall'} pal-${c.pal}">
<div id="p" class="pix in">${drawing(c)}</div>
${wide ? `<div class="r"><div class="mid"><div class="at">${esc(c.places)}</div><div class="n">${esc(c.big)}</div><div class="s">${keep(c.say)}</div></div>
<div class="brand"><img src="${LOGO}" alt="">ImpactMojo</div></div>`
    : `<div class="at">${esc(c.places)}</div><div class="n">${esc(c.big)}</div><div class="s">${keep(c.say)}</div><div class="y">${esc(c.key)}</div>
<div class="foot"><div>Source: ${esc(c.src)}</div><div class="brand"><img src="${LOGO}" alt="">ImpactMojo</div></div>`}
</div></body></html>`;
}

const todo = cards.flatMap(c => [[c, c.png, false], [c, c.jpg, true]])
  .filter(([, file]) => process.env.FORCE || !fs.existsSync(path.join(ROOT, file)));
if (todo.length) {
  const browser = await browserType().launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage();
  const tmp = path.join(OUT, '_card.html');
  for (const [c, file, wide] of todo) {
    await page.setViewportSize(wide ? { width: 1200, height: 630 } : { width: 1080, height: 1350 });
    fs.writeFileSync(tmp, card(c, wide));
    await page.goto(pathToFileURL(tmp).href);
    await page.evaluate(() => document.fonts.ready);
    const wrong = await page.evaluate(() => {
      const box = document.getElementById('c').getBoundingClientRect(), out = [];
      for (const el of document.querySelectorAll('.at,.n,.s,.y,.foot,.brand,#p text')) {
        const range = document.createRange(); range.selectNodeContents(el);
        const r = range.getBoundingClientRect();
        if (r.right > box.right - 8 || r.left < 8 || r.bottom > box.bottom - 8 || r.top < 8) out.push(el.textContent.trim().slice(0, 40));
      }
      if (document.querySelector('#p').getBoundingClientRect().height < 380) out.push('too little room for the drawing');
      if (document.querySelector('#c').scrollWidth > box.width || document.querySelector('#c').scrollHeight > box.height) out.push('the words run over');
      return out;
    });
    if (wrong.length) { console.error(`FAIL - ${file}: ${wrong.join('; ')}`); process.exitCode = 1; continue; }
    await page.screenshot({ path: path.join(ROOT, file), ...(wide ? { type: 'jpeg', quality: 88 } : { type: 'png' }) });
  }
  fs.unlinkSync(tmp);
  await browser.close();
}
console.log(`${todo.length} pictures drawn for ${cards.length} figures; ${removed} orphans removed`);
