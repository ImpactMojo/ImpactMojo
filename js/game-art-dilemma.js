/* The Prisoners' Dilemma: two travellers at a crossroads in a dry hill forest in
   spring, under a flame-of-the-forest tree. A traveller who cooperates holds out
   what they carry; one who defects turns away with it. The tree flowers as the
   two cooperate and drops its blossom as they do not. State: opp (0 to 3, -1 for
   nobody yet), me and them ('c', 'd' or ''), both (rounds in which both
   cooperated), cheat (number of defections), n (rounds played). */
GameArt.scene('dilemma', {
  start: { opp: -1, me: '', them: '', both: 3, cheat: 0, n: 3 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, O = 'style="opacity:0"', s = '', i, R = k.rng(11), F = '', B = '', L = '';
    s += k.wash(0, 0, 960, 480, ['#f7c9a0', '#fbe3bd', '#fdf3dc']) + k.glow(250, 210, 330, '#fff6d8', 1) + c(250, 210, 40, '#fffbe9');
    s += k.plane(4, p('M-20 340Q120 262 260 318T560 286T980 330V470H-20Z', '#d9b7b4') + p('M-20 392Q200 330 420 380T980 366V480H-20Z', '#b99a9c'));
    // the far wood: thin grey stems in two depths
    s += k.plane(8, (function () { var o = ''; for (i = 0; i < 26; i++) { var x = i * 40 - 20 + R() * 22, w = 7 + R() * 5; o += r(x.toFixed(0), 170 + R() * 60, w.toFixed(1), 330, '#c39e90'); o += e(x.toFixed(0), (190 + R() * 50).toFixed(0), 40, 24, i % 4 ? '#c9b483' : '#dd9a72', 'opacity=".75"'); } return o; })());
    s += p('M-20 478Q240 446 480 470T980 456V740H-20Z', '#c99a63');
    s += k.plane(14, (function () { var o = ''; [[-6, 26], [84, 18], [196, 14], [300, 11], [664, 12], [768, 15], [866, 20], [950, 28]].forEach(function (q, n) { var x = q[0], w = q[1]; o += p('M' + (x - w * .7) + ' ' + (500 + w * 2) + 'Q' + (x - w * .3) + ' 280 ' + (x - w * .4) + ' -20H' + (x + w * .5) + 'Q' + (x + w * .4) + ' 280 ' + (x + w) + ' ' + (500 + w * 2) + 'Z', '#7d6358') + l('M' + (x + w * .2) + ' 20Q' + (x + w * .1) + ' 280 ' + (x + w * .4) + ' ' + (480 + w * 2), '#a18476', w * .2, 'opacity=".6"') + e(x, 30 + n % 3 * 16, 92, 52, n % 2 ? '#8f9a4e' : '#a4a856') + e(x + 44, 66 + n % 3 * 12, 66, 36, n % 2 ? '#a7ac5c' : '#8f9a4e'); }); return o; })());
    s += p('M250 210L40 560H300Z', '#fff6d8', 'opacity=".2"') + p('M280 200L420 620H640Z', '#fff6d8', 'opacity=".16"');
    // two paths that cross under the tree
    s += p('M-20 612Q300 566 480 560T980 520V584Q660 604 520 616T-20 690Z', '#e8c795') + p('M360 480Q430 540 470 590T760 740H980V730Q720 640 590 560T470 470Z', '#e8c795') + p('M-20 690Q300 640 520 616T980 584', 'none', 'stroke="#b98650" stroke-width="3" opacity=".4"');
    for (i = 0; i < 46; i++) s += e((R() * 960).toFixed(0), (520 + R() * 190).toFixed(0), 5, 2.4, ['#b5662f', '#d88a45', '#9c7a3a'][i % 3], 'opacity=".7"');
    s += r(116, 430, 9, 120, '#6b4a35') + p('M86 440h84l16 14l-16 14H86Z', '#8a6146') + p('M156 478H78l-14 13l14 13h78Z', '#9a7052') + l('M98 454h56M88 491h54', '#f3dcbc', 3, 'opacity=".7"') + e(120, 552, 26, 6, '#6b4326', 'opacity=".3"');
    // the flame tree on its stone seat
    s += e(480, 566, 190, 24, '#6b4326', 'opacity=".28"');
    s += p('M452 540Q466 440 442 366Q400 300 322 286L326 270Q408 280 456 332Q470 256 444 176L464 170Q488 240 488 312Q528 250 610 224L616 240Q540 276 508 346Q498 440 520 540Z', '#6f564c') + p('M452 540Q466 440 442 366L456 356Q480 440 472 540Z', '#54403a') + l('M400 284Q386 232 346 210M548 256Q560 210 604 176M470 214Q500 180 512 132M352 278Q330 252 296 250M590 232Q622 236 652 218', '#6f564c', 8);
    for (i = 0; i < 34; i++) { var a = R() * 6.283, d = Math.sqrt(R()), x = 474 + Math.cos(a) * 196 * d, y = 196 + Math.sin(a) * 104 * d; L += '<g class="ga-f">' + e(x.toFixed(0), y.toFixed(0), 32, 21, i % 2 ? '#7d9a48' : '#688a42') + e((x + 14).toFixed(0), (y - 8).toFixed(0), 18, 12, '#97b25a') + '</g>'; }
    for (i = 0; i < 30; i++) { var a2 = i * 2.4 + R(), d2 = Math.sqrt((i + 2) / 32), x2 = 474 + Math.cos(a2) * 204 * d2, y2 = 192 + Math.sin(a2) * 108 * d2; F += '<g class="ga-f" transform="translate(' + x2.toFixed(0) + ' ' + y2.toFixed(0) + ')">' + p('M-19 6Q-12 -20 -2 -4Q4 -26 10 -4Q22 -18 20 8Q2 18 -19 6Z', '#e8501f') + p('M-12 4Q-6 -12 0 0Q6 -16 10 0Q14 8 -12 4Z', '#ff8a3c') + '</g>'; B += '<g class="ga-f">' + e((290 + R() * 380).toFixed(0), (548 + R() * 60).toFixed(0), 6, 3, i % 2 ? '#e8501f' : '#ff8a3c') + '</g>'; }
    s += '<g class="ga-sway">' + K('leaf', L) + K('bloom', F) + '</g>';
    s += p('M372 544H588L604 576H356Z', '#bfae9d') + p('M356 576H604V598H356Z', '#94826f') + l('M430 576v22M500 576v22M560 576v22M400 560H590', '#7c6c5b', 2, 'opacity=".6"') + K('fallen', B);
    // the birds: together on a nest, one alone, or gone
    var bird = function (x, y, d, col, sc) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + d * sc + ' ' + sc + ')">' + p('M-26 6Q-10 -14 10 -10Q22 -18 26 -6L34 -3L25 0Q18 14 -4 12Z', col) + p('M-14 4Q-2 -8 12 0Q2 12 -14 4Z', '#0e4f74', 'opacity=".5"') + p('M-24 4L-46 10L-26 12Z', col) + c(20, -7, 2, '#111827') + l('M2 12v8M8 11v8', '#5b4636', 2) + '</g>'; };
    s += K('pair', p('M372 268Q398 292 426 268L418 286Q398 298 380 286Z', '#8a6142') + bird(386, 256, 1, '#1f8fc2', .95) + bird(420, 254, -1, '#1fa39a', .95)) + K('one', bird(396, 262, 1, '#1f8fc2', .95), O) + K('two', bird(556, 540, -1, '#1fa39a', .9), O);
    s += p('M404 548v-22h18v22Z', '#ffd98a') + p('M400 548h26v5h-26ZM402 526l11 -9l11 9Z', '#334155') + l('M406 518a7 9 0 0 1 14 0', '#334155', 2.4); k.lamp(413, 536, 90); k.lamp(470, 560, 270);
    // goods, drawn in a person's own units
    var fruit = function (x, y) { return k.basket(x, y, .82, c(-7, -17, 6, '#f7a72c') + c(6, -17, 6, '#f7a72c') + c(0, -22, 6, '#fbbf24')); }, cloth = function (x, y) { return r(x - 13, y - 16, 26, 17, '#7c3aed', 3) + l('M' + (x - 13) + ' ' + (y - 11) + 'h26M' + (x - 13) + ' ' + (y - 5) + 'h26', '#fbbf24', 2.2); };
    // you, on the left
    var you = function (o) { return P(306, 664, 2.42, Object.assign({ wear: 'kurta', a: '#0f766e', b: '#f8fafc', skin: 2, hair: 'short', under: p('M-17 -76h12v32h-12Z', '#92400e') }, o)); };
    s += K('me-', you({ L: [-4, -42], R: [14, -44], extra: fruit(8, -34) })) + K('me-c', you({ glad: 1, L: [18, -50], R: [26, -48], extra: fruit(30, -40) }), O) + K('me-d', you({ d: -1, glum: 1, L: [6, -46], R: [15, -46], extra: fruit(13, -36) }), O);
    // the four others, on the right
    var who = [
      { wear: 'sari', a: '#c2255c', b: '#fbbf24', t: '#f472b6', skin: 2, hair: 'pallu', bindi: 1 },
      { wear: 'shirt', a: '#dbe7f7', b: '#334155', skin: 1, hair: 'short', tache: 1, specs: 1 },
      { wear: 'sari', a: '#15803d', b: '#fbbf24', t: '#fbbf24', skin: 4, hair: 'bun', bindi: 1 },
      { wear: 'shirt', a: '#b45309', b: '#1e3a5f', skin: 3, hair: 'mop', beard: 1, under: p('M8 -52h18v18h-18Z', '#1f2937') }
    ];
    who.forEach(function (w, n) {
      var o = function (z) { return P(654, 660, 2.42, Object.assign({ d: -1 }, w, z)); };
      s += K('o' + n + '-', o({ L: [-4, -42], R: [14, -44], extra: cloth(9, -36) }), O) + K('o' + n + '-c', o({ glad: 1, L: [18, -50], R: [26, -48], extra: cloth(31, -42) }), O) + K('o' + n + '-d', o({ d: 1, glum: 1, L: [6, -46], R: [15, -46], extra: cloth(13, -38) }), O);
    });
    s += K('chill', r(-20, -20, 1000, 760, '#3b4a78', 0, 'opacity=".26" style="mix-blend-mode:multiply"'), O);
    s += k.grass(40, 706, 1.6) + k.grass(880, 700, 1.8) + p('M-20 740V690Q60 668 130 700T240 740Z', '#a4a856');
    return s;
  },
  update: function (s, h) {
    var n = Math.max(1, s.n), trust = s.n ? Math.max(0, Math.min(1, (s.both + 1.2) / (n + 1.2) - Math.min(.5, s.cheat / (2 * n) * .5))) : .5, names = ['Sunita', 'Vikram', 'Lakshmi', 'Deepak'], i, v = ['', 'c', 'd'];
    h.count('bloom', Math.round(trust * 30)); h.count('leaf', Math.round(8 + trust * 26)); h.count('fallen', Math.round((1 - trust) * 30));
    h.show('pair', trust > .62); h.show('one', trust <= .62 && trust > .2); h.show('two', trust <= .62 && trust > .2); h.show('chill', trust < .28);
    v.forEach(function (x) { h.show('me-' + x, x === s.me); for (i = 0; i < 4; i++) h.show('o' + i + '-' + x, i === s.opp && x === s.them); });
    var act = { '': 'waiting', c: 'holding it out', d: 'turning away with it' };
    return 'A crossroads in a dry hill forest in spring, under a tree with red and orange blossom. You carry a basket of fruit and are ' + act[s.me] + '. ' + (s.opp < 0 ? 'Nobody else has come yet.' : names[s.opp] + ' carries a roll of cloth and is ' + act[s.them] + '.') + (trust > .62 ? ' The tree is in full flower and two birds share a nest.' : trust > .2 ? ' Half the blossom has gone and the two birds sit apart.' : ' The tree is nearly bare and the birds have gone.');
  }
});
