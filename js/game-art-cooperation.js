/* The Cooperation Paradox: three delegates at a table on a hill-town terrace,
   above the one valley their countries share. State: picks {you, imran,
   reshma: 'cooperate' | 'defect' | ''}, kept (points earned as a share of the
   most possible, 0 to 100), rounds (played so far), end. */
GameArt.scene('cooperation', {
  start: { picks: {}, kept: 70, rounds: 0 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, s = '', O = 'style="opacity:0"', i;
    s += k.wash(0, 0, 960, 400, ['#8fc4ee', '#cfe3f3', '#fde3cf']) + K('haze', k.wash(0, 0, 960, 420, ['#a08d86', '#cdb39a', '#e8cba4']), O) + k.sun(700, 120, 30, '#ffe0a0');
    s += '<g class="ga-drift">' + k.cloud(210, 78, .9, '#fff', 'opacity=".85"') + k.cloud(850, 66, .8, '#fff', 'opacity=".8"') + '</g>';
    // the high range, with its snow full and shrunken
    var R1 = 'M-20 330L70 190L130 236L238 84L330 206L392 160L470 232L560 96L650 214L720 150L810 240L880 176L990 300V420H-20Z';
    s += k.plane(5, p(R1, '#7f8fb5') + p('M238 84L330 206L350 330H210L250 200ZM560 96L650 214L670 330H540L580 210ZM720 150L810 240L816 330H714ZM70 190L130 236L140 330H70Z', '#68789f')
      + K('ice', p('M238 84L168 182L194 176L206 200L230 178L250 212L270 180L296 196L312 182ZM560 96L494 190L520 182L534 208L556 184L574 214L596 188L616 200L632 190ZM70 190L36 243L56 238L70 252L92 230L112 240L118 227ZM720 150L684 187L702 186L714 202L732 186L746 200L762 192ZM392 160L362 183L380 184L392 198L410 186L428 192ZM880 176L848 205L866 204L880 218L898 202L916 208Z', '#fff'))
      + K('ice2', p('M238 84L210 124L226 122L238 138L252 122L266 121ZM560 96L532 136L548 134L560 150L574 134L588 133ZM720 150L704 167L720 176L738 168Z', '#fff'), O));
    // hills, three slopes round one river
    s += r(380, 336, 260, 230, '#6fa57b');
    s += k.plane(10, p('M-20 340Q120 262 262 318Q340 350 420 356L460 470H-20Z', '#7fae88') + p('M990 330Q850 250 700 316Q600 356 540 358L500 470H990Z', '#74a57f') + p('M-20 420Q170 340 330 404Q420 440 470 470V560H-20Z', '#5f9a6a') + p('M990 410Q830 336 660 404Q560 446 500 470V560H990Z', '#57915f'));
    s += K('brown', p('M-20 420Q170 340 330 404Q420 440 470 470V560H-20Z', '#b59a6a') + p('M990 410Q830 336 660 404Q560 446 500 470V560H990Z', '#ab8f60') + p('M-20 340Q120 262 262 318Q340 350 420 356L440 420Q330 380 200 370T-20 420Z', '#c2ad80') + p('M990 330Q850 250 700 316Q600 356 540 358L530 420Q640 376 760 368T990 410Z', '#b9a274'), O);
    s += K('river', p('M462 330Q500 352 474 376Q440 402 474 428Q520 460 470 500L430 570H590Q560 510 566 470Q560 430 520 410Q490 390 512 370Q528 350 484 330Z', '#4fa9cf') + k.ripples(440, 420, 130, 120, 12, '#fff', 4)) + K('bed', p('M462 330Q500 352 474 376Q440 402 474 428Q520 460 470 500L430 570H590Q560 510 566 470Q560 430 520 410Q490 390 512 370Q528 350 484 330Z', '#d8c39a') + l('M476 336Q498 354 488 374Q470 402 496 420Q530 450 506 490L496 560', '#5ba7c4', 7), O);
    // terraces and villages on the slopes
    s += l('M-10 380Q90 346 200 366M-10 398Q110 362 230 388M780 362Q870 342 970 372M760 384Q860 360 970 392', '#d8e6a6', 3, 'opacity=".75"');
    [[60, 356, .34, '#f6e2bd'], [112, 372, .3, '#dcebf5'], [160, 352, .28, '#f3cfc0'], [806, 352, .3, '#f6e2bd'], [862, 366, .34, '#e3efdc'], [908, 350, .28, '#dcebf5']].forEach(function (h) { s += k.house(h[0], h[1], 100, 60, { s: h[2], wall: h[3], roof: '#a8502f' }); k.pane(h[0] + 5, h[1] - 14, 5, 5); });
    // trees that return or go, and the chimneys that come instead
    s += K('trees', [[300, 420, .5], [660, 420, .52], [250, 408, .44], [710, 404, .46], [352, 444, .56], [612, 446, .54], [204, 410, .5], [760, 400, .5], [120, 420, .6], [850, 416, .62], [396, 470, .6], [30, 430, .66], [930, 430, .66], [576, 476, .6]].map(function (t, n) { return '<g class="ga-f">' + k.tree(t[0], t[1], t[2], { leaf: n % 3 ? '#2f7f56' : '#4a9a5c' }) + '</g>'; }).join(''));
    s += K('works', [[318, 416], [676, 412], [168, 402], [792, 398]].map(function (q, n) { return '<g class="ga-f" transform="translate(' + q + ')">' + r(-30, -26, 60, 28, '#8c8f9b') + p('M-30 -26l15 -11v11l15 -11v11l15 -11v11l15 -11v11Z', '#737686') + p('M18 -26l3 -52h10l3 52Z', '#b7b9c4') + r(20, -78, 12, 6, '#c0392b') + r(-22, -14, 8, 7, '#ffe2a0') + r(-6, -14, 8, 7, '#ffe2a0') + '<g class="ga-rise">' + c(34, -90, 10, '#77747c', 'opacity=".75"') + c(50, -106, 15, '#8b888f', 'opacity=".6"') + c(72, -120, 19, '#9c999f', 'opacity=".45"') + '</g></g>'; }).join(''));
    s += K('smog', k.wash(0, 230, 960, 260, [[0, '#a48a78', 0], [.5, '#b39a84', .6], [1, '#b39a84', .1]]), O);
    // the terrace: posts, parapet, the string of flags
    s += r(0, 520, 960, 200, '#c98f63') + r(0, 520, 960, 12, '#e4b083');
    var rail = ''; for (i = 0; i < 25; i++) rail += p('M' + (i * 40 + 6) + ' 520q-5 -20 0 -36h10q5 16 0 36Z', i % 2 ? '#efe6d8' : '#e6dbc9'); s += rail + r(0, 476, 960, 12, '#f7f0e4') + r(0, 486, 960, 4, '#cdbfa8') + r(0, 516, 960, 8, '#d8cbb5');
    s += r(66, 0, 22, 560, '#7a4a34') + r(82, 0, 6, 560, '#5f3827') + r(872, 0, 22, 560, '#7a4a34') + r(888, 0, 6, 560, '#5f3827') + r(0, 0, 960, 22, '#5f3827') + p('M88 22h70Q96 30 88 92ZM872 22h-70Q864 30 872 92Z', '#6d412d');
    s += l('M88 36Q480 124 872 36', '#5f3827', 2) + '<g class="ga-bob">' + (function () { var o = '', q = ['#2563eb', '#f8fafc', '#d9363e', '#2f9e57', '#f2b134']; for (i = 1; i < 22; i++) { var u = i / 22, x = 88 + 784 * u, y = 36 + 176 * u * (1 - u); o += p('M' + (x - 11) + ' ' + y.toFixed(1) + 'h22v24h-22Z', q[i % 5]); } return o; })() + '</g>';
    k.lamp(77, 300, 90); k.lamp(883, 300, 90); s += r(62, 286, 30, 34, '#ffe6ad', 4) + r(60, 280, 34, 7, '#3f2a20') + r(868, 286, 30, 34, '#ffe6ad', 4) + r(866, 280, 34, 7, '#3f2a20');
    // three delegates; each one waits, chooses high or chooses low
    var W = [['imran', 236, { wear: 'coat', a: '#334155', b: '#1f2937', t: '#f8fafc', skin: 3, hair: 'short', beard: 1, specs: 1 }], ['you', 480, { wear: 'kurta', a: '#1d4ed8', b: '#e8eefc', skin: 1, hair: 'short', stole: '#f2b134' }], ['reshma', 724, { wear: 'sari', a: '#7c3aed', b: '#f2b134', t: '#fde68a', skin: 2, hair: 'bun', bindi: 1 }]];
    W.forEach(function (w, n) {
      var x = w[1], y = 716, z = 2.7, d = n === 2 ? -1 : 1, o = w[2];
      s += e(x, 706, 80, 10, '#0b1530', 'opacity=".15"') + K('w-' + w[0], P(x, y, z, k.with(o, { d: d, L: [-11, -52], R: [9, -53] }))) + K('h-' + w[0], P(x, y, z, k.with(o, { d: d, glad: 1, L: [-13, -52], R: [17, -74], bR: 1 })), O) + K('l-' + w[0], P(x, y, z, k.with(o, { d: d, L: [-3, -61], R: [4, -63] })), O);
    });
    // the table across the front
    s += p('M70 604H890L960 650V720H0V650Z', '#0b1530', 'opacity=".12"') + p('M90 588H870L930 628H30Z', '#8a4f33') + p('M90 588H870L880 595H80Z', '#a8694a') + r(30, 628, 900, 92, '#6d3b27') + p('M30 628h900v14H30Z', '#58301f') + l('M330 642V720M630 642V720', '#58301f', 3);
    s += p('M330 594h300l24 30H306Z', '#0f766e') + p('M330 594h300l4 5H326Z', '#2a9387');
    W.forEach(function (w) {
      var x = w[1]; s += r(x - 44, 650, 88, 36, '#fffdf7', 5) + '<text x="' + x + '" y="675" text-anchor="middle" font-family="Inter,sans-serif" font-size="20" font-weight="700" fill="#0f172a">' + { imran: 'Imran', you: 'You', reshma: 'Reshma' }[w[0]] + '</text>';
      s += '<g transform="translate(' + (x + (w[0] === 'reshma' ? -78 : 78)) + ' 606)">' + p('M-7 0l-3 -20h20l-3 20Z', '#e7f4f8', 'opacity=".9"') + r(-8, -12, 16, 11, '#9fd3e3', 1) + '</g>';
      // what each has put down: a sapling in a pot for high, a locked cash box for low
      var q = x + (w[0] === 'reshma' ? -46 : 46);
      s += '<g transform="translate(' + q + ' 610)">' + K('sap-' + w[0], p('M-15 0l-4 -22h38l-4 22Z', '#c2603a') + r(-21, -27, 42, 7, '#d97a50', 2) + l('M0 -26V-66', '#5b7f35', 4) + p('M0 -62q-26 -2 -28 -24q24 0 28 24ZM0 -52q24 -4 27 -26q-24 2 -27 26ZM0 -62q-7 -20 5 -34q10 18 -5 34Z', '#3f9a4d'), 'style="opacity:0;transform:translateY(-14px)"') + K('box-' + w[0], r(-27, -32, 54, 34, '#7b8798', 4) + r(-27, -32, 54, 11, '#96a1b1', 4) + r(-6, -23, 12, 13, '#f2b134', 2) + l('M-9 -34q9 -13 18 0', '#4b5563', 4), 'style="opacity:0;transform:translateY(-14px)"') + '</g>';
    });
    return s;
  },
  update: function (s, h) {
    var q = s.picks || {}, good = Math.max(0, Math.min(1, (s.kept - 38) / 55)), any = 0, all = 0, say = [];
    h.show('haze', (1 - good) * .85); h.show('smog', Math.max(0, .9 - good * 1.3)); h.show('ice', good > .42 ? 1 : 0); h.show('ice2', good > .42 ? 0 : 1);
    h.show('brown', Math.max(0, .95 - good * 1.5)); h.show('bed', good < .35); h.show('river', good < .35 ? 0 : 1); h.count('trees', Math.round(2 + good * 12)); h.count('works', Math.round((1 - good) * 4.2));
    ['imran', 'you', 'reshma'].forEach(function (b) {
      var a = q[b], hi = a === 'cooperate', lo = a === 'defect'; if (a) any++; if (hi) all++;
      h.show('w-' + b, !a); h.show('h-' + b, hi); h.show('l-' + b, lo); h.show('sap-' + b, hi); h.move('sap-' + b, 0, hi ? 0 : -14); h.show('box-' + b, lo); h.move('box-' + b, 0, lo ? 0 : -14);
      if (a) say.push((b === 'you' ? 'You' : b === 'imran' ? 'Imran' : 'Reshma') + ' chose ' + (hi ? 'high' : 'low') + '.');
    });
    return 'Three delegates at a table on a hill terrace above a valley they share. ' + (good > .7 ? 'The snow is deep, the river is full and the slopes are green.' : good > .35 ? 'Some of the slopes are bare and haze hangs in the valley.' : 'The snow has shrunk, the river is a trickle and chimneys stand on the slopes.') + (say.length ? ' ' + say.join(' ') : '');
  }
});
