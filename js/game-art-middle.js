/* The Real Middle: a road that climbs from the huts beside a railway line to the
   apartment towers of an Indian city, early in the day. Everyone stands on the
   road at the point their income reaches in the country's distribution, so each
   change of income moves a person up or down it. The tins beside the player are
   savings, one for each half lakh, and a loan notice takes their place in debt.
   The sun climbs as the ten years pass. State: p (the player's percentile),
   hh (the five households' percentiles), sav (rupees) and round (0 to 10). */
(function () {
  var X = function (q) { return 74 + (Math.max(8, Math.min(99, q)) - 8) / 91 * 760; };
  var Y = function (x) { return 596 - 236 * Math.pow(Math.max(0, x - 40) / 860, 1.25); };
  GameArt.scene('middle', {
  start: { p: 60, hh: [34, 46, 68, 86, 96], sav: 150000, round: 0 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, P = k.person, K = k.k, s = '', i, O = 'style="opacity:0"';
    var edge = function (d) { var a = ''; for (var t = -20; t <= 980; t += 50) a += (a ? 'L' : 'M') + t + ' ' + (Y(t) + d).toFixed(0); return a; };
    s += k.wash(0, 0, 960, 560, ['#6f8fd8', '#f4b8c4', '#ffe3b0']) + K('sun', k.glow(0, 0, 200, '#fff3c4', .95) + c(0, 0, 34, '#fffbe6')) + '<g class="ga-drift">' + k.cloud(230, 96, 1.2, '#ffe9ea') + k.cloud(560, 70, .8, '#fff2ee') + '</g>' + k.birds(420, 170, 1, '#5b4a86');
    // the far city and the line with its train
    s += k.plane(5, [[20, 250, 60], [90, 226, 44], [140, 262, 70], [226, 236, 50], [290, 254, 64], [370, 210, 46], [424, 240, 70], [510, 200, 50], [570, 226, 60], [648, 170, 54], [712, 196, 60]].map(function (q, n) { return r(q[0], q[1], q[2], 320, n % 2 ? '#a997d2' : '#9a86c8') + [0, 1, 2, 3, 4].map(function (m) { return l('M' + (q[0] + 9) + ' ' + (q[1] + 16 + m * 18) + 'h' + (q[2] - 18), '#c3b3e2', 4, 'stroke-dasharray="7 7"'); }).join(''); }).join(''));
    s += r(-20, 470, 560, 10, '#6b5a86') + [0, 1, 2, 3, 4, 5].map(function (n) { return r(10 + n * 96, 478, 12, 60, '#6b5a86'); }).join('') + '<g class="ga-drift">' + r(-10, 430, 420, 38, '#2f6fb0', 6) + p('M410 430q30 4 34 38h-34Z', '#2f6fb0') + r(-10, 450, 446, 7, '#f7c948') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return r(4 + n * 40, 436, 24, 12, '#ffe9b8', 2); }).join('') + '</g>';
    // the ground each home stands on
    s += p(edge(-46) + 'V740H-20Z', '#7da86b') + p(edge(-34) + 'V740H-20Z', '#c98f62');
    var H = function (x, f) { return '<g transform="translate(' + x + ' ' + (Y(x) - 30).toFixed(0) + ')">' + f + '</g>'; }, win = function (x, y, w, h, f) { return r(x, y, w, h, '#fff', 1.5) + r(x + 2, y + 2, w - 4, h - 4, f || '#5b8fc9', 1); };
    s += H(838, r(-66, -330, 122, 346, '#e8eef8') + r(34, -330, 22, 346, '#b9c6de') + r(-76, -340, 142, 12, '#1f4f8f') + [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) { return [0, 1].map(function (m) { return win(-56 + m * 44, -314 + n * 38, 34, 22, (n * 3 + m) % 4 ? '#6aa5dd' : '#ffd98a') + r(-58 + m * 44, -292 + n * 38, 38, 5, '#1f4f8f'); }).join(''); }).join('') + r(-26, -16, 40, 32, '#1f4f8f', 2) + l('M-10 -340v-30M20 -340v-18', '#5b6b7a', 3));
    s += H(716, r(-54, -190, 104, 206, '#f7c27a') + r(32, -190, 18, 206, '#d99b4f') + r(-62, -198, 120, 10, '#a34a2a') + [0, 1, 2].map(function (n) { return win(-44, -178 + n * 54, 28, 28) + win(-6, -178 + n * 54, 28, 28, n === 1 ? '#ffd98a' : 0) + r(-50, -146 + n * 54, 78, 7, '#a34a2a') + l('M-46 ' + (-160 + n * 54) + 'v14M-34 ' + (-160 + n * 54) + 'v14', '#a34a2a', 1.6); }).join('') + r(-20, -20, 26, 36, '#7a3a1c', 1) + r(6, -226, 36, 30, '#1f2937', 5) + l('M10 -196v4M38 -196v4', '#1f2937', 4));
    s += H(588, k.house(0, 14, 108, 92, { wall: '#7cc7b0', roof: '#4a8f7c', kind: 'flat', doors: [[-22, 26, 52, '#6b3a1e']], wins: [[20, -66, 26, 26]] }) + r(14, -128, 30, 28, '#1f2937', 5) + l('M-40 -88q12 14 24 0', '#fff', 2) + r(-38, -86, 10, 16, '#ec6fa0') + r(-24, -84, 10, 14, '#facc15'));
    s += H(456, k.house(0, 12, 92, 70, { wall: '#d9785a', roof: '#8d95a3', kind: 'tin', doors: [[-18, 24, 46, '#2d5f73']], wins: [[18, -50, 20, 20]] }));
    s += H(336, k.house(0, 12, 88, 60, { wall: '#c99a6b', roof: '#a9492f', kind: 'tile', doors: [[-14, 24, 42, '#5f3b20']], wins: [[18, -44, 17, 17]] }));
    s += H(206, k.house(0, 12, 84, 50, { wall: '#b98558', roof: '#c69a4e', kind: 'thatch', doors: [[0, 24, 38, '#4d2f1b']] }) + k.pot(50, 14, .7, '#b9502f'));
    s += H(76, p('M-50 14L-34 -40H38L52 14Z', '#3f7fc4') + p('M-50 14L-34 -40L-14 14Z', '#2f66a5') + p('M-6 14L4 -30L16 14Z', '#22364f') + l('M-34 -40L-52 -30M38 -40L56 -30', '#7a5c40', 3) + r(40, 0, 20, 14, '#e0a93a', 2));
    s += k.palm(140, Y(140) - 26, 150, { lean: -10, leaf: '#3f8d5c', trunk: '#7d6a4c' }) + k.bush(268, Y(268) - 24, .9, '#4d9468') + k.bush(652, Y(652) - 24, .8, '#4d9468') + k.pole(520, Y(520) - 24, 150) + k.pole(780, Y(780) - 24, 150);
    // the road
    s += p(edge(-22) + 'V740H-20Z', '#e8d3b2') + p(edge(-14) + 'V740H-20Z', '#59607a') + l(edge(34), '#f5d76e', 4.5, 'stroke-dasharray="26 22"') + p(edge(92) + 'V740H-20Z', '#e8d3b2') + p(edge(102) + 'V740H-20Z', '#b9764a') + p(edge(140) + 'V740H-20Z', '#a3633c');
    for (i = 0; i < 17; i++) s += k.grass(30 + i * 57, Y(30 + i * 57) + 128 + (i % 3) * 22, .8);
    // the five households, each at their own point on the road
    var pill = function (t, y, w, f, g, z) { return r(-w / 2, y, w, z + 9, f, 6) + '<text y="' + (y + z + 1) + '" text-anchor="middle" font-family="Inter,sans-serif" font-size="' + z + '" font-weight="700" fill="' + g + '">' + t + '</text>'; };
    [['Mehta', { wear: 'coat', a: '#334155', b: '#334155', skin: 1, hair: 'short', glad: 1 }], ['Arjun', { wear: 'shirt', a: '#38bdf8', b: '#1e3a5f', skin: 2, hair: 'short', specs: 1 }], ['Priya', { wear: 'salwar', a: '#8b5cf6', b: '#fef3c7', t: '#ddd6fe', skin: 1, hair: 'long' }], ['Raju', { wear: 'shirt', a: '#f97316', b: '#475569', skin: 3, hair: 'cap', tache: 1 }], ['Lakshmi', { wear: 'sari', a: '#dc2626', b: '#fcd34d', t: '#fcd34d', skin: 4, hair: 'bun', bindi: 1 }]].forEach(function (q, n) {
      s += K('h' + (4 - n), P(0, 0, 1.26, Object.assign({ d: n % 2 ? 1 : -1 }, q[1])) + pill(q[0], -156, q[0].length * 9 + 16, '#fff', '#1b2c44', 14));
    });
    // the player with a child, and the family's savings
    s += K('you', K('tins', [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<g class="ga-f">' + r(36 + n % 3 * 23, -15 - Math.floor(n / 3) * 16, 21, 15, ['#e0a93a', '#c98a1e', '#f2c45a'][n % 3], 3) + r(34 + n % 3 * 23, -17 - Math.floor(n / 3) * 16, 25, 5, '#8a5a12', 2) + '</g>'; }).join('')) + K('loan', l('M58 0V-54', '#7a5c40', 5) + r(32, -80, 54, 34, '#fff7ed', 3) + r(32, -80, 54, 34, 'none', 3, 'stroke="#b4232a" stroke-width="4"') + '<text x="59" y="-57" text-anchor="middle" font-family="Inter,sans-serif" font-size="18" font-weight="700" fill="#b4232a">Loan</text>', O) + P(0, 0, 1.95, { wear: 'kurta', a: '#f59e0b', b: '#f8fafc', skin: 2, hair: 'short', R: [13, -44], L: [-9, -42] }) + P(-30, 2, 1.28, { kid: 1, wear: 'frock', a: '#ec4899', b: '#fbcfe8', skin: 2, hair: 'plait' }) + pill('You', 12, 52, '#1b2c44', '#fff', 17));
    k.lamp(588, 380, 70); k.lamp(716, 330, 90); k.lamp(838, 230, 130); k.lamp(336, 480, 60);
    return s;
  },
  update: function (s, h) {
    var x = X(s.p), n = s.sav <= 0 ? 0 : Math.max(1, Math.min(9, Math.round(s.sav / 50000)));
    s.hh.forEach(function (q, i) { h.move('h' + i, X(q), Y(X(q)) + 4); });
    h.move('you', x, Y(x) + 88); h.count('tins', n); h.show('loan', s.sav < 0); h.move('sun', 110 + s.round * 34, 330 - s.round * 24);
    return 'A road climbs from a tarpaulin hut beside a railway line, past small houses and flats, to a tall apartment block. You stand on it with a child, in the top ' + (100 - s.p) + ' per cent of households by income, ' + (s.sav < 0 ? 'beside a loan notice.' : n ? 'with ' + n + (n === 1 ? ' tin' : ' tins') + ' of savings.' : 'with no savings.') + ' Lakshmi, Raju, Priya, Arjun and the Mehta family stand higher or lower on the same road.';
  }
  });
})();
