// Shapes for the pictures on the Simulations page. One light source, one set of
// colours (the homepage's blue, sky, violet and slate, with amber for money),
// no outlines, no faces and no emoji.
export const C = { navy: '#1e293b', ink: '#334155', blue: '#1d4ed8', mid: '#3b82f6', sky: '#38bdf8', pale: '#bfdbfe', violet: '#7c3aed', lav: '#c4b5fd', slate: '#94a3b8', mist: '#cbd5e1', white: '#ffffff', gold: '#fbbf24', deep: '#d97706', green: '#10b981', leaf: '#34d399', rose: '#f472b6', red: '#e11d48' };
const SKIN = ['#8d5b3e', '#a9714b', '#6f4630', '#c08a63'];
export const r = (x, y, w, h, f, q = 0, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${e}/>`;
export const c = (x, y, q, f, e = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${e}/>`;
export const el = (x, y, a, b, f, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
export const p = (d, f, e = '') => `<path d="${d}" fill="${f}" ${e}/>`;
export const l = (d, s, w = 4, e = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
export const g = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
export const t = (x, y, s, n, f, e = '') => `<text x="${x}" y="${y}" font-size="${n}" fill="${f}" ${e}>${s}</text>`;
export const dash = 'stroke-dasharray="2 10"';
// The ground: a pale wash with one large soft disc behind the subject.
export const scene = (tone, body, disc = [320, 170, 190]) => {
  const [a, b, d] = { blue: ['#dbe9ff', '#eef4ff', '#c7dcff'], violet: ['#e6dfff', '#f4f0ff', '#d6caff'], sky: ['#d3effe', '#eefaff', '#b6e4fd'], slate: ['#e2e9f2', '#f3f6fa', '#d1dbe8'] }[tone];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320"><defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs><rect width="640" height="320" fill="url(#bg)"/>${disc ? c(...disc, d, 'opacity=".55"') : ''}${body}</svg>`;
};
export const shade = (x, y, w) => el(x, y, w, w * .13, '#0f172a', 'opacity=".12"');
// Half-length figure, 80 wide and about 118 tall, standing on y = 0.
export const person = (x, y, k, { top = C.blue, skin = 0, hair = 'short', dir = 1, drape } = {}) => {
  const s = SKIN[skin], h = '#1f1a1a';
  const back = { long: p('M-24 -92q0 -28 24 -28t24 28v34h-48z', h), scarf: p('M-29 -88q0 -34 29 -34t29 34q0 28 9 42h-76q9 -14 9 -42z', drape || C.violet), bun: c(-20 * dir, -112, 11, h) }[hair] || '';
  const front = {
    short: p('M-21 -92q-3 -29 21 -29t21 29q-4 -12 -14 -14q-16 2 -28 14z', h),
    bun: p('M-21 -90q-3 -30 21 -30t21 30q-6 -16 -21 -18q-15 2 -21 18z', h),
    long: p('M-21 -88q-3 -31 21 -31t21 31q-4 -14 -12 -19q-14 8 -30 19z', h),
    scarf: p('M-22 -84q-3 -31 22 -31t22 31q-6 -19 -22 -19t-22 19z', drape || C.violet),
    turban: p('M-25 -96q0 -28 25 -28t25 28q-10 -9 -25 -9t-25 9z', drape || C.gold) + p('M-23 -100q22 -20 46 -12q-20 -14 -34 -10z', '#0f172a', 'opacity=".12"'),
    grey: p('M-21 -92q-3 -29 21 -29t21 29q-4 -12 -14 -14q-16 2 -28 14z', '#cbd5e1'),
  }[hair];
  return g(x, y, k, back + p('M-42 0v-18q0 -32 32 -36h20q32 4 32 36v18z', top) + (drape && hair !== 'scarf' && hair !== 'turban' ? p('M-24 -51q26 14 40 51h-26q-6 -30 -28 -40z', drape) : '')
    + p('M42 0v-18q0 -32 -32 -36q14 16 12 54z', '#0f172a', 'opacity=".1"') + p('M-9 -72h18v18q-9 9 -18 0z', s) + p('M-9 -66q9 8 18 0v5q-9 8 -18 0z', '#000', 'opacity=".14"') + c(0, -86, 20, s) + front);
};
export const coin = (x, y, q = 14) => c(x, y, q, C.deep) + c(x, y - q * .1, q * .94, C.gold) + c(x, y - q * .1, q * .68, 'none', `stroke="${C.deep}" stroke-width="${q * .11}"`) + g(x - q * .72, y - q * .83, q * .06, l('M7 6h10M7 10h10M7 6h3q4.500 0 4.500 4t-4.500 4h-2l6 5', '#92400e', 2.200));
export const stack = (x, y, n, w = 17) => Array.from({ length: n }, (_, i) => el(x, y - i * 7.5, w, w * .34, C.deep) + r(x - w, y - i * 7.5 - 5, 2 * w, 5, C.deep) + el(x, y - i * 7.5 - 5, w, w * .34, C.gold)).join('');
export const house = (x, y, k, wall = C.white, roof = C.blue) => g(x, y, k, r(-30, -40, 60, 40, wall) + p('M0 -40h30v40h-30z', '#0f172a', 'opacity=".06"') + p('M-38 -38L0 -68L38 -38z', roof) + r(-7, -22, 14, 22, C.ink, 2) + r(-23, -30, 10, 10, C.pale, 1) + r(13, -30, 10, 10, C.pale, 1));
export const tree = (x, y, k, f = C.leaf) => g(x, y, k, r(-3, -26, 6, 26, '#7c5a43') + c(0, -40, 20, f) + p('M0 -60a20 20 0 0 1 0 40a26 26 0 0 0 0 -40z', '#0f172a', 'opacity=".1"'));
export const cloud = (x, y, k, f = C.white, o = 1) => g(x, y, k, `<g opacity="${o}">` + c(-24, 0, 16, f) + c(0, -10, 22, f) + c(26, -1, 17, f) + r(-38, 0, 80, 16, f, 8) + '</g>');
export const card = (x, y, w, h, s = '', q = 12) => r(x + 3, y + 6, w, h, '#0f172a', q, 'opacity=".1"') + r(x, y, w, h, C.white, q) + s;
export const tick = (x, y, k, f = C.green) => g(x, y, k, c(0, 0, 12, f) + l('M-5 0l4 4.500l7 -8', C.white, 3));
export const cross = (x, y, k, f = C.red) => g(x, y, k, c(0, 0, 12, f) + l('M-4 -4l8 8M4 -4l-8 8', C.white, 3));
export const fish = (x, y, k, f = C.gold, d = 1) => `<g transform="translate(${x} ${y}) scale(${k * d} ${k})">` + el(0, 0, 15, 8, f) + p('M-12 0l-13 -8v16z', f) + c(8, -2, 1.700, C.navy) + '</g>';
export const plus = (x, y, k, f = C.red) => g(x, y, k, r(-4, -12, 8, 24, f, 1.500) + r(-12, -4, 24, 8, f, 1.500));
