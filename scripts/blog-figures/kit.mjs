// Building blocks for the figures inside blog posts, in the look the owner chose on 25 December 2026:
// white ground, thin dark outlines, banded pastel fills, line icons and coloured headings.
// Each figure is 720px wide and saved at twice that. A phone shows it at about half width, so no text
// is under 28px. Icons are Tabler Icons (MIT), copied into icons.mjs by pick-icons.mjs.
import { icons } from './icons.mjs';
export const K = '#444444';
// name: [banded fill from light to deep, text colour that clears 4.5:1 on white]
export const pal = {
  orange: ['#FFBB78', '#F9953A', '#B4520C'], yellow: ['#FFF06A', '#FFE100', '#806600'], green: ['#86F3BE', '#46DE96', '#157A45'],
  cyan: ['#7CDDFF', '#2FC4FA', '#0A6F94'], blue: ['#94BCFF', '#5C97FF', '#2A62D3'], purple: ['#D3A6FF', '#B774FF', '#8431C9'],
  pink: ['#FFA8DC', '#F970BF', '#B92B80'], red: ['#FF9C96', '#FF6B63', '#C2332A'], lime: ['#CFF07A', '#AEDD35', '#4C740A'], grey: ['#DDDDDD', '#BDBDBD', '#555555'],
};
const order = ['orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink', 'red', 'lime'];
export const hue = i => order[((i % order.length) + order.length) % order.length];
const g = c => `url(#g-${c})`;
export const defs = `<svg width="0" height="0" style="position:absolute"><defs>${Object.entries(pal).map(([n, [a, b]]) => `<linearGradient id="g-${n}" x1="0" y1="0" x2="0" y2="1">${[0, .3, .3, .62, .62, 1].map((o, i) => `<stop offset="${o}" stop-color="${['', a, a, mix(a, b, .5), mix(a, b, .5), b, b][i + 1]}"/>`).join('')}</linearGradient>`).join('')}</defs></svg>`;
function mix(a, b, t) { const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const [x, y] = [v(a), v(b)]; return '#' + x.map((q, i) => Math.round(q + (y[i] - q) * t).toString(16).padStart(2, '0')).join(''); }
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const div = (st, inner = '') => `<div style="${st}">${inner}</div>`;
export const svg = (w, h, s, st = '') => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible;${st}">${s}</svg>`;
export const O = `stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
export const P = (d, c, x = O) => `<path d="${d}" fill="${c ? (pal[c] ? g(c) : c) : 'none'}" ${x}/>`;
export const L = (d, w = 2.6, c = K, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
export const C = (x, y, r, c, e = O) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${pal[c] ? g(c) : c}" ${e}/>`;
export const R = (x, y, w, h, c, r = 0, e = O) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${pal[c] ? g(c) : c}" ${e}/>`;
export const T = (x, y, s, t, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${o.w || 500}" fill="${o.c ? (pal[o.c]?.[2] || o.c) : K}" text-anchor="${o.a || 'middle'}">${t}</text>`;
export const I = (n, x, y, s = 56, c = K) => { if (!icons[n]) throw new Error('no icon ' + n); return `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 24})" fill="none" stroke="${c}" stroke-width="${2.6 * 24 / s}" stroke-linecap="round" stroke-linejoin="round">${icons[n]}</g>`; };
export const arrow = (x1, y1, x2, y2, w = 2.6) => { const a = Math.atan2(y2 - y1, x2 - x1), k = 15; return L(`M${x1} ${y1}L${x2} ${y2}M${x2 - k * Math.cos(a - .5)} ${y2 - k * Math.sin(a - .5)}L${x2} ${y2}L${x2 - k * Math.cos(a + .5)} ${y2 - k * Math.sin(a + .5)}`, w); };
export const disc = (x, y, r, c, ic, s) => C(x, y, r, c) + (ic ? I(ic, x, y, s || r * 1.1) : '');

const words = (h, t, c) => `<b style="color:${pal[c]?.[2] || K}">${h}</b>${t ? `<p>${t}</p>` : ''}`;
export const fig = (t, ...b) => `<div id="fig">${defs}<h1>${t}</h1>${b.join('')}</div>`;
export const note = t => `<p class="note">${t}</p>`;

// Rows of words beside one tall picture. it: [icon, heading, text, colour]
export const rows = (pic, it, o = {}) => {
  const H = o.H || 146, w = o.gw || 210, n = it.length, cs = it.map((q, i) => q[3] || hue(i + (o.from || 0)));
  return div(`display:flex;gap:30px`, svg(w, n * H, pic(it, H, w, cs), 'flex:none') + div('flex:1', it.map(([, h, t], i) => `<div class="row" style="height:${H}px">${words(h, t, cs[i])}</div>`).join('')));
};
const mid = (i, H) => i * H + H / 2;
export const pics = {
  beads: (it, H, w, c) => L(`M${w / 2} ${H / 2}V${(it.length - .5) * H}`) + it.map((q, i) => disc(w / 2, mid(i, H), 54, c[i], q[0])).join(''),
  numbers: (it, H, w, c) => L(`M${w / 2} ${H / 2}V${(it.length - .5) * H}`) + it.map((q, i) => C(w / 2, mid(i, H), 46, c[i]) + T(w / 2, mid(i, H) + 15, 42, i + 1, { w: 600 })).join(''),
  bowls: (it, H, w, c) => {
    const n = it.length, rs = it.map((_, i) => i ? 36 + (w / 2 - 42) * i / (n - 1) : 21), dep = rs.map((r, i) => i ? r * .97 : 2 * r), sum = dep.reduce((a, b) => a + b);
    const k = Math.min(1.25, n * H / sum); let y = (n * H - sum * k) / 2; let s = '';
    rs.forEach((r, i) => { const rr = Math.min(r * k, w / 2), dd = dep[i] * k; s += i ? `<g transform="translate(${w / 2} ${y}) rotate(${[0, 15, -11, 10, -9, 7, -6][i]}) scale(1 ${dd / rr})">${P(`M${-rr} 0A${rr} ${rr} 0 0 0 ${rr} 0Z`, c[i])}</g>` : C(w / 2 + 3, y + dd / 2, dd / 2, c[0]); y += dd; });
    return s;
  },
  pipe: (it, H, w, c) => {
    const X = i => i % 2 ? w - 62 : 62, seg = i => `M${X(i)} ${i * H}C${X(i)} ${i * H + H * .55} ${X(i + 1)} ${i * H + H * .45} ${X(i + 1)} ${(i + 1) * H}`;
    const b = (d, k, v) => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${v}"/>`;
    return it.map((q, i) => b(seg(i), K, 101)).join('') + it.map((q, i) => b(seg(i), pal[c[i]][0], 96) + b(seg(i), pal[c[i]][1], 40)).join('') + it.map((q, i) => (i ? L(`M${X(i) - 49} ${i * H}h98`) : '') + I(q[0], w / 2, mid(i, H), 56)).join('') + L(`M${X(0) - 49} 1h98M${X(it.length) - 49} ${it.length * H - 1}h98`);
  },
  layers: (it, H, w, c) => it.map((q, i) => { const y = mid(i, H), a = w / 2 - 6, h = 38, m = w / 2; return (i < it.length - 1 ? [-50, 0, 50].map(d => arrow(m + d, y + 40, m + d, y + H - 26 - (d ? 0 : 12))).join('') : '') + P(`M${m - a} ${y}V${y + 16}L${m} ${y + h + 16}L${m + a} ${y + 16}V${y}`, c[i]) + P(`M${m} ${y - h}L${m + a} ${y}L${m} ${y + h}L${m - a} ${y}Z`, c[i]) + I(q[0], m, y, 48); }).join(''),
  funnel: (it, H, w, c) => it.map((q, i) => { const n = it.length, a = j => w / 2 - 3 - (w / 2 - 46) * j / n, y = i * H + 12, m = w / 2; return P(`M${m - a(i)} ${y}H${m + a(i)}L${m + a(i + .85)} ${y + H - 24}H${m - a(i + .85)}Z`, c[i]) + I(q[0], m, y + H / 2 - 12, 56); }).join(''),
  stairs: (it, H, w, c) => it.map((q, i) => { const n = it.length, x = (w - 104) * (1 - i / (n - 1 || 1)); return P(`M${x} ${i * H + 14}H${w}V${(i + 1) * H + 14}H${x}Z`, c[i]) + I(q[0], x + 52, mid(i, H) + 14, 56); }).join(''),
  climb: (it, H, w, c) => it.map((q, i) => { const n = it.length, x = (w - 104) * i / (n - 1 || 1); return P(`M0 ${i * H + 14}H${x + 104}V${(i + 1) * H + 14}H0Z`, c[i]) + I(q[0], x + 52, mid(i, H) + 14, 56); }).join(''),
  pots: (it, H, w, c) => it.map((q, i) => {
    const m = w / 2, y = (i + 1) * H - 12, st = Math.min(26 + i * 15, H - 84); let s = '';
    if (i) { s += L(`M${m} ${y - 52}V${y - 52 - st}`, 3); for (let k = 0; k <= i; k++) { const yy = y - 58 - st * k / (i + .4), d = k % 2 ? 1 : -1; s += P(`M${m} ${yy}q${d * 16} ${-26} ${d * 44} ${-16}q${-d * 12} ${24} ${-d * 44} 16z`, 'green'); } if (i === it.length - 1) s += range(6, k => `<g transform="translate(${m} ${y - 60 - st}) rotate(${k * 60})">${P('M0 0q-11 -14 0 -25q11 11 0 25z', c[i])}</g>`) + C(m, y - 60 - st, 7, 'yellow'); }
    else s += C(m - 9, y - 62, 7, 'yellow') + C(m + 9, y - 68, 7, 'yellow') + C(m + 3, y - 86, 7, 'yellow');
    return s + P(`M${m - 38} ${y - 34}H${m + 38}L${m + 29} ${y}H${m - 29}Z`, c[i]) + R(m - 45, y - 52, 90, 19, c[i], 4);
  }).join(''),
  medals: (it, H, w, c) => it.map((q, i) => { const m = w / 2, y = mid(i, H); return P(`M${m - 58} ${y - H / 2 + 8}h34L${m + 18} ${y + 4}h-34Z`, c[i]) + P(`M${m + 58} ${y - H / 2 + 8}h-34L${m - 18} ${y + 4}h34Z`, c[i]) + disc(m, y + 20, 46, c[i], q[0], 50); }).join(''),
  gears: (it, H, w, c) => it.map((q, i) => { const x = w / 2 + (i % 2 ? 26 : -26), y = mid(i, H), r = 57, t = 12; let d = ''; for (let k = 0; k < t; k++) { const A = (k + (i % 2 ? .5 : 0)) * 2 * Math.PI / t, p = (a, q2) => `${x + q2 * Math.cos(a)} ${y + q2 * Math.sin(a)}`; d += (k ? 'L' : 'M') + p(A - .17, r) + 'L' + p(A - .1, r + 13) + 'L' + p(A + .1, r + 13) + 'L' + p(A + .17, r); } return P(d + 'Z', c[i]) + C(x, y, 40, '#fff') + I(q[0], x, y, 48); }).join(''),
  sign: (it, H, w, c) => R(w / 2 - 8, 0, 16, it.length * H, 'grey') + it.map((q, i) => { const y = mid(i, H), l = i % 2; return P(l ? `M${w - 2} ${y - 36}H42L4 ${y}L42 ${y + 36}H${w - 2}Z` : `M2 ${y - 36}H${w - 42}L${w - 4} ${y}L${w - 42} ${y + 36}H2Z`, c[i]) + I(q[0], w / 2, y, 52); }).join(''),
  chain: (it, H, w, c) => it.map((q, i) => R(w / 2 - 46, i * H - (i ? 10 : -8), 92, H + (i ? 16 : -2), c[i], 46) + R(w / 2 - 28, i * H + (i ? 8 : 26), 56, H - (i ? 20 : 38), '#fff', 28) + I(q[0], w / 2, mid(i, H) + 2, 44)).join(''),
  tree: (it, H, w, c) => P(`M${w / 2 - 9} 0h18L${w / 2 + 16} ${it.length * H}h-32Z`, 'grey') + it.map((q, i) => { const s = i % 2 ? 1 : -1, y = mid(i, H), x = w / 2 + s * 54; return L(`M${w / 2} ${y + 44}Q${w / 2 + s * 10} ${y + 20} ${x} ${y + 10}`, 8, '#888') + disc(x, y - 4, 48, c[i], q[0], 52); }).join(''),
  books: (it, H, w, c) => it.map((q, i) => { const y = i * H + 16, x = [4, 22, 10, 26, 0, 16][i % 6], bw = w - 36; return R(x, y, bw, H - 18, c[i], 10) + L(`M${x + 24} ${y}v${H - 18}M${x + bw - 24} ${y}v${H - 18}`) + I(q[0], x + bw / 2, y + H / 2 - 9, 56); }).join(''),
  bubbles: (it, H, w, c) => it.map((q, i) => { const y = mid(i, H) - 6, m = w / 2, d = i % 2 ? 1 : -1; return P(`M${m + d * 20} ${y + 48}L${m + d * 58} ${y + 66}L${m + d * 50} ${y + 22}Z`, c[i]) + C(m, y, 54, c[i], '') + `<path d="M${m + d * 50} ${y + 20}A54 54 0 1 ${d > 0 ? 0 : 1} ${m + d * 20} ${y + 50}" fill="none" ${O}/>` + I(q[0], m, y, 58); }).join(''),
};
// Discs in a ring with arrows. Words sit inside, so the discs are large.
export const ring = (it, centre = [], from = 0) => {
  const n = it.length, w = 640, r = n > 4 ? 222 : 216, k = n > 4 ? 86 : 94, m = 320, at = a => [m + r * Math.cos(a), m + r * Math.sin(a)]; let s = '';
  it.forEach((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n, e = (k + 14) / r, [x1, y1] = at(a + e), b = a + 2 * Math.PI / n - e, [x2, y2] = at(b), t = b + Math.PI / 2 - .1; s += L(`M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}M${x2 - 17 * Math.cos(t - .5)} ${y2 - 17 * Math.sin(t - .5)}L${x2} ${y2}L${x2 - 17 * Math.cos(t + .5)} ${y2 - 17 * Math.sin(t + .5)}`, 3); });
  it.forEach(([ic, h], i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n, [x, y] = at(a), ls = h.split('|'); s += C(x, y, k, hue(i + from)) + I(ic, x, y - (ls.length > 1 ? 40 : 26), 52) + ls.map((q, j) => T(x, y + (ls.length > 1 ? 22 : 40) + j * 31, 28, q, { w: 600 })).join(''); });
  return svg(w, w, s + centre.map((q, j) => T(m, m + 10 + (j - (centre.length - 1) / 2) * 36, 28, q)).join(''));
};
// Two things compared line by line, on the arms of a balance. rows: [icon, label, left, right]
export const scales = (a, b, rs, ca = 'green', cb = 'yellow') => div('display:grid;grid-template-columns:1fr 1fr;gap:0 26px;text-align:center', rs.map(([ic, l, x, y]) => div('grid-column:1/3;display:flex;align-items:center;justify-content:center;gap:14px;padding:12px 0 8px', svg(44, 44, I(ic, 22, 22, 44)) + `<b style="font-size:31px">${l}</b>`) + `<p>${x}</p><p>${y}</p>`).join(''))
  + svg(640, 206, P('M30 16H290Q270 62 160 62Q50 62 30 16Z', ca) + P('M350 16H610Q590 62 480 62Q370 62 350 16Z', cb) + L('M160 62V92H480V62') + P('M300 206L312 88Q320 70 328 88L340 206Z', 'grey') + C(320, 92, 8, '#fff') + C(160, 92, 7, '#fff') + C(480, 92, 7, '#fff') + T(160, 142, 32, a, { w: 700, c: ca }) + T(480, 142, 32, b, { w: 700, c: cb }), 'margin-top:20px');
// Two columns of discs with words underneath.
export const grid = (it, from = 0) => div('display:grid;grid-template-columns:1fr 1fr;gap:34px 28px;text-align:center', it.map(([ic, h, t, c], i) => div('', svg(120, 120, disc(60, 60, 54, c || hue(i + from), ic), 'margin:0 auto 10px') + words(h, t, c || hue(i + from)))).join(''));
