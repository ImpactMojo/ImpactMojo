/* The Externality Game: a tannery on the Ganga at Kanpur, with the bathing steps
   and a fishing boat downstream. State: q (units produced, 0 to 100), tax (the
   levy is in force), end ('clean','foul'). */
GameArt.scene('externality', {
  start: { q: 50 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, s = '', i, R = k.rng(23);
    s += k.wash(0, 0, 960, 420, ['#7cc0e6', '#bfe0ee', '#fbe7c6']) + K('haze', k.wash(0, 0, 960, 430, ['#8d8577', '#b9a88c', '#d8c39d']), 'style="opacity:0"');
    s += k.sun(700, 118, 34) + '<g class="ga-drift">' + k.cloud(560, 80, .8, '#fff', 'opacity=".85"') + k.cloud(860, 170, .9, '#fff', 'opacity=".8"') + '</g>';
    s += K('birds', k.birds(610, 190, 1.1) + k.birds(780, 230, .8));
    // far bank: temple town and trees
    s += k.plane(6, p('M380 372L380 330Q470 306 560 322Q680 296 800 318Q880 304 990 322L990 372Z', '#8fb59a')
      + [[610, 44, '#e9d3b4'], [668, 70, '#f0c9a0'], [716, 40, '#dfe3d6'], [764, 56, '#f3dcc0'], [826, 38, '#e7c6ae'], [880, 60, '#efe0c4']].map(function (b) { return r(b[0], 366 - b[1], 46, b[1], b[2]) + r(b[0] + 34, 366 - b[1], 12, b[1], '#0b1530', 0, 'opacity=".1"') + r(b[0] + 8, 376 - b[1], 7, 9, '#6b7f8e') + r(b[0] + 22, 376 - b[1], 7, 9, '#6b7f8e'); }).join('')
      + p('M640 366L640 300Q640 262 654 236Q668 262 668 300L668 366Z', '#d98b57') + p('M654 236Q668 262 668 300L668 366L656 366Z', '#b96c3e') + l('M654 236L654 218', '#8a5a2b', 2.4) + p('M654 218l16 6l-16 6Z', '#dc2626')
      + k.tree(560, 368, .62, { leaf: '#5a9a6c' }) + k.tree(935, 368, .7, { leaf: '#4c8f62' }));
    k.pane(676, 306, 7, 9); k.pane(772, 320, 7, 9); k.pane(888, 316, 7, 9);

    // the river, clean and foul
    s += k.wash(0, 366, 960, 354, ['#8fd0d6', '#3f9fb8', '#1f6f92']) + K('foul', k.wash(0, 366, 960, 354, ['#b0a27c', '#7c6a45', '#4a3f2c']), 'style="opacity:0"');
    s += '<g class="ga-sway">' + k.ripples(330, 384, 640, 120, 24, '#fff', 9) + k.ripples(0, 520, 960, 180, 26, '#fff', 4) + '</g>';
    // what leaves the pipe
    s += K('plume', p('M446 452Q470 470 520 476Q660 490 760 560Q860 630 990 650L990 720L560 720Q470 640 430 560Q410 500 436 452Z', '#5b4526', 'opacity=".6"') + p('M446 456Q470 484 520 500Q610 520 680 590Q730 650 760 720L620 720Q520 640 460 560Q430 500 440 456Z', '#3a2c18', 'opacity=".45"'), 'style="opacity:0"');
    var foam = ''; for (i = 0; i < 16; i++) { var u = R(); foam += '<g class="ga-f">' + e(470 + u * 380 + R() * 60, 500 + u * 150 + R() * 40, 18 + R() * 22, 5 + R() * 5, '#e9e2d2', 'opacity=".75"') + '</g>'; }
    s += '<g class="ga-sway">' + K('foam', foam) + '</g>';
    var fish = ''; [[560, 560, 1], [640, 610, .8], [500, 640, 1.1], [720, 650, .9], [440, 590, .8], [600, 676, 1]].forEach(function (f, j) { fish += '<g class="ga-f"><g transform="translate(' + f[0] + ' ' + f[1] + ') scale(' + f[2] * (j % 2 ? -1 : 1) + ' ' + f[2] + ')">' + p('M-16 0Q-4 -9 12 -4Q18 0 12 4Q-4 8 -16 0L-26 -7Q-22 0 -26 7Z', '#d9f1ee', 'opacity=".75"') + c(11, -1, 1.3, '#0b2b3b') + '</g></g>'; });
    s += '<g class="ga-swim">' + K('fish', fish) + '</g>';

    // the tannery
    var f = '';
    f += p('M-10 420L-10 392L470 392L486 440Q400 470 200 470L-10 476Z', '#b7946a') + p('M-10 476L200 470Q400 470 486 440L486 456Q400 490 200 492L-10 500Z', '#7f6243');
    function stack(x, h, w) { return p('M' + (x - w) + ' 300L' + (x - w * .66) + ' ' + (300 - h) + 'L' + (x + w * .66) + ' ' + (300 - h) + 'L' + (x + w) + ' 300Z', '#b9593b') + p('M' + (x + w * .1) + ' 300L' + (x + w * .1) + ' ' + (300 - h) + 'L' + (x + w * .66) + ' ' + (300 - h) + 'L' + (x + w) + ' 300Z', '#8f3f29') + r(x - w * .8, 300 - h - 6, w * 1.6, 9, '#e8dcc8') + r(x - w * .78, 330 - h, w * 1.56, 7, '#e8dcc8', 0, 'opacity=".8"'); }
    f += stack(150, 176, 15) + stack(222, 140, 14) + stack(312, 196, 16);
    // sheds with north lights
    f += r(74, 290, 300, 116, '#d98f62') + r(74, 290, 300, 8, '#0b1530', 0, 'opacity=".12"') + r(374, 306, 62, 100, '#b36e47');
    for (i = 0; i < 4; i++) f += p('M' + (74 + i * 75) + ' 290L' + (74 + i * 75) + ' 252L' + (149 + i * 75) + ' 290Z', '#8d99a8') + p('M' + (77 + i * 75) + ' 286L' + (77 + i * 75) + ' 260L' + (92 + i * 75) + ' 268L' + (92 + i * 75) + ' 286Z', '#d8eef5');
    for (i = 0; i < 5; i++) { f += r(92 + i * 40, 320, 24, 30, '#fff1dc', 2) + r(94 + i * 40, 322, 20, 26, '#4f6b80') + l('M' + (104 + i * 40) + ' 322v26M' + (94 + i * 40) + ' 335h20', '#fff1dc', 1.4); k.pane(94 + i * 40, 322, 20, 26); }
    f += r(300, 334, 54, 72, '#5b4030') + r(304, 338, 22, 68, '#7a5a44') + r(328, 338, 22, 68, '#6b4c38') + r(388, 330, 18, 22, '#4f6b80') + p('M366 306L442 306L436 294L360 294Z', '#77838f');
    f += r(100, 353, 170, 20, '#fdf3e0', 3) + '<text x="185" y="367.5" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="13" fill="#7c2d12">Tannery, Unit 4</text>';
    // hides drying in the yard
    f += l('M20 418L20 372M250 428L250 380M20 376L250 384', '#5a4030', 4);
    [[36, '#c98a55'], [82, '#e0b07c'], [128, '#a8653a'], [174, '#d39a66'], [214, '#c08050']].forEach(function (h, j) { f += p('M' + h[0] + ' ' + (377 + j) + 'l30 1.4l3 30q-8 -4 -12 6q-6 -8 -12 0q-4 -8 -13 -4Z', h[1]); });
    // the pipe
    f += r(396, 432, 58, 20, '#6b7280', 4) + r(396, 432, 58, 7, '#9aa3af', 3) + e(454, 442, 5, 10, '#1f2937');
    s += k.plane(3, f) + K('pour', p('M452 436Q470 440 474 470Q476 484 468 488L446 486Q452 462 448 450Z', '#6a4c22'), 'style="transform-origin:452px 440px"');
    k.lamp(327, 326, 60);
    s += P(312, 424, .78, { wear: 'shirt', a: '#475569', b: '#1f2937', skin: 1, tache: 1, L: [2, -56], R: [20, -52], extra: p('M2 -64L22 -62L24 -44L4 -46Z', '#c98a55') }) + P(366, 426, .8, { wear: 'kurta', a: '#f8fafc', b: '#94a3b8', skin: 3, hair: 'thin', specs: 1, L: [-4, -58], R: [6, -62], extra: r(-4, -66, 13, 9, '#1e3a8a') });
    // smoke, one puff for every ten units
    [[150, 118], [222, 154], [312, 98]].forEach(function (q, n) {
      var sm = ''; for (i = 0; i < 7; i++) sm += '<g class="ga-f">' + c(q[0] + i * 26 + (i % 2) * 6, q[1] - 12 - i * 17 - (i > 3 ? (i - 3) * -9 : 0), 13 + i * 6.4, ['#5f5a58', '#6e6865', '#7f7975'][n], 'opacity="' + (.82 - i * .08).toFixed(2) + '"') + '</g>';
      s += '<g class="ga-sway" style="animation-delay:-' + n * 2 + 's">' + K('smoke', sm) + '</g>';
    });

    // the boat
    s += K('boat', '<g transform="translate(250 598)"><g class="ga-bob">' + P(-20, -4, 1.34, { wear: 'lungi', a: '#f1f5f9', b: '#0f766e', skin: 0, old: 1, hair: 'thin', noShade: 1, L: [6, -60], R: [18, -70], extra: l('M-8 -20L34 -118', '#8a6241', 3) }) + P(46, -6, 1.08, { wear: 'shirt', a: '#f59e0b', b: '#334155', kid: 1, sit: 'chair', d: -1, noShade: 1, skin: 1 }) + k.boat('#2563a8', '#f4c95d', { w: 124 }) + p('M60 -10Q80 -34 100 -18Z', '#4aa39c') + '</g></g>');
    // the ghat
    var gh = ''; for (i = 0; i < 6; i++) gh += p('M' + (650 - i * 16) + ' ' + (430 + i * 32) + 'L990 ' + (430 + i * 32) + 'L990 ' + (446 + i * 32) + 'L' + (642 - i * 16) + ' ' + (446 + i * 32) + 'Z', ['#f0d9b5', '#ead0a8'][i % 2]) + p('M' + (642 - i * 16) + ' ' + (446 + i * 32) + 'L990 ' + (446 + i * 32) + 'L990 ' + (463 + i * 32) + 'L' + (634 - i * 16) + ' ' + (463 + i * 32) + 'Z', '#b88f64');
    gh = r(700, 372, 290, 62, '#d9b98d') + p('M700 372L990 372L990 380L700 380Z', '#f6e6c8') + gh + p('M756 432L756 330Q756 300 790 300Q824 300 824 330L824 432Z', '#f3dfc0') + p('M768 432L768 342Q768 318 790 318Q812 318 812 342L812 432Z', '#7a5a44') + p('M750 330Q752 286 790 270Q828 286 830 330Z', '#dd6b3a') + l('M790 270v-16', '#8a5a2b', 2.4);
    s += k.plane(4, gh); k.lamp(790, 372, 70); k.lamp(900, 420, 60);
    s += k.tree(900, 398, 1.25, { leaf: '#4c9a5b' });
    s += P(868, 452, 1.06, { wear: 'kurta', a: '#f8fafc', b: '#e2e8f0', skin: 1, old: 1, beard: 1, hair: 'topi', t: '#f8fafc', d: -1 });
    s += K('life', P(724, 508, 1.2, { wear: 'sari', a: '#c2255c', b: '#fbbf24', t: '#fde68a', skin: 2, L: [-14, -98], R: [14, -48], bL: -1, extra: '<g transform="translate(-9 -100)">' + k.pot(0, 0, 1.15, '#c9d3dc') + '</g>', glad: 1 }) + P(664, 604, 1.1, { wear: 'shirt', a: '#fde047', b: '#1e40af', kid: 1, hair: 'mop', skin: 1, glad: 1, L: [-20, -78], R: [20, -80], bL: -1, bR: 1 }) + P(620, 612, .98, { wear: 'frock', a: '#22a06b', b: '#fff', t: '#fff', kid: 1, hair: 'plait', skin: 3, glad: 1, d: -1, R: [16, -80], bR: 1 }) + l('M590 628q14 -20 20 -4M690 622q10 -22 18 -2', '#e7fbff', 3));
    s += K('worry', P(724, 508, 1.2, { wear: 'sari', a: '#8b2f55', b: '#d9a441', t: '#fde68a', skin: 2, L: [-12, -46], R: [2, -84], bR: -1, glum: 1, mask: '#fdfdfd', extra: '<g transform="translate(-14 -18)">' + k.pot(0, 0, 1.1, '#c9d3dc') + '</g>' }) + P(668, 590, 1.2, { wear: 'salwar', a: '#1d6f8c', b: '#f1f5f9', t: '#f8fafc', hair: 'scarf', skin: 3, glum: 1, d: -1, L: [2, -58], R: [16, -62], extra: p('M10 -72L20 -72L19 -56L11 -56Z', '#dff1f5', 'opacity=".95"') + p('M10.6 -64L19.4 -64L19 -56L11 -56Z', '#7c5a2c') }), 'style="opacity:0"');
    s += P(800, 622, 1.34, { wear: 'salwar', a: '#6d28d9', b: '#ede9fe', t: '#fbbf24', hair: 'bun', skin: 1, old: 1, L: [-4, -58], R: [14, -60], extra: p('M-6 -70L14 -72L16 -52L-4 -50Z', '#fffdf5') + l('M-2 -65l12 -1M-1 -60l12 -1M-1 -55l9 -1', '#94a3b8', 1.2) });
    // the meter that comes with the levy
    s += K('meter', r(500, 402, 6, 74, '#475569') + r(476, 366, 54, 42, '#fff', 5) + r(476, 366, 54, 13, '#0369a1', 5) + '<text x="503" y="400" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="16" fill="#0f172a">₹3</text>' + P(560, 496, 1.02, { wear: 'shirt', a: '#bcd7ea', b: '#334155', skin: 2, hair: 'cap', t: '#0f4c75', d: -1, L: [0, -56], R: [12, -58], extra: r(0, -68, 14, 17, '#8a5a2b', 1) + r(1.6, -66, 11, 14, '#fff') }) + p('M530 494L600 490L606 506L522 508Z', '#8a6241'), 'style="opacity:0"');
    s += K('smog', k.wash(0, 0, 960, 720, [[0, '#8a7a5e', .75], [.55, '#a18f70', .45], [1, '#7b6b4e', .12]]), 'style="opacity:0"');
    return s;
  },
  update: function (s, h) {
    var v = Math.max(0, Math.min(1, s.end === 'clean' ? .12 : s.end === 'foul' ? .95 : s.q / 100));
    h.show('haze', Math.max(0, v - .15) * 1.1); h.show('smog', Math.max(0, v - .35) * .85); h.show('foul', Math.min(1, v * 1.15)); h.show('plume', Math.min(1, v * 1.3));
    h.move('pour', 0, 0, (.2 + v * 1.1) + ',' + (v < .02 ? 0 : .5 + v * .8)); h.count('smoke', Math.ceil(v * 7)); h.count('foam', Math.round(Math.max(0, v - .25) * 21)); h.count('fish', Math.round((1 - v * 1.3) * 6));
    h.show('life', v < .6); h.show('worry', v >= .6); h.show('birds', v < .5); h.show('meter', !!s.tax);
    return 'A tannery beside the Ganga at Kanpur, with bathing steps downstream. ' + (v < .3 ? 'The river is clear and people are using it.' : v < .6 ? 'Brown waste is spreading from the pipe into the river.' : 'Smoke fills the sky and the river has turned brown.');
  }
});
