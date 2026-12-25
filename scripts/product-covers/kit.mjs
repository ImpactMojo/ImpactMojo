// Drawing parts for the product covers. Everything is a line: closed shapes are
// stacks of contours, quantities are counts of lines. Same seed, same drawing.
export const E = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const f = (n) => +n.toFixed(1);
export const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const P = (d, c, w = 1.3, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;

// Closed contours around a centre. n rings from r0 to r, wobbling together.
export function rings(cx, cy, r, c, { r0 = 6, n = Math.round((r - r0) / 4.2), wob = .07, seed = 7, w = 1.3, sx = 1, from = 0, to = 360 } = {}) {
  const q = rnd(seed * 7919 + 13), ph = [q() * 6.28, q() * 6.28, q() * 6.28], full = to - from >= 360;
  let o = '';
  for (let i = 0; i <= n; i++) {
    const R = r0 + (r - r0) * i / n, pts = [];
    for (let a = from; a <= to; a += 6) {
      const t = a * Math.PI / 180, k = 1 + wob * (Math.sin(2 * t + ph[0]) * .6 + Math.sin(3 * t + ph[1] + i * .03) * .5 + Math.sin(5 * t + ph[2]) * .22);
      pts.push(`${f(cx + R * k * sx * Math.cos(t))} ${f(cy + R * k * Math.sin(t))}`);
    }
    o += P('M' + (full ? pts.slice(0, -1) : pts).join('L') + (full ? 'z' : ''), c, w);
  }
  return o;
}
// A block of n stacked, slightly uneven lines. One line can stand for one unit.
export function stack(x, y, w, n, c, { gap = 5, seed = 3, sw = 1.4, amp = 1.1, hot = [], hotc = c } = {}) { // y is the bottom
  const q = rnd(seed * 104729 + 7); let o = '';
  for (let i = 0; i < n; i++) {
    const Y = y - i * gap, a = q() * 6.28, b = amp * (.6 + q());
    let d = `M${x} ${f(Y + b * Math.sin(a))}`;
    for (let k = 1; k <= 8; k++) d += `L${f(x + w * k / 8)} ${f(Y + b * Math.sin(a + k * 1.1))}`;
    o += P(d, hot.includes(i) ? hotc : c, hot.includes(i) ? sw * 1.9 : sw);
  }
  return o;
}
// A band made of parallel lines through points [x, y, half-width].
export function strand(pts, c, { n = 9, w = 1.3, dash = '' } = {}) {
  let o = '';
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1) * 2 - 1, p = pts.map(([x, y, h = 10]) => [x, y + h * t]);
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let k = 1; k < p.length; k++) { const m = (p[k - 1][0] + p[k][0]) / 2; d += `C${f(m)} ${f(p[k - 1][1])} ${f(m)} ${f(p[k][1])} ${f(p[k][0])} ${f(p[k][1])}`; }
    o += P(d, c, w, dash ? ` stroke-dasharray="${dash}"` : '');
  }
  return o;
}
// An ellipse filled with horizontal lines.
export function lens(cx, cy, rx, ry, c, { gap = 4, w = 1.4 } = {}) {
  let o = '';
  for (let y = -ry + gap / 2; y < ry; y += gap) { const x = rx * Math.sqrt(1 - (y / ry) ** 2); o += P(`M${f(cx - x)} ${f(cy + y)}H${f(cx + x)}`, c, w); }
  return o;
}
let uid = 0;
// Any outline filled with parallel lines at an angle.
export function hatch(d, c, { ang = 45, gap = 5, w = 1.2, edge = 1.6 } = {}) {
  const id = 'h' + (++uid); let o = '';
  for (let k = -900; k < 900; k += gap) o += `M-900 ${k}H900`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${o}" transform="translate(300 500) rotate(${ang})" stroke="${c}" stroke-width="${w}" fill="none"/></g>` + (edge ? P(d, c, edge) : '');
}
export const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
// A standing person: a ringed head over a body of nested arches. x is the middle, y the feet.
export function person(x, y, h, c, { w = 1.3, n = 4 } = {}) {
  const hr = h * .15, top = y - h * .64, bw = h * .24; let o = rings(x, y - h * .84, hr, c, { r0: 1.5, n: Math.max(2, Math.round(hr / 3)), wob: .02, w });
  for (let i = 0; i < n; i++) { const k = 1 - i / n, W = bw * k, T = top + (1 - k) * h * .3; o += P(`M${f(x - W)} ${y}V${f(T + W)}A${f(W)} ${f(W)} 0 0 1 ${f(x + W)} ${f(T + W)}V${y}`, c, w); }
  return o;
}
export const T = (x, y, s, c, { a = 'middle', z = 15, b = 600, r = 0, halo = '' } = {}) =>
  String(s).split('\n').map((l, k) => `<text x="${x}" y="${y + k * z * 1.25}" text-anchor="${a}" font-family="Inter" font-size="${z}" font-weight="${b}" fill="${c}"${halo ? ` stroke="${halo}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"` : ''}${r ? ` transform="rotate(${r} ${x} ${y})"` : ''}>${E(l)}</text>`).join('');
export const line = (x1, y1, x2, y2, c, { w = 1.2, dash = '3 5' } = {}) => P(`M${x1} ${y1}L${x2} ${y2}`, c, w, dash ? ` stroke-dasharray="${dash}"` : '');
export const curve = (d, c, w = 1.3, dash = '') => P(d, c, w, dash ? ` stroke-dasharray="${dash}"` : '');
export function arrow(x1, y1, x2, y2, c, w = 1.6) {
  const a = Math.atan2(y2 - y1, x2 - x1), k = 8;
  return P(`M${x1} ${y1}L${x2} ${y2}M${f(x2 - k * Math.cos(a - .5))} ${f(y2 - k * Math.sin(a - .5))}L${x2} ${y2}L${f(x2 - k * Math.cos(a + .5))} ${f(y2 - k * Math.sin(a + .5))}`, c, w);
}
// A band of straight lines, for anything that really is linear.
export const band = (x1, y1, x2, y2, c, { n = 5, h = 8, w = 1.3 } = {}) => Array.from({ length: n }, (_, i) => { const k = h * (i / (n - 1) * 2 - 1); return P(`M${x1} ${f(y1 + k)}L${x2} ${f(y2 + k)}`, c, w); }).join('');
