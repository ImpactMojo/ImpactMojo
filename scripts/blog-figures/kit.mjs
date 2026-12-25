// Building blocks for the figures inside blog posts. Each figure is a page 720px wide, laid out in
// HTML so that text wraps by itself, and saved at twice that size. A phone shows it at about half
// width, so no text is under 28px here (14px on the phone).
const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const DARK = '#1A1030', LIGHT = '#FFFFFF';
export const ink = bg => contrast(bg, DARK) >= contrast(bg, LIGHT) ? DARK : LIGHT;

export const themes = {
  night: { bg: '#1B1145', c: ['#FFB703', '#FB6F92', '#4CC9F0', '#80ED99', '#FF9F1C', '#C77DFF'] },
  leaf: { bg: '#0B3B2E', c: ['#E9C46A', '#95D5B2', '#F4A261', '#FFFFFF', '#E76F51', '#74C69D'] },
  cream: { bg: '#FFF1DC', c: ['#C1121F', '#F4A261', '#1F7A70', '#E9C46A', '#4C3BB0', '#D62878'] },
  sky: { bg: '#BDE7F5', c: ['#FF7A45', '#FFD23F', '#0E6B62', '#D61F4C', '#26458A', '#FFFFFF'] },
  rose: { bg: '#FFD6DE', c: ['#B8143A', '#FFB400', '#1F5FA8', '#14705E', '#6A1FA8', '#FFFFFF'] },
  sun: { bg: '#FFC83D', c: ['#B3172E', '#0E6B62', '#2E294E', '#FFFFFF', '#D94A1E', '#1F5FA8'] },
  sea: { bg: '#0A3A5E', c: ['#FFD166', '#06D6A0', '#EF8354', '#9BE7FF', '#FF8FA3', '#FFFFFF'] },
  clay: { bg: '#6B2417', c: ['#FFB627', '#FFDFC2', '#8BD3C7', '#FF8A5B', '#F7C1BB', '#FFFFFF'] },
};

let seed = 5;
export const setSeed = n => { seed = n; };
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const div = (style, inner = '') => `<div style="${style}">${inner}</div>`;
export const svg = (w, h, inner, st = '') => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;${st}">${inner}</svg>`;
export const T = (x, y, s, t, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${o.w || 700}" fill="${o.f}" text-anchor="${o.a || 'start'}">${t}</text>`;
export const L = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
export const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
export const C = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
export const R = (x, y, w, h, f, r = 0, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;

export const title = (t, sub = '') => `<h1>${t}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}`;
export const note = t => `<p class="note">${t}</p>`;
export const block = (bg, head, text = '', o = {}) => div(`background:${bg};color:${ink(bg)};border-radius:20px;padding:${o.pad || '24px 28px'};${o.st || ''}`, `${head ? `<b style="font-size:${o.size || 36}px">${head}</b>` : ''}${text ? `<p style="margin-top:${head ? 6 : 0}px">${text}</p>` : ''}`);

// Numbered steps joined by a line. items: [head, text, colour?]
export const steps = (th, items, o = {}) => div('position:relative', items.map(([h, t, col], i) => {
  const c = col || th.c[(o.from || 0) + (o.one ? 0 : i % (o.n || 5))];
  return div('display:flex;gap:26px;position:relative;padding-bottom:' + (i < items.length - 1 ? (o.gap || 30) : 0) + 'px',
    (i < items.length - 1 ? div(`position:absolute;left:35px;top:40px;bottom:-10px;width:8px;background:${ink(th.bg)};opacity:.28`) : '')
    + div(`flex:none;width:78px;height:78px;border-radius:39px;background:${c};color:${ink(c)};font-weight:800;font-size:42px;display:flex;align-items:center;justify-content:center;position:relative`, o.marks ? o.marks[i] : i + 1)
    + div('flex:1;padding-top:' + (t ? 4 : 16) + 'px', `<b style="font-size:36px">${h}</b>${t ? `<p style="margin-top:4px">${t}</p>` : ''}`));
}).join(''));

export const tiles = (th, items, o = {}) => div(`display:grid;grid-template-columns:repeat(${o.cols || 2},1fr);gap:18px`, items.map(([h, t, col], i) => {
  const c = col || th.c[(i + (o.from || 0)) % th.c.length];
  return block(c, h, t, { size: o.size, st: o.st });
}).join(''));

export const arrow = (c, t = '') => div('display:flex;align-items:center;gap:18px;padding:8px 0 8px 40px', svg(44, 58, L('M22 6V48M6 34L22 51L38 34', c, 9)) + (t ? `<p style="font-weight:700">${t}</p>` : ''));

// Rows compared across two columns. rows: [label, left, right]
export const versus = (th, a, b, rows, ca = th.c[0], cb = th.c[2]) => div('display:grid;grid-template-columns:1fr 1fr;gap:12px',
  block(ca, a, '', { size: 34, pad: '18px 24px' }) + block(cb, b, '', { size: 34, pad: '18px 24px' })
  + rows.map(([l, x, y]) => div(`grid-column:1/3;font-weight:800;font-size:30px;padding:14px 4px 0`, l)
    + div(`border-left:10px solid ${ca};padding:4px 10px 4px 18px`, x) + div(`border-left:10px solid ${cb};padding:4px 0 4px 18px`, y)).join(''));

// A ring of labelled discs with arrows between them.
export const ring = (th, items, centre = '') => {
  const n = items.length, w = 640, cx = 320, cy = 320, r = 218, k = n > 4 ? 88 : 98, fg = ink(th.bg);
  const at = (a, q = r) => [cx + q * Math.cos(a), cy + q * Math.sin(a)];
  let s = '';
  items.forEach(([t], i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n, gap = (k + 16) / r, b = a + 2 * Math.PI / n - gap, st = a + gap;
    const [x1, y1] = at(st), [x2, y2] = at(b), ta = b + Math.PI / 2 - .08;
    s += L(`M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`, fg, 10);
    s += L([2.6, -2.6].map(d => `M${x2} ${y2}L${x2 + 28 * Math.cos(ta + d)} ${y2 + 28 * Math.sin(ta + d)}`).join(''), fg, 10);
  });
  items.forEach(([t], i) => {
    const [x, y] = at(-Math.PI / 2 + i * 2 * Math.PI / n), c = th.c[i % th.c.length], ls = t.split('|');
    s += C(x, y, k, c) + ls.map((q, j) => T(x, y + 11 + (j - (ls.length - 1) / 2) * 34, ls.length > 1 || t.length > 8 ? 29 : 36, q, { a: 'middle', f: ink(c), w: 800 })).join('');
  });
  centre.split('|').forEach((q, j, z) => { s += T(cx, cy + 12 + (j - (z.length - 1) / 2) * 38, 32, q, { a: 'middle', f: fg }); });
  return svg(w, w, s);
};
export const page = (th, body) => `<div id="fig" style="background:${th.bg};color:${ink(th.bg)}">${body}</div>`;
