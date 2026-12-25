/* Epidemic Response Challenge: the yard of a district hospital in the rains.
   The bays of the ward are open to view, and a bed fills for each fifth of the
   hospital in use. The queue at the shelter grows with the week's new cases.
   A testing table, a ward tent, a vaccination post, health workers with
   umbrellas and a loudspeaker cart appear as money goes to each of the five
   kinds of work, and the rain stops when each case leads to fewer than one new
   case. State: n (new cases), use and trust (per cent), r (effective R0), and
   sv, tr, pr, co, cm (0 to 1, what the spending has built). */
GameArt.scene('clinic', {
  start: { n: 12, use: 15, trust: 70, r: 2.5, sv: 0, tr: 0, pr: 0, co: 0, cm: 0 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, O = 'style="opacity:0"', s = '', i, R = k.rng(9);
    var T = function (x, y, z, t, f) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Inter,sans-serif" font-size="' + z + '" font-weight="700" fill="' + f + '">' + t + '</text>'; };
    s += k.wash(0, 0, 960, 430, ['#5f7f93', '#8fadb5', '#cddcd6']) + K('clear', k.wash(0, 0, 960, 430, ['#4fb0dc', '#a9dcec', '#fdf3cf']) + k.glow(760, 110, 200, '#fffbe0', .9) + c(760, 110, 30, '#fffdf0'), O);
    s += K('grey', '<g class="ga-drift">' + k.cloud(170, 84, 1.9, '#6f8a99') + k.cloud(470, 60, 2.2, '#7d97a4') + k.cloud(800, 96, 1.9, '#6f8a99') + '</g>') + K('white', '<g class="ga-drift">' + k.cloud(240, 90, 1.3, '#fff') + k.cloud(560, 70, 1, '#fff') + '</g>', O);
    s += k.plane(5, p('M-20 330Q200 268 420 312T760 292T980 318V460H-20Z', '#5c8f7a') + p('M-20 356Q240 316 520 344T980 340V460H-20Z', '#4a7f63') + k.palm(612, 420, 190, { lean: 14, leaf: '#2f7a58', trunk: '#6d5a43' }) + k.palm(898, 420, 220, { lean: -18, leaf: '#3a8a60', trunk: '#6d5a43' }) + k.tree(716, 414, 1.25, { leaf: '#3f8f5f', trunk: '#6d5a43' }));
    s += p('M-20 404Q480 392 980 404V740H-20Z', '#7fb069') + p('M-20 470Q480 452 980 470V740H-20Z', '#c9a27a') + p('M-20 590Q480 566 980 590V740H-20Z', '#b98d63');
    // houses beyond, with doors that stand open while people trust the health workers
    s += k.house(676, 432, 104, 62, { wall: '#f0b48c', roof: '#a9492f', kind: 'tile', doors: [[0, 26, 42, '#5f3b20']] }) + k.house(838, 436, 118, 66, { wall: '#7cc4c4', roof: '#7b8794', kind: 'tin', doors: [[-6, 28, 44, '#5f3b20']] }) + K('shut', r(663, 390, 26, 42, '#8a4b2a') + r(818, 392, 28, 44, '#1f6f78') + l('M676 390v42M832 392v44', '#3a2418', 2), O) + K('home', P(700, 434, .62, { d: -1, wear: 'sari', a: '#be185d', b: '#fcd34d', t: '#fcd34d', skin: 3, hair: 'bun', mask: 1 }) + P(864, 438, .62, { wear: 'lungi', a: '#fef3c7', b: '#1d4ed8', skin: 2, hair: 'short', mask: 1 }));
    // the hospital, with its ward open to view
    s += e(330, 474, 320, 16, '#7a5c40', 'opacity=".4"') + r(52, 230, 532, 240, '#f4ead8') + r(52, 430, 532, 40, '#2a7f8c') + p('M36 214H600L584 236H52Z', '#1f6673') + r(36, 200, 564, 18, '#2a7f8c', 3) + r(206, 158, 226, 50, '#fdfaf2', 6) + r(206, 158, 226, 50, 'none', 6, 'stroke="#1f6673" stroke-width="4"') + T(319, 192, 25, 'District Hospital', '#1f6673');
    for (i = 0; i < 5; i++) {
      var x = 64 + i * 104, w = 96;
      s += r(x, 262, w, 150, '#bfe0dc', 4) + r(x, 262, w, 24, '#e4f3f0', 4) + l('M' + (x + w / 2) + ' 262v26', '#5b6b7a', 2) + l('M' + (x + w / 2 - 17) + ' 290h34', '#5b6b7a', 5) + r(x, 384, w, 28, '#8fbdb8') + r(x + 10, 366, w - 20, 12, '#fff', 3) + r(x + 8, 376, w - 16, 7, '#7b8a99', 2) + l('M' + (x + 12) + ' 346v62M' + (x + w - 12) + ' 360v48', '#5b6b7a', 4) + r(x + 14, 356, 24, 13, '#f8fafc', 5);
      s += K('bed' + i, '<g transform="translate(' + (x + 27) + ' 351)">' + e(0, 0, 10.5, 10, k.SKIN[[2, 1, 3, 2, 4][i]]) + p('M-11 1Q-12 -12 1 -11Q9 -11 9 -5Q0 -8 -11 1Z', ['#241a17', '#cfd4da', '#241a17', '#241a17', '#8a8f98'][i]) + p('M2 1q5 2 10 0v6q-6 4 -9 1Z', '#dff1fb') + '</g>' + p('M' + (x + 38) + ' 362Q' + (x + 60) + ' 342 ' + (x + w - 11) + ' 360V380H' + (x + 36) + 'Z', ['#e88a5a', '#6d8fd6', '#d977a6', '#59a886', '#c9a13d'][i]) + l('M' + (x + 80) + ' 300v54', '#5b6b7a', 2.6) + r(x + 74, 296, 12, 18, '#e2f4ff', 3), O);
      s += r(x - 4, 412, w + 8, 8, '#d8c9ae');
    }
    s += K('full', r(64, 236, 512, 22, '#b4232a', 3) + T(320, 253, 16, 'All beds in use', '#fff'), O);
    s += P(162, 438, 1.12, { wear: 'coat', a: '#ffffff', b: '#1d4ed8', skin: 2, hair: 'bun', mask: 1, R: [15, -50] }) + r(172, 376, 17, 22, '#b7793f', 2);
    // the shelter and the queue
    s += r(604, 372, 9, 122, '#5b6b7a') + r(884, 372, 9, 122, '#5b6b7a') + p('M588 354L604 336H902L912 354L904 376H594Z', '#d9822b') + p('M594 376H904V384H594Z', '#a85f16') + r(690, 342, 118, 26, '#fff7e6', 4) + T(749, 361, 17, 'Fever clinic', '#7a3f0a');
    var Q = [
      [628, 512, { wear: 'sari', a: '#0f766e', b: '#fbbf24', t: '#fbbf24', skin: 3, hair: 'bun', d: -1 }], [668, 510, { wear: 'shirt', a: '#fde68a', b: '#334155', skin: 2, hair: 'short', d: -1 }],
      [706, 514, { wear: 'kurta', a: '#93c5fd', b: '#f8fafc', skin: 1, hair: 'thin', old: 1, beard: 1, d: -1 }], [744, 510, { wear: 'salwar', a: '#c026d3', b: '#fef3c7', t: '#fbcfe8', skin: 2, hair: 'plait', d: -1 }],
      [782, 514, { wear: 'lungi', a: '#f97316', b: '#14532d', skin: 4, hair: 'mop', d: -1 }], [820, 511, { wear: 'sari', a: '#7c3aed', b: '#bbf7d0', t: '#bbf7d0', skin: 1, hair: 'thin', old: 1, d: -1 }],
      [856, 514, { wear: 'shirt', a: '#38bdf8', b: '#7c2d12', skin: 3, hair: 'cap', d: -1 }], [894, 512, { wear: 'salwar', a: '#16a34a', b: '#f8fafc', t: '#dcfce7', skin: 2, hair: 'scarf', d: -1 }],
      [650, 548, { wear: 'kurta', a: '#a16207', b: '#f8fafc', skin: 3, hair: 'topi', d: -1 }], [728, 550, { wear: 'sari', a: '#dc2626', b: '#fde68a', t: '#fde68a', skin: 4, hair: 'pallu', d: -1 }], [804, 550, { wear: 'shirt', a: '#f1f5f9', b: '#1e3a8a', skin: 1, hair: 'short', specs: 1, d: -1 }], [876, 550, { wear: 'salwar', a: '#0ea5e9', b: '#fef9c3', t: '#fef08a', skin: 3, hair: 'long', d: -1 }]];
    s += K('queue', Q.map(function (q) { return '<g class="ga-f">' + P(q[0], q[1], 1.36, Object.assign({ mask: 1 }, q[2])) + '</g>'; }).join(''));
    s += [[196, 540, 52], [470, 640, 60], [664, 610, 46], [880, 700, 70], [110, 700, 60]].map(function (q) { return e(q[0], q[1], q[2], q[2] * .16, '#8fb3bd') + e(q[0] - 8, q[1] - 2, q[2] * .5, q[2] * .06, '#c5dbe0'); }).join('');
    // what the money builds
    var post = function (x, y, w, col, t) { return e(x + w / 2, y + 4, w * .6, 9, '#7a5c40', 'opacity=".4"') + r(x, y - 46, w, 13, '#f4ead8', 2) + r(x + 4, y - 33, w - 8, 31, col, 2) + T(x + w / 2, y - 12, 15, t, '#fff'); };
    s += K('tr', p('M426 604L452 512H566L592 604Z', '#eef2f0') + p('M426 604L452 512L474 604Z', '#cfdad6') + p('M452 512L509 478L566 512Z', '#2a7f8c') + p('M488 604L509 532L530 604Z', '#3b5560') + T(509, 524, 15, 'Ward tent', '#1f6673'), O);
    s += K('sv', P(96, 636, 1.62, { wear: 'coat', a: '#e0f2fe', b: '#0f766e', skin: 1, hair: 'short', mask: 1, specs: 1, R: [18, -44], L: [10, -44] }) + post(48, 652, 134, '#1d4ed8', 'Testing') + r(128, 590, 24, 16, '#94a3b8', 2) + [0, 1, 2].map(function (n) { return r(130 + n * 8, 582, 5, 14, ['#ef4444', '#f8fafc', '#f59e0b'][n], 2); }).join('') + r(62, 594, 30, 12, '#fff', 2), O);
    s += K('pr', P(282, 636, 1.62, { wear: 'sari', a: '#f8fafc', b: '#1d4ed8', t: '#dbeafe', skin: 3, hair: 'bun', mask: 1, R: [20, -58], L: [6, -44], extra: r(18, -60, 13, 3.4, '#e2f4ff', 1) + l('M31 -58h6', '#64748b', 1) }) + P(352, 640, 1.56, { d: -1, sit: 'chair', wear: 'shirt', a: '#fbbf24', b: '#334155', skin: 2, hair: 'mop', mask: 1 }) + post(222, 652, 104, '#0f766e', 'Vaccines') + r(236, 586, 36, 20, '#38bdf8', 3) + r(234, 582, 40, 7, '#fff', 2), O);
    var umb = function (col) { return l('M10 -52V-128', '#5b6b7a', 2) + p('M-26 -108Q-20 -138 10 -139Q40 -138 46 -108Q37 -115 28 -108Q19 -115 10 -108Q1 -115 -8 -108Q-17 -115 -26 -108Z', col); };
    s += K('co', [[612, 664, { a: '#e11d8f', skin: 3 }, '#facc15', 1], [668, 692, { a: '#e11d8f', skin: 2 }, '#f97316', -1], [410, 690, { a: '#e11d8f', skin: 4 }, '#22c55e', 1]].map(function (q) { return '<g class="ga-f">' + P(q[0], q[1], 1.6, Object.assign({ d: q[4], wear: 'sari', b: '#fce7f3', t: '#fce7f3', hair: 'bun', mask: 1, bindi: 1, R: [10, -54], behind: umb(q[3]), extra: r(-16, -46, 14, 17, '#7c3aed', 3) }, q[2])) + '</g>'; }).join(''));
    s += K('cm', e(806, 682, 104, 12, '#7a5c40', 'opacity=".4"') + p('M716 664V606Q718 586 742 584H872V664Z', '#1f9d55') + p('M728 612Q730 596 746 596H782V630H722Z', '#d8f0f5') + r(792, 598, 70, 46, '#15803d', 3) + T(827, 627, 15, 'Health', '#fff') + r(708, 636, 170, 10, '#facc15') + r(722, 572, 154, 14, '#111827', 5) + p('M728 566L700 548V588L728 574Z', '#94a3b8') + r(728, 562, 26, 15, '#64748b', 3) + l('M690 556Q680 568 690 580M676 548Q662 568 676 588', '#fff', 4) + c(738, 668, 17, '#1f2937') + c(738, 668, 7, '#cbd5e1') + c(850, 668, 17, '#1f2937') + c(850, 668, 7, '#cbd5e1'), O);
    // the rain
    var a = ''; for (i = 0; i < 130; i++) { var X = R() * 1000, Y = R() * 720, z = 12 + R() * 18; a += 'M' + X.toFixed(0) + ' ' + Y.toFixed(0) + 'l' + (-z * .3).toFixed(1) + ' ' + z.toFixed(1); }
    s += K('rain', l(a, '#e6f2f5', 2.2, 'opacity=".62"')) + k.lamp(320, 340, 260) + k.lamp(748, 440, 160) + k.pane;
    return s;
  },
  update: function (s, h) {
    var beds = Math.min(5, Math.ceil(s.use / 20)), q = s.n < 20 ? 2 : Math.min(12, Math.round(2 + 2.6 * Math.log(s.n / 12) / Math.LN10 * 1.6)), wet = s.r > 1;
    for (var i = 0; i < 5; i++) h.show('bed' + i, i < beds); h.show('full', s.use >= 99.5); h.count('queue', q);
    h.show('rain', s.r > 1.6 ? 1 : wet ? .5 : 0); h.show('grey', s.r > 1.3 ? 1 : 0); h.show('white', s.r <= 1.3); h.show('clear', wet ? s.r < 1.3 ? .55 : 0 : 1);
    h.show('shut', s.trust < 40); h.show('home', s.trust >= 40);
    ['sv', 'tr', 'pr', 'cm'].forEach(function (x) { h.show(x, s[x] > .02); }); h.count('co', s.co <= .02 ? 0 : s.co < .3 ? 1 : s.co < .6 ? 2 : 3);
    var on = [['sv', 'a testing table'], ['tr', 'a ward tent'], ['pr', 'a vaccination post'], ['co', 'health workers with umbrellas'], ['cm', 'a loudspeaker cart']].filter(function (x) { return s[x[0]] > .02; }).map(function (x) { return x[1]; });
    return 'The yard of a district hospital ' + (wet ? 'in the rain' : 'as the rain clears') + '. ' + beds + ' of the 5 beds in view are in use and ' + q + ' masked people wait at the fever clinic.' + (on.length ? ' In the yard: ' + on.join(', ') + '.' : '') + (s.trust < 40 ? ' The doors of the houses are shut.' : ' People stand at the open doors of the houses.');
  }
});
