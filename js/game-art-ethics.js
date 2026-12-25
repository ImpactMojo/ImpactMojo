/* The Algorithm's Dilemma: a busy square in a South Asian city as the lights
   come on. State: round (1 to 8, 0 before play), e, f, p, t (efficiency,
   fairness, privacy and trust, 0 to 9: the last choice, or the average so far),
   picked, end. */
GameArt.scene('ethics', {
  start: { round: 0, e: 5, f: 6, p: 6, t: 6 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, s = '', O = 'style="opacity:0"', i, j;
    s += k.wash(0, 0, 960, 470, ['#46508f', '#8f6fae', '#f09a83', '#ffd3a1']) + k.moon(130, 92, 20) + '<g opacity=".7">' + k.stars(26, 960, 170, 5) + '</g><g class="ga-drift">' + k.cloud(420, 150, .8, '#f5b7ac', 'opacity=".6"') + k.cloud(740, 96, .9, '#c79ac4', 'opacity=".5"') + '</g>';
    var sky = 'M-10 470V330h50v-40h46v56h34v-90h52v70h60v-46h44v-30h40v110h70v-70h60v40h50v-100h48v90h70v-50h60v64h60v-104h54v80h60v-46h70v170Z'; s += k.plane(6, p(sky + 'M-10 460H970V545H-10Z', '#9c7ba6'));
    // the tower that runs the systems: more of it lights up as they do more
    s += r(66, 118, 206, 420, '#31406f') + r(66, 118, 24, 420, '#263259') + r(60, 108, 218, 14, '#40508a') + l('M170 108V66M170 74l-16 -10M170 74l16 -10', '#c7d2ee', 3) + c(170, 62, 4, '#f87171');
    var cells = ''; for (i = 0; i < 9; i++) for (j = 0; j < 5; j++) cells += '<rect class="ga-f" x="' + (104 + j * 33) + '" y="' + (134 + ((i * 5 + j * 7) % 9) * 38) + '" width="22" height="24" fill="#ffe08a"/>'; var off = ''; for (i = 0; i < 9; i++) for (j = 0; j < 5; j++) off += 'M' + (104 + j * 33) + ' ' + (134 + i * 38) + 'h22v24h-22Z'; s += p(off, '#4a5b97') + K('lit', cells);
    // the hall with four counters and the big board above
    s += r(290, 330, 350, 210, '#e9dcc7') + r(290, 330, 350, 12, '#c9b797') + r(282, 318, 366, 14, '#f6ecdc') + r(326, 138, 278, 176, '#1b2440', 10) + r(336, 148, 258, 156, '#243463', 5) + r(352, 314, 10, 20, '#1b2440') + r(568, 314, 10, 20, '#1b2440');
    var I = [
      p('M-50 -26h26l8 -14h32l8 14h26v62h-100Z', '#e2ecff') + c(0, 4, 20, '#243463') + c(0, 4, 11, '#5fb8f0'),
      r(-56, -34, 112, 70, '#e2ecff', 9) + r(-56, -18, 112, 15, '#243463') + r(-44, 12, 34, 9, '#f2b134', 2) + c(34, 16, 9, '#e2564a'),
      p('M-54 -38h84q10 0 10 10v34q0 10 -10 10h-52l-20 18v-18h-12q-10 0 -10 -10v-34q0 -10 10 -10Z', '#e2ecff') + l('M-46 -20h66M-46 -4h44', '#243463', 6) + p('M4 24h42q10 0 10 9v12q0 9 -10 9h-2v12l-14 -12h-26q-10 0 -10 -9v-12q0 -9 10 -9Z', '#f2b134'),
      p('M0 -48l46 16v28q0 36 -46 54q-46 -18 -46 -54v-28Z', '#e2ecff') + l('M-22 0l16 16l28 -32', '#243463', 9),
      p('M0 44Q-58 6 -54 -20Q-48 -46 -22 -42Q-6 -40 0 -24Q6 -40 22 -42Q48 -46 54 -20Q58 6 0 44Z', '#e2564a') + l('M-60 2h34l10 -18l16 34l12 -22l8 6h40', '#fff', 5),
      r(-52, -20, 104, 62, '#e2ecff', 7) + l('M-20 -20v-16q0 -6 6 -6h28q6 0 6 6v16', '#e2ecff', 8) + r(-52, 4, 104, 6, '#243463') + r(-9, -2, 18, 18, '#f2b134', 3),
      p('M-52 -18Q0 -40 52 -18V8Q34 40 0 42Q-34 40 -52 8Z', '#bfe8f5') + l('M-52 -14q-20 4 -18 18t18 14M52 -14q20 4 18 18t-18 14M-34 -6Q0 -18 34 -6M-34 8Q0 -2 34 8M-30 20Q0 12 30 20', '#5a7ea6', 4),
      p('M0 -24Q-26 -42 -62 -34V32Q-26 24 0 42Q26 24 62 32V-34Q26 -42 0 -24Z', '#e2ecff') + l('M0 -24V42M-48 -18q22 -2 36 6M-48 0q22 -2 36 6M48 -18q-22 -2 -36 6M48 0q-22 -2 -36 6', '#243463', 4)
    ];
    I.forEach(function (q, n) { s += K('i' + n, '<g transform="translate(465 224) scale(1.12)">' + q + '</g>', O); });
    s += K('i8', c(465, 226, 38, '#5fb8f0', 'opacity=".25"') + [[-60, -30], [60, -34], [-70, 34], [66, 36], [0, -56], [2, 58]].map(function (q) { return l('M465 226L' + (465 + q[0]) + ' ' + (226 + q[1]), '#8fb7ea', 3) + c(465 + q[0], 226 + q[1], 10, '#e2ecff'); }).join('') + c(465, 226, 22, '#f2b134'));
    for (i = 0; i < 4; i++) { var x = 304 + i * 84; s += r(x, 372, 70, 74, '#5a4a3a') + r(x + 4, 376, 62, 66, '#ffe9b8') + P(x + 35, 470, .84, { wear: ['shirt', 'salwar', 'kurta', 'sari'][i], a: ['#2563eb', '#0f766e', '#7c3aed', '#be185d'][i], b: '#fde68a', t: '#fff', skin: [1, 3, 2, 4][i], hair: ['short', 'scarf', 'mop', 'bun'][i], noShade: 1 }) + r(x - 3, 442, 76, 10, '#a5764a') + r(x, 452, 70, 88, '#e9dcc7'); }
    s += K('shut', [3, 2, 1].map(function (n) { var x = 304 + n * 84, d = ''; for (j = 0; j < 7; j++) d += 'M' + (x + 3) + ' ' + (382 + j * 9) + 'h64'; return '<g class="ga-f">' + r(x + 1, 373, 68, 70, '#8c97a8') + l(d, '#6b7686', 2.4) + r(x + 26, 432, 18, 6, '#4b5563') + '</g>'; }).join(''));
    // old street fronts on the right, with a tea stall
    s += r(660, 214, 130, 326, '#d9806c') + r(790, 254, 180, 286, '#e6b25e') + r(652, 204, 146, 14, '#f0a591') + r(784, 244, 190, 14, '#f3cb83');
    [[680, 240], [736, 240], [680, 316], [736, 316], [812, 280], [866, 280], [812, 354], [866, 354]].forEach(function (q, n) { s += r(q[0] - 4, q[1] - 4, 42, 60, '#fff', 3, 'opacity=".45"') + p('M' + q[0] + ' ' + (q[1] + 52) + 'v-34q17 -22 34 0v34Z', n % 3 ? '#3f5b8a' : '#ffd98a') + l('M' + (q[0] - 6) + ' ' + (q[1] + 55) + 'h46', '#7a3f34', 4); });
    s += r(664, 400, 122, 140, '#4a3040') + r(796, 420, 168, 120, '#4a3040') + p('M656 400h138l12 28H644Z', '#0f8a7a') + p('M790 420h180v26H780Z', '#c2255c') + l('M680 400v28M706 400v28M732 400v28M758 400v28', '#fff', 7, 'opacity=".35"');
    s += r(672, 480, 106, 60, '#8a5a36') + r(666, 472, 118, 10, '#c08a5a') + P(716, 540, 1.06, { wear: 'kurta', a: '#f8fafc', b: '#64748b', skin: 1, hair: 'topi', beard: 1, t: '#fff', L: [-12, -62], R: [12, -64], glad: 1 }) + r(672, 482, 106, 58, '#8a5a36') + r(666, 474, 118, 10, '#c08a5a') + p('M744 474v-16q0 -8 10 -8t10 8v16Z', '#cbd5e1') + [682, 694, 706].map(function (x) { return r(x, 466, 8, 9, '#f2b48a', 1); }).join('') + [[812, 500, '#f2b134'], [838, 500, '#e2564a'], [866, 500, '#7bb342'], [894, 500, '#f2b134']].map(function (q) { return k.basket(q[0], 540, .84, c(-7, -17, 6, q[2]) + c(4, -18, 6, q[2]) + c(-1, -24, 6, q[2])); }).join('');
    k.lamp(730, 450, 90); k.lamp(860, 470, 90); k.lamp(465, 410, 150); [[680, 258], [808, 298]].forEach(function (q) { k.lamp(q[0] + 14, q[1] + 10, 24); });
    // street
    s += p('M-10 536H970V730H-10Z', '#6d6a83') + p('M-10 536H970V566H-10Z', '#b9a9b4') + p('M-10 566H970V572H-10Z', '#8c7f92') + [380, 436, 492, 548].map(function (x) { return p('M' + x + ' 590h30l-20 130h-46Z', '#f3eef2', 'opacity=".75"'); }).join('') + l('M-10 650H330M640 650H970', '#f3eef2', 4, 'stroke-dasharray="30 24" opacity=".6"');
    s += '<g transform="translate(836 640) scale(1.06)">' + e(0, 24, 78, 8, '#0b1530', 'opacity=".2"') + p('M-70 16V-30Q-66 -66 -34 -66H36Q52 -60 62 -22L72 16Z', '#1f8a5b') + p('M-70 -26Q-66 -66 -34 -66H36Q46 -62 52 -44H-62Z', '#f2b134') + p('M-52 -36h50v28h-50ZM6 -36h40l10 28H6Z', '#dff1f7') + P(-26, 15, .74, { noShade: 1, wear: 'sari', a: '#c2255c', skin: 2 }) + r(-66, -8, 132, 26, '#1f8a5b', 5) + c(-46, 20, 13, '#1f2937') + c(-46, 20, 5, '#cbd5e1') + c(48, 20, 13, '#1f2937') + c(48, 20, 5, '#cbd5e1') + '</g>';
    // cameras: they come as privacy goes
    s += K('cams', [[250, 566], [650, 566], [50, 606], [790, 566], [916, 600]].map(function (q, n) { var d = q[0] > 480 ? -1 : 1; return '<g class="ga-f" transform="translate(' + q + ')">' + p('M' + 18 * d + ' -196L' + 126 * d + ' 40H' + -12 * d + 'Z', '#8fe3ff', 'opacity=".2"') + r(-3, -214, 6, 214, '#39435f') + r(-9, -4, 18, 6, '#39435f') + l('M0 -206h' + 16 * d, '#39435f', 5) + '<g transform="translate(' + 16 * d + ' -204) rotate(' + 20 * d + ')">' + r(d > 0 ? -6 : -28, -9, 34, 17, '#e5e9f2', 4) + c(24 * d, 0, 6, '#1b2440') + c(24 * d, 0, 2.6, '#ff6b6b') + '</g></g>'; }).join(''));
    // people: they come and stay as trust grows
    var W = [
      [470, 640, 1.42, { wear: 'salwar', a: '#0f766e', b: '#f8fafc', t: '#f2b134', skin: 2, hair: 'long', glad: 1, L: [-11, -48], R: [8, -62], extra: r(4, -70, 8, 13, '#1f2937', 1) }],
      [390, 620, 1.28, { wear: 'shirt', a: '#f2b134', b: '#334155', skin: 1, d: 1 }], [544, 624, 1.3, { wear: 'sari', a: '#7c3aed', b: '#f2b134', t: '#fde68a', skin: 3, d: -1 }],
      [586, 636, .98, { kid: 1, wear: 'frock', a: '#dc2626', skin: 2, hair: 'plait', t: '#fff', glad: 1 }], [310, 636, 1.36, { wear: 'kurta', a: '#f8fafc', b: '#64748b', skin: 1, old: 1, hair: 'topi', beard: 1, t: '#fff', extra: l('M14 -46L18 0', '#7a4d2c', 3) }],
      [240, 668, 1.5, { wear: 'coat', a: '#1e3a8a', b: '#1f2937', t: '#fff', skin: 4, hair: 'short', specs: 1, L: [-12, -44], extra: r(-20, -44, 16, 12, '#7a4d2c', 2) }], [688, 652, 1.4, { wear: 'salwar', a: '#be185d', b: '#fde68a', t: '#fff', skin: 0, hair: 'scarf', d: -1, glad: 1 }],
      [630, 690, 1.56, { wear: 'shirt', a: '#2563eb', b: '#1f2937', skin: 0, hair: 'mop', d: -1, L: [-10, -46] }], [360, 700, 1.6, { wear: 'sari', a: '#0e7490', b: '#fde68a', t: '#f8d66d', skin: 1, hair: 'bun', old: 1, extra: k.basket(12, -40, .7, c(-4, -16, 5, '#7bb342')) }], [150, 690, 1.56, { wear: 'lungi', a: '#fef3c7', b: '#0f766e', skin: 0, tache: 1 }]
    ]; s += K('crowd', W.map(function (w) { return '<g class="ga-f">' + P(w[0], w[1], w[2], w[3]) + '</g>'; }).join(''));
    return s;
  },
  update: function (s, h) {
    var n = s.round ? s.round - 1 : 8, i; for (i = 0; i < 9; i++) h.show('i' + i, s.end ? i === 8 : i === n);
    h.count('lit', Math.round(6 + s.e / 9 * 39)); h.count('shut', Math.max(0, Math.min(3, Math.round((8 - s.f) / 2)))); h.count('cams', Math.max(0, Math.min(5, Math.round((8 - s.p) * .72)))); h.count('crowd', Math.round(3 + s.t / 9 * 7.4));
    var cams = Math.max(0, Math.min(5, Math.round((8 - s.p) * .72)));
    return 'A city square at dusk, with public counters under a large screen. ' + (cams ? cams + (cams === 1 ? ' camera watches' : ' cameras watch') + ' the street. ' : 'No cameras watch the street. ') + (s.t >= 6 ? 'The square is full of people.' : s.t >= 4 ? 'Some people are out.' : 'Few people are out.') + (s.f < 5 ? ' Some counters are shut.' : '');
  }
});
