/* Climate Action Challenge: a delta village behind its embankment, with a power
   station on the far bank. State: temp (degrees), sums {solar, reforest,
   carbon, transport, flood, crops, warning, cooling} (credits so far, with what
   is being set now), event ('flood','heatwave','storm','drought'), held (share
   of the damage kept out), good (prosperity 0 to 100), end. */
GameArt.scene('climate', {
  start: { temp: 1.2, sums: {}, good: 100 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, s = '', i, j, R = k.rng(31), O = 'style="opacity:0"';
    s += k.wash(0, 0, 960, 340, ['#7cc6ea', '#c6e8ee', '#fbf0cf']) + K('hot', k.wash(0, 0, 960, 340, ['#d9875a', '#f0b26a', '#ffe0a0']), O) + K('storm', k.wash(0, 0, 960, 340, ['#2f3a52', '#56657d', '#8c9aa6']), O);
    s += K('sun', k.sun(0, 0, 36)) + '<g class="ga-drift">' + K('fair', k.cloud(270, 76, 1, '#fff', 'opacity=".9"') + k.cloud(560, 52, .8, '#fff', 'opacity=".85"') + k.cloud(840, 104, 1.1, '#fff', 'opacity=".9"')) + K('dark', k.cloud(170, 80, 1.9, '#5f6d82') + k.cloud(460, 60, 2.3, '#4c596d') + k.cloud(770, 86, 2.2, '#5a687c'), O) + '</g>';
    s += K('smoke', [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) { return '<g class="ga-f">' + c(134 + n * 25 + (n % 2) * 40, 172 - n * 13, 14 + n * 6, '#7b7a80', 'opacity="' + (.7 - n * .06).toFixed(2) + '"') + '</g>'; }).join(''));
    // the far bank
    s += k.plane(6, p('M-10 340V300Q120 276 260 292T540 286T780 296T970 288V340Z', '#86b48e') + p('M96 300l8 -112h22l8 112ZM156 300l7 -92h19l7 92Z', '#c9cdd2') + r(100, 206, 30, 9, '#c0392b') + r(159, 224, 26, 8, '#c0392b') + r(60, 266, 170, 40, '#98a3ae') + r(60, 266, 170, 7, '#b9c2ca') + r(196, 244, 40, 62, '#828e9a') + K('capture', r(238, 256, 60, 50, '#e2f3ee', 4) + c(253, 281, 11, '#0f766e') + c(281, 281, 11, '#0f766e') + '<g class="ga-turn">' + l('M253 273v16M245 281h16', '#fff', 2.4) + '</g><g class="ga-turn">' + l('M281 273v16M273 281h16', '#fff', 2.4) + '</g>' + l('M186 214Q240 214 262 256', '#0f766e', 5), O) + k.tree(330, 304, .4) + k.tree(376, 306, .5, { leaf: '#56a06a' }) + k.palm(440, 304, 56, { lean: 8 }) + k.tree(900, 306, .42) + k.palm(842, 304, 60, { lean: -8 }));
    [[70, 278], [92, 278], [114, 278], [204, 254], [204, 272]].forEach(function (q) { k.pane(q[0], q[1], 9, 8); });
    // the river and the sea it opens to
    s += k.wash(0, 306, 960, 240, ['#a5d8dc', '#55adc0', '#2f86a4']) + '<g class="ga-sway">' + k.ripples(380, 316, 580, 120, 30, '#fff', 8) + '</g>';
    s += '<g transform="translate(806 420) scale(.62)"><g class="ga-bob">' + P(-20, -4, 1, { wear: 'lungi', a: '#fff', b: '#b91c1c', skin: 1, noShade: 1, L: [4, -58], R: [18, -64], extra: l('M-6 -30L30 -100', '#8a6241', 3) }) + k.boat('#8a4a24', '#f0c05a') + '</g></g>' + '<g transform="translate(856 352) scale(.34)"><g class="ga-bob" style="animation-delay:-2s">' + p('M-6 -14L-6 -150Q70 -110 74 -40Q40 -34 -6 -30Z', '#fff4dc') + p('M-10 -14L-10 -140Q-56 -90 -58 -34Z', '#f0c05a') + k.boat('#475569', '#e2e8f0') + '</g></g>';
    // the land, green and parched
    var L = 'M-10 352Q180 336 380 346Q560 352 640 402Q700 450 790 500Q880 540 970 560V730H-10Z';
    s += p(L, '#9cc37a') + K('dry', p(L, '#cdb079') + l('M60 420l30 14l-8 26l36 16M250 398l24 20l-16 22l34 18M420 440l26 12l-4 24l30 10M130 560l40 12l6 28M330 590l34 -14l30 18M560 560l30 16l-8 24M700 610l36 10l10 26', '#8f7347', 2.6), O);
    // rice, plot by plot
    [[[-10, 372], [150, 362], [120, 410], [-10, 424]], [[164, 361], [320, 356], [312, 402], [136, 409]], [[-10, 436], [116, 420], [86, 484], [-10, 500]], [[132, 419], [312, 411], [306, 470], [104, 482]]].forEach(function (q, n) {
      var a = q.map(function (z) { return z.join(' '); }).join('L'); s += p('M' + a + 'Z', '#7a5c3a') + p('M' + a + 'Z', '#a9d3c9', 'opacity=".55"');
      var g1 = '', g2 = '', u, v; for (u = .08; u < 1; u += .125) for (v = .16; v < 1; v += .3) { var x = (q[0][0] + (q[1][0] - q[0][0]) * u) * (1 - v) + (q[3][0] + (q[2][0] - q[3][0]) * u) * v, y = (q[0][1] + (q[1][1] - q[0][1]) * u) * (1 - v) + (q[3][1] + (q[2][1] - q[3][1]) * u) * v, z = 5 + (y - 350) * .06; x = k.N(x); y = k.N(y); g1 += 'M' + x + ' ' + y + 'l-4 ' + -k.N(z) + 'M' + x + ' ' + y + 'l0 ' + -k.N(z * 1.4) + 'M' + x + ' ' + y + 'l4 ' + -k.N(z); g2 += 'M' + x + ' ' + y + 'l-6 ' + -k.N(z * .7) + 'M' + x + ' ' + y + 'l6 ' + -k.N(z * .6); }
      s += K('rice', l(g1, ['#3f9a4d', '#57ad4f', '#4ba04b', '#6fb94f'][n], 2.4)) + K('wilt', l(g2, '#a5834a', 2.2), O);
    });
    // solar field
    s += K('solar', [0, 1, 2, 3, 4, 5].map(function (n) { var x = 348 + (n % 3) * 60 - (n > 2 ? 14 : 0), y = n > 2 ? 408 : 372; return '<g class="ga-f">' + r(x + 20, y - 2, 3, 12, '#64748b') + p('M' + x + ' ' + y + 'l12 -22h42l-10 22Z', '#1e3a8a') + l('M' + (x + 6) + ' ' + (y - 11) + 'h42M' + (x + 14) + ' ' + y + 'l12 -22M' + (x + 28) + ' ' + y + 'l12 -22', '#93c5fd', 1.1) + '</g>'; }).join(''));
    // embankment, low and raised
    s += p('M516 362Q610 366 664 410Q730 462 820 502Q890 530 970 546L970 566Q880 552 800 520Q710 478 648 428Q600 384 516 376Z', '#b08d5e') + K('wall', p('M516 350Q612 350 672 396Q740 448 826 486Q894 514 970 528L970 566Q880 552 800 520Q710 478 648 428Q600 384 516 376Z', '#9a9da3') + p('M516 350Q612 350 672 396Q740 448 826 486Q894 514 970 528L970 537Q890 523 822 495Q736 457 668 405Q610 360 516 359Z', '#d5d8dc') + l('M590 372l-12 14M664 418l-16 12M736 468l-16 14M820 508l-14 16M900 534l-10 18', '#7d8188', 2), 'style="opacity:0;transform:translateY(16px)"');
    // trees planted
    s += K('trees', [[540, 402, .5], [472, 440, .7], [604, 452, .62], [30, 340, .5], [664, 508, .8], [230, 350, .42], [760, 566, .9], [540, 500, .62]].map(function (q, n) { return '<g class="ga-f">' + k.tree(q[0], q[1], q[2], { leaf: n % 2 ? '#3f9a5a' : '#2f8a55' }) + '</g>'; }).join(''));
    // the village
    var v = k.palm(326, 520, 150, { lean: -18 }) + k.house(352, 530, 104, 58, { wall: '#f6dfae', roof: '#8d99a8', kind: 'tin', rise: 26, doors: [[40, 22, 40, '#1f6f78']], wins: [[12, 42, 18, 18], [74, 42, 18, 18]] }) + r(346, 530, 140, 12, '#a5764a');
    v += k.house(520, 562, 108, 60, { wall: '#d8ecdf', roof: '#c2603a', doors: [[44, 22, 42, '#7c3f1d']], wins: [[14, 44, 18, 18], [78, 44, 18, 18]] }) + r(514, 562, 146, 12, '#a5764a') + k.palm(690, 580, 170, { lean: 20 });
    s += v; k.pane(364, 488, 18, 18); k.pane(534, 518, 18, 18); k.pane(598, 518, 18, 18); k.lamp(402, 512, 60); k.lamp(574, 544, 60);
    s += K('roofs', p('M345 474l24 -28h92l20 28Z', '#fbfdff') + p('M512 504l24 -27h100l22 27Z', '#fbfdff'), O);
    // early warning tower
    s += K('tower', l('M214 560L232 410L250 560M218 526h28M222 490h20M226 454h12', '#64748b', 4) + r(214, 394, 36, 16, '#dc2626', 3) + p('M214 396l-16 -8v24l16 -6ZM250 396l16 -8v24l-16 -6Z', '#f2b544') + l('M232 394v-34', '#64748b', 3) + p('M232 362l28 8l-28 9Z', '#dc2626') + l('M190 390q-7 9 0 20M274 390q7 9 0 20M182 384q-11 14 0 32M282 384q11 14 0 32', '#fff', 2.4, 'opacity=".8"'), O);
    // cool shelter
    s += K('shelter', r(72, 474, 6, 72, '#0f766e') + r(196, 474, 6, 72, '#0f766e') + p('M58 478l18 -26h122l18 26Z', '#e8fbf6') + p('M58 478h158v7H58Z', '#0f766e') + r(84, 522, 104, 7, '#b57c4a') + k.pot(104, 522, 1, '#b5532c') + k.pot(128, 522, 1.1, '#b5532c') + P(160, 546, .92, { wear: 'sari', a: '#0e7490', b: '#fde68a', t: '#fff', hair: 'pallu', old: 1, sit: 'chair', skin: 1, L: [-2, -52], R: [10, -56] }), O);
    // road
    s += p('M-10 604Q300 588 560 616T970 652V730H-10Z', '#c9b08a') + p('M-10 622Q300 604 560 632T970 668V712Q700 690 480 674T-10 690Z', '#8c8f97') + l('M-6 656Q300 640 556 654T966 690', '#f8fafc', 3, 'stroke-dasharray="26 20" opacity=".8"');
    function bus(a, b, t) { return e(0, 2, 112, 7, '#0b1530', 'opacity=".18"') + r(-108, -92, 210, 80, a, 12) + r(-108, -40, 210, 14, b) + [-94, -56, -18, 20].map(function (x) { return r(x, -80, 32, 30, '#dff1f7', 4); }).join('') + p('M62 -80h24q10 2 12 14v16H62Z', '#dff1f7') + c(-62, -10, 15, '#1f2937') + c(-62, -10, 6, '#cbd5e1') + c(60, -10, 15, '#1f2937') + c(60, -10, 6, '#cbd5e1') + (t || '') + [-78, -40, -2].map(function (x, n) { return c(x, -62, 7, k.SKIN[(n * 2 + 1) % 5]) + p('M' + (x - 7.4) + ' -63q0 -9 7.4 -9t7.4 9q-7 -4 -14.8 0Z', '#1d1719'); }).join(''); }
    s += '<g transform="translate(300 668)">' + K('diesel', bus('#d9822b', '#fbe3b4', '<g class="ga-rise">' + c(-124, -18, 10, '#6b6a70', 'opacity=".7"') + c(-140, -28, 14, '#7b7a80', 'opacity=".5"') + '</g>')) + K('ebus', bus('#0f8a63', '#e6fbf2', p('M-6 -38l-10 14h8l-4 12l14 -16h-8l5 -10Z', '#f5c542') + r(-60, -98, 110, 7, '#1e3a8a', 2)), O) + '</g>';
    // people
    s += K('calm', P(470, 640, 1.36, { wear: 'lungi', a: '#f8fafc', b: '#0f766e', skin: 1, hair: 'short', tache: 1, L: [-14, -50], R: [12, -74], bR: 1, extra: '<g transform="translate(16 -72)">' + l('M0 44L0 -34', '#8a6241', 3) + p('M-12 -34h24l-4 12h-16Z', '#64748b') + '</g>' }) + P(544, 646, 1.32, { wear: 'sari', a: '#c2255c', b: '#0f766e', t: '#fde68a', skin: 2, glad: 1, L: [-12, -48], R: [14, -48], extra: '<g transform="translate(-16 -44)">' + k.basket(0, 14, .7, c(-6, -15, 5, '#7bb342') + c(4, -16, 5, '#8bc34a')) + '</g>' }) + P(610, 654, 1.02, { wear: 'frock', a: '#2563eb', b: '#fff', t: '#fff', kid: 1, hair: 'plait', skin: 3, glad: 1, R: [18, -82], bR: 1 }));
    s += K('brave', P(470, 640, 1.36, { wear: 'shirt', a: '#f2b544', b: '#334155', skin: 1, hair: 'hard', t: '#dc2626', L: [-14, -62], R: [14, -84], bR: 1, extra: p('M12 -88l18 -9v20l-18 -7Z', '#f8fafc') + r(8, -88, 5, 6, '#dc2626') }) + P(552, 646, 1.32, { wear: 'sari', a: '#c2255c', b: '#0f766e', t: '#fde68a', skin: 2, hair: 'pallu', L: [-12, -48], R: [14, -92], bR: 1, extra: l('M14 -88V-112', '#475569', 2) + p('M-20 -108Q-14 -134 14 -136Q42 -134 48 -108Q14 -118 -20 -108Z', '#1d4ed8') + l('M14 -136V-114', '#93c5fd', 1.4) }) + P(606, 654, 1.02, { wear: 'frock', a: '#2563eb', b: '#fff', t: '#fff', kid: 1, hair: 'plait', skin: 3, L: [-14, -62], bL: 1 }), O);
    s += P(808, 676, 1.44, { wear: 'salwar', a: '#0f766e', b: '#e6fbf2', t: '#f2b544', hair: 'scarf', skin: 4, d: -1, L: [-4, -58], R: [13, -62], extra: p('M-6 -70h22v16h-22Z', '#1f2937') + p('M-4 -68h18v12h-18Z', '#bfe8f5') }) + P(868, 684, 1.42, { wear: 'kurta', a: '#f8fafc', b: '#cbd5e1', hair: 'topi', t: '#fff', beard: 1, old: 1, skin: 1, d: -1 });
    // what the weather does
    s += K('water', k.wash(0, 0, 960, 300, [[0, '#4d93a6', .82], [1, '#28607a', .92]]).replace('y="0"', 'y="560"') + '<g class="ga-sway">' + k.ripples(0, 566, 960, 90, 26, '#fff', 12) + '</g>', 'style="opacity:0;transform:translateY(120px)"');
    s += K('rain', l((function () { var d = ''; for (i = 0; i < 110; i++) { var x = R() * 1040, y = R() * 660; d += 'M' + (x | 0) + ' ' + (y | 0) + 'l-12 34'; } return d; })(), '#dbeafe', 2, 'opacity=".55"'), O);
    s += K('heat', k.wash(0, 0, 960, 720, [[0, '#ff8a3c', .42], [.6, '#ffb45c', .28], [1, '#ff8a3c', .14]]), O);
    return s;
  },
  update: function (s, h) {
    var m = s.sums || {}, T = Math.max(0, Math.min(1, (s.temp - 1.2) / 2.6)), ev = s.end ? '' : s.event, hurt = ev ? 1 - (s.held || 0) : 0, bad = s.end === 'bad';
    var wet = ev === 'flood' ? .35 + hurt * .65 : ev ? 0 : T * .25 + (bad ? .3 : 0), n = function (q, per) { return Math.min(99, Math.ceil((m[q] || 0) / per)); };
    h.show('hot', ev === 'heatwave' || ev === 'drought' ? 1 : Math.min(.9, T * 1.1)); h.show('storm', ev === 'storm' || ev === 'flood' ? 1 : 0); h.show('dark', ev === 'storm' || ev === 'flood'); h.show('fair', !ev);
    h.move('sun', 690, 100 + (ev === 'storm' || ev === 'flood' ? 300 : 0), ev === 'heatwave' ? 1.5 : 1 + T * .35);
    h.count('solar', n('solar', 15)); h.count('trees', n('reforest', 14)); h.show('capture', !!m.carbon); h.show('diesel', !((m.transport || 0) >= 20)); h.show('ebus', (m.transport || 0) >= 20);
    h.count('smoke', Math.max(1, 8 - Math.floor(((m.solar || 0) + (m.carbon || 0)) / 25)));
    var w = Math.min(1, (m.flood || 0) / 70); h.show('wall', w > 0); h.move('wall', 0, 16 - w * 16); h.show('tower', !!m.warning); h.show('shelter', !!m.cooling); h.show('roofs', (m.cooling || 0) >= 30);
    var dry = ev === 'drought' ? .4 + hurt * .6 : Math.max(0, T * .7 + (bad ? .3 : 0) - (m.crops || 0) / 160); h.show('dry', Math.min(1, dry)); h.show('rice', Math.max(0, 1 - dry * 1.15)); h.show('wilt', dry > .4);
    h.show('water', wet > .12); h.move('water', 0, 140 - wet * 78); h.show('rain', ev === 'storm' ? 1 : ev === 'flood' ? .8 : 0); h.show('heat', ev === 'heatwave' ? .5 + hurt * .5 : 0);
    h.show('calm', !ev && !bad); h.show('brave', !!ev || bad);
    return 'A delta village behind an embankment, with rice fields and a power station across the river. ' + ({ flood: 'The river is over its banks.', storm: 'A cyclone is passing over.', heatwave: 'The air shimmers with heat.', drought: 'The fields have cracked and the rice is wilting.' }[ev] || (T > .5 ? 'The sky is hot and the fields are thin.' : 'The fields are green.'));
  }
});
