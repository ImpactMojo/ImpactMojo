/* Counterfactual: the village that got the programme and its twin across the
   stream, early on a misty morning. The twin is only as clear as the design
   the player chose. State: round (1 to 8, 0 before play), pts (0 to 3 for the
   answer given, null while choosing), end (final score 0 to 24). */
GameArt.scene('counterfactual', {
  view: [36, 64, 888, 666],
  start: { round: 0, pts: null, end: null },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, s = '', O = 'style="opacity:0"';
    s += k.wash(0, 0, 960, 380, ['#8ec3e6', '#d3e6ec', '#ffe9c9']) + K('hot', k.wash(0, 0, 960, 380, ['#e0a45c', '#f3cd8d', '#ffe8b8']), O) + k.sun(500, 210, 34, '#ffd98a');
    s += '<g class="ga-drift">' + k.cloud(180, 90, .9, '#fff', 'opacity=".9"') + k.cloud(760, 70, 1.05, '#fff', 'opacity=".85"') + '</g>' + k.birds(560, 130, 1.2, '#5b6b83');
    s += k.plane(6, p('M-20 330Q90 246 210 286Q330 226 470 296Q600 236 730 284Q860 236 980 318V400H-20Z', '#a9c4bf') + p('M-20 366Q160 306 330 344Q500 312 660 346Q820 306 980 356V420H-20Z', '#8fb59c'));
    s += r(0, 380, 960, 340, '#9ec07a') + p('M0 380Q240 366 480 384T960 378V410H0Z', '#8bb36c');
    s += K('parch', p('M0 392Q240 380 480 394T960 390V720H0Z', '#d9b979', 'opacity=".9"') + l('M40 520l40 14l-10 26M250 610l34 12l4 28M610 540l30 18l-12 22M820 600l40 10l6 26M160 690l36 -16', '#8f7347', 2.6), O);
    // one village, drawn twice
    function village(q) {
      var o = k.tree(44, 420, .72, { leaf: '#3f8f55' }) + k.palm(420, 424, 128, { lean: -14 }) + p('M150 424h250l-20 60H110Z', '#b9cf6e') + l('M160 436h232M150 450h236M138 464h240M126 476h242', '#7da64a', 2.4);
      o += k.house(70, 470, 100, 60, { wall: q ? '#d9dee4' : '#f5d7a6', roof: q ? '#a3a9b3' : '#b4532f', doors: [[40, 22, 42, q ? '#8b95a3' : '#1f6f78']] }) + k.house(236, 452, 84, 52, { wall: q ? '#dfe3e8' : '#d6e8e2', roof: q ? '#b3b8c1' : '#c98f3b', kind: 'thatch', doors: [[32, 20, 36, q ? '#8b95a3' : '#7c3f1d']] }) + k.house(340, 470, 92, 58, { wall: q ? '#d5dae1' : '#f3c9b8', roof: q ? '#9fa6b1' : '#9a4b2c', doors: [[36, 20, 40, q ? '#8b95a3' : '#2f5d8a']] });
      return o;
    }
    s += '<g transform="translate(-14 0)">' + village(0) + '</g>'; [[68, 427], [130, 427], [338, 429], [394, 429]].forEach(function (q) { k.pane(q[0], q[1], 14, 14); });
    s += K('twin', '<g transform="translate(506 0)">' + village(1) + '</g>', 'style="opacity:.5"') + K('twin2', '<g transform="translate(506 0)">' + village(0) + '</g>', O);
    // the stream between them, and the plank bridge
    s += p('M470 384Q512 420 484 470Q452 530 500 590Q540 650 500 730H610Q640 640 590 580Q548 526 566 470Q586 420 520 384Z', '#e2d3a6') + K('water', p('M478 384Q518 420 494 470Q464 530 512 590Q552 650 514 730H594Q624 640 576 580Q536 526 552 470Q572 420 512 384Z', '#62b3cc') + '<g class="ga-sway">' + k.ripples(488, 420, 100, 290, 16, '#fff', 5) + '</g>');
    s += p('M452 606Q540 570 640 606L640 622Q540 588 452 622Z', '#8a5a36') + p('M452 606Q540 570 640 606L640 611Q540 575 452 611Z', '#b57c4a') + l('M470 603V566M626 603V566M470 572Q548 536 626 572', '#7a4d2c', 4);
    // what each programme does, and the same place without it
    function kid(x, y, q, col, z, o) { return P(x, y, z || .86, k.with({ kid: 1, wear: q % 2 ? 'frock' : 'shirt', hair: q % 2 ? 'plait' : 'short', a: col, b: '#334155', skin: (q * 2 + 1) % 5, t: '#fde68a' }, o || {})); }
    var sari = function (x, y, a, b, q, o) { return P(x, y, 1.06, k.with({ wear: 'sari', a: a, b: b, t: '#fde68a', skin: q, hair: q % 2 ? 'pallu' : 'bun' }, o || {})); };
    var trio = kid(110, 612, 1, '#dc2626', .92, { sit: 'floor', d: 1 }) + kid(158, 622, 2, '#2563eb', .92, { sit: 'floor', d: 1 }) + kid(206, 612, 3, '#16a34a', .92, { sit: 'floor', d: 1 });
    var mum = function (x) { return sari(x, 612, '#0e7490', '#f2b134', 1, { L: [-6, -58], R: [9, -58], extra: '<g transform="translate(3 -56)">' + e(0, 0, 8, 6, '#fff3dc') + c(6, -4, 4.4, k.SKIN[3]) + p('M1.8 -4.6q0 -5 4.2 -5t4.2 5q-4 -2 -8.4 0Z', '#1d1719') + '</g>' }); };
    var desk = r(150, 566, 120, 8, '#a5764a') + r(158, 574, 6, 40, '#7a4d2c') + r(256, 574, 6, 40, '#7a4d2c');
    var A = [
      trio + r(236, 520, 78, 54, '#23483c', 3) + r(232, 516, 86, 6, '#8a5a36') + l('M246 574v36M304 574v36M248 536h34M248 548h50M248 560h26', '#e6f1ea', 2.4) + sari(314, 604, '#c2255c', '#0f766e', 2, { d: -1, R: [15, -70], bR: 1 }),
      sari(120, 612, '#d97706', '#7c3aed', 1, { sit: 'floor' }) + sari(268, 612, '#0f766e', '#f2b134', 3, { sit: 'floor', d: -1 }) + sari(196, 602, '#be185d', '#fde68a', 2, { sit: 'floor', glad: 1 }) + r(172, 604, 46, 24, '#2f5d8a', 3) + r(172, 604, 46, 8, '#4c7db0', 3) + c(195, 616, 3.6, '#f2b544'),
      r(120, 500, 12, 114, '#c0603a') + r(300, 500, 12, 114, '#c0603a') + p('M112 500Q216 440 320 500V514Q216 456 112 514Z', '#d9774d') + P(196, 616, 1.1, { wear: 'salwar', a: '#2563eb', b: '#f8fafc', t: '#fff', hair: 'plait', skin: 2, glad: 1, R: [15, -80], bR: 1, extra: r(9, -94, 16, 13, '#fffdf4', 1) + r(12, -90, 10, 1.6, '#64748b') + c(21, -84, 2, '#dc2626') }) + P(254, 618, 1.1, { wear: 'shirt', a: '#f2b134', b: '#334155', skin: 3, glad: 1, d: -1 }),
      desk + r(166, 540, 36, 26, '#2f86c4', 3) + r(166, 540, 36, 8, '#fff', 3) + r(181, 551, 6, 12, '#fff') + r(178, 554, 12, 6, '#fff') + P(232, 612, 1.06, { wear: 'coat', a: '#f8fafc', b: '#e2e8f0', t: '#2f86c4', skin: 2, hair: 'bun', d: 1, L: [2, -60], R: [15, -62] }) + mum(300),
      desk + r(168, 536, 40, 28, '#1f2937', 3) + r(171, 539, 34, 22, '#9bd4ef', 2) + r(216, 536, 40, 28, '#1f2937', 3) + r(219, 539, 34, 22, '#9bd4ef', 2) + P(146, 616, 1.05, { sit: 'chair', wear: 'shirt', a: '#7c3aed', b: '#334155', skin: 1, R: [18, -56] }) + P(290, 616, 1.05, { sit: 'chair', d: -1, wear: 'salwar', a: '#dc2626', b: '#fde68a', t: '#fff', hair: 'plait', skin: 3, R: [18, -56] }),
      [92, 160, 228].map(function (x, n) { return k.house(x, 610, 44, 66, { wall: ['#dcefff', '#ffe9c4', '#dff5e4'][n], kind: 'flat', side: 12, doors: [[9, 26, 52, '#2563eb']], wins: [] }); }).join('') + sari(316, 616, '#0e7490', '#f2b134', 2, { glad: 1, L: [-12, -50], extra: '<g transform="translate(-13 -40)">' + p('M-6 -8h12l-2 14h-8Z', '#e2564a') + '</g>' }),
      l('M150 610L190 500L230 610M190 500V530', '#64748b', 5) + c(190, 534, 9, '#fff') + c(190, 534, 9, '#dc2626', 'opacity=".25"') + p('M170 556q20 26 40 0l-6 22h-28Z', '#f2b134') + c(190, 556, 7.5, k.SKIN[2]) + p('M183 555q0 -8 7 -8t7 8q-6 -4 -14 0Z', '#1d1719') + l('M190 543L172 558M190 543L208 558', '#64748b', 2) + sari(250, 614, '#f8fafc', '#2f86c4', 1, { d: -1, R: [15, -66], bR: 1 }) + mum(326),
      k.goat(130, 612, .9) + k.goat(186, 620, .8, '#b98256') + r(228, 566, 14, 46, '#2f86c4', 3) + l('M242 578h16v9', '#1e5d8c', 7) + l('M235 566v-10l-22 -8', '#1e5d8c', 5) + '<g class="ga-sway">' + l('M258 592v18', '#9bd4ef', 4) + '</g>' + sari(300, 614, '#be185d', '#f2b134', 3, { d: -1, L: [-10, -92], bL: 1, extra: k.pot(0, -98, .8) })
    ], B = [
      trio, sari(110, 612, '#d97706', '#7c3aed', 1, { extra: k.basket(12, -44, .6) }) + sari(300, 612, '#0f766e', '#f2b134', 3, { d: -1 }) + sari(200, 602, '#be185d', '#fde68a', 2),
      P(196, 616, 1.1, { wear: 'salwar', a: '#2563eb', b: '#f8fafc', t: '#fff', hair: 'plait', skin: 2 }) + P(254, 618, 1.1, { wear: 'shirt', a: '#f2b134', b: '#334155', skin: 3, d: -1 }),
      mum(280) + mum(180), P(150, 616, 1.05, { wear: 'shirt', a: '#7c3aed', b: '#334155', skin: 1 }) + P(230, 616, 1.05, { wear: 'salwar', a: '#dc2626', b: '#fde68a', t: '#fff', hair: 'plait', skin: 3, d: -1 }),
      k.bush(150, 612, 1.1) + k.bush(260, 606, .9, '#6aa552') + sari(330, 616, '#0e7490', '#f2b134', 2, { extra: '<g transform="translate(-13 -40)">' + p('M-6 -8h12l-2 14h-8Z', '#e2564a') + '</g>', L: [-12, -50] }),
      mum(300) + kid(180, 616, 1, '#dc2626') + kid(230, 618, 2, '#2563eb', .86, { d: -1 }), k.goat(150, 612, .8, '#d8cdbb') + sari(300, 614, '#be185d', '#f2b134', 3, { d: -1, L: [-10, -92], bL: 1, extra: k.pot(0, -98, .8) })
    ];
    A.forEach(function (a, n) { s += K('a' + n, '<g transform="translate(-8 -114) scale(1.2)">' + a + '</g>', O) + K('b' + n, '<g transform="translate(506 -102) scale(1.18)">' + B[n] + '</g>', O); });
    s += K('idle', k.cow(150, 600, 1, '#e6d8c3') + k.hen(300, 606, 1) + k.hen(330, 614, .9, -1) + '<g transform="translate(560 0)">' + k.cow(180, 600, 1, '#e6d8c3', -1) + '</g>');
    // mist over the far bank
    s += K('mist', [[650, 470, 150], [760, 420, 190], [880, 500, 220], [720, 590, 170], [860, 620, 170]].map(function (q) { return k.glow(q[0], q[1], q[2], '#f3f8fa', .98); }).join('') + '<g class="ga-sway">' + e(700, 430, 190, 44, '#fff', 'opacity=".75"') + e(850, 500, 210, 48, '#fff', 'opacity=".7"') + e(720, 566, 180, 40, '#fff', 'opacity=".7"') + e(900, 604, 150, 34, '#fff', 'opacity=".6"') + '</g>');
    s += K('ask', [[690, 470, 74], [800, 540, 96]].map(function (q) { return '<text x="' + q[0] + '" y="' + q[1] + '" font-family="Amaranth,Inter,sans-serif" font-weight="700" font-size="' + q[2] + '" fill="#5b7488" opacity=".8">?</text>'; }).join(''));
    // the evaluator on the near path, and the team lead with the claim
    s += p('M-10 668Q240 640 480 664T970 660V730H-10Z', '#d9b98c') + k.grass(60, 672, 1.2) + k.grass(690, 668, 1.2) + k.grass(890, 676, 1.3);
    var ev = { wear: 'salwar', a: '#0f766e', b: '#f8fafc', t: '#f2b134', skin: 2, hair: 'bun', specs: 1 }, pad = p('M0 -70l17 -3l2 18l-17 3Z', '#fffdf4') + l('M4 -66l10 -2M4.6 -61l10 -2', '#94a3b8', 1.2);
    s += K('ev0', P(490, 706, 1.78, k.with(ev, { L: [-2, -58], R: [12, -58], extra: pad }))) + K('ev1', P(490, 706, 1.78, k.with(ev, { glad: 1, L: [-6, -56], R: [20, -88], bR: 1 })), O) + K('ev2', P(490, 706, 1.78, k.with(ev, { glum: 1, L: [-10, -50], R: [7, -84], bR: 1 })), O);
    s += K('lead', P(408, 702, 1.76, { wear: 'kurta', a: '#f8fafc', b: '#475569', stole: '#c2255c', skin: 1, old: 1, tache: 1, glad: 1, R: [18, -72], bR: 1, L: [-14, -50] }), O);
    k.lamp(150, 470, 60); k.lamp(368, 470, 60); return s;
  },
  update: function (s, h) {
    var n = s.round - 1, done = s.end !== null && s.end !== undefined, clear = done ? s.end / 24 : s.pts === null || s.pts === undefined ? 0 : s.pts / 3, i;
    var asked = s.pts === null || s.pts === undefined;
    for (i = 0; i < 8; i++) { h.show('a' + i, i === n && !done); h.show('b' + i, i === n && !done ? .25 + clear * .75 : 0); }
    h.show('idle', n < 0 || done); h.show('mist', 1 - clear * .97); h.show('twin', .5 + clear * .3); h.show('twin2', clear > .6 ? 1 : clear * .5); h.show('ask', asked && !done ? 1 : 0);
    h.show('hot', n === 7 && !done ? 1 : 0); h.show('parch', n === 7 && !done); h.show('water', n === 7 && !done ? .35 : 1);
    h.show('ev0', asked && !done); h.show('ev1', !asked && s.pts >= 2 || done && s.end >= 10); h.show('ev2', !asked && s.pts < 2 && !done || done && s.end < 10); h.show('lead', n >= 0 && !done);
    return 'Two villages face each other across a stream. The one on the near bank has a programme. ' + (clear > .9 ? 'The mist has lifted and its twin, which had none, can be seen clearly.' : clear > .3 ? 'The mist over its twin on the far bank has thinned.' : 'Its twin on the far bank is lost in mist.');
  }
});
