/* Econ Concepts: a weekly market under a banyan, early in the morning. The
   platform in the middle holds the thing each puzzle is about. State: q (the
   puzzle's own number, 0 to 11, or -1), right (answers right so far, 0 to 12),
   done (puzzles answered), end. */
GameArt.scene('econ', {
  start: { q: -1, right: 0, done: 0 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, s = '', O = 'style="opacity:0"', i;
    s += k.wash(0, 0, 960, 430, ['#7cc3e0', '#c4e4dd', '#ffeab8', '#ffd48a']) + k.glow(700, 330, 330, '#fff3c4', .9) + k.sun(700, 318, 40, '#fff6d6') + '<g class="ga-drift">' + k.cloud(800, 120, 1.1, '#fff', 'opacity=".75"') + k.cloud(560, 60, .7, '#fff', 'opacity=".6"') + '</g>' + k.birds(480, 150, 1, '#4f7d86');
    s += k.plane(5, p('M-20 372Q120 300 250 346T520 330T760 340T980 306V460H-20Z', '#8fc3a4') + p('M-20 402Q160 350 330 386T660 372T980 360V470H-20Z', '#6eae85'));
    s += p('M-20 410Q300 384 980 402V730H-20Z', '#e2c587') + p('M-20 410Q300 384 980 402V436Q500 416 -20 446Z', '#9cc06b');
    for (i = 0; i < 9; i++) s += k.tree(40 + i * 118 + (i % 2) * 22, 424 + (i % 3) * 5, .5 + (i % 3) * .08, { leaf: i % 2 ? '#4f9a63' : '#5fae6d', trunk: '#7d5a3a' });
    s += k.house(742, 372, 150, 74, { wall: '#f3dcb4', roof: '#c96b45', kind: 'tile' });
    s += p('M400 436Q470 560 330 730H700Q580 560 470 434Z', '#efd9a6');
    // the banyan
    s += e(150, 548, 190, 26, '#8b6a35', 'opacity=".28"') + p('M96 556Q116 430 92 300L150 270L214 300Q196 430 226 556Q190 540 162 556Q130 540 96 556Z', '#7b5a3e') + p('M150 270L214 300Q196 430 226 556Q190 540 176 552Q168 420 150 270Z', '#664732') + l('M60 300Q66 430 58 552M36 290Q40 400 34 540M250 300Q246 420 254 552M282 292Q280 380 284 470', '#7b5a3e', 7);
    s += '<g class="ga-sway">' + [[150, 170, 150], [20, 200, 116], [290, 214, 104], [90, 96, 110], [226, 110, 104], [-10, 280, 80], [340, 262, 62]].map(function (q, n) { return c(q[0], q[1], q[2], n % 2 ? '#3f8f58' : '#358050'); }).join('') + [[110, 120, 74], [240, 160, 58], [30, 170, 56], [170, 226, 60], [306, 210, 40]].map(function (q) { return c(q[0], q[1], q[2], '#58a868', 'opacity=".75"'); }).join('') + '</g>';
    // stalls open one by one as answers come right
    var T = [[700, 566, 1, '#0f8a7a', 0], [300, 520, .82, '#e2564a', 1], [836, 520, .86, '#2563eb', 2], [838, 664, 1.16, '#c2255c', 3], [130, 676, 1.18, '#e08a00', 4]];
    var goods = [
      [-52, -18, 14, 48].map(function (x, n) { return k.basket(x, -42, .8, c(-7, -17, 6, ['#e2564a', '#7bb342', '#f2b134', '#7c3aed'][n]) + c(5, -18, 6, ['#f0776c', '#94c758', '#ffd166', '#9a63f0'][n]) + c(-1, -24, 6, ['#e2564a', '#7bb342', '#f2b134', '#7c3aed'][n])); }).join(''),
      [-50, -24, 2, 28, 52].map(function (x, n) { return k.pot(x, -42, .5 + (n % 2) * .12, n % 2 ? '#c96b45' : '#a8532f'); }).join(''),
      r(-60, -54, 38, 12, '#f2b134') + r(-60, -64, 38, 10, '#0f8a7a') + r(-56, -74, 34, 10, '#c2255c') + r(-12, -56, 36, 14, '#7c3aed') + r(-12, -66, 36, 10, '#fde68a') + r(32, -58, 34, 16, '#2563eb'),
      [-48, -14, 22, 54].map(function (x, n) { return p('M' + (x - 14) + ' -42q14 -26 28 0Z', ['#d9480f', '#f2b134', '#7bb342', '#8a4b2a'][n]) + e(x, -42, 16, 4, '#8a5a36'); }).join(''),
      [-50, -22, 6, 34, 58].map(function (x, n) { return e(x, -48, 13, 8, n % 2 ? '#6ba64a' : '#7bb342') + e(x + 4, -57, 11, 7, n % 2 ? '#7bb342' : '#94c758'); }).join('')
    ];
    var keep = [{ wear: 'sari', a: '#f2b134', b: '#c2255c', t: '#c2255c', skin: 2, hair: 'bun', bindi: 1, glad: 1 }, { wear: 'kurta', a: '#f8fafc', b: '#94a3b8', t: '#fff', skin: 1, hair: 'turban', tache: 1, old: 1 }, { wear: 'salwar', a: '#0f766e', b: '#fde68a', t: '#fff', skin: 0, hair: 'scarf', glad: 1 }, { wear: 'shirt', a: '#fb923c', b: '#334155', skin: 4, hair: 'short', glad: 1 }, { wear: 'sari', a: '#7c3aed', b: '#fde68a', t: '#fde68a', skin: 3, hair: 'pallu', old: 1 }];
    function stall(q, n) {
      return '<g transform="translate(' + q[0] + ' ' + q[1] + ') scale(' + q[2] + ')">' + e(0, 4, 104, 12, '#7a5a26', 'opacity=".25"') + r(-84, -176, 6, 180, '#8a5a36') + r(78, -176, 6, 180, '#8a5a36') + P(6, -4, 1.2, keep[q[4]]) + r(-78, -42, 156, 44, '#a5764a') + r(-84, -46, 168, 8, '#c9935e') + goods[q[4]] + p('M-96 -146L-80 -190H80L96 -146Q80 -134 64 -146Q48 -134 32 -146Q16 -134 0 -146Q-16 -134 -32 -146Q-48 -134 -64 -146Q-80 -134 -96 -146Z', q[3]) + p('M-64 -146L-54 -190H-27L-32 -146Q-48 -134 -64 -146ZM0 -146V-190H27L32 -146Q16 -134 0 -146ZM64 -146L54 -190H80L96 -146Q80 -134 64 -146Z', '#fff', 'opacity=".32"') + '</g>';
    }
    k.lamp(520, 480, 170); k.lamp(700, 470, 80); k.lamp(300, 440, 66); k.lamp(836, 440, 66);
    s += K('s1', stall(T[1]), O) + K('s2', stall(T[2]), O) + K('s0', stall(T[0]), O);
    // shoppers behind the platform
    function g(w) { return '<g class="ga-f">' + P(w[0], w[1], w[2], w[3]) + '</g>'; }
    s += K('far', [[430, 494, .9, { wear: 'sari', a: '#dc2626', b: '#fde68a', t: '#fde68a', skin: 1, back: 1, hair: 'bun' }], [610, 490, .88, { wear: 'kurta', a: '#93c5fd', b: '#f8fafc', skin: 3, hair: 'topi', d: -1 }], [386, 498, .92, { wear: 'lungi', a: '#f8fafc', b: '#0f766e', skin: 0, hair: 'cap' }], [566, 484, .82, { wear: 'salwar', a: '#be185d', b: '#fbcfe8', t: '#fff', skin: 2, hair: 'long' }]].map(g).join(''));
    // the platform with the puzzle's own object
    s += e(520, 622, 150, 18, '#7a5a26', 'opacity=".28"') + r(394, 566, 14, 56, '#7b4f2e') + r(632, 566, 14, 56, '#7b4f2e') + p('M392 540H648L672 572H368Z', '#c9935e') + r(368, 572, 304, 16, '#a5764a') + l('M430 541L414 572M476 541L468 572M522 541V572M566 541L574 572M608 541L624 572', '#b27f4c', 2);
    var Q = [
      k.sack(-44, 0, 1.5, '#e6cf9f') + k.sack(34, 0, 1.5, '#dcc08a') + k.sack(-6, 4, 1.7, '#f0dcae') + l('M-6 -30V-46M-6 -36l-7 -6M-6 -36l7 -6', '#c98a1c', 3),
      [-56, 56].map(function (x) { return r(x - 40, -30, 80, 30, x < 0 ? '#0f8a7a' : '#c2255c', 3) + p('M' + (x - 28) + ' -30v-24q14 -14 28 0v24Z', '#b8c4d2') + l('M' + (x) + ' -46q14 2 12 14', '#b8c4d2', 4) + r(x + 12, -42, 9, 12, '#d9845a', 1) + r(x + 24, -42, 9, 12, '#d9845a', 1) + '<path class="ga-rise" d="M' + (x - 14) + ' -66q-7 -9 0 -17t0 -16" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>'; }).join(''),
      [0, 1, 2, 3, 4].map(function (n) { return e(-62, -5 - n * 8, 24, 7, '#c98a1c') + e(-62, -8 - n * 8, 24, 7, '#ffd166'); }).join('') + r(14, -72, 88, 72, '#7c3aed', 6) + p('M14 -72l20 -14h88l-20 14Z', '#9a63f0') + p('M102 -72l20 -14v72l-20 14Z', '#5b21b6') + '<text x="58" y="-18" font-family="Inter,sans-serif" font-size="50" font-weight="700" text-anchor="middle" fill="#fff">?</text>',
      r(-90, -58, 74, 58, '#f8fafc', 5) + p('M-61 -44h16v14h14v14h-14v14h-16v-14h-14v-14h14Z', '#dc2626', 'transform="translate(0 -1)"') + r(6, -58, 30, 58, '#cfe9f5', 5) + r(4, -70, 34, 14, '#2563eb', 3) + r(6, -38, 30, 24, '#fff') + '<g transform="translate(76 -26) rotate(-24)">' + r(-30, -8, 54, 16, '#cfe9f5', 3) + r(-30, -8, 24, 16, '#5fb8f0', 3) + l('M24 0h28M-30 0h-14M-46 -9v18', '#475569', 3) + '</g>',
      [[-84, 1, '#dc2626', 2], [-42, 1, '#0f766e', 3], [0, 1, '#f2b134', 1], [42, -1, '#7c3aed', 4], [84, -1, '#2563eb', 0]].map(function (w, n) { return P(w[0], 0, 1.02, { sit: 'floor', wear: 'sari', a: w[2], b: '#fff', t: '#fde68a', skin: w[3], hair: n % 2 ? 'bun' : 'pallu', d: w[1], glad: n === 2, noShade: 1 }); }).join(''),
      k.basket(0, 0, 2.7, '') + p('M-12 -44Q-26 -66 -6 -78Q16 -92 8 -116L-6 -122Q-30 -118 -26 -136Q-20 -156 0 -152Q30 -146 26 -112Q22 -84 12 -72Q4 -60 14 -44Z', '#4d5b3a') + p('M-24 -138Q-20 -156 0 -152Q22 -148 26 -124Q14 -108 -2 -118Q-24 -122 -24 -138Z', '#64784a') + c(-8, -139, 2.6, '#fff') + l('M-25 -132l-12 3M-37 -129l-5 -3M-37 -129l-4 5', '#dc2626', 2) + l('M-4 -106q8 4 14 0M-2 -96q6 3 12 0', '#c9d3a4', 2.4),
      r(-104, -20, 80, 20, '#c2255c', 6) + r(-98, -38, 72, 18, '#0f8a7a', 6) + r(-92, -56, 62, 18, '#f2b134', 6) + e(-30, -10, 8, 10, '#e06a95') + e(-28, -29, 8, 9, '#3fb09f') + p('M12 -62h84v56h-84Z', '#334155') + r(18, -56, 72, 44, '#8fd0ff') + l('M34 -42l-9 8l9 8M58 -42l9 8l-9 8', '#17406b', 4) + p('M2 -6h104l8 8H-6Z', '#94a3b8'),
      r(-52, -70, 104, 70, '#d9480f', 6) + r(-52, -70, 104, 16, '#f07a3c', 6) + r(-18, -65, 36, 6, '#5b2409', 3) + r(-34, -42, 68, 28, '#fff7e0', 3) + p('M-20 -20v-12l12 -7l12 7v12Z', '#0f766e') + l('M12 -34h16M12 -26h12', '#94a3b8', 3) + e(0, -92, 13, 13, '#ffd166') + e(0, -92, 8, 8, '#f2b134'),
      r(-34, -116, 68, 116, '#1f2937', 11) + r(-28, -106, 56, 92, '#e7f8ee', 3) + r(-22, -98, 34, 14, '#fff', 6) + r(-12, -78, 34, 14, '#a7e8bd', 6) + r(-22, -58, 28, 14, '#fff', 6) + r(-6, -38, 28, 14, '#a7e8bd', 6) + [[-86, -30], [-72, -84], [82, -40], [70, -92]].map(function (q) { return l('M' + (q[0] < 0 ? -36 : 36) + ' ' + (q[1] * .6 - 24) + 'L' + q[0] + ' ' + q[1], '#0f8a63', 3, 'stroke-dasharray="4 5"') + r(q[0] - 9, q[1] - 16, 18, 32, '#1f2937', 4) + r(q[0] - 6, q[1] - 12, 12, 22, '#a7e8bd', 1); }).join(''),
      p('M-104 0L-92 -56h52l12 56Z', '#fff') + l('M-98 -28h64', '#93c5fd', 5) + p('M-84 -56q18 -26 36 0Z', '#f1f5f9') + [[34, -26, '#e2564a'], [58, -30, '#f07a3c'], [84, -24, '#7bb342']].map(function (q) { return c(q[0], q[1], 15, q[2]) + l('M' + q[0] + ' ' + (q[1] - 14) + 'l4 -8', '#3f7d3a', 4); }).join('') + p('M10 -22H108L96 0H22Z', '#b9793f') + l('M14 -11H102', '#8a5a36', 3),
      r(-56, -88, 112, 80, '#fffaf0', 3) + r(-49, -81, 98, 66, 'none', 2, 'stroke="#c98a1c" stroke-width="3"') + l('M-30 -64h60M-36 -50h72M-24 -38h48', '#94a3b8', 4) + c(28, -26, 11, '#dc2626') + p('M22 -18l-5 20l11 -6l10 6l-4 -20Z', '#b91c1c') + p('M-88 -8l34 -13l34 13l-34 13Z', '#1f2937') + p('M-74 -4v14q20 10 40 0v-14l-20 8Z', '#334155') + l('M-24 -8v18', '#f2b134', 3),
      p('M-112 0Q-30 -20 -22 -70H22Q40 -20 112 0Z', '#64748b') + l('M0 -66V0', '#fff', 5, 'stroke-dasharray="10 10"') + '<g transform="translate(38 -8)">' + r(-26, -46, 60, 40, '#e2564a', 6) + r(-20, -40, 14, 14, '#dff1f7') + r(-2, -40, 14, 14, '#dff1f7') + r(16, -40, 14, 14, '#dff1f7') + r(-26, -20, 60, 5, '#ffd166') + c(-12, -4, 8, '#1f2937') + c(20, -4, 8, '#1f2937') + '</g>' + l('M-66 -2V-66', '#7b4f2e', 5) + p('M-100 -82h58l14 12l-14 12h-58Z', '#0f8a63')
    ];
    Q.forEach(function (q, n) { s += K('q' + n, '<g transform="translate(530 560) scale(1.3)">' + e(0, 0, 112, 9, '#7b4f2e', 'opacity=".3"') + q + '</g>', O); });
    s += K('q12', '<g transform="translate(530 560) scale(1.3)">' + e(0, 0, 80, 9, '#7b4f2e', 'opacity=".3"') + l('M0 0V-104M-62 -92H62', '#7b4f2e', 7) + c(0, -104, 7, '#c98a1c') + l('M-62 -92L-86 -36M-62 -92L-38 -36M62 -92L38 -36M62 -92L86 -36', '#8a6a3a', 2) + p('M-90 -36h56q-6 20 -28 20t-28 -20ZM34 -36h56q-6 20 -28 20t-28 -20Z', '#c98a1c') + c(-68, -44, 9, '#e2564a') + c(-54, -44, 9, '#f07a3c') + c(-61, -56, 9, '#e2564a') + r(50, -54, 24, 18, '#475569', 3) + r(57, -61, 10, 8, '#475569', 2) + r(-26, -8, 52, 8, '#7b4f2e', 3) + '</g>');
    s += K('s4', stall(T[4]), O) + K('s3', stall(T[3]), O);
    // the group working out the answer, then the shoppers who gather
    s += P(262, 690, 1.52, { wear: 'salwar', a: '#2563eb', b: '#f8fafc', t: '#fde68a', skin: 3, hair: 'plait', kid: 1, R: [15, -62], glad: 1, bag: 1 }) + P(352, 706, 1.66, { wear: 'shirt', a: '#f8fafc', b: '#1e3a8a', skin: 1, hair: 'mop', kid: 1, back: 1 });
    s += K('near', [[706, 700, 1.7, { wear: 'sari', a: '#0e7490', b: '#fde68a', t: '#f8d66d', skin: 2, hair: 'bun', d: -1, extra: k.basket(-13, -40, .72, c(-4, -16, 5, '#7bb342') + c(5, -16, 5, '#e2564a')) }], [628, 712, 1.72, { wear: 'kurta', a: '#fb923c', b: '#f8fafc', t: '#fff', skin: 1, old: 1, hair: 'thin', beard: 1, d: -1, extra: l('M-15 -46L-19 0', '#7a4d2c', 3) }], [772, 640, 1.4, { d: -1, wear: 'shirt', a: '#16a34a', b: '#334155', skin: 0, hair: 'short' }], [452, 716, 1.74, { wear: 'salwar', a: '#7c3aed', b: '#f8fafc', t: '#fbcfe8', skin: 4, hair: 'long', back: 1 }], [204, 650, 1.02, { kid: 1, wear: 'frock', a: '#dc2626', t: '#fff', skin: 2, hair: 'plait', glad: 1 }]].map(g).join(''));
    return s;
  },
  update: function (s, h) {
    var i, n = s.end ? -1 : s.q; for (i = 0; i < 13; i++) h.show('q' + i, n < 0 ? i === 12 : i === n);
    var open = Math.max(1, Math.min(5, Math.round(s.right * 5 / 10))); for (i = 0; i < 5; i++) h.show('s' + i, s.done || s.end ? i < open : i < 2);
    var idle = !s.done && !s.end; h.count('far', idle ? 1 : Math.min(4, Math.round(s.right * .5))); h.count('near', idle ? 1 : Math.min(5, Math.floor(s.right * .5)));
    var N = ['sacks of wheat', 'two tea stalls side by side', 'a stack of coins beside a closed box', 'a vaccine vial and a medicine box', 'five women sitting together as a savings group', 'a cobra in a basket', 'folded cloth beside a laptop', 'a labelled savings box', 'a phone linked to other phones', 'a sack of sugar beside a tray of vegetables', 'a degree certificate', 'a road with a bus'];
    return 'A weekly market under a banyan tree in the early morning. ' + (n < 0 ? 'A pair of scales stands' : N[n].charAt(0).toUpperCase() + N[n].slice(1) + (/^(two|five|sacks)/.test(N[n]) ? ' stand' : ' stands')) + ' on the platform. ' + (idle ? 'The first stalls are open.' : open + (open === 1 ? ' stall is' : ' stalls are') + ' open.');
  }
});
