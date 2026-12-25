/* Bidding Wars: a sale in a courtyard of the Jaipur bazaar. Four bidders stand
   round one lot. State: round, item (its name), bids {you, nandini, sameer,
   zara}, win (who took it), lost (they paid more than it was worth), value (the
   true value once shown), end ('up','down'). */
GameArt.scene('bidding', {
  start: { round: 1, item: '' },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, s = '', i, R = k.rng(5);
    var W = '#e8937c', WL = '#f2b09a', WD = '#c96f5b', CR = '#fff1e2';
    s += k.wash(0, 0, 960, 330, ['#6fb7e0', '#bfe0ea', '#fde6cf']) + K('dusk', k.wash(0, 0, 960, 330, ['#3e4a8f', '#b56b93', '#ffb37a']), 'style="opacity:0"');
    s += '<g class="ga-drift">' + k.cloud(300, 66, .8, '#fff', 'opacity=".85"') + k.cloud(690, 90, .7, '#fff', 'opacity=".8"') + '</g>' + K('kites', p('M520 70l16 -20l16 20l-16 24Z', '#dc2626') + l('M536 94q-10 60 30 130', '#334155', .9) + p('M420 118l11 -14l11 14l-11 17Z', '#0f766e') + l('M431 135q8 50 -14 90', '#334155', .8));
    // the palace of windows behind
    var h = ''; for (i = 0; i < 5; i++) { var hy = 292 - i * 38, hw = 330 - i * 58, n = 9 - i * 1.6 | 0, j; h += r(480 - hw / 2, hy - 38, hw, 39, i % 2 ? WL : '#eca08a') + r(480 - hw / 2, hy - 38, hw, 4, CR); for (j = 0; j < n; j++) { var wx = 480 - hw / 2 + 12 + j * (hw - 24) / Math.max(1, n - 1); h += p('M' + k.N(wx - 7) + ' ' + (hy - 6) + 'v-14q0 -9 7 -11q7 2 7 11v14Z', '#8a4a44') + l('M' + k.N(wx - 7) + ' ' + (hy - 12) + 'h14', CR, 1); if (!(j % 2)) k.pane(wx - 5, hy - 19, 10, 12); } }
    h += r(300, 330, 360, 140, WL) + r(300, 330, 360, 6, CR) + r(300, 440, 360, 30, WD) + [322, 402, 482, 562].map(function (x) { return p('M' + x + ' 440v-60q2 -16 14 -20q6 -12 14 -14q8 2 14 14q12 4 14 20v60Z', '#7b3d3d') + p('M' + (x + 5) + ' 440v-58q6 -14 23 -26q17 12 23 26v58Z', '#5a2a30') + l('M' + x + ' 440v-60q2 -16 14 -20q6 -12 14 -14q8 2 14 14q12 4 14 20v60', CR, 2.4); }).join('') + p('M452 102q28 -44 56 0Z', WD) + l('M480 80v-18', '#8a5a2b', 2);
    s += k.plane(6, h);
    // side arcades
    function arch(x, y, w, ht, d) { return p('M' + x + ' ' + y + 'v' + -ht + 'q2 -14 ' + w * .16 + ' -20q4 -16 ' + w * .18 + ' -20q6 -14 ' + w * .16 + ' -16q' + w * .1 + ' 2 ' + w * .16 + ' 16q14 2 ' + w * .18 + ' 20q' + w * .14 + ' 6 ' + w * .16 + ' 20v' + ht + 'Z', d); }
    var ar = '';
    ar += r(-20, 170, 330, 300, W) + r(-20, 170, 330, 12, CR) + r(-20, 190, 330, 5, WD) + r(650, 170, 330, 300, W) + r(650, 170, 330, 12, CR) + r(650, 190, 330, 5, WD);
    [[-10, 92], [106, 92], [222, 78], [662, 78], [764, 92], [880, 92]].forEach(function (a, q) { ar += arch(a[0] - 5, 470, a[1] + 10, 150, CR) + arch(a[0], 470, a[1], 148, '#6e3338') + r(a[0] + 4, 352, a[1] - 8, 118, ['#7c2d4a', '#1f5a63', '#8a4a1c', '#1f5a63', '#7c2d4a', '#40406e'][q], 0, 'opacity=".75"'); });
    [[-20, 330], [650, 330]].forEach(function (q) { for (i = 0; i < 16; i++) ar += p('M' + (q[0] + i * 20.6) + ' 170v-12q5 -10 10 0v12Z', CR); });
    s += k.plane(4, ar);
    // stalls in the arches: cloth, brass, shelves
    var st = '';
    [[14, '#d9466f'], [34, '#f2b544'], [54, '#22a06b']].forEach(function (q) { st += p('M' + q[0] + ' 356q8 6 16 0l3 78q-11 6 -22 0Z', q[1]) + l('M' + (q[0] + 5) + ' 362l-1 68M' + (q[0] + 11) + ' 362l1 68', k.tint(q[1], -.2), 1); });
    st += r(116, 400, 74, 5, '#d9a066') + r(116, 440, 74, 5, '#d9a066') + k.pot(132, 400, .9, '#d8a33a') + k.pot(154, 400, 1.1, '#c07a2c') + k.pot(176, 400, .8, '#e3bb5a') + k.pot(140, 440, 1.1, '#2f8f8f') + k.pot(168, 440, 1, '#d8a33a');
    st += r(776, 396, 74, 5, '#d9a066') + r(776, 438, 74, 5, '#d9a066') + [0, 1, 2, 3, 4, 5].map(function (q) { return r(780 + q * 11, 372 + (q % 3) * 3, 9, 24 - (q % 3) * 3, ['#b91c1c', '#0f766e', '#f2b544', '#1d4ed8', '#9d2a5b', '#475569'][q]); }).join('') + k.pot(792, 438, 1, '#b5532c') + k.pot(822, 438, 1.2, '#2563a8');
    [[892, '#1d6f8c'], [912, '#e9702a'], [932, '#8b5cf6']].forEach(function (q) { st += p('M' + q[0] + ' 356q8 6 16 0l3 78q-11 6 -22 0Z', q[1]); });
    s += st;
    // ground
    s += k.wash(0, 466, 960, 254, ['#e7c39c', '#d19f74']); for (i = 0; i < 9; i++) s += l('M' + (480 + (i - 4) * 90) + ' 466L' + (480 + (i - 4) * 210) + ' 720', '#b98358', 1.2, 'opacity=".55"'); s += l('M0 500H960M0 552H960M0 628H960', '#b98358', 1.2, 'opacity=".55"');
    // strings of lamps and a canopy
    s += p('M300 214Q480 262 660 214L660 236Q480 290 300 236Z', '#d9466f') + p('M300 236Q480 290 660 236l0 8q-15 12 -30 6q-15 14 -30 8q-15 14 -30 8q-15 12 -30 6q-15 14 -30 8q-15 14 -30 8q-15 6 -30 0q-15 6 -30 -8q-15 6 -30 -8q-15 6 -30 -8q-15 6 -30 -8q-15 4 -30 -6Z', '#f2b544');
    [[330, 262], [400, 282], [480, 290], [560, 282], [630, 262]].forEach(function (q) { s += l('M' + q[0] + ' ' + (q[1] - 14) + 'v12', '#5a3a2a', 1.4) + p('M' + (q[0] - 8) + ' ' + q[1] + 'h16l-3 20h-10Z', '#ffe3a3') + r(q[0] - 9, q[1] - 3, 18, 4, '#8a5a2b') + r(q[0] - 6, q[1] + 19, 12, 3, '#8a5a2b'); k.lamp(q[0], q[1] + 10, 46); });
    s += K('glow', k.glow(480, 350, 230, '#ffcf7d', .5), 'style="opacity:0"'); k.lamp(150, 420, 80); k.lamp(815, 420, 80);

    // the crowd at the back, more of it every round
    var cr = '', F = [['sari', '#0f766e', '#f2b544', 'pallu'], ['kurta', '#f8fafc', '#cbd5e1', 'turban', '#e11d48'], ['salwar', '#b5367a', '#fde68a', 'scarf', '#f8d7e8'], ['kurta', '#7ea6c9', '#f1f5f9', 'topi', '#fff'], ['sari', '#6d28d9', '#fbbf24', 'bun'], ['shirt', '#e9702a', '#334155', 'short'], ['kurta', '#d6b98c', '#fff', 'turban', '#f59e0b'], ['salwar', '#1d4ed8', '#e0e7ff', 'plait'], ['kurta', '#475569', '#f1f5f9', 'cap', '#fff'], ['sari', '#c2410c', '#0f766e', 'bun']];
    [[286, 486], [676, 488], [236, 494], [728, 496], [188, 486], [778, 488], [138, 498], [830, 498], [92, 488], [884, 490]].forEach(function (q, n) { var f = F[n]; cr += P(q[0], q[1], 1.02 + (n % 3) * .05, { wear: f[0], a: f[1], b: f[2], hair: f[3], t: f[4] || '#fde68a', skin: (n * 3) % 5, d: q[0] < 480 ? 1 : -1, old: n === 3 || n === 6, beard: n === 3 || n === 8, tache: n === 6, glad: n % 2 === 0 }); });
    s += K('crowd', cr);

    // the dais, the auctioneer and the lot
    s += e(480, 560, 236, 26, '#0b1530', 'opacity=".14"') + p('M266 516L694 516L716 552L244 552Z', '#9d2a5b') + p('M282 520L678 520L692 544L268 544Z', 'none', 'stroke="#f2b544" stroke-width="3"') + p('M244 552L716 552L716 572L244 572Z', '#6e1d40');
    s += P(374, 536, 1.5, { wear: 'coat', a: '#f7ecd6', b: '#f1f5f9', t: '#9d2a5b', hair: 'turban', skin: 2, tache: 1, old: 1, L: [-12, -48], R: [19, -72], bR: 1 }).replace(/turban/, '') + K('hammer', '<g transform="translate(404 428)">' + l('M0 0L12 -22', '#8a5a2b', 4) + r(3, -34, 26, 13, '#6b3f1f', 3) + '</g>');
    s += p('M338 536L338 486L416 486L416 536Z', '#8a5a34') + r(332, 480, 90, 9, '#b57c4a', 2) + r(346, 496, 62, 30, '#74481f', 2) + r(414, 474, 0, 0, '#000');
    s += p('M478 540L486 482L574 482L582 540Z', '#f7ead3') + p('M548 482L574 482L582 540L556 540Z', '#0b1530', 'opacity=".1"') + r(478, 474, 104, 10, '#fff7e8', 2) + l('M490 500q40 14 80 0', '#d9a066', 2);
    // the lots
    var O = {
      clock: r(504, 412, 52, 62, '#8a3f22', 4) + p('M500 414Q530 384 560 414Z', '#6e2f18') + c(530, 432, 16, '#fff7e0') + l('M530 432v-10M530 432l7 4', '#1f2937', 2) + r(518, 454, 24, 14, '#5a2612', 2) + c(530, 461, 4, '#f2c14e'),
      book: '<g transform="rotate(-5 530 450)">' + r(490, 454, 80, 20, '#7c2d12', 3) + r(496, 457, 74, 13, '#fbf1dc') + r(488, 448, 82, 8, '#9a3412', 3) + '</g>' + p('M506 446l8 -46l54 9l-8 44Z', '#0f5c56') + p('M514 442l7 -36l40 7l-7 34Z', 'none', 'stroke="#f2c14e" stroke-width="2"'),
      disc: r(492, 414, 60, 60, '#1f2937', 2) + r(492, 414, 60, 20, '#e9702a', 2) + c(552, 442, 28, '#111827') + c(552, 442, 20, 'none', 'stroke="#374151" stroke-width="1.5"') + c(552, 442, 9, '#dc2626') + c(552, 442, 2, '#fff'),
      vase: p('M516 474q-26 -26 -12 -52q8 -12 14 -14l-4 -14h32l-4 14q6 2 14 14q14 26 -12 52Z', '#1e63b0') + p('M502 440q28 14 56 0l1 12q-29 14 -58 0Z', '#f8fafc') + l('M508 447q6 -7 12 0t12 0t12 0t10 0', '#1e63b0', 2) + r(511, 391, 38, 6, '#f2c14e', 3),
      compass: c(530, 444, 30, '#c9d3dc') + c(530, 444, 23, '#fbf8ee') + p('M530 424l5 20h-10Z', '#dc2626') + p('M530 464l5 -20h-10Z', '#334155') + r(525, 404, 10, 10, '#aab6c1', 3) + c(530, 402, 6, 'none', 'stroke="#aab6c1" stroke-width="3"'),
      painting: r(488, 396, 84, 78, '#b0762f', 2) + r(495, 403, 70, 64, '#f6e6c8') + p('M495 450Q515 420 535 444T565 432V467H495Z', '#0f766e') + c(548, 419, 9, '#e9702a') + p('M500 410l22 6l-14 18Z', '#d9466f') + l('M520 460q14 -26 34 -20', '#1d4ed8', 4),
      statue: r(510, 462, 40, 12, '#374151', 2) + p('M522 462q-6 -26 4 -34q-10 -10 -2 -20q8 -6 13 2q4 10 -4 17q14 6 7 35Z', '#a8743a') + l('M526 432q-16 -4 -18 -20M536 432q14 2 20 -10', '#a8743a', 5),
      jewel: r(492, 440, 76, 34, '#7c1d3f', 5) + p('M492 440l8 -28h60l8 28Z', '#9d2a5b') + p('M500 438l6 -20h48l6 20Z', '#fbe9ef') + p('M530 418l11 9l-11 14l-11 -14Z', '#10b981') + p('M519 427h22l-11 14Z', '#059669') + c(530, 428, 16, 'none', 'stroke="#f2c14e" stroke-width="2.4" stroke-dasharray="3 3"'),
      desk: r(484, 430, 92, 10, '#7a4526', 2) + r(488, 440, 84, 16, '#945934') + c(530, 448, 2.4, '#f2c14e') + r(490, 456, 7, 18, '#7a4526') + r(563, 456, 7, 18, '#7a4526') + r(498, 412, 64, 18, '#945934', 2) + r(503, 416, 16, 11, '#7a4526') + r(522, 416, 16, 11, '#7a4526') + r(541, 416, 16, 11, '#7a4526')
    };
    for (var q in O) s += K('lot-' + q, O[q], 'style="opacity:0"');
    s += K('sheen', k.glow(530, 440, 80, '#fff1c4', .7), 'style="opacity:0"');
    // the value, turned up on a board when the lot is settled
    s += K('board', r(632, 340, 7, 200, '#6b3f1f') + r(592, 318, 88, 52, '#fffaf0', 5, 'stroke="#8a5a34" stroke-width="4"') + '<text x="636" y="336" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" font-weight="600" fill="#6b4a2f">True value</text><text data-k="value" x="636" y="361" text-anchor="middle" font-family="Inter,sans-serif" font-size="24" font-weight="700" fill="#0f172a"></text>', 'style="opacity:0"');

    // the four bidders, each with a numbered paddle
    var B = [['nandini', 150, 676, 1.95, 1, { wear: 'sari', a: '#0e7490', b: '#f2b544', t: '#fde68a', skin: 3, old: 1, specs: 1, hair: 'bun' }, '#0f766e'],
      ['you', 312, 700, 2.1, 1, { wear: 'salwar', a: '#6d28d9', b: '#ede9fe', t: '#f5c542', skin: 1, hair: 'plait' }, '#6d28d9'],
      ['sameer', 664, 700, 2.1, -1, { wear: 'coat', a: '#b91c1c', b: '#1f2937', t: '#fff', skin: 2, hair: 'short', beard: 1 }, '#b91c1c'],
      ['zara', 818, 678, 1.95, -1, { wear: 'salwar', a: '#1d4ed8', b: '#e0e7ff', t: '#f8fafc', hair: 'scarf', skin: 4 }, '#1d4ed8']];
    B.forEach(function (b) {
      var o = b[5], base = { d: b[4], L: [-7, -58], bL: 1, extra: p('M-13 -64h15v17h-15Z', '#8a5a2b') + p('M-11 -62h11v13h-11Z', '#fffaf0') };
      var up = k.with(o, k.with(base, { R: [18, -84], bR: 1 })), hx = b[1] + 18 * b[3] * b[4], hy = b[2] - 84 * b[3];
      s += K('b-' + b[0], P(b[1], b[2], b[3], up)) + K('g-' + b[0], P(b[1], b[2], b[3], k.with(up, { glad: 1 })), 'style="opacity:0"') + K('s-' + b[0], P(b[1], b[2], b[3], k.with(o, { d: b[4], glum: 1, nod: 6, L: [-9, -56], R: [15, -58], bR: 1, extra: p('M-11 -60q-7 14 4 16q12 2 9 -14Z', '#9a6a3c') + p('M-3 -62l9 6l-3 6Z', '#7a4f28') })), 'style="opacity:0"');
      s += '<g transform="translate(' + k.N(hx) + ' ' + k.N(hy) + ')">' + K('pad-' + b[0], r(-3, -46, 6, 50, '#8a5a34', 2) + r(-32, -92, 64, 48, b[6], 8) + r(-28, -88, 56, 40, '#ffffff', 5) + '<text data-k="n-' + b[0] + '" x="0" y="-60" text-anchor="middle" font-family="Inter,sans-serif" font-size="24" font-weight="700" fill="#0f172a"></text>') + '</g>';
    });
    s += K('coins', [0, 1, 2, 3, 4, 5, 6].map(function (n) { return '<g transform="translate(' + (442 + n * 17) + ' ' + (650 - (n % 3) * 9) + ')">' + e(0, 0, 13, 6, '#c98a1b') + e(0, -3, 13, 6, '#f5c542') + '</g>'; }).join(''), 'style="opacity:0"');
    return s;
  },
  update: function (s, h) {
    var K = { Clock: 'clock', Novel: 'book', Record: 'disc', Vase: 'vase', Compass: 'compass', Painting: 'painting', Chess: 'statue', Sculpture: 'statue', Scroll: 'painting', Poster: 'painting', Brooch: 'jewel', Desk: 'desk' }, lot = 'vase', q, t = Math.min(8, s.round || 1);
    for (q in K) if ((s.item || '').indexOf(q) >= 0) lot = K[q];
    for (q in K) h.show('lot-' + K[q], K[q] === lot && !s.end);
    h.count('crowd', Math.min(10, 3 + t)); h.show('dusk', Math.max(0, (t - 3) / 5)); h.show('glow', Math.max(0, (t - 3) / 6)); h.show('kites', t < 6);
    var win = s.end ? (s.end === 'up' ? 'you' : '') : s.win, top = 1;
    ['nandini', 'you', 'sameer', 'zara'].forEach(function (b) { if (s.bids && s.bids[b] > top) top = s.bids[b]; });
    ['nandini', 'you', 'sameer', 'zara'].forEach(function (b) {
      var n = s.bids && s.bids[b], sad = (s.win === b && s.lost && !s.end) || (s.end === 'down' && b === 'you'), glad = win === b && !sad;
      h.show('b-' + b, !sad && !glad); h.show('g-' + b, glad); h.show('s-' + b, sad); h.show('pad-' + b, !sad);
      h.text('n-' + b, n || '?'); h.move('pad-' + b, 0, n ? 22 - n / top * 44 : 26);
    });
    h.show('board', !!s.value && !s.end); h.text('value', s.value || ''); h.show('sheen', !!s.win && !s.lost && !s.end); h.show('coins', s.end === 'up'); h.move('hammer', 0, s.win ? 26 : 0);
    return 'A sale in a courtyard of the Jaipur bazaar. ' + (s.end ? 'The sale is over.' : (s.item || 'A lot') + ' stands on the table and four bidders hold up their paddles.' + (s.win && s.value ? ' Its true value is on the board.' : ''));
  }
});
