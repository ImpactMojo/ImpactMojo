/* The Public Good Game: a village well in Bihar on a summer morning, with the
   ground cut open so that the water in the shaft can be seen. The five players
   stand round it. Someone who gives much of their 100 tokens carries bricks and
   lime, someone who gives some brings one pot, and someone who gives little
   sits or stands by. State: me and a (four others, in the game's order) are the
   tokens each gave, -1 before the first round; well is the group's average. */
GameArt.scene('well', {
  start: { me: -1, a: [-1, -1, -1, -1], well: 55 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, O = 'style="opacity:0"', s = '', i, R = k.rng(5);
    s += k.wash(0, 0, 960, 420, ['#3fa7c9', '#93d3dc', '#e8f5df']) + k.glow(170, 96, 210, '#fffbe0', .95) + c(170, 96, 32, '#fffdf0') + '<g class="ga-drift">' + k.cloud(420, 82, 1.1, '#fff', 'opacity=".85"') + k.cloud(780, 130, .9, '#fff', 'opacity=".75"') + '</g>' + k.birds(560, 170, .9, '#336a7c');
    s += k.plane(5, p('M-20 330Q160 306 330 322T700 312T980 326V400H-20Z', '#6fae7d') + [40, 130, 205, 300, 610, 700, 820, 915].map(function (x, n) { return e(x, 322 - n % 3 * 5, 48, 27, n % 2 ? '#4d9468' : '#5fa574'); }).join('') + k.palm(268, 356, 210, { lean: -14, leaf: '#3f8d5c', trunk: '#7d6a4c' }) + k.palm(650, 350, 230, { lean: 16, leaf: '#4a9a66', trunk: '#7d6a4c' }));
    s += p('M-20 352H980V470H-20Z', '#8cc751'); for (i = 0; i < 6; i++) s += l('M-20 ' + (364 + i * 13) + 'Q480 ' + (352 + i * 13) + ' 980 ' + (364 + i * 13), i % 2 ? '#a8da66' : '#6fae40', 4);
    s += K('dry', p('M-20 352H980V470H-20Z', '#d8b566') + [0, 1, 2, 3].map(function (n) { return l('M-20 ' + (370 + n * 18) + 'Q480 ' + (358 + n * 18) + ' 980 ' + (370 + n * 18), '#bb9348', 3, 'stroke-dasharray="26 14"'); }).join(''), O);
    s += k.house(96, 420, 176, 98, { wall: '#5fbfb2', roof: '#b9573a', kind: 'tile', doors: [[4, 34, 64, '#7a4524']], wins: [[-52, -66, 28, 28], [50, -66, 28, 28]] }) + k.house(846, 424, 190, 104, { wall: '#f6d9b0', roof: '#a9492f', kind: 'tile', doors: [[-20, 36, 68, '#1f6f78']], wins: [[42, -72, 30, 30]] }) + k.house(700, 398, 104, 72, { wall: '#e9b39a', roof: '#c69a4e', kind: 'thatch', doors: [[0, 28, 48, '#5f3b20']] });
    s += p('M216 424Q222 350 262 336Q302 350 308 424Z', '#e2b84f') + l('M232 416Q238 366 262 338M262 338V420M292 416Q286 366 262 338', '#bd9234', 3);
    // the ground, and the pond with its lotus
    s += p('M-20 432Q480 410 980 432V560H-20Z', '#e0b27a') + p('M-20 474Q480 456 980 474V560H-20Z', '#eac592');
    s += e(262, 462, 92, 17, '#c9965d') + K('pond', e(262, 460, 86, 14, '#3f9fb5') + e(246, 457, 50, 6, '#8fd6de', 'opacity=".7"'));
    s += K('lotus', [[200, 460], [228, 466], [256, 456], [282, 466], [308, 459], [270, 468]].map(function (q) { return '<g class="ga-f">' + e(q[0] - 9, q[1] + 1, 11, 3.6, '#3f8d5c') + p('M' + (q[0] - 9) + ' ' + (q[1] - 2) + 'q-2 -10 5 -8q4 -9 8 0q7 -2 5 8q-9 6 -18 0Z', '#ec6fa0') + p('M' + (q[0] - 4) + ' ' + (q[1] - 1) + 'q4 -14 8 0Z', '#ffd0e0') + '</g>'; }).join(''));
    s += K('wilt', [[214, 470], [262, 474], [300, 468]].map(function (q) { return l('M' + q[0] + ' ' + q[1] + 'q2 -14 11 -12', '#8a7a3e', 2.4) + e(q[0] + 12, q[1] - 9, 5, 7, '#a7815c'); }).join(''), O);
    // the shaft in the open ground, water first
    s += r(366, 540, 228, 200, '#5d2f21') + [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) { return [0, 1, 2, 3, 4, 5, 6].map(function (m) { return r(368 + m * 34 - (n % 2) * 17, 544 + n * 24, 31, 21, (n + m) % 3 ? '#77402c' : '#6a3726', 2); }).join(''); }).join('');
    s += l('M480 372V640', '#e7d3a6', 3.6) + K('bucket', p('M-19 -32H19L14 0H-14Z', '#9fb3c4') + l('M-19 -30Q0 -56 19 -30', '#5b6b7a', 3) + e(0, -32, 19, 5, '#d8e4ec')) + K('water', r(366, 0, 228, 260, '#1f86a8') + r(366, 0, 228, 9, '#7fd3e2') + l('M384 24h60M470 34h84M410 52h44', '#4cb3cb', 4, 'class="ga-sway"') + r(366, 90, 228, 170, '#0f5f80', 0, 'opacity=".45"'));
    s += p('M-20 548H366V740H-20Z', '#a8643c') + p('M594 548H980V740H594Z', '#a8643c') + p('M-20 548H366V566Q160 578 -20 566Z', '#c78350') + p('M594 548H980V566Q780 578 594 566Z', '#c78350') + p('M-20 640Q180 622 366 640V740H-20Z', '#86492b') + p('M594 640Q780 622 980 640V740H594Z', '#86492b');
    for (i = 0; i < 26; i++) { var x = R() * 960; if (x < 350 || x > 610) s += e(x.toFixed(0), (584 + R() * 116).toFixed(0), (5 + R() * 9).toFixed(1), (3 + R() * 5).toFixed(1), i % 2 ? '#c78350' : '#6f3a22'); }
    s += r(354, 548, 13, 192, '#c65b3c') + r(593, 548, 13, 192, '#c65b3c');
    // the wall, the frame and the pulley
    s += e(480, 550, 168, 14, '#8a5a36', 'opacity=".35"') + p('M340 474V540A140 22 0 0 0 620 540V474Z', '#cf6442') + [0, 1, 2].map(function (n) { return p('M340 ' + (492 + n * 18) + 'A140 22 0 0 0 620 ' + (492 + n * 18), 'none', 'stroke="#a94a2d" stroke-width="2.4"'); }).join('') + [364, 402, 444, 486, 528, 566, 598].map(function (x, n) { return l('M' + x + ' ' + (486 + 16 - Math.abs(x - 480) * .11) + 'v14M' + (x - 14) + ' ' + (506 + 16 - Math.abs(x - 480) * .11) + 'v14', '#a94a2d', 2.4); }).join('');
    s += K('lime', p('M340 484A140 22 0 0 0 620 484V522A140 22 0 0 1 340 522Z', '#fdf6e6') + [366, 404, 442, 480, 518, 556, 594].map(function (x, n) { var y = 512 + 13 - Math.abs(x - 480) * .13; return p('M' + (x - 10) + ' ' + y + 'q-2 -11 5 -9q5 -11 10 0q7 -2 5 9q-10 6 -20 0Z', n % 2 ? '#ec6fa0' : '#1f8f9c'); }).join(''), O);
    s += K('crack', l('M392 488l10 14l-8 12l12 16M560 486l-10 18l9 10l-8 20M470 498l8 14l-6 14', '#5d2f21', 4) + p('M596 474l24 -2v30l-16 -8Z', '#5d2f21') + p('M612 552h20v-11h-20ZM634 556h16v-9h-16Z', '#cf6442'), O);
    s += e(480, 474, 140, 24, '#f1d3ab') + e(480, 474, 114, 17, '#42201a') + l('M480 380V486', '#e7d3a6', 3.6) + r(348, 336, 13, 142, '#7a4e2c') + r(599, 336, 13, 142, '#7a4e2c') + r(336, 326, 288, 14, '#946238', 4) + c(480, 358, 19, '#5b6b7a') + c(480, 358, 7, '#d8e4ec') + l('M480 340v8', '#5b6b7a', 6);
    // a kingfisher on the beam and a peacock by the pond, in good times
    s += K('birds', '<g class="ga-bob">' + p('M552 322q-6 -20 12 -26q14 -4 18 6l20 4l-19 4q-4 14 -31 12Z', '#1f86c8') + p('M560 320q6 -14 20 -12q-4 12 -20 12Z', '#f0883a') + p('M552 320l-16 8l4 -12Z', '#0f5f9c') + c(576, 303, 2, '#0f172a') + '</g>' + p('M196 402Q120 392 74 440Q130 446 190 428Z', '#0f766e') + [[92, 432], [114, 422], [118, 436], [140, 414], [146, 430], [164, 420]].map(function (q) { return e(q[0], q[1], 7, 5, '#22b8a0') + c(q[0], q[1], 2.6, '#1e3a8a'); }).join('') + e(196, 416, 21, 14, '#1d4ed8') + p('M200 412Q214 402 210 380Q212 370 220 372Q226 376 222 392Q222 412 208 422Z', '#1d4ed8') + p('M222 376l12 4l-11 3Z', '#e0a93a') + c(218, 377, 1.8, '#fff') + l('M214 372l-3 -10M217 371v-11M220 372l4 -9', '#1e3a8a', 1.6) + l('M192 428v16M202 428v16', '#8a7a3e', 2.6), O);
    // the five players: giving much, some, or little
    var bricks = function (x, y) { return r(x - 15, y - 12, 14, 7, '#cf6442') + r(x, y - 12, 14, 7, '#b9502f') + r(x - 8, y - 20, 14, 7, '#dc7550') + r(x - 17, y - 5, 33, 5, '#8a5a36', 2); }, brass = function (x, y) { return k.pot(x, y, .5, '#e0a93a'); };
    var cast = [
      ['me', 128, 548, 1.86, { wear: 'kurta', a: '#f59e0b', b: '#f8fafc', skin: 2, hair: 'short' }, 1, 'You', 1],
      ['0', 292, 556, 1.86, { wear: 'sari', a: '#7c3aed', b: '#fde68a', t: '#fde68a', skin: 3, hair: 'bun', bindi: 1 }, 1, 'Meera', 1],
      ['1', 838, 546, 1.8, { wear: 'shirt', a: '#dc2626', b: '#334155', skin: 1, hair: 'short', specs: 1 }, -1, 'Arjun', 0],
      ['2', 664, 556, 1.86, { wear: 'salwar', a: '#2563eb', b: '#f8fafc', t: '#93c5fd', skin: 1, hair: 'scarf' }, -1, 'Fatima', 1],
      ['3', 752, 552, 1.86, { wear: 'dhoti', a: '#059669', b: '#f8fafc', skin: 4, hair: 'thin', old: 1, beard: 1, specs: 1 }, -1, 'Ravi', 1]
    ];
    s += p('M792 528h96v10h-96Z', '#8a5a36') + l('M798 538v14M882 538v14', '#6b4326', 7) + l('M796 524h88', '#f3dcbc', 6);
    cast.forEach(function (q) {
      var o = function (z) { return P(q[1], q[2], q[3], Object.assign({ d: q[5] }, q[4], z)); };
      s += K('p' + q[0] + '-2', o({ glad: 1, L: [-9, -100], R: [10, -100], extra: bricks(0, -101) }), O) + K('p' + q[0] + '-1', o({ L: [-6, -44], R: [16, -46], extra: brass(16, -36) }), O) + K('p' + q[0] + '-0', q[0] === '1' ? P(838, 550, 1.8, Object.assign({ d: -1, sit: 'chair', L: [12, -46], R: [16, -46], extra: r(14, -55, 6, 11, '#1f2937', 1.5) }, q[4])) : o({ L: [6, -48], R: [-6, -45] }));
      s += '<g transform="translate(' + q[1] + ' 580)">' + r(-37, -14, 74, 26, '#1b2c44', 6, 'opacity=".92"') + '<text y="6" text-anchor="middle" font-family="Inter,sans-serif" font-size="17" font-weight="700" fill="#fff">' + q[6] + '</text></g>';
    });
    k.lamp(100, 380, 70); k.lamp(826, 390, 80); k.lamp(348, 420, 150); k.lamp(612, 420, 150);
    return s;
  },
  update: function (s, h) {
    var w = s.well, n = 0, L = 0;
    [['me', s.me]].concat(s.a.map(function (v, i) { return [String(i), v]; })).forEach(function (q) { var v = q[1], z = v < 0 ? (q[0] === '1' ? 0 : 1) : v >= 60 ? 2 : v >= 30 ? 1 : 0; [0, 1, 2].forEach(function (t) { h.show('p' + q[0] + '-' + t, t === z); }); if (z === 2) n++; if (!z) L++; });
    h.move('water', 0, 690 - w * 1.5); h.move('bucket', 480, 700 - w * 1.5); h.count('lotus', Math.round(w / 15)); h.show('wilt', w < 50); h.show('pond', w > 22); h.show('dry', w < 36); h.show('crack', w < 50); h.show('lime', w > 64); h.show('birds', w > 82);
    return 'A village well in Bihar with the ground cut open to show the water in its shaft. ' + (w > 64 ? 'The water is high, the wall is limed and painted and lotus flowers fill the pond.' : w >= 50 ? 'The water is about half way up and the wall is sound.' : w >= 36 ? 'The water is low and the wall has cracked.' : 'There is little water left, the wall is breaking and the fields have dried.') + (s.me < 0 ? ' Five people stand round it.' : ' Of the five people round it, ' + n + ' carry bricks for its repair and ' + L + ' give little or nothing.');
  }
});
