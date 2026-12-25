/* Risk and Reward Explorer: a fair on the edge of a desert town at sunset. The
   stall on the left gives one fixed amount. The stall on the right has a wheel,
   and the green part of it is as wide as the chance of the better outcome, so
   the drawing shows the same odds as the panel. The player walks to the stall
   they choose, and the three other players go to theirs. In a loss round dust
   blows in and the lamps go down. The tokens on the mat are the player's.
   State: loss (true or false), val (the fixed amount, as text), odds (per cent),
   at ('', 'safe' or 'risky'), spin, win (null, true or false), tok, done. */
GameArt.scene('fair', {
  start: { loss: false, val: '', odds: 50, at: '', spin: false, win: null, tok: 500, done: false },
  odds: [20, 30, 35, 40, 50, 70, 80, 90],
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, O = 'style="opacity:0"', s = '', i, a, n;
    var T = function (x, y, z, t, f, id) { return '<text' + (id ? ' data-k="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Inter,sans-serif" font-size="' + z + '" font-weight="700" fill="' + f + '">' + t + '</text>'; };
    s += k.wash(0, 0, 960, 470, ['#3f7f9f', '#f39a83', '#ffd48a']) + k.glow(196, 356, 260, '#fff0b8', .95) + c(196, 356, 46, '#fff6d2') + '<g class="ga-drift">' + k.cloud(130, 110, 1, '#ffc6b0') + k.cloud(770, 76, 1.2, '#f7b3a6') + '</g>' + k.birds(300, 210, 1, '#2f5f78');
    // the town, the fort and the dunes
    s += k.plane(5, p('M-20 400Q90 330 210 372T470 360T740 372T980 340V480H-20Z', '#d98a63') + p('M612 366V300h20v-14h16v14h34v-34h18v34h40v-22h16v22h40v14h28v-20h16v20h30v52Z', '#b8694c') + [650, 690, 742, 800].map(function (x) { return p('M' + x + ' 340v-12q6 -9 12 0v12Z', '#ffd98a'); }).join('') + p('M-20 420Q160 366 330 404T640 396T980 392V500H-20Z', '#eab27c'));
    // the big wheel
    s += l('M430 470L486 228L542 470', '#3a4a6b', 9) + l('M448 400h76', '#3a4a6b', 6);
    a = ''; for (i = 0; i < 12; i++) { n = i * Math.PI / 6; a += 'M0 0L' + (128 * Math.cos(n)).toFixed(1) + ' ' + (128 * Math.sin(n)).toFixed(1); }
    s += '<g transform="translate(486 228)"><g class="ga-turn">' + l(a, '#fbe3c0', 2.6) + c(0, 0, 128, 'none', 'stroke="#fbe3c0" stroke-width="7"') + c(0, 0, 100, 'none', 'stroke="#f4744f" stroke-width="4"');
    for (i = 0; i < 12; i++) { n = i * Math.PI / 6; s += c((128 * Math.cos(n)).toFixed(1), (128 * Math.sin(n)).toFixed(1), 13, ['#0f8f8a', '#f0b429', '#d63f6a'][i % 3]) + c((128 * Math.cos(n)).toFixed(1), (128 * Math.sin(n)).toFixed(1), 5, '#fff6dc'); }
    s += '</g>' + c(0, 0, 13, '#3a4a6b') + '</g>';
    // tents, camels and people far off
    s += [[356, 446, 50, '#fff1d6', '#0f8f8a'], [604, 444, 46, '#fff1d6', '#d63f6a'], [18, 452, 52, '#fff1d6', '#f0b429']].map(function (q) { var x = q[0], y = q[1], w = q[2]; return p('M' + (x - w) + ' ' + y + 'L' + (x - w * .8) + ' ' + (y - 36) + 'L' + x + ' ' + (y - 74) + 'L' + (x + w * .8) + ' ' + (y - 36) + 'L' + (x + w) + ' ' + y + 'Z', q[3]) + p('M' + (x - w * .8) + ' ' + (y - 36) + 'L' + x + ' ' + (y - 74) + 'L' + (x + w * .8) + ' ' + (y - 36) + 'Z', q[4]) + p('M' + (x - 11) + ' ' + y + 'L' + x + ' ' + (y - 32) + 'L' + (x + 11) + ' ' + y + 'Z', '#7a4630') + l('M' + x + ' ' + (y - 74) + 'v-14', '#7a4630', 2.4); }).join('');
    var camel = function (x, y, z, d) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + z * d + ' ' + z + ')">' + l('M-22 -26L-24 0M-12 -26L-10 0M18 -26L16 0M26 -26L30 0', '#a9713f', 5) + p('M-34 -30Q-32 -48 -14 -50Q0 -70 14 -50Q30 -48 34 -34Q44 -36 46 -56Q46 -70 56 -72L70 -68Q72 -62 64 -61L57 -60Q56 -30 36 -22H-26Z', '#c98d54') + p('M-12 -51Q0 -70 13 -51L18 -30H-16Z', '#d63f6a') + p('M-16 -34H18V-30H-16Z', '#f0b429') + c(58, -68, 1.6, '#2b1a12') + l('M-34 -32q-8 8 -4 18', '#a9713f', 3) + '</g>'; };
    s += camel(296, 462, 1, 1) + camel(684, 458, .84, -1) + P(238, 464, .74, { wear: 'dhoti', a: '#fff', b: '#fff', skin: 3, hair: 'turban', t: '#d63f6a' }) + P(566, 462, .74, { wear: 'sari', a: '#f0b429', b: '#d63f6a', t: '#d63f6a', skin: 2, hair: 'pallu' }) + P(588, 464, .5, { wear: 'frock', a: '#0f8f8a', skin: 2, hair: 'plait', kid: 1 });
    s += p('M-20 452Q480 430 980 452V740H-20Z', '#e8b98a') + p('M-20 560Q480 536 980 560V740H-20Z', '#d89f6d') + [[90, 520, 40], [470, 520, 60], [610, 640, 70], [250, 676, 60], [880, 650, 50]].map(function (q) { return l('M' + (q[0] - q[2]) + ' ' + q[1] + 'q' + q[2] + ' -8 ' + 2 * q[2] + ' 0', '#c98a58', 3); }).join('');
    // the two stalls
    var stall = function (x, w, col, back) { var u = w / 8, b = ''; for (var j = 0; j < 8; j++) b += p('M' + (x + j * u) + ' 332h' + u + 'l' + (j - 3.5) * 1.6 + ' 40q-' + u / 2 + ' 18 -' + u + ' 0Z', j % 2 ? '#fff6e4' : col); return e(x + w / 2, 566, w * .56, 12, '#9c6238', 'opacity=".4"') + r(x + 10, 350, w - 20, 210, back) + r(x + 6, 340, 9, 226, '#7a4630') + r(x + w - 15, 340, 9, 226, '#7a4630') + '%' + r(x - 4, 500, w + 8, 12, '#8a5230', 3) + r(x + 4, 512, w - 8, 54, col) + b + r(x - 4, 326, w + 8, 10, '#7a4630', 4); };
    var shelf = r(108, 446, 190, 6, '#8a5230') + [118, 152, 186, 220, 254].map(function (x, j) { return r(x, 416, 26, 30, '#c7d3dd', 3) + r(x, 424, 26, 3, '#8fa1b1') + r(x, 435, 26, 3, '#8fa1b1') + p('M' + (x + 6) + ' 416q7 -10 14 0', 'none', 'stroke="#8fa1b1" stroke-width="2.6"'); }).join('');
    s += stall(92, 222, '#0f8f8a', '#0c5f66').split('%').join(shelf + P(268, 566, 1.58, { d: -1, wear: 'kurta', a: '#fef3c7', b: '#fff', skin: 2, hair: 'turban', t: '#f0b429', beard: 1, old: 1, L: [14, -58] }));
    s += stall(618, 250, '#c8325a', '#7c2140').split('%').join(P(836, 566, 1.58, { d: -1, wear: 'shirt', a: '#38bdf8', b: '#1e3a5f', skin: 3, hair: 'short', tache: 1, L: [15, -66], glad: 1 }));
    s += r(118, 288, 170, 40, '#7a4630', 5) + r(122, 292, 162, 32, '#fff6e4', 3) + T(203, 315, 19, 'Fixed amount', '#0c5f66') + r(658, 288, 170, 40, '#7a4630', 5) + r(662, 292, 162, 32, '#fff6e4', 3) + T(743, 315, 19, 'Spin the wheel', '#7c2140');
    // the wheel of chance, green for the better outcome
    var pie = function (q) { var t = q / 100 * 2 * Math.PI, X = 64 * Math.sin(t / 2), Z = -64 * Math.cos(t / 2); return p('M0 0L' + (-X).toFixed(1) + ' ' + Z.toFixed(1) + 'A64 64 0 ' + (q > 50 ? 1 : 0) + ' 1 ' + X.toFixed(1) + ' ' + Z.toFixed(1) + 'Z', '#1c9a5b'); };
    s += '<g transform="translate(722 436)">' + c(0, 0, 73, '#7a4630') + K('disc', c(0, 0, 64, '#d6402f') + this.odds.map(function (q) { return K('o' + q, pie(q), O); }).join('') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (j) { var t = j * Math.PI / 5; return c((68 * Math.cos(t)).toFixed(1), (68 * Math.sin(t)).toFixed(1), 3.4, '#ffe39a'); }).join('')) + c(0, 0, 11, '#f0b429') + p('M-11 -86h22l-11 24Z', '#fff6e4', 'stroke="#7a4630" stroke-width="2"') + '</g>';
    s += K('tag', r(160, 372, 88, 36, '#fff6e4', 6) + T(204, 397, 22, '', '#0c5f66', 'val'));
    // bunting and lamps
    s += l('M300 330Q400 392 486 340Q570 392 628 330', '#7a4630', 2) + [[330, 349], [366, 361], [402, 364], [440, 357], [530, 356], [566, 361], [600, 348]].map(function (q, j) { return p('M' + (q[0] - 10) + ' ' + q[1] + 'h20l-10 20Z', ['#f0b429', '#0f8f8a', '#d63f6a'][j % 3], 'class="ga-sway"'); }).join('');
    // the player's tokens on a mat
    s += p('M388 648L412 602H568L592 648Z', '#0c5f66') + p('M396 642L416 607H564L584 642Z', 'none', 'stroke="#f0b429" stroke-width="3"') + K('tok', (function () { var o = ''; for (var j = 0; j < 20; j++) { var x = 424 + j % 5 * 28, y = 634 - Math.floor(j / 5) * 9; o += '<g class="ga-f">' + e(x, y, 13, 6, '#a86a0c') + e(x, y - 3, 13, 6, '#f5b82e') + e(x, y - 3, 8, 3.4, '#ffd873') + '</g>'; } return o; })());
    // the people playing
    var tag = function (t, w) { return r(-w / 2, 8, w, 25, '#1b2c44', 6) + '<text y="26" text-anchor="middle" font-family="Inter,sans-serif" font-size="16" font-weight="700" fill="#fff">' + t + '</text>'; };
    s += K('sanjay', P(0, 0, 1.74, { wear: 'shirt', a: '#22a06b', b: '#334155', skin: 2, hair: 'thin', specs: 1, L: [6, -46], R: [-6, -44] }) + tag('Sanjay', 68)) + K('pooja', P(0, 0, 1.74, { wear: 'salwar', a: '#e0366b', b: '#ffe4ec', t: '#ffc2d4', skin: 1, hair: 'long', R: [15, -74], glad: 1 }) + tag('Pooja', 62)) + K('arun', P(0, 0, 1.74, { wear: 'kurta', a: '#e9a23b', b: '#fff', skin: 3, hair: 'mop' }) + tag('Arun', 54));
    s += K('you', P(0, 0, 1.96, { wear: 'kurta', a: '#2458c7', b: '#f8fafc', skin: 2, hair: 'short', R: [12, -48] }) + tag('You', 48));
    s += K('dust', '<g opacity=".32">' + k.wash(0, 0, 960, 720, ['#8a6a78', '#c39a7c', '#b98a60']) + '</g>' + l('M-20 300Q220 270 420 312T900 296M60 420Q300 392 520 430T980 408M-20 610Q200 586 420 622T860 604', '#ffe9cc', 5, 'opacity=".5" stroke-dasharray="120 60"'), O);
    s += K('spark', [[660, 352], [784, 350], [640, 420], [804, 404], [722, 326]].map(function (q) { return p('M' + q[0] + ' ' + (q[1] - 12) + 'l4 8l8 4l-8 4l-4 8l-4 -8l-8 -4l8 -4Z', '#ffe07a'); }).join(''), O);
    k.lamp(203, 440, 130); k.lamp(740, 430, 150); k.lamp(486, 228, 150); k.lamp(490, 622, 90);
    return s;
  },
  update: function (s, h) {
    var me = this, near = me.odds.reduce(function (a, b) { return Math.abs(b - s.odds) < Math.abs(a - s.odds) ? b : a; }), go = s.at !== '', AR = s.loss;
    me.odds.forEach(function (q) { h.show('o' + q, q === near); }); h.text('val', s.val); h.show('tag', !!s.val);
    // the green part starts at the top, under the pointer; a poorer outcome brings the red part there
    me.turn = s.spin ? (me.turn || 0) + 1 : me.turn || 0; h.move('disc', 0, 0, 1, me.turn * 1080 + (s.win === false ? 180 : 0));
    h.move('sanjay', go ? 112 : 300, go ? 640 : 634); h.move('pooja', go ? 838 : 660, go ? 640 : 634); h.move('arun', go ? (AR ? 632 : 330) : 760, go ? 632 : 640);
    h.move('you', s.at === 'safe' ? 224 : s.at === 'risky' ? 728 : 380, go ? 658 : 652);
    h.count('tok', Math.max(0, Math.min(20, Math.round(s.tok / 50)))); h.show('dust', s.loss && !s.done); h.show('spark', s.win === true);
    return 'A fair beside a desert town at sunset, with a big wheel turning behind two stalls. The left stall gives a fixed amount' + (s.val ? ' of ' + s.val + ' tokens' : '') + '. The right stall has a wheel that is ' + s.odds + ' per cent green. ' + (go ? 'You stand at the ' + (s.at === 'safe' ? 'fixed stall' : 'wheel') + '. Sanjay is at the fixed stall, Pooja at the wheel and Arun at the ' + (AR ? 'wheel' : 'fixed stall') + '.' : 'The four players stand between them.') + (s.loss && !s.done ? ' Dust is blowing across the ground.' : '') + ' You have ' + s.tok + ' tokens on your mat.';
  }
});
