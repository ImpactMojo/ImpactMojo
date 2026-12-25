/* Commons Crisis: a fishing harbour cut open at the waterline, so the stock of
   fish can be seen. State: level (0 to 1), round, you and the four families'
   last catch, meet (the village is talking), end ('thrive','endure','gone'). */
GameArt.scene('commons', {
  start: { level: 1, round: 1, you: 0, priya: 0, raj: 0, ananya: 0, karthik: 0 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, g = k.g, P = k.person, K = k.k, R = k.rng(11), i, s = '';
    var SEA = 384;

    // sky: morning, then two more skies that fade in over it
    s += k.wash(0, 0, 960, 330, ['#8fd0ee', '#c4e6f2', '#fdeccb']);
    s += K('late', k.wash(0, 0, 960, 330, ['#4a5fa5', '#d98c86', '#ffc98a']), 'style="opacity:0"');
    s += K('dull', k.wash(0, 0, 960, 330, ['#8b98a8', '#b3bcc4', '#cfd0cb']), 'style="opacity:0"');
    s += K('sun', k.sun(0, 0, 30));
    s += '<g class="ga-drift">' + k.cloud(250, 92, 1.05, '#ffffff', 'opacity=".9"') + k.cloud(640, 58, .8, '#ffffff', 'opacity=".8"') + k.cloud(860, 128, 1.1, '#fff7ec', 'opacity=".85"') + '</g>';
    s += K('birds', k.birds(520, 120, 1.1) + k.birds(420, 168, .8));

    // far coast and the village
    s += k.plane(6, p('M330 306Q420 262 520 270Q600 232 700 246Q800 216 990 238L990 316L330 316Z', '#7fb0a6') + p('M470 308Q560 276 650 280Q760 250 990 268L990 318L470 318Z', '#5c9a80'));
    var v = '';
    v += k.palm(612, 306, 74, { lean: -8 }) + k.house(560, 308, 46, 26, { wall: '#f7e3bd', roof: '#c2603a', doors: [[18, 9, 17]], wins: [[5, 19, 7, 8], [33, 19, 7, 8]] })
      + k.house(640, 306, 56, 32, { wall: '#cfe6ea', roof: '#b4532f', door: '#7c3f1d', doors: [[22, 11, 20]], wins: [[7, 24, 8, 9], [40, 24, 8, 9]] })
      + k.palm(726, 304, 92, { lean: 14 }) + k.house(740, 308, 62, 30, { wall: '#fbd9c4', kind: 'flat', doors: [[25, 11, 20]], wins: [[8, 23, 9, 9], [44, 23, 9, 9]] })
      + p('M838 306L838 226Q844 216 850 226L850 306Z', '#fdf6e6') + p('M838 250L850 250L850 262L838 262ZM838 276L850 276L850 288L838 288Z', '#c0392b') + r(836, 216, 16, 11, '#475569', 2) + p('M835 216L844 207L853 216Z', '#c0392b')
      + k.house(868, 308, 54, 30, { wall: '#f4e7c8', roof: '#a94b2c', doors: [[20, 11, 19]], wins: [[6, 22, 8, 9], [38, 22, 8, 9]] }) + k.palm(934, 306, 84, { lean: -12 }) + k.bush(700, 309, .7) + k.bush(822, 309, .6, '#5aa06a');
    s += k.plane(9, v);
    k.pane(565, 289, 7, 8); k.pane(593, 289, 7, 8); k.pane(647, 282, 8, 9); k.pane(680, 282, 8, 9); k.pane(748, 285, 9, 9); k.pane(874, 286, 8, 9); k.lamp(844, 222, 46); k.lamp(668, 286, 34); k.lamp(890, 288, 30);

    // the open sea behind the boats
    s += k.wash(0, 304, 960, SEA - 300, ['#8ed2d8', '#3ea6bd']) + K('greysea', k.wash(0, 304, 960, SEA - 300, ['#aab8bb', '#7d9299']), 'style="opacity:0"')
      + '<g class="ga-sway">' + k.ripples(320, 314, 640, 56, 26, '#ffffff', 5) + '</g>';

    // below the surface
    s += k.wash(0, SEA, 960, 720 - SEA, ['#2f9fb8', '#14698f', '#0c3f66']);
    s += p('M380 ' + SEA + 'L300 720L430 720L450 ' + SEA + 'ZM610 ' + SEA + 'L590 720L700 720L664 ' + SEA + 'ZM850 ' + SEA + 'L880 720L960 720L890 ' + SEA + 'Z', '#ffffff', 'opacity=".07"');
    var bed = p('M0 672Q120 644 260 662T520 656T780 664T960 648L960 720L0 720Z', '#caa574') + p('M0 690Q160 672 330 686T660 682T960 676L960 720L0 720Z', '#e0c08d');
    s += p('M-10 690Q60 590 150 640Q210 610 270 680ZM700 690Q780 604 860 640Q920 612 980 690Z', '#0d3a5a', 'opacity=".55"') + bed;
    function coral(x, y, q, f) { return '<g' + k.at(x, y, q) + '>' + l('M0 0Q-2 -22 -1 -40M-1 -14Q-16 -22 -18 -40M-1 -20Q14 -28 16 -46M-12 -27Q-24 -32 -28 -44M10 -30Q22 -34 27 -48', f, 7.4) + l('M-2 -4Q-4 -22 -3 -38M9 -28L14 -42', k.tint(f, .3), 1.8) + '</g>'; }
    function fan(x, y, q, f) { return '<g' + k.at(x, y, q) + '>' + p('M0 0Q-34 -14 -30 -44Q-10 -62 14 -50Q38 -34 0 0Z', f) + l('M0 -2Q-10 -26 -20 -44M0 -2Q0 -28 0 -52M0 -2Q12 -24 20 -40', k.tint(f, -.25), 1.4) + '</g>'; }
    function weed(x, h, f) { return l('M' + x + ' 672q-10 ' + -h * .3 + ' 0 ' + -h * .55 + 't2 ' + -h * .45 + 'M' + (x + 12) + ' 674q10 ' + -h * .24 + ' 0 ' + -h * .42 + 't-2 ' + -h * .34, f, 5); }
    var spots = [[372, 676, 1, '#f0716b'], [452, 670, .8, '#f7a043'], [560, 676, 1.15, '#e4578d'], [742, 676, 1, '#f7a043'], [842, 670, 1.1, '#f0716b'], [920, 666, .8, '#e4578d']], live = '', dead = '';
    spots.forEach(function (q, j) { live += (j % 2 ? fan : coral)(q[0], q[1], q[2], q[3]); dead += (j % 2 ? fan : coral)(q[0], q[1], q[2] * .94, '#b9c0bf'); });
    s += K('dead', dead, 'style="opacity:0"') + K('reef', live + '<g class="ga-sway">' + weed(500, 74, '#2f8f63') + weed(640, 92, '#37a06d') + weed(690, 60, '#2f8f63') + weed(792, 80, '#37a06d') + weed(330, 64, '#2f8f63') + '</g>');

    // the fish: forty, in four shoals of ten; one for every twenty-five in the game
    function fish(x, y, q, f, d) { return '<g class="ga-f"><g transform="translate(' + k.N(x) + ' ' + k.N(y) + ') scale(' + q * d + ' ' + q + ')">' + p('M-15 0Q-4 -11 12 -5Q19 -2 20 0Q19 3 12 6Q-4 11 -15 0Z', f) + p('M-12 0L-25 -8Q-21 0 -25 8Z', k.tint(f, -.14)) + p('M-10 2Q4 8 18 2Q12 6 6 7.4Q-4 8 -10 2Z', '#ffffff', 'opacity=".4"') + p('M-2 -7Q4 -13 9 -6Z', k.tint(f, -.14)) + c(13, -1.4, 1.5, '#0b1b2b') + '</g></g>'; }
    var cols = ['#ffd15c', '#f3f7f8', '#ff9d6b', '#9fe3e0'];
    for (i = 0; i < 4; i++) {
      var sh = '', cx = [430, 610, 780, 560][i], cy = [560, 498, 560, 610][i], j;
      for (j = 0; j < 10; j++) sh += fish(cx + (R() - .5) * 300 + (j - 5) * 6, Math.min(642, cy + (R() - .5) * 120), .62 + R() * .62, cols[(i + (j > 6 ? 1 : 0)) % 4], i % 2 ? -1 : 1);
      s += '<g class="ga-swim' + (i % 2 ? ' b' : '') + '">' + K('fish', sh) + '</g>';
    }
    s += K('murk', r(0, SEA, 960, 720 - SEA, '#5c6b5f', 0, 'opacity=".62"'), 'style="opacity:0"');

    // five families, five boats, each with a net as deep as its last catch
    var fam = [['you', 398, '#6d28d9', '#f5c542', { wear: 'salwar', a: '#7c3aed', b: '#ede9fe', t: '#f5c542', hair: 'plait', skin: 2 }],
      ['priya', 522, '#0f766e', '#d1fae5', { wear: 'sari', a: '#0f766e', b: '#fbbf24', t: '#fde68a', skin: 1 }],
      ['raj', 646, '#b91c1c', '#fee2e2', { wear: 'lungi', a: '#f8fafc', b: '#b91c1c', tache: 1, skin: 0 }],
      ['ananya', 770, '#1d4ed8', '#dbeafe', { wear: 'salwar', a: '#1d4ed8', b: '#e0e7ff', t: '#bfdbfe', hair: 'bun', skin: 3, specs: 1 }],
      ['karthik', 890, '#b45309', '#fef3c7', { wear: 'shirt', a: '#f59e0b', b: '#334155', skin: 2 }]];
    fam.forEach(function (f, n) {
      var mesh = '', a, net;
      for (a = -3; a <= 3; a++) mesh += 'M' + a * 6 + ' 0Q' + a * 15 + ' 60 ' + a * 9 + ' 118';
      for (a = 1; a < 7; a++) mesh += 'M' + -(18 + a * 4.4 - (a > 4 ? (a - 4) * 9 : 0)) + ' ' + a * 17 + 'Q0 ' + (a * 17 + 9) + ' ' + (18 + a * 4.4 - (a > 4 ? (a - 4) * 9 : 0)) + ' ' + a * 17;
      net = p('M-18 0Q-46 62 -27 118Q0 130 27 118Q46 62 18 0Z', '#eaf6f6', 'opacity=".14"') + l(mesh, '#eaf6f6', 1.1, 'opacity=".75"') + c(-18, 0, 4, f[3]) + c(18, 0, 4, f[3]);
      var haul = ''; for (a = 0; a < 8; a++) haul += fish(-14 + (a % 4) * 9.4, 98 - Math.floor(a / 4) * 15 + (a % 3) * 4, .5, cols[a % 4], a % 2 ? 1 : -1);
      s += '<g transform="translate(' + (f[1] - 6) + ' ' + (SEA + 4) + ')"><g data-k="net-' + f[0] + '" class="ga-m" style="transform:scale(1,.12)">' + net + '</g><g class="ga-m" data-k="haul-' + f[0] + '">' + haul + '</g></g>';
      s += '<g transform="translate(' + f[1] + ' ' + (SEA - 5) + ') scale(.6)">' + K('boat-' + f[0], '<g class="ga-bob" style="animation-delay:-' + n * 1.3 + 's">'
        + P(-34, -4, .98, f[4].wear === 'lungi' ? { wear: 'lungi', a: f[4].a, b: f[4].b, tache: 1, skin: 0, L: [4, -52], R: [22, -60], bL: 1, noShade: 1 } : k.with(f[4], { L: [2, -54], R: [21, -58], bL: 1, noShade: 1 }))
        + l('M-12 -62Q20 -70 30 -10', '#e2e8f0', 1.4) + k.boat(f[2], f[3]) + p('M14 -8Q26 -24 44 -10Z', '#2f8f8f') + l('M16 -10Q28 -20 42 -11M22 -15L36 -10', '#8fd6cf', 1) + r(-101, -28, 13, 16, '#334155', 3) + r(-98, -12, 5, 26, '#475569') + '</g>') + '</g>';
    });
    s += '<g class="ga-sway">' + l('M330 ' + (SEA + 2) + 'q14 -5 28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0', '#dff6f7', 3, 'opacity=".85"') + '</g>';

    // the jetty and the people on it
    var J = 360, jt = '';
    [34, 128, 222, 312].forEach(function (x) { jt += r(x - 9, J, 18, 330, '#6b4c36') + r(x + 2, J, 7, 330, '#4e3626') + e(x, SEA + 4, 17, 4, '#dff6f7', 'opacity=".6"') + p('M' + (x - 9) + ' 520L' + (x + 9) + ' 510L' + (x + 9) + ' 690L' + (x - 9) + ' 690Z', '#1f5a5e', 'opacity=".55"'); });
    jt += l('M34 440L128 392M222 440L128 392M222 392L312 440', '#5a3f2c', 7) + p('M-10 ' + (J - 16) + 'L322 ' + (J - 16) + 'L338 ' + J + 'L-10 ' + J + 'Z', '#b98a5e') + r(-10, J, 348, 13, '#8a6241');
    for (i = 0; i < 9; i++) jt += l('M' + i * 38 + ' ' + (J - 16) + 'l' + (4 + i) + ' 16', '#94693f', 1.4);
    jt += r(300, J - 46, 11, 34, '#5a3f2c', 2) + l('M299 ' + (J - 34) + 'h13M299 ' + (J - 30) + 'h13', '#e2c08d', 2.4);
    s += jt;
    // market shed at the edge
    s += p('M-10 176L104 196L104 210L-10 196Z', '#8fa3b5') + p('M-10 196L104 210L104 216L-10 204Z', '#5f7487') + r(92, 210, 7, 136, '#5a3f2c') + r(-2, 200, 6, 146, '#5a3f2c');
    k.lamp(98, 230, 60);
    var folk = K('dry', l('M12 236L92 240', '#7a5a3e', 2) + [20, 32, 44, 56, 68, 80].map(function (x) { return p('M' + x + ' 238q-5 12 0 24q5 -12 0 -24Z', '#d5dbe0') + p('M' + (x - 4) + ' 266l4 -6l4 6Z', '#aab4bd'); }).join(''));
    folk += K('folk', P(44, J - 6, 1.28, { wear: 'sari', a: '#9d2a5b', b: '#f2b544', t: '#fbd38d', hair: 'pallu', old: 1, sit: 'floor', skin: 1, L: [-4, -52], R: [14, -52] }) + k.basket(84, J - 4, 1.25, g([-8, 0, 8].map(function (x) { return p('M' + (x - 9) + ' -15q8 -7 17 0q-8 5 -17 0Z', '#dfe7ea'); }).join('')))
      + P(134, J - 8, 1.34, { wear: 'lungi', a: '#38708f', b: '#e9e2d0', skin: 0, hair: 'thin', old: 1, L: [6, -56], R: [22, -54], bL: 1, extra: l('M4 -56Q14 -46 22 -54Q34 -30 26 -6', '#2f8f8f', 5) + l('M6 -55Q14 -47 21 -53Q31 -30 25 -8', '#8fd6cf', 1.2) }));
    folk += K('kids', P(206, J - 6, .92, { wear: 'frock', a: '#e4578d', b: '#f8fafc', t: '#ffffff', kid: 1, hair: 'plait', skin: 2, glad: 1, R: [18, -84], bR: 1 }) + P(246, J - 9, .84, { wear: 'shirt', a: '#f8fafc', b: '#2563eb', kid: 1, hair: 'mop', skin: 1, glad: 1, back: 1 }));
    folk += K('feast', P(168, J - 5, 1.26, { wear: 'salwar', a: '#0e7490', b: '#fef3c7', t: '#fb923c', hair: 'scarf', skin: 3, glad: 1, L: [-15, -98], R: [16, -52], bL: -1 }) + P(282, J - 7, 1.3, { wear: 'kurta', a: '#f8fafc', b: '#cbd5e1', beard: 1, hair: 'cap', t: '#ffffff', skin: 2, glad: 1, d: -1, R: [15, -96], bR: 1 }), 'style="opacity:0"');
    s += folk;
    s += K('meet', P(60, J - 8, 1.34, { wear: 'sari', a: '#0f766e', b: '#fbbf24', t: '#fde68a', skin: 1, R: [18, -66] }) + P(130, J - 5, 1.36, { wear: 'lungi', a: '#f8fafc', b: '#b91c1c', tache: 1, skin: 0, L: [2, -58], R: [-2, -62], bL: 1, bR: -1 })
      + P(204, J - 8, 1.32, { wear: 'salwar', a: '#1d4ed8', b: '#e0e7ff', t: '#bfdbfe', skin: 3, specs: 1, d: -1, R: [20, -78], bR: 1 }) + P(272, J - 5, 1.34, { wear: 'shirt', a: '#f59e0b', b: '#334155', skin: 2, d: -1 }), 'style="opacity:0"');
    s += K('leave', P(150, J - 6, 1.3, { wear: 'sari', a: '#64748b', b: '#cbd5e1', t: '#e2e8f0', skin: 1, back: 1, L: [-10, -100], R: [12, -48], bL: -1, behind: p('M-16 -104Q-18 -124 0 -126Q18 -124 16 -104Z', '#8a6f8f') }) + P(200, J - 5, .86, { wear: 'shirt', a: '#94a3b8', b: '#475569', kid: 1, back: 1, skin: 1 }) + p('M232 354Q250 312 292 330Q308 338 306 354Z', '#6f8f8c') + l('M240 350Q262 322 300 344M250 340L288 352M262 326L276 352', '#a9c4bf', 1.4), 'style="opacity:0"');
    return s;
  },
  update: function (s, h) {
    var v = Math.max(0, Math.min(1, s.level)), n = v <= 0 ? 0 : Math.max(1, Math.round(v * 40)), t = Math.min(12, s.round) / 12, i;
    h.get('fish').forEach(function (q, j) { var m = Math.floor(n / 4) + (n % 4 > j ? 1 : 0); [].forEach.call(q.children, function (f, a) { f.style.opacity = a < m ? 1 : 0; }); });
    h.show('late', Math.max(0, (t - .55) * 1.9) * (v > .3 ? 1 : .4)); h.show('dull', Math.max(0, .85 - v * 1.5)); h.show('greysea', Math.max(0, .9 - v * 1.6));
    h.show('murk', Math.max(0, .85 - v * 1.35)); h.show('reef', Math.min(1, v * 2.2)); h.show('dead', Math.max(0, 1.1 - v * 2)); h.show('birds', v > .2);
    h.move('sun', 380 + t * 470, 215 - Math.sin(Math.PI * (.12 + t * .8)) * 140);
    ['you', 'priya', 'raj', 'ananya', 'karthik'].forEach(function (f) { var q = s[f] || 0; h.move('net-' + f, 0, 0, '1,' + (.12 + q / 100 * 1.25)); h.move('haul-' + f, 0, (q / 100 * 1.25 - .88) * 104); h.count('haul-' + f, q ? Math.max(1, Math.round(q / 12)) : 0); h.move('boat-' + f, 0, s.end === 'gone' ? 5 : 0, 1, s.end === 'gone' ? -3 : 0); });
    h.show('meet', !!s.meet); h.show('folk', !s.meet && s.end !== 'gone'); h.show('kids', !s.meet && s.end !== 'gone' && v > .25); h.show('feast', s.end === 'thrive'); h.show('leave', s.end === 'gone'); h.show('dry', v > .25);
    return 'A fishing harbour, with five boats and the sea below them. ' + (n === 0 ? 'There are no fish left in the water.' : v > .7 ? 'The water is full of fish.' : v > .4 ? 'There are gaps in the shoals.' : 'Only a few fish are left and the reef has gone grey.');
  }
});
