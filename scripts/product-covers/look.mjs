// The look shared by the product pictures (render.mjs) and the covers inside the PDFs (pdf.mjs).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { E } from './kit.mjs';
export const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
// ground, ink, second ink: the homepage's blues, violets and slates, with its one amber.
const N = '#0F172A'; export const G = { pink: ['#DDD6FE', N, '#5B21B6'], green: ['#075985', '#FFFFFF', '#FCD34D'], peach: ['#4338CA', '#FFFFFF', '#FDE68A'], lilac: ['#6D28D9', '#FFFFFF', '#FDE68A'],
  yellow: ['#FCD34D', N, '#1E3A8A'], mint: ['#BAE6FD', N, '#1D4ED8'], sky: ['#1E3A8A', '#FFFFFF', '#7DD3FC'], stone: ['#E2E8F0', N, '#6D28D9'] };
const font = (n) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'assets/fonts', n)).toString('base64')}) format('woff2')`;
export const css = `@font-face{font-family:Head;src:${font('amaranth-700.woff2')};font-weight:700}@font-face{font-family:Inter;src:${font('inter-var.woff2')};font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:600px;height:800px;position:relative;overflow:hidden}svg{position:absolute;inset:0}
.k{position:absolute;left:48px;right:48px;top:44px;font:600 13px/1 Inter;letter-spacing:.09em;text-transform:uppercase;display:flex;justify-content:space-between}
h1{position:absolute;left:46px;top:78px;width:506px;font:700 52px/1.05 Head,Inter;letter-spacing:-.01em;text-wrap:balance}
.s{position:absolute;left:48px;width:440px;font:400 18px/1.4 Inter;text-wrap:pretty}.r{position:absolute;left:48px;right:48px;top:712px;border-top:1.4px solid}
.c{position:absolute;left:48px;width:500px;top:725px;font:400 13.5px/1.45 Inter}`;
export const face = ([, kick, title, sub, ground, draw, cap]) => { const [bg, c, d] = G[ground]; return `<svg viewBox="0 0 600 800">${draw(c, d, bg)}</svg><div class="k"><b>${E(kick)}</b><span>ImpactMojo</span></div><h1>${E(title)}</h1><p class="s">${E(sub)}</p><div class="r"></div><p class="c">${E(cap)}</p>`; };
export const paint = ([, , , , ground]) => `background:${G[ground][0]};color:${G[ground][1]}`;
export const second = ([, , , , ground]) => G[ground][2];
// Runs in the page: fit the title, put the line under it, and report what collides.
export const fit = async () => { await document.fonts.ready; const h = document.querySelector('h1'), s = document.querySelector('.s'), k = window.IMK || 1; let z = 52; while (h.offsetHeight > 165 && z > 34) h.style.fontSize = --z + 'px'; s.style.top = h.offsetTop + h.offsetHeight + 14 + 'px';
  const R = (e) => { const r = e.getBoundingClientRect(); return { left: r.left / k, right: r.right / k, top: r.top / k, bottom: r.bottom / k }; };
  const top = Math.min(...[...document.querySelectorAll('svg path:not(clipPath path),svg text')].filter((e) => !e.closest('g[clip-path]')).map((e) => R(e).top)), t = [...document.querySelectorAll('svg text')].map(R);
  return { gap: Math.round(top - s.offsetTop - s.offsetHeight), cap: document.querySelector('.c').offsetHeight, side: t.some((r) => r.left < 30 || r.right > 572), low: t.some((r) => r.bottom > 706) }; };
export const wrong = (m) => m.gap < 8 || m.cap > 66 || m.side || m.low;
export async function covers() { const f = fs.readdirSync(here).filter((n) => ['notes.mjs', 'sheets.mjs', 'templates.mjs'].includes(n)).sort(); return (await Promise.all(f.map((n) => import(path.join(here, n))))).flatMap((m) => m.default); }
