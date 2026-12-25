// Building blocks for the blog covers, in the look of the figures inside the posts: a pale ground,
// thin dark outlines, banded pastel fills and line icons. A card shows a cover about 360px wide, under
// a third of its size, so outlines are 5 and no text is under 46. Icons are Sargam Icons (MIT).
import { icons } from './icons.mjs';
import { pal, hue, range } from '../blog-figures/kit.mjs';
export { pal, hue, range };
export const W = 1200, H = 660, K = '#444444';
const g = c => pal[c] ? `url(#g-${c})` : c;
export const O = `stroke="${K}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
export const defs = Object.entries(pal).map(([n, [a, b]]) => {
  const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), m = '#' + v(a).map((q, i) => Math.round((q + v(b)[i]) / 2).toString(16).padStart(2, '0')).join('');
  return `<linearGradient id="g-${n}" x1="0" y1="0" x2="0" y2="1">${[[0, a], [.34, a], [.34, m], [.67, m], [.67, b], [1, b]].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
}).join('');
export const P = (d, c, x = O) => `<path d="${d}" fill="${c ? g(c) : 'none'}" ${x}/>`;
export const L = (d, w = 5, c = K, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
export const C = (x, y, r, c, e = O) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${g(c)}" ${e}/>`;
export const R = (x, y, w, h, c, r = 10, e = O) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${g(c)}" ${e}/>`;
export const T = (x, y, s, t, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${o.w || 500}" fill="${o.c ? (pal[o.c]?.[2] || o.c) : K}" text-anchor="${o.a || 'middle'}">${t}</text>`;
export const I = (n, x, y, s = 110, c = K) => { if (!icons[n]) throw new Error('no icon ' + n); return `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 24})" fill="none" stroke="${c}" color="${c}" stroke-width="${5 * 24 / s}" stroke-linecap="round" stroke-linejoin="round">${icons[n]}</g>`; };
export const D = (x, y, r, c, ic, s) => C(x, y, r, c) + (ic ? I(ic, x, y, s || r * 1.08) : '');
export const arrow = (x1, y1, x2, y2, w = 5, x = '') => { const a = Math.atan2(y2 - y1, x2 - x1), k = 24, h = q => `${x2 - k * Math.cos(a + q)} ${y2 - k * Math.sin(a + q)}`; return L(`M${x1} ${y1}L${x2} ${y2}`, w, K, x) + L(`M${h(-.55)}L${x2} ${y2}L${h(.55)}`, w); };
// Columns or bars to one scale. it: [value, label, colour, icon, words for the value]
export const cols = (it, o = {}) => { const n = it.length, base = 560, top = o.top || 150, mx = o.max || Math.max(...it.map(q => q[0])), w = o.w || 190, gap = (W - 2 * (o.pad ?? 130) - n * w) / (n - 1 || 1);
  return it.map(([v, l, c, ic, t], i) => { const x = (o.pad ?? 130) + i * (w + gap), h = (base - top) * v / mx; return R(x, base - h, w, h, c, 8) + (ic && h > 130 ? I(ic, x + w / 2, base - h / 2, 100) : '') + T(x + w / 2, base - h - 24, o.vs || 62, t || v, { c, w: 600 }) + T(x + w / 2, base + 60, o.ls || 48, l); }).join('') + L(`M70 ${base}H${W - 70}`); };
export const bars = (it, o = {}) => { const n = it.length, h = (H - 2 * (o.pad || 70)) / n, x0 = o.x0 || 330, mx = o.max || Math.max(...it.map(q => q[0]));
  return it.map(([v, l, c, ic, t], i) => { const y = (o.pad || 70) + i * h, w = (W - x0 - (o.r || 210)) * v / mx, b = h * (o.k || .68); return T(x0 - 26, y + h / 2 + 17, o.ls || 48, l, { a: 'end' }) + R(x0, y + (h - b) / 2, w, b, c, 8) + (ic && w > 130 ? I(ic, x0 + 70, y + h / 2, Math.min(100, b * .7)) : '') + T(x0 + w + 24, y + h / 2 + 18, o.vs || 54, t || v, { a: 'start', c, w: 600 }); }).join('') + L(`M${x0} ${(o.pad || 70) - 14}V${H - (o.pad || 70) + 14}`); };
// Discs in a ring, joined by arrows.
export const ring = (it, o = {}) => { const n = it.length, cx = o.cx || 600, cy = o.cy || 330, rx = o.rx || 400, ry = o.ry || 205, k = o.k || 104, at = a => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; let s = '';
  it.forEach((_, i) => { const a = (o.from ?? -Math.PI / 2) + i * 2 * Math.PI / n, b = a + 2 * Math.PI / n, pts = range(41, j => { const [x, y] = at(a + (b - a) * j / 40), d1 = Math.hypot(x - at(a)[0], y - at(a)[1]), d2 = Math.hypot(x - at(b)[0], y - at(b)[1]); return d1 > k + 22 && d2 > k + 22 ? `${x} ${y}|` : ''; }).split('|').filter(Boolean);
    const e = pts.at(-1).split(' ').map(Number), p = pts.at(-3).split(' ').map(Number); s += L('M' + pts.join('L')) + arrow(p[0], p[1], e[0], e[1]); });
  it.forEach(([ic, c, t], i) => { const [x, y] = at((o.from ?? -Math.PI / 2) + i * 2 * Math.PI / n); s += C(x, y, k, c) + (t ? T(x, y + 36, 104, t, { w: 600 }) : I(ic, x, y, k * 1.05)); }); return s; };
export const page = (x, y, w, h, c = '#fff', r = 14) => R(x, y, w, h, c, r);
