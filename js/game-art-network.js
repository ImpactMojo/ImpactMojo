/* The Network Effects Game: a village on a hillside in Maharashtra after dark.
   Ten homes stand for the ten possible members. State: on (indexes of members
   who have joined: 0 is the player, 1 to 3 the named agents, 4 to 9 the other
   users), mass (true once critical mass is reached). */
GameArt.scene('network', {
  start: { on: [1], mass: false },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, s = '', O = 'style="opacity:0"', i, j;
    s += k.wash(0, 0, 960, 460, ['#14204f', '#28407f', '#4a68a6', '#7d8fc0']) + '<g opacity=".9">' + k.stars(70, 960, 260, 11) + '</g>' + k.glow(770, 96, 150, '#dfe8ff', .4) + k.moon(770, 96, 30) + '<g class="ga-drift">' + k.cloud(300, 130, 1.1, '#5a73ad', 'opacity=".6"') + k.cloud(600, 80, .8, '#5a73ad', 'opacity=".45"') + '</g>';
    s += k.plane(6, p('M-30 330L60 262L96 262L128 226H214L250 268L330 292L420 246L470 246L510 214H600L650 262L740 280L820 236H900L990 286V500H-30Z', '#33497f') + p('M-30 372Q160 290 340 330T700 310T990 330V500H-30Z', '#2a4a6c'));
    // the tower on the ridge
    s += l('M470 318L486 196L502 318M474 288h24M477 262h18M480 236h12M474 288l21 -26M498 288l-21 -26M477 262l15 -26', '#8fa3cf', 3) + r(478, 190, 16, 9, '#c7d2ee') + c(486, 184, 4, '#ff7b7b') + K('waves', l('M470 176a22 22 0 0 1 32 0M460 166a36 36 0 0 1 52 0M450 156a50 50 0 0 1 72 0', '#8fe3ff', 3.4), O);
    // terraces and the lane that climbs through them
    s += p('M-20 372Q240 330 480 350T980 344V730H-20Z', '#24584f') + p('M-20 484Q240 446 500 470T980 456V730H-20Z', '#2b6a56') + p('M-20 636Q240 604 500 624T980 612V730H-20Z', '#357a5a') + p('M330 730Q420 668 380 620Q340 578 480 548Q604 520 560 470Q530 436 494 420L500 356L512 356L510 414Q560 432 598 466Q650 528 520 566Q410 592 440 632Q470 680 430 730Z', '#a08a72') + l('M-10 486Q240 448 500 472T970 458M-10 638Q240 606 500 626T970 614', '#1d4a42', 5, 'opacity=".5"');
    for (i = 0; i < 7; i++) s += k.tree([70, 292, 432, 600, 690, 884, 936][i], [388, 380, 372, 372, 390, 380, 470][i], [.6, .5, .42, .44, .5, .62, .8][i], { leaf: i % 2 ? '#2f7a5e' : '#2a6c57', trunk: '#4f4136' });
    // lamps strung over the lane once the network carries itself
    var lamps = K('lamps', l('M60 530Q196 574 332 530T604 530T876 530', '#d8c7a0', 2, 'opacity=".7"') + [80, 124, 168, 212, 256, 300, 344, 392, 440, 488, 536, 584, 632, 680, 728, 776, 824, 872].map(function (x, n) { var y = 532 + Math.abs(Math.sin((x - 60) / 272 * 3.1416)) * 21; return c(x, y, 5.5, ['#ffd166', '#ff9e7a', '#8ff0b4', '#ffe9a8'][n % 4]) + c(x, y, 12, '#ffe9a8', 'opacity=".22"'); }).join(''), O);
    // homes, back row first; [x, ground, scale, wall, roof, kind]
    var H = [[488, 662, 1.08, '#e8b58e', '#a8492f', 'tile'], [208, 650, 1.04, '#8fc7d8', '#b45a3a', 'tile'], [146, 494, .84, '#e9d3a2', '#94502f', 'tile'], [782, 648, 1.06, '#f0a8a0', '#a8492f', 'tile'], [214, 384, .62, '#d6c39a', '#8a4a30', 'tile'], [372, 486, .8, '#a9cfa6', '#a05034', 'tile'], [648, 484, .82, '#d9b6d6', '#8f4a35', 'tile'], [380, 372, .56, '#c9d5ea', '#7d4630', 'tile'], [764, 380, .62, '#e6c08f', '#8a4a30', 'tile'], [856, 494, .82, '#cfe0b8', '#9a4f33', 'tile']], order = [4, 7, 8, 2, 5, 6, 9, 1, 3, 0], tops = [];
    var W = [
      { wear: 'kurta', a: '#7c3aed', b: '#f8fafc', skin: 2, hair: 'short', glad: 1 }, { wear: 'shirt', a: '#06b6d4', b: '#1e3a8a', skin: 1, hair: 'long', glad: 1 }, { wear: 'kurta', a: '#f2b134', b: '#f8fafc', skin: 3, hair: 'thin', old: 1, specs: 1, tache: 1 }, { wear: 'salwar', a: '#10b981', b: '#fde68a', t: '#fff', skin: 0, hair: 'bun', glad: 1 },
      { wear: 'sari', a: '#dc2626', b: '#fde68a', t: '#fde68a', skin: 2, hair: 'pallu' }, { wear: 'dhoti', a: '#f8fafc', b: '#f8fafc', skin: 4, hair: 'turban', t: '#e2564a', tache: 1 }, { wear: 'salwar', a: '#db2777', b: '#f8fafc', t: '#fff', skin: 1, hair: 'scarf', glad: 1 }, { wear: 'shirt', a: '#fb923c', b: '#334155', skin: 3, hair: 'mop' }, { wear: 'sari', a: '#0e7490', b: '#f2b134', t: '#f2b134', skin: 3, hair: 'bun', old: 1, glad: 1 }, { wear: 'lungi', a: '#fef3c7', b: '#2563eb', skin: 2, hair: 'cap', beard: 1 }
    ];
    order.forEach(function (n) {
      var q = H[n], x = q[0], y = q[1], z = q[2], wall = k.tint(q[3], -.36), w = 116, h = 78;
      if (n === 1) s += lamps;
      s += k.house(x - (w / 2 + 12) * z, y, w, h, { wall: wall, roof: k.tint(q[4], -.25), kind: q[5], s: z, glass: '#1b2a52', doors: [[48, 24, 48, '#23364f']], wins: [[12, 58, 24, 24], [84, 58, 22, 24]] });
      tops[n] = [x - 8 * z, y - 128 * z];
      s += '<g transform="translate(' + (x - (w / 2 + 12) * z) + ' ' + y + ') scale(' + z + ')">' + l('M62 -110V-126M52 -126h20M56 -132h12', '#93a4c8', 3) + '</g>';
      s += K('on' + n, '<g transform="translate(' + (x - (w / 2 + 12) * z) + ' ' + y + ') scale(' + z + ')">' + p('M0 -78H116V0H0Z', q[3], 'opacity=".55"') + e(60, 4, 96, 16, '#ffd98a', 'opacity=".35"') + r(12, -58, 24, 24, '#ffdf8e') + r(84, -58, 22, 24, '#ffdf8e') + r(48, -48, 24, 48, '#ffc861') + l('M24 -58v24M12 -46h24M95 -58v24M84 -46h22', '#a8693a', 2) + c(62, -128, 6, '#8fe3ff') + '</g>' + k.glow(x, y - 40 * z, 96 * z, '#ffd27a', .5) + '<g transform="translate(' + (x + 40 * z) + ' ' + (y + 12 * z) + ')">' + P(0, 0, 1.16 * z, Object.assign({ L: [-11, -46], R: [9, -58], extra: r(4, -68, 9, 14, '#0b1530', 1.5) + r(5.2, -66.4, 6.6, 10.6, '#9ff0ff', 1) + c(8, -60, 11, '#9ff0ff', 'opacity=".25"') }, W[n])) + '</g>', O);
    });
    // a line of light between every pair of members
    var ed = ''; for (i = 0; i < 10; i++) for (j = i + 1; j < 10; j++) { var a = tops[i], b = tops[j], d = Math.abs(a[0] - b[0]); ed += K('e' + i + '-' + j, l('M' + a[0].toFixed(0) + ' ' + a[1].toFixed(0) + 'Q' + ((a[0] + b[0]) / 2).toFixed(0) + ' ' + (Math.min(a[1], b[1]) - 14 - d * .16).toFixed(0) + ' ' + b[0].toFixed(0) + ' ' + b[1].toFixed(0), '#9ff0ff', 2.2, 'opacity=".62"'), O); }
    s += ed;
    ['You', 'Tanvi', 'Harish', 'Divya'].forEach(function (t, n) { var q = H[n], w = 20 + t.length * 9; s += '<g transform="translate(' + (q[0] - 26 * q[2]) + ' ' + (q[1] + 32 * q[2]) + ')">' + r(-w / 2, -14, w, 24, '#0b1530', 6, 'opacity=".72"') + '<text y="4" font-family="Inter,sans-serif" font-size="16" font-weight="700" text-anchor="middle" fill="#fff">' + t + '</text></g>'; });
    s += k.grass(30, 720, 1.6) + k.grass(640, 716, 1.3) + k.grass(916, 722, 1.7);
    return s;
  },
  update: function (s, h) {
    var i, j, has = function (n) { return s.on.indexOf(n) > -1; }, n = s.on.length; for (i = 0; i < 10; i++) { h.show('on' + i, has(i)); for (j = i + 1; j < 10; j++) h.show('e' + i + '-' + j, has(i) && has(j)); }
    h.show('lamps', s.mass); h.show('waves', n > 0);
    return 'A hillside village in Maharashtra at night, with ten homes. ' + (n ? n + (n === 1 ? ' home is lit and has a phone, with nobody to call.' : ' homes are lit, and ' + n * (n - 1) / 2 + (n === 2 ? ' line of light joins them.' : ' lines of light join them.')) : 'No home has joined the network yet.') + (s.mass ? ' Lamps hang over the lane.' : '');
  }
});
