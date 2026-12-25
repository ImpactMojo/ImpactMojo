/* The Opportunity Cost Game: one old mango tree on a winter morning, mustard in
   flower behind it, and a health centre, a school and a workshop yard under its
   three great boughs. Every unit of budget thickens one bough and adds rooms and
   people beneath it. State: h, e, l (units of the 100 in each sector), round. */
GameArt.scene('opportunity', {
  start: { h: 34, e: 33, l: 33, round: 1 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, O = 'style="opacity:0"', s = '', i, R = k.rng(7);
    s += k.wash(0, 0, 960, 420, ['#8fb7e6', '#c9d8f3', '#fbe9e0']) + K('sun', k.glow(0, 0, 190, '#fff3c4', .95) + c(0, 0, 34, '#fff6d6')) + '<g class="ga-drift">' + k.cloud(60, 60, .9, '#fff', 'opacity=".85"') + k.cloud(900, 74, 1, '#fff', 'opacity=".8"') + '</g>' + k.birds(610, 330, .9, '#5b6b8c');
    s += k.plane(5, p('M-20 368Q140 330 330 356T700 344T980 360V430H-20Z', '#a9bfd6') + p('M-20 392Q200 366 420 386T980 378V440H-20Z', '#7fa79a'));
    s += p('M-20 404H980V520H-20Z', '#f4c92f') + p('M-20 404Q300 396 980 408V424Q500 414 -20 424Z', '#fbdc62');
    for (i = 0; i < 90; i++) s += c(R() * 960, 426 + R() * 66, 1.6 + R() * 1.8, i % 3 ? '#ffe784' : '#d9a514');
    s += l('M-20 446Q480 430 980 448M-20 478Q480 462 980 480', '#7a9a3a', 3, 'opacity=".55"');
    s += p('M-20 494Q480 476 980 494V730H-20Z', '#c9a878') + p('M-20 560Q480 536 980 560V730H-20Z', '#d8b98c') + p('M330 730Q430 620 470 520H500Q560 620 700 730Z', '#e7cfa8');
    // the limbs and the trunk
    s += p('M446 560Q470 470 452 380Q380 322 250 300L258 276Q390 286 462 322Q470 250 462 180L494 180Q492 254 500 322Q570 286 706 276L714 300Q584 322 512 382Q496 470 530 560Q488 546 446 560Z', '#7a5236') + p('M446 560Q470 470 452 380Q380 322 250 300L254 290Q392 306 470 372Q486 470 468 552Z', '#5e3d27') + l('M492 340Q488 440 502 540M480 210Q484 270 482 330', '#9a6b48', 4, 'opacity=".6"');
    var crown = function (seed, w) {
      var q = k.rng(seed), o = '', f = '', n, a, d, x, y;
      [['#1f5b3c', 1, 10], ['#2f7a4c', .84, -4], ['#479a5c', .6, -20]].forEach(function (z) { for (n = 0; n < 11; n++) { a = n / 11 * 6.283 + q() * .3; o += c(Math.cos(a) * w * .62 * z[1], z[2] + Math.sin(a) * 46 * z[1], (38 + q() * 14) * (z[1] > .7 ? 1 : .7), z[0]); } o += e(0, z[2], w * .66 * z[1], 52 * z[1], z[0]); });
      for (n = 0; n < 20; n++) { a = q() * 6.283; d = .25 + q() * .75; x = Math.cos(a) * w * .8 * d; y = 14 + Math.sin(a) * 60 * d; f += '<g class="ga-f">' + l('M' + x.toFixed(0) + ' ' + (y - 8).toFixed(0) + 'v8', '#1f5b3c', 2) + e(x.toFixed(0), (y + 6).toFixed(0), 6, 8, n % 3 ? '#f7a72c' : '#ef7f3a') + '</g>'; }
      return [o, f];
    };
    [['h', 212, 214, 5, 150], ['e', 480, 122, 9, 150], ['l', 750, 214, 13, 150]].forEach(function (q) { var z = crown(q[3], q[4]); s += K('c-' + q[0], '<g class="ga-sway">' + z[0] + K('f-' + q[0], z[1]) + '</g>'); });
    // health centre, left
    s += e(196, 520, 176, 15, '#5c3a1e', 'opacity=".22"');
    s += K('h4', r(96, 330, 132, 82, '#eaf4f7') + r(88, 322, 148, 11, '#2b8a7a') + [0, 1, 2].map(function (n) { return k.win(108 + n * 40, 350, 26, 30, '#8fd0ee'); }).join('') + r(88, 404, 148, 5, '#2b8a7a'), O);
    s += K('h2', r(222, 436, 118, 82, '#fdf6e6') + r(216, 426, 130, 12, '#2b8a7a') + k.win(236, 454, 28, 30, '#8fd0ee') + k.win(290, 454, 28, 30, '#8fd0ee') + r(222, 508, 118, 10, '#2b8a7a', 0, 'opacity=".5"'), O);
    s += r(88, 414, 146, 104, '#f6fbfc') + r(80, 402, 162, 14, '#2b8a7a') + r(88, 508, 146, 10, '#2b8a7a', 0, 'opacity=".5"') + r(142, 448, 38, 70, '#3b5a6c', 2) + k.win(100, 446, 28, 32, '#8fd0ee') + k.win(194, 446, 28, 32, '#8fd0ee') + r(148, 420, 26, 22, '#fff', 3) + p('M157 424h8v5h5v7h-5v5h-8v-5h-5v-7h5Z', '#1f9d6b');
    s += K('h1', P(160, 530, 1.12, { wear: 'sari', a: '#f8fafc', b: '#2563eb', t: '#2563eb', skin: 2, hair: 'bun', glad: 1, R: [14, -48], extra: r(9, -56, 13, 17, '#fef3c7', 1) }), O);
    s += K('h3', r(214, 548, 118, 8, '#8a5a36') + l('M224 556v16M322 556v16', '#6b4326', 6) + P(236, 574, 1.16, { sit: 'chair', wear: 'sari', a: '#c2255c', b: '#f2b134', t: '#f2b134', skin: 3, hair: 'pallu', extra: e(3, -34, 13, 8, '#fff') + c(13, -37, 5.4, '#a06a48') }) + P(278, 574, 1.16, { sit: 'chair', old: 1, wear: 'kurta', a: '#94a3b8', b: '#f8fafc', skin: 1, hair: 'turban', beard: 1, d: -1 }), O);
    s += K('h5', '<g transform="translate(66 596)">' + e(0, 4, 74, 9, '#5c3a1e', 'opacity=".25"') + p('M-62 -4v-52q0 -8 8 -8h74q6 0 10 6l16 24q14 2 14 12v18Z', '#fff') + r(-62, -26, 122, 8, '#1f9d6b') + p('M22 -56h8l14 22h-22Z', '#8fd0ee') + p('M-36 -52h8v6h6v8h-6v6h-8v-6h-6v-8h6Z', '#1f9d6b') + r(-8, -72, 16, 8, '#3b82f6', 3) + c(-34, 0, 12, '#1f2937') + c(-34, 0, 5, '#cbd5e1') + c(36, 0, 12, '#1f2937') + c(36, 0, 5, '#cbd5e1') + '</g>', O);
    // school, in the middle
    s += K('e2', r(338, 446, 92, 70, '#fff2c9') + r(332, 436, 104, 12, '#b4472e') + k.win(350, 462, 24, 28, '#8fd0ee') + k.win(392, 462, 24, 28, '#8fd0ee'), O);
    s += K('e4', r(560, 446, 98, 70, '#fff2c9') + r(554, 436, 110, 12, '#b4472e') + k.win(574, 462, 24, 28, '#8fd0ee') + k.win(618, 462, 24, 28, '#8fd0ee'), O);
    s += r(424, 496, 126, 62, '#6b4326', 4) + r(430, 502, 114, 50, '#24493c', 2) + l('M442 516h34M442 528h52M442 540h26M506 514l12 20h-24Z', '#e8f3ec', 2.4) + l('M432 558l-8 26M542 558l8 26', '#6b4326', 6);
    s += K('e1', P(574, 590, 1.3, { wear: 'salwar', a: '#7c3aed', b: '#f8fafc', t: '#fde68a', skin: 2, hair: 'plait', glad: 1, d: -1, R: [18, -72], extra: l('M18 -72l22 -8', '#8a5a36', 3) }) + P(440, 626, .95, { kid: 1, sit: 'floor', back: 1, wear: 'shirt', a: '#dbe7f7', b: '#1e3a8a', skin: 3, hair: 'mop' }) + P(486, 630, .95, { kid: 1, sit: 'floor', back: 1, wear: 'frock', a: '#dbe7f7', skin: 1, hair: 'plait' }), O);
    s += K('e3', P(532, 634, .95, { kid: 1, sit: 'floor', back: 1, wear: 'shirt', a: '#dbe7f7', b: '#1e3a8a', skin: 2, hair: 'short' }) + P(416, 662, 1.02, { kid: 1, sit: 'floor', back: 1, wear: 'frock', a: '#dbe7f7', skin: 4, hair: 'plait' }) + P(464, 666, 1.02, { kid: 1, sit: 'floor', back: 1, wear: 'shirt', a: '#dbe7f7', b: '#1e3a8a', skin: 1, hair: 'topi' }) + P(512, 668, 1.02, { kid: 1, sit: 'floor', back: 1, wear: 'frock', a: '#dbe7f7', skin: 2, hair: 'scarf', t: '#fff' }), O);
    s += K('e5', P(382, 640, 1, { kid: 1, sit: 'floor', back: 1, wear: 'shirt', a: '#dbe7f7', b: '#1e3a8a', skin: 0, hair: 'short' }) + P(560, 672, 1.04, { kid: 1, sit: 'floor', back: 1, wear: 'shirt', a: '#dbe7f7', b: '#1e3a8a', skin: 3, hair: 'mop' }) + P(364, 594, 1.24, { wear: 'kurta', a: '#0f766e', b: '#f8fafc', skin: 1, hair: 'short', specs: 1, tache: 1, L: [-8, -46], R: [11, -46], extra: k.pile || p('M-10 -46h22v-8h-22ZM-8 -54h19v-7h-19Z', '#e2564a') }), O);
    // workshops and market, right
    s += e(774, 522, 180, 15, '#5c3a1e', 'opacity=".22"');
    s += r(716, 436, 6, 86, '#6b4326') + r(872, 436, 6, 86, '#6b4326') + r(722, 440, 150, 80, '#8a6242') + p('M700 440L720 402H876L896 440Z', '#93a5b8') + [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) { return l('M' + (724 + n * 21) + ' 403l' + (n * 4 - 14) + ' 36', '#74879b', 2); }).join('');
    s += K('l1', r(752, 490, 70, 7, '#5e3d27') + l('M758 497v26M816 497v26', '#334155', 4) + p('M774 490v-12h28v-14h8v26Z', '#1f2937') + c(812, 468, 7, '#94a3b8') + p('M748 490q12 -8 28 0v16h-28Z', '#ef7f3a') + P(746, 530, 1.1, { sit: 'chair', wear: 'sari', a: '#0f766e', b: '#fbbf24', t: '#fbbf24', skin: 3, hair: 'bun', R: [18, -40] }), O);
    s += K('l2', l('M726 454h142', '#cbb48e', 2) + ['#c2255c', '#2563eb', '#f2b134', '#0f8a7a', '#7c3aed'].map(function (q, n) { return r(732 + n * 27, 454, 22, 34, q) + r(732 + n * 27, 480, 22, 3, '#fff', 0, 'opacity=".7"'); }).join(''), O);
    s += K('l3', '<g transform="translate(716 560)">' + r(-46, -6, 104, 30, '#a5764a') + r(-52, -12, 116, 9, '#c08a58') + p('M-58 -78H70L60 -56H-48Z', '#e2564a') + [0, 1, 2, 3].map(function (n) { return p('M' + (-44 + n * 30) + ' -78h15l-4 22h-14Z', '#fff'); }).join('') + l('M-46 -58v52M58 -58v52', '#6b4326', 4) + k.basket(-26, -12, .7, c(-5, -16, 6, '#e2564a') + c(5, -16, 6, '#e2564a')) + k.basket(6, -12, .7, c(-5, -16, 6, '#7bb342') + c(5, -16, 6, '#7bb342')) + k.basket(38, -12, .7, c(-5, -16, 6, '#f7a72c') + c(5, -16, 6, '#f7a72c')) + '</g>' + P(806, 590, 1.24, { wear: 'lungi', a: '#fff', b: '#2563eb', skin: 4, hair: 'cap', beard: 1, d: -1, glad: 1, L: [-15, -46] }), O);
    s += K('l4', r(882, 452, 74, 66, '#e8d3a8') + p('M872 454l12 -30h76v30Z', '#c98a4a') + k.cow(900, 560, 1.15, '#f3e6cf', -1) + l('M884 556h70', '#6b4326', 4), O);
    s += K('l5', '<g transform="translate(872 636)">' + e(-4, 6, 92, 11, '#5c3a1e', 'opacity=".25"') + r(-6, -44, 86, 30, '#8a5a36') + [0, 1, 2].map(function (n) { return k.sack(12 + n * 26, -42, .8, n % 2 ? '#e5d3ab' : '#d8c08f'); }).join('') + c(38, -8, 15, '#1f2937') + c(38, -8, 6, '#cbd5e1') + p('M-84 -20v-24h40v-30h34v54Z', '#dc2626') + p('M-40 -48v-20h24v20Z', '#8fd0ee') + c(-24, -14, 20, '#1f2937') + c(-24, -14, 8, '#fbbf24') + c(-72, -8, 12, '#1f2937') + c(-72, -8, 5, '#fbbf24') + l('M-70 -44v-20', '#1f2937', 4) + '</g>', O);
    // the director, who has the hundred units to give
    s += P(652, 692, 1.72, { wear: 'sari', a: '#1d4ed8', b: '#fbbf24', t: '#fbbf24', skin: 2, hair: 'bun', specs: 1, bindi: 1, R: [14, -50], L: [-8, -44], extra: p('M2 -58h22v28h-22Z', '#8a5a36') + r(5, -55, 16, 22, '#fff') + l('M8 -49h10M8 -44h10M8 -39h6', '#94a3b8', 1.6) });
    s += k.hen(212, 676, 1.2, -1) + k.hen(244, 686, 1, 1) + k.grass(40, 690, 1.5) + k.grass(930, 704, 1.5) + k.grass(330, 706, 1.2);
    // signs with the units given
    [['h', 160, 'Health', '#0e7490'], ['e', 480, 'Education', '#6d28d9'], ['l', 796, 'Livelihoods', '#a14a06']].forEach(function (q) { var y = q[0] === 'e' ? 474 : 382; s += '<g transform="translate(' + q[1] + ' ' + y + ')" font-family="Inter,sans-serif" font-weight="700" fill="#fff" text-anchor="middle" font-size="17">' + r(-74, -17, 148, 32, q[3], 7) + '<text x="-14" y="6">' + q[2] + '</text>' + '<text x="58" y="6" data-k="n-' + q[0] + '">33</text></g>'; });
    k.lamp(160, 470, 90); k.lamp(280, 470, 80); k.lamp(480, 540, 90); k.lamp(796, 480, 100);
    return s;
  },
  update: function (s, h) {
    var at = { h: [212, 214], e: [480, 122], l: [750, 214] }, names = { h: 'health centre', e: 'school', l: 'workshop yard' }, big = 'h', small = 'h';
    ['h', 'e', 'l'].forEach(function (x) {
      var n = s[x]; h.move('c-' + x, at[x][0], at[x][1], .34 + Math.sqrt(n / 100) * .98); h.count('f-' + x, Math.round(n / 5)); h.text('n-' + x, n);
      [8, 20, 30, 50, 68].forEach(function (t, i) { h.show(x + (i + 1), n >= t); });
      if (n > s[big]) big = x; if (n < s[small]) small = x;
    });
    h.move('sun', 640 + s.round * 34, 330 - s.round * 40);
    return 'A large mango tree on a winter morning with a health centre, a school and a workshop yard under its three boughs. Health has ' + s.h + ' units, education ' + s.e + ' and livelihoods ' + s.l + '. ' + (s[big] - s[small] > 25 ? 'The bough over the ' + names[big] + ' is the fullest and the one over the ' + names[small] + ' is thin.' : 'The three boughs are about as full as each other.');
  }
});
