/* The Market for Lemons: a used-car yard in Chennai at midday. State: sellers
   (three of {id, name, claim, truth}, left to right as the panel lists them),
   seen (ids whose true quality is known), pick (chosen id), lemon (share of
   purchases that were lemons, 0 to 1). */
GameArt.scene('lemons', {
  start: { sellers: [{ id: 'kavitha', claim: 9, truth: 9 }, { id: 'mohan', claim: 9, truth: 5 }, { id: 'third', name: 'Priya', claim: 7, truth: 7 }], seen: [], pick: '', lemon: 0 },
  draw: function (k) {
    var p = k.p, l = k.l, r = k.r, c = k.c, e = k.e, P = k.person, K = k.k, s = '', O = 'style="opacity:0"', i;
    s += k.wash(0, 0, 960, 430, ['#3fa9d6', '#8ed3e6', '#dff1e6']) + k.glow(220, 70, 260, '#fffbe0', .95) + k.sun(220, 70, 34, '#fffbe6') + '<g class="ga-drift">' + k.cloud(520, 80, 1.1, '#fff', 'opacity=".85"') + k.cloud(820, 130, .8, '#fff', 'opacity=".7"') + '</g>';
    // the city behind: blocks, the lighthouse, a flyover with a bus on it
    s += k.plane(6, [[-10, 250, 90, '#9cc7d3'], [84, 290, 70, '#aed3da'], [160, 230, 74, '#8fbdcb'], [300, 270, 96, '#a7ced7'], [404, 216, 66, '#93c0cd'], [520, 282, 110, '#a9d0d8'], [640, 240, 70, '#97c3d0'], [820, 262, 84, '#a5cdd6'], [900, 220, 80, '#92bfcc']].map(function (q) { var w = '', a, b; for (a = 0; a < 5; a++) for (b = 0; b < Math.floor(q[2] / 22); b++) w += 'M' + (q[0] + 9 + b * 21) + ' ' + (q[1] + 14 + a * 26) + 'h10v13h-10Z'; return r(q[0], q[1], q[2], 200, q[3]) + p(w, '#fff', 'opacity=".35"') + r(q[0] + 10, q[1] - 12, 20, 12, q[3]); }).join('') + p('M742 410V190h34v220Z', '#f8fafc') + [0, 1, 2, 3].map(function (n) { return r(742, 210 + n * 52, 34, 24, '#e2564a'); }).join('') + r(734, 180, 50, 11, '#e2564a') + r(746, 156, 26, 24, '#ffe9a8') + p('M742 156h34l-17 -20Z', '#e2564a'));
    s += r(-10, 352, 980, 17, '#c9bfae') + r(-10, 346, 980, 7, '#e6ddcc') + [60, 240, 420, 600, 780, 940].map(function (x) { return r(x, 369, 22, 70, '#b5aa97') + r(x - 10, 369, 42, 8, '#b5aa97'); }).join('') + '<g transform="translate(520 346)">' + r(0, -44, 128, 38, '#e2564a', 6) + r(6, -38, 116, 15, '#dff1f7', 2) + l('M26 -38v15M46 -38v15M66 -38v15M86 -38v15M106 -38v15', '#e2564a', 3) + r(0, -18, 128, 4, '#fff') + c(26, -5, 8, '#1f2937') + c(100, -5, 8, '#1f2937') + '</g>';
    s += p('M-20 420H980V730H-20Z', '#d9b98c') + p('M-20 420H980V446H-20Z', '#b98f5e') + k.palm(40, 446, 210, { lean: -14, leaf: '#3b9a66', trunk: '#8a6a48' }) + k.palm(912, 450, 236, { lean: 16, leaf: '#46a870', trunk: '#8a6a48' });
    // yard office and wall
    s += r(-10, 406, 980, 40, '#f0e2c6') + r(-10, 402, 980, 7, '#c96b45') + r(96, 330, 170, 116, '#ffd166') + r(88, 320, 186, 13, '#e08a00') + r(110, 352, 60, 44, '#35506b') + r(192, 350, 48, 96, '#0f766e') + r(196, 354, 40, 40, '#bfe3ee') + r(110, 396, 60, 6, '#c98a1c') + P(140, 440, .88, { wear: 'shirt', a: '#f8fafc', b: '#334155', skin: 3, hair: 'thin', old: 1, specs: 1, noShade: 1 }) + r(106, 396, 68, 50, '#ffd166') + r(110, 396, 60, 6, '#c98a1c');
    s += '<g class="ga-sway">' + l('M40 300Q240 362 460 318T930 296', '#475569', 2) + [70, 112, 154, 198, 242, 288, 334, 380, 426, 476, 526, 576, 626, 676, 726, 776, 826, 876].map(function (x, n) { var y = x < 460 ? 306 + 34 * Math.sin((x - 40) / 420 * 3.1) : 316 - 8 * Math.sin((x - 460) / 470 * 3.1) * (1) - (x - 460) * .03; return p('M' + (x - 11) + ' ' + y + 'h22l-11 22Z', ['#e2564a', '#0f8a7a', '#f2b134', '#2563eb', '#c2255c'][n % 5]); }).join('') + '</g>';
    function car(f, dk, old) {
      var g = e(0, 3, 122, 11, '#5c4425', 'opacity=".3"');
      g += old ? p('M-112 -14Q-116 -44 -84 -50L-62 -54Q-46 -92 -8 -94H18Q52 -92 64 -56L92 -52Q114 -46 112 -14Z', f) : p('M-112 -14V-42Q-110 -52 -92 -55L-52 -62Q-30 -92 6 -94H40Q66 -92 82 -60L104 -54Q112 -50 112 -14Z', f);
      g += p('M-112 -28H112V-14H-112Z', dk) + (old ? p('M-50 -56Q-38 -84 -6 -85V-56ZM2 -85H16Q44 -82 53 -56H2Z', '#cfeaf5') : p('M-40 -60Q-22 -85 4 -86V-58ZM12 -86H40Q58 -83 68 -58H12Z', '#cfeaf5')) + p('M-30 -62l18 -20h9l-16 22Z', '#fff', 'opacity=".7"') + l('M4 -54V-16M66 -52V-20', dk, 2) + r(14, -46, 14, 4, '#f8fafc', 2) + r(-112, -44, 13, 11, '#fff6c9', 3) + r(102, -44, 10, 12, '#dc2626', 3) + r(-116, -20, 232, 7, '#cbd5e1', 3);
      return g + [-66, 66].map(function (x) { return c(x, -8, 21, '#1f2937') + c(x, -8, 11, '#cbd5e1') + c(x, -8, 4, '#64748b'); }).join('');
    }
    // the back row: good cars that leave as trust goes
    s += K('back', [[330, '#64748b', '#475569'], [430, '#f8fafc', '#cbd5e1'], [530, '#0e7490', '#155e75'], [630, '#a16207', '#7c4a03'], [730, '#7c3aed', '#5b21b6'], [830, '#16a34a', '#166534']].map(function (q, n) { return '<g class="ga-f"><g transform="translate(' + (q[0] + 14) + ' 472) scale(.44)">' + car(q[1], q[2], n % 2) + '</g></g>'; }).join(''));
    s += l('M96 640L150 500M356 640L372 500M604 640L588 500M864 640L810 500', '#fff', 5, 'opacity=".55"');
    var who = { kavitha: P(0, 0, 1.5, { wear: 'sari', a: '#0f766e', b: '#fde68a', t: '#fde68a', skin: 2, hair: 'bun', bindi: 1, glad: 1, L: [-10, -50], R: [9, -52], extra: r(-13, -64, 23, 17, '#fff', 1) + l('M-9 -59h14M-9 -54h9', '#0f766e', 2) + c(5, -51, 3.4, '#f2b134') }), mohan: P(0, 0, 1.52, { wear: 'shirt', a: '#f2b134', b: '#1f2937', skin: 1, hair: 'short', tache: 1, glad: 1, L: [-20, -70], R: [19, -72] }) };
    var third = [['Priya', { wear: 'salwar', a: '#c2255c', b: '#f8fafc', t: '#fff', skin: 3, hair: 'long', glad: 1 }], ['Raj', { wear: 'kurta', a: '#93c5fd', b: '#f8fafc', skin: 4, hair: 'thin', old: 1, beard: 1 }], ['Zara', { wear: 'salwar', a: '#6d28d9', b: '#e9d5ff', t: '#e9d5ff', skin: 1, hair: 'scarf', glad: 1 }], ['Dev', { wear: 'shirt', a: '#16a34a', b: '#334155', skin: 0, hair: 'mop', specs: 1, L: [-10, -48], extra: r(-15, -58, 9, 15, '#1f2937', 1) }]];
    var C = { kavitha: ['#1c9c8c', '#0f766e', 1], mohan: ['#e2362f', '#a81c1c', 0], third: ['#f4b63a', '#c98a1c', 1] };
    function engine(good) { return p('M-108 -52L-54 -64L-46 -110L-96 -116Z', good) + p('M-104 -50L-54 -61V-46H-104Z', '#334155') + r(-94, -58, 16, 9, '#94a3b8', 2) + r(-74, -61, 14, 11, '#64748b', 2); }
    ['third', 'kavitha', 'mohan'].forEach(function (id) {
      var q = C[id], g = car(q[0], q[1], q[2]);
      g += K('ok-' + id, engine(q[1]) + r(-82, -57, 6, 5, '#5ad08f') + '<g transform="translate(-10 -136)">' + c(0, 0, 23, '#0f8a63') + l('M-10 1l7 8L11 -8', '#fff', 6) + '</g>', O);
      g += K('bad-' + id, engine(q[1]) + '<path class="ga-rise" d="M-84 -66q-16 -16 0 -32t-4 -36M-66 -68q-14 -16 2 -32t-2 -34" fill="none" stroke="#e5e7eb" stroke-width="13" opacity=".85"/>' + e(-66, 6, 44, 8, '#1f2937', 'opacity=".75"') + p('M-88 6q2 -16 22 -16t22 16Z', '#1f2937') + p('M18 -42q14 -8 26 2t22 2q4 10 -10 14t-30 0q-12 -6 -8 -18Z', '#8a4b1f') + p('M-26 -34q8 -6 16 0t8 8q-14 8 -24 0Z', '#8a4b1f') + p('M84 -48q10 -2 16 6l-6 14q-14 -4 -10 -20Z', '#8a4b1f') + '<g transform="translate(-10 -136)">' + p('M0 -26L28 22H-28Z', '#c92a2a', 'stroke="#c92a2a" stroke-width="7" stroke-linejoin="round"') + l('M0 -10V7M0 15v1', '#fff', 6) + '</g>', O);
      g += '<g transform="translate(-6 -66)">' + r(-23, -13, 46, 25, '#fff', 3, 'stroke="#1f2937" stroke-width="1.5"') + '<text class="ga-t" data-k="tag-' + id + '" y="6" font-family="Inter,sans-serif" font-size="17" font-weight="700" text-anchor="middle" fill="#1f2937">9/10</text></g>';
      s += K('car-' + id, '<g transform="scale(1.06)">' + g + '</g>' + '<g transform="translate(92 44)">' + (id === 'third' ? third.map(function (t, n) { return K('t' + n, P(0, 0, 1.5, t[1]), n ? O : ''); }).join('') : who[id]) + '</g>');
    });
    k.lamp(218, 400, 110); k.lamp(500, 480, 190); k.lamp(780, 480, 150);
    // Aisha with her notes, and the buyer who goes to the car that is chosen
    s += P(352, 718, 1.72, { wear: 'salwar', a: '#1e3a8a', b: '#f8fafc', t: '#fff', skin: 1, hair: 'scarf', L: [-6, -48], R: [9, -48], extra: r(-10, -60, 22, 26, '#fef3c7', 1) + l('M-6 -54h14M-6 -48h14M-6 -42h9', '#94a3b8', 1.8) });
    s += K('buyer', P(0, 0, 1.84, { back: 1, wear: 'shirt', a: '#dbe7f7', b: '#475569', skin: 2, hair: 'mop', extra: r(-12, -66, 5, 30, '#7a4d2c') + r(-18, -42, 14, 18, '#a5764a', 2) }));
    return s;
  },
  update: function (s, h) {
    var X = [208, 484, 762], N = ['Priya', 'Raj', 'Zara', 'Dev'], at = 484, bad = 0, ok = 0;
    s.sellers.forEach(function (q, i) {
      h.move('car-' + q.id, X[i], 584);var seen = s.seen.indexOf(q.id) > -1, lie = q.claim > q.truth; h.text('tag-' + q.id, (seen ? q.truth : q.claim) + '/10'); h.show('bad-' + q.id, seen && lie); h.show('ok-' + q.id, seen && !lie); if (seen) lie ? bad++ : ok++;
      if (q.id === 'third') N.forEach(function (n, j) { h.show('t' + j, n === q.name); }); if (s.pick === q.id) at = X[i];
    });
    h.move('buyer', (s.pick ? at - 60 : 620), 716); h.count('back', 6 - Math.round(s.lemon * 5));
    return 'A used-car yard in Chennai at midday. Three sellers stand beside their cars. ' + (ok + bad ? (ok ? ok + (ok === 1 ? ' car has' : ' cars have') + ' passed inspection. ' : '') + (bad ? bad + (bad === 1 ? ' car has' : ' cars have') + ' rust, smoke and a leaking engine. ' : '') : 'Every car looks good from outside. ') + (s.lemon > .4 ? 'Many cars have left the back row.' : 'The back row is full of cars.');
  }
});
