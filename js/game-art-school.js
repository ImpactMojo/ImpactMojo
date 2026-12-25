/* SEL Simulation: a school in a small town of the plains, cut open so that the
   five chairs of the game can be seen at once. The class is on the ground floor,
   the designer and the evaluator work upstairs and Anika's family is at home next
   door. A marker stands over the person being played. The rounds move through a
   school year, from the rains to the spring. As the four outcomes improve, more
   children come out to play together and more drawings go up on the class wall.
   State: mode ('', teacher, designer, evaluator, student, parent), n (round,
   0 to 6), g (0 to 1, how far the four outcomes have come). */
GameArt.scene('school', {
  start: { mode: '', n: 0, g: .3 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, O = 'style="opacity:0"', s = '', i;
    var T = function (x, y, z, t, f) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Inter,sans-serif" font-size="' + z + '" font-weight="700" fill="' + f + '">' + t + '</text>'; };
    s += k.wash(0, 0, 960, 480, ['#4fb3d1', '#a9e0dc', '#fdf3cf']) + K('sunny', k.sun ? k.glow(760, 150, 190, '#fff2b4', .9) + c(760, 150, 38, '#fff3c0') : '') + '<g class="ga-drift">' + k.cloud(680, 80, 1, '#fff') + k.cloud(900, 180, .8, '#f3fbfb') + '</g>';
    s += K('rain', '<g opacity=".5">' + k.wash(0, 0, 960, 480, ['#48647a', '#7f9aa6', '#c9d6cf']) + '</g>' + k.cloud(640, 96, 1.6, '#8fa3b0') + k.cloud(860, 130, 1.5, '#7f94a3'), O);
    // fields, a line of palms and a brick kiln far off
    s += k.plane(5, p('M-20 420Q300 372 620 402T980 380V520H-20Z', '#8cc9a0') + r(884, 262, 15, 140, '#b9654a') + r(880, 256, 23, 9, '#94492f') + '<g class="ga-rise">' + k.cloud(906, 246, .3, '#e7e2dc') + '</g>' + k.palm(664, 420, 84) + k.palm(940, 420, 96, { lean: 8 }) + p('M-20 450Q400 410 980 436V560H-20Z', '#5fae74') + l('M590 456Q760 440 980 452M590 476Q780 462 980 474M590 498Q780 484 980 496', '#4b9a63', 3));
    // the neem tree behind the two buildings, in three seasons
    var crown = function (a, b, d) { return e(640, 268, 86, 56, a) + e(588, 298, 50, 38, a) + e(700, 296, 58, 40, b) + e(652, 246, 58, 38, b) + e(622, 284, 44, 26, d) + e(690, 268, 34, 20, d); };
    s += l('M640 560Q632 440 640 330M638 400Q612 360 596 318M640 380Q668 344 692 306', '#7a5138', 17) + '<g class="ga-sway">' + K('t0', crown('#1f7a4d', '#2c925c', '#48b073')) + K('t1', crown('#8a9a2f', '#b3ae3a', '#d8c552'), O) + K('t2', crown('#3f9e5a', '#63b96c', '#93d182') + [[590, 280], [624, 236], [660, 262], [694, 246], [720, 290], [612, 304], [668, 304], [640, 224]].map(function (q) { return c(q[0], q[1], 6, '#fff') + c(q[0], q[1], 2.4, '#f5b82e'); }).join(''), O) + '</g>';
    s += p('M-20 556H980V740H-20Z', '#d9b98a') + p('M-20 612Q460 588 980 608V740H-20Z', '#cba873');
    // the school: roof, two rooms, the step
    s += r(54, 132, 546, 428, '#e9b949') + r(42, 120, 570, 18, '#1f6f9c') + r(66, 150, 522, 180, '#fff4d6') + r(66, 350, 522, 206, '#dff1ee') + r(54, 330, 546, 20, '#1f6f9c') + r(66, 312, 522, 18, '#d9a45c') + r(66, 540, 522, 18, '#c98f4c') + r(66, 500, 522, 40, '#8cc4c0');
    s += r(226, 82, 200, 38, '#1f6f9c', 4) + T(326, 107, 19, 'Government School', '#fff') + l('M470 120V60', '#5b6b78', 4) + p('M472 62h34v7h-34Z', '#f08c2e', 'class="ga-sway"') + p('M472 69h34v7h-34Z', '#fff', 'class="ga-sway"') + p('M472 76h34v7h-34Z', '#1c8a4c', 'class="ga-sway"');
    // upstairs left: the evaluator with a bar chart; upstairs right: the designer with a map of twelve schools
    s += r(322, 150, 10, 162, '#e2c794') + r(80, 164, 84, 68, '#fff', 3) + l('M90 222h64', '#5b6b78', 2.4) + r(96, 200, 12, 22, '#2f80c9') + r(114, 188, 12, 34, '#2f80c9') + r(132, 206, 12, 16, '#d63f6a') + r(260, 160, 46, 62, '#9bd4ee') + l('M283 160v62M260 190h46', '#1f6f9c', 3) + r(258, 158, 50, 66, 'none', 2, 'stroke="#1f6f9c" stroke-width="4"');
    s += r(344, 160, 122, 78, '#e8f4e6', 3) + p('M356 176q26 -10 48 4t52 -2v50h-100Z', '#a9d6a0') + l('M356 206q40 -14 100 6', '#5aa9d6', 4);
    for (i = 0; i < 12; i++) s += c(366 + i % 4 * 27, 180 + Math.floor(i / 4) * 18, 4.4, '#d63f6a');
    s += r(478, 224, 96, 6, '#8a5230') + [['#d63f6a', 482, 34], ['#2f80c9', 494, 40], ['#f0b429', 508, 30], ['#1c8a4c', 520, 38], ['#6b4bb8', 536, 34], ['#f08c2e', 550, 40]].map(function (q) { return r(q[1], 224 - q[2], 11, q[2], q[0]); }).join('');
    s += K('evaluator', P(212, 312, 1.4, { d: -1, wear: 'coat', a: '#334a63', b: '#5b6b78', t: '#e6eef5', skin: 3, hair: 'short', beard: 1, specs: 1, L: [16, -56], R: [4, -58] })) + r(120, 266, 82, 7, '#8a5230') + l('M128 273v39M194 273v39', '#8a5230', 6) + r(136, 240, 40, 26, '#5b6b78', 3) + r(139, 243, 34, 19, '#cfe9f5') + r(182, 254, 14, 12, '#fff') + l('M184 258h10M184 262h10', '#8fa1b1', 1.6);
    s += K('designer', P(440, 312, 1.42, { wear: 'sari', a: '#6b4bb8', b: '#f0b429', t: '#f0b429', skin: 2, hair: 'bun', specs: 1, R: [16, -60], L: [-12, -46] })) + r(464, 268, 92, 7, '#8a5230') + l('M472 275v37M548 275v37', '#8a5230', 6) + r(474, 244, 34, 24, '#c98f4c', 2) + l('M474 254h34', '#8a5230', 2) + r(514, 250, 30, 18, '#d9a45c', 2) + r(556, 288, 26, 24, '#c98f4c', 2);
    // downstairs: the class
    s += r(82, 366, 150, 84, '#1f4f46', 3) + r(82, 366, 150, 84, 'none', 3, 'stroke="#8a5230" stroke-width="6"') + l('M100 388h44M100 404h62M100 420h34', '#dff1ee', 3) + c(196, 404, 20, 'none', 'stroke="#ffd873" stroke-width="3"') + l('M188 408q8 9 16 0M190 398v1M202 398v1', '#ffd873', 3);
    s += r(528, 370, 46, 66, '#9bd4ee') + l('M551 370v66M528 403h46', '#1f6f9c', 3) + r(526, 368, 50, 70, 'none', 2, 'stroke="#1f6f9c" stroke-width="4"') + l('M250 372Q380 392 516 372', '#8a5230', 2);
    s += K('pics', [[262, '#ffd873', '#d63f6a'], [298, '#fff', '#2f80c9'], [334, '#ffe4ec', '#1c8a4c'], [370, '#fff', '#f08c2e'], [406, '#e8f4e6', '#6b4bb8'], [442, '#ffd873', '#1f6f9c'], [478, '#fff', '#d63f6a']].map(function (q, j) { var y = 377 + [3, 7, 9, 9, 8, 6, 3][j]; return '<g class="ga-f">' + r(q[0], y, 28, 34, q[1], 2) + (j % 3 ? j % 3 > 1 ? p('M' + (q[0] + 5) + ' ' + (y + 28) + 'l9 -18l9 18Z', q[2]) : c(q[0] + 14, y + 17, 8, q[2]) : p('M' + (q[0] + 6) + ' ' + (y + 28) + 'v-12l8 -8l8 8v12Z', q[2])) + '</g>'; }).join(''));
    s += K('teacher', P(180, 545, 1.62, { wear: 'salwar', a: '#0f8f8a', b: '#f7e3b0', t: '#f0b429', skin: 2, hair: 'plait', bindi: 1, R: [18, -66], L: [-10, -46], glad: 1 }));
    var desk = function (x) { return r(x - 40, 502, 80, 7, '#a9703c') + l('M' + (x - 34) + ' 509v34M' + (x + 34) + ' 509v34', '#8a5230', 5); };
    var pupil = function (x, o) { o.sit = 'chair'; o.kid = 1; o.wear = 'shirt'; o.a = '#fff'; o.b = '#1f4f8a'; return P(x, 543, 1.3, o); };
    s += pupil(286, { skin: 2, hair: 'short', glad: 1, L: [-12, -34] }) + pupil(322, { skin: 3, hair: 'plait', b: '#1f4f8a' }) + desk(306) + r(290, 498, 20, 4, '#fff') + pupil(396, { skin: 1, hair: 'bun', glad: 1 }) + desk(410) + r(394, 498, 20, 4, '#fff') + pupil(506, { skin: 3, hair: 'cap', t: '#fff', d: -1 }) + pupil(538, { skin: 2, hair: 'mop', d: -1, glad: 1 }) + desk(520) + r(508, 498, 20, 4, '#fff');
    s += K('evening', '<g opacity=".42">' + k.wash(0, 0, 960, 720, ['#2b2f6b', '#8a4a7a', '#c9743f']) + '</g>', O);
    // Anika's home next door
    s += r(652, 396, 246, 164, '#e58a62') + r(664, 408, 222, 148, '#fbe6cb') + r(664, 540, 222, 16, '#b9784a') + p('M632 404L690 330H862L918 404Z', '#b5482f') + l('M664 366H888M648 386H904M700 338L680 400M740 334L732 402M780 334V402M820 334L828 402M856 338L874 400', '#93361f', 2.4) + r(632, 400, 286, 8, '#7a2c1a', 3);
    s += r(678, 424, 40, 46, '#9bd4ee') + l('M698 424v46M678 447h40', '#8a5230', 3) + r(812, 440, 64, 5, '#8a5230') + [[818, 16, '#c7d3dd'], [834, 20, '#e8a33a'], [850, 14, '#c7d3dd'], [864, 18, '#7fb4c9']].map(function (q) { return r(q[0], 440 - q[1], 11, q[1], q[2], 2); }).join('') + l('M775 408v18', '#5b6b78', 2) + c(775, 431, 7, '#fff2b4');
    s += K('sister', P(700, 544, 1.12, { sit: 'floor', wear: 'salwar', a: '#d63f6a', b: '#ffe4ec', t: '#ffc2d4', skin: 2, hair: 'long', L: [8, -26], R: [12, -24], nod: 1 })) + r(712, 528, 24, 4, '#fff') + P(856, 544, 1.28, { d: -1, wear: 'shirt', a: '#8fb7d8', b: '#5b4a3a', skin: 3, hair: 'short', tache: 1, L: [12, -40] }) + K('parent', P(812, 544, 1.24, { wear: 'sari', a: '#e8a33a', b: '#1c8a4c', t: '#1c8a4c', skin: 2, hair: 'bun', bindi: 1, R: [15, -46] })) + e(764, 546, 30, 5, '#93361f') + e(756, 543, 10, 3, '#e6eef5') + e(774, 544, 9, 3, '#e6eef5') + c(756, 541, 3, '#f0b429');
    s += K('lit', k.glow(775, 460, 120, '#ffe39a', .6), O);
    // the yard: children who come out to play together, a ball and marigolds
    s += k.pot(626, 604, .8, '#b5563a') + [[612, 608], [642, 606], [902, 606], [926, 610]].map(function (q) { return k.bush(q[0], q[1], .32, '#3f9e5a') + c(q[0] - 6, q[1] - 14, 4, '#f08c2e') + c(q[0] + 5, q[1] - 17, 4, '#f5b82e'); }).join('');
    var K8 = [[118, 632, { skin: 2, hair: 'short', R: [16, -52] }], [172, 640, { skin: 3, hair: 'plait', d: -1, R: [16, -52] }], [238, 632, { skin: 1, hair: 'mop', L: [-14, -58] }], [298, 642, { skin: 2, hair: 'bun', d: -1 }], [424, 634, { skin: 3, hair: 'short', R: [15, -60] }], [484, 642, { skin: 2, hair: 'plait' }], [536, 632, { skin: 2, hair: 'cap', t: '#fff', d: -1, R: [14, -56] }]];
    s += K('kids', K8.map(function (q) { q[2].kid = 1; q[2].glad = 1; q[2].wear = 'shirt'; q[2].a = '#fff'; q[2].b = '#1f4f8a'; return '<g class="ga-f">' + P(q[0], q[1], 1.12, q[2]) + '</g>'; }).join(''));
    s += K('ball', '<g class="ga-bob">' + c(0, 0, 10, '#d63f6a') + p('M-10 0Q0 -7 10 0Q0 7 -10 0Z', '#fff') + '</g>') + K('anika', P(0, 0, 1.2, { kid: 1, wear: 'frock', a: '#e0366b', b: '#e0366b', skin: 2, hair: 'plait', L: [-8, -44], R: [9, -42] }));
    s += K('drops', l((function () { var d = '', q = k.rng(7); for (var j = 0; j < 46; j++) { var x = 590 + q() * 380, y = q() * 540; d += 'M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'l-6 20'; } return d; })(), '#e8f6fb', 2.2, 'opacity=".75"') + e(700, 640, 60, 7, '#b9d9e0', 'opacity=".8"') + e(380, 664, 44, 6, '#b9d9e0', 'opacity=".8"'), O);
    s += K('you', r(-29, -30, 58, 28, '#1b2c44', 7) + p('M-8 -3h16l-8 11Z', '#1b2c44') + '<text y="-10" text-anchor="middle" font-family="Inter,sans-serif" font-size="17" font-weight="700" fill="#fff">You</text>', O);
    k.lamp(775, 460, 120); k.lamp(200, 230, 110); k.lamp(470, 230, 110); k.lamp(326, 430, 150);
    return s;
  },
  update: function (s, h) {
    var m = s.mode, n = Math.min(5, s.n), kids = Math.max(0, Math.min(7, Math.round(s.g * 7))), wet = !!m && n < 2, home = m === 'parent', alone = m === 'student' && kids < 3;
    h.show('t0', !m || n < 2); h.show('t1', !!m && n > 1 && n < 4); h.show('t2', !!m && n > 3);
    h.show('rain', wet); h.show('drops', wet); h.show('sunny', !wet); h.show('evening', home); h.show('lit', home);
    h.count('kids', kids); h.count('pics', kids);
    var a = home ? [742, 542] : alone ? [606, 644] : m === 'student' ? [362, 642] : m ? [452, 543] : [362, 642];
    h.move('anika', a[0], a[1]); h.move('ball', kids > 2 ? 330 : 580, 632);
    var at = { teacher: [180, 372], designer: [440, 164], evaluator: [212, 166], student: [a[0], a[1] - 104], parent: [812, 412] }[m];
    h.show('you', !!at); if (at) h.move('you', at[0], at[1]);
    return 'A government school in a small town, cut open to show a class on the ground floor and two offices upstairs, with a family at home next door. ' + ({ teacher: 'You are the teacher at the blackboard.', designer: 'You are the programme designer, working upstairs beside a map of twelve schools.', evaluator: 'You are the evaluator, working upstairs beside a chart.', student: 'You are Anika, a girl in Class 7. She is standing ' + (alone ? 'by herself in the yard.' : 'with other children in the yard.'), parent: 'You are the parent, at home in the evening.' }[m] || 'Anika is playing in the yard.') + (m ? ' It is ' + (wet ? 'raining' : n < 4 ? 'the dry season and the leaves are turning' : 'spring and the tree is in flower') + '.' : '') + ' ' + kids + ' children are playing together in the yard.';
  }
});
