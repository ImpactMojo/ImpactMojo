/* The drawing kit for the simulations: people, trees, houses, water, sky and
   light as plain SVG strings, and the small frame that puts a scene on a page
   and tells it what has happened in the game.

   A scene lives in js/game-art-<name>.js and calls
     GameArt.scene('name', { draw: function (k) { return '<g>…'; },
                             update: function (s, root, k) { … } });
   A game calls GameArt.set({ … }) with whatever changed. Nothing here touches
   the rules of a game, and nothing here calls Math.random. */
(function () {
  'use strict';
  var N = function (v) { return Math.round(v * 10) / 10; };
  var at = function (x, y, s, sy) { return ' transform="translate(' + N(x) + ' ' + N(y) + ')' + (s === undefined || (s === 1 && sy === undefined) ? '' : ' scale(' + s + (sy === undefined ? '' : ' ' + sy) + ')') + '"'; };
  // mix a colour towards black (f<0) or white (f>0)
  function tint(c, f) {
    if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    var n = parseInt(c.slice(1), 16), t = f < 0 ? 0 : 255, a = Math.abs(f);
    var m = function (v) { return Math.round(v + (t - v) * a); };
    return '#' + (0x1000000 + (m(n >> 16) << 16) + (m(n >> 8 & 255) << 8) + m(n & 255)).toString(16).slice(1);
  }
  // a repeatable stream of numbers, so a scene is the same every time
  function rng(seed) { var a = seed; return function () { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; }
  var p = function (d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + (x ? ' ' + x : '') + '/>'; };
  var l = function (d, c, w, x) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round"' + (x ? ' ' + x : '') + '/>'; };
  var r = function (x, y, w, h, f, q, z) { return '<rect x="' + N(x) + '" y="' + N(y) + '" width="' + N(w) + '" height="' + N(h) + '" fill="' + f + '"' + (q ? ' rx="' + q + '"' : '') + (z ? ' ' + z : '') + '/>'; };
  var c = function (x, y, q, f, z) { return '<circle cx="' + N(x) + '" cy="' + N(y) + '" r="' + N(q) + '" fill="' + f + '"' + (z ? ' ' + z : '') + '/>'; };
  var e = function (x, y, a, b, f, z) { return '<ellipse cx="' + N(x) + '" cy="' + N(y) + '" rx="' + N(a) + '" ry="' + N(b) + '" fill="' + f + '"' + (z ? ' ' + z : '') + '/>'; };
  var g = function (inner, x) { return '<g' + (x ? ' ' + x : '') + '>' + inner + '</g>'; };
  var ids = 0;

  var SKIN = ['#5f3a22', '#7d4f2e', '#99653c', '#b57f52', '#cf9f73'];
  var HAIR = '#1d1719', GREY = '#b9b8bd';

  // the elbow or knee between two points, for limbs of length a and b
  function joint(x1, y1, x2, y2, a, b, bend) {
    var dx = x2 - x1, dy = y2 - y1, d = Math.max(1, Math.min(a + b - .2, Math.sqrt(dx * dx + dy * dy)));
    var t = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - t * t));
    var ux = dx / d, uy = dy / d;
    return [x1 + ux * t - uy * h * bend, y1 + uy * t + ux * h * bend];
  }

  /* One person, 100 units tall with their feet at x,y. Everything has a default.
     d facing (1 right, -1 left), skin 0-4, wear, a b t (main, second and third
     colour), hair, L R (hands, in body units), bL bR (which way the elbow goes),
     feet, sit ('floor','chair','squat'), kid, old, back, turn, glad, extra (drawn
     in the hands' coordinates, in front), under (drawn behind). */
  function person(x, y, s, o) {
    o = o || {};
    var sk = SKIN[o.skin === undefined ? 2 : o.skin], wear = o.wear || 'kurta', a = o.a || '#2563eb', b = o.b || '#f1f5f9', t = o.t || '#f59e0b';
    var fem = /sari|salwar|frock/.test(wear), sw = o.kid ? 7.6 : fem ? 7.6 : 9.4, turn = o.turn === undefined ? 1.7 : o.turn, down = 0;
    var ad = tint(a, -.22), bd = tint(b, -.14), out = '', legs = '', body = '', head = '';
    var skirt = /sari|lungi|frock|dhoti/.test(wear), F = o.feet || [-4.4, 4.4];
    if (o.sit === 'floor') down = 41; else if (o.sit === 'chair') down = 20; else if (o.sit === 'squat') down = 30;
    var shoe = o.shoe || (o.bare ? sk : '#4a3428');

    // legs
    var lower = wear === 'sari' ? a : wear === 'lungi' || wear === 'dhoti' || wear === 'shirt' || wear === 'coat' || wear === 'frock' ? b : b;
    var ld = tint(lower, -.18);
    if (o.sit === 'floor') {
      legs = p('M-19 -3Q-21 -14 -7 -15L8 -15Q21 -14 19 -3Q10 1 0 0Q-10 1 -19 -3Z', lower) + l('M-13 -4Q0 -11 13 -4', ld, 1.6) + e(-13, -1.6, 4.4, 2.4, sk) + e(12, -1.6, 4.4, 2.4, sk);
    } else if (o.sit === 'chair') {
      legs = skirt ? p('M-8 -36L8 -36Q19 -33 19 -25L18 -4L3 -4L4 -20L-8 -20Z', lower) + l('M9 -27L10 -5', ld, 1.4) + e(8, -1.6, 4.6, 2.2, shoe) + e(16, -1.6, 4.6, 2.2, shoe)
        : l('M-2 -28L13 -27L11 -4', ld, 8) + l('M0 -28L17 -26L16 -4', lower, 8) + e(14, -1.8, 5, 2.4, shoe) + e(19, -1.8, 5, 2.4, shoe);
    } else if (o.sit === 'squat') {
      legs = skirt ? p('M-10 -24Q-13 -4 -7 -3L10 -3Q19 -10 14 -25Z', lower) + l('M4 -20Q9 -12 7 -4', ld, 1.4) + e(1, -1.6, 4.4, 2.2, sk) + e(9, -1.6, 4.4, 2.2, sk)
        : l('M-3 -18L11 -26L4 -4', ld, 7.4) + l('M0 -17L15 -25L9 -4', lower, 7.4) + e(7, -1.8, 5, 2.3, shoe) + e(12, -1.8, 5, 2.3, shoe);
    } else if (wear === 'sari' || wear === 'frock') {
      var hem = wear === 'frock' ? -24 : -3, f0 = F[0], f1 = F[1];
      if (wear === 'frock') legs = l('M-3 -30L' + f0 + ' -4', sk, 4.6) + l('M3 -30L' + f1 + ' -4', sk, 4.6);
      legs += e(f0 + 1.6, -1.6, 4, 2, shoe) + e(f1 + 1.6, -1.6, 4, 2, shoe);
      if (wear === 'sari') legs += p('M-7.4 -58Q-12.6 -34 ' + N(f0 - 7) + ' ' + hem + 'Q' + N((f0 + f1) / 2) + ' ' + (hem + 2.6) + ' ' + N(f1 + 7) + ' ' + hem + 'Q12.6 -34 7.4 -58Z', a)
        + p('M7.4 -58Q12.6 -34 ' + N(f1 + 7) + ' ' + hem + 'L' + N(f1 + 1) + ' ' + (hem + 1) + 'Q7 -34 3 -58Z', ad, 'opacity=".55"')
        + l('M-1 -52Q-2 -28 -3.5 -5M2 -52Q2 -28 1.5 -5M-4 -50Q-6 -28 -7.5 -6', ad, .9, 'opacity=".8"')
        + l('M' + N(f0 - 6.6) + ' ' + (hem - 1.4) + 'Q' + N((f0 + f1) / 2) + ' ' + (hem + 1.4) + ' ' + N(f1 + 6.6) + ' ' + (hem - 1.4), t, 1.8);
    } else if (wear === 'lungi' || wear === 'dhoti') {
      legs = l('M-3 -20L' + F[0] + ' -4', sk, 5) + l('M3 -20L' + F[1] + ' -4', sk, 5) + e(F[0] + 1.6, -1.6, 4.4, 2.1, shoe) + e(F[1] + 1.6, -1.6, 4.4, 2.1, shoe)
        + p('M-9 -56Q-11 -34 ' + N(F[0] - 6.6) + ' -14Q0 -11 ' + N(F[1] + 6.6) + ' -14Q11 -34 9 -56Z', b) + p('M9 -56Q11 -34 ' + N(F[1] + 6.6) + ' -14L' + N(F[1] + 1) + ' -13Q6 -34 4 -56Z', bd)
        + (wear === 'lungi' ? l('M-9.8 -42Q0 -39 10.4 -42M-10.4 -30Q0 -27 11 -30M-10.6 -20Q0 -17 11 -20M-3 -54L-4 -13M3.4 -54L4.4 -13', tint(b, -.32), .9, 'opacity=".75"') : l('M-4 -52Q-1 -32 -5 -14M2 -52Q3 -32 0 -13', bd, 1.1));
    } else {
      var w = wear === 'salwar' ? 8.4 : 7.4, hy = -50, k0 = joint(-3.2, hy, F[0], -4, 23, 24, -.35), k1 = joint(3.2, hy, F[1], -4, 23, 24, -.35);
      legs = l('M-3.2 ' + hy + 'L' + N(k0[0]) + ' ' + N(k0[1]) + 'L' + F[0] + ' -5', ld, w) + l('M3.2 ' + hy + 'L' + N(k1[0]) + ' ' + N(k1[1]) + 'L' + F[1] + ' -5', lower, w)
        + e(F[0] + 1.8, -1.8, 4.8, 2.3, shoe) + e(F[1] + 1.8, -1.8, 4.8, 2.3, shoe);
    }

    // arms
    var sat0 = !!o.sit;
    var top = wear === 'sari' ? b : a, S = -75.5, sl = o.sleeve === undefined ? (/kurta|coat|salwar/.test(wear) ? 1.72 : .78) : o.sleeve;
    function arm(sx, H, bend, shade) {
      var q = joint(sx, S, H[0], H[1], 15.6, 15, bend), col = shade ? tint(sk, -.16) : sk, cl = shade ? tint(top, -.24) : top, o2 = '';
      o2 += l('M' + N(sx) + ' ' + S + 'L' + N(q[0]) + ' ' + N(q[1]) + 'L' + N(H[0]) + ' ' + N(H[1]), col, 4.5) + c(H[0], H[1], 2.7, col);
      var ex = q[0], ey = q[1];
      if (sl <= 1) o2 += l('M' + N(sx) + ' ' + S + 'L' + N(sx + (ex - sx) * sl) + ' ' + N(S + (ey - S) * sl), cl, 6.4);
      else o2 += l('M' + N(sx) + ' ' + S + 'L' + N(ex) + ' ' + N(ey) + 'L' + N(ex + (H[0] - ex) * (sl - 1)) + ' ' + N(ey + (H[1] - ey) * (sl - 1)), cl, 6);
      return o2;
    }
    var L = o.L || (sat0 ? [-8, -56] : [-sw - 4.4, -46.6]), R = o.R || (sat0 ? [12, -55] : [sw + 4.8, -46.4]);
    var back = arm(-sw + 1.2, L, o.bL === undefined ? 1 : o.bL, 1), front = arm(sw - 1.2, R, o.bR === undefined ? -1 : o.bR, 0);

    // clothes above the waist
    var W = sw, tor = function (y2, wd, col) { return p('M' + -W + ' -76Q' + -W + ' -79.6 -3.4 -80.6L3.4 -80.6Q' + W + ' -79.6 ' + W + ' -76L' + N(W - .6) + ' -60Q' + N(W - 1) + ' -56 ' + wd + ' ' + y2 + 'Q0 ' + (y2 + 2.4) + ' ' + -wd + ' ' + y2 + 'Q' + N(-W + 1) + ' -56 ' + N(-W + .6) + ' -60Z', col); };
    var side = function (y2, wd, col) { return p('M' + W + ' -76L' + N(W - .6) + ' -60Q' + N(W - 1) + ' -56 ' + wd + ' ' + y2 + 'L' + N(wd - 5) + ' ' + (y2 + 1.4) + 'Q' + N(W - 6) + ' -58 ' + N(W - 3.4) + ' -78.6Z', col, 'opacity=".5"'); };
    var sat = !!o.sit, hemK = sat ? -50 : wear === 'salwar' ? -27 : -31;
    if (wear === 'kurta' || wear === 'salwar') body = tor(hemK, sat ? 9 : 11, a) + side(hemK, sat ? 9 : 11, ad) + l('M0 -80L0 -66', ad, 1.1) + (sat ? '' : l('M-' + 10.6 + ' ' + (hemK - 1.2) + 'Q0 ' + (hemK + 1.4) + ' 10.6 ' + (hemK - 1.2), wear === 'salwar' ? t : ad, 1.4));
    else if (wear === 'coat') body = tor(sat ? -50 : -34, sat ? 9 : 10.6, a) + side(sat ? -50 : -34, sat ? 9 : 10.6, tint(a, -.1)) + p('M-3.4 -80.6L0 -64L3.4 -80.6Z', t) + l('M0 -64L0 -36', tint(a, -.16), 1) + r(3, -62, 4, 4.4, tint(a, -.1));
    else if (wear === 'sari') {
      body = tor(-57, 7.4, b) + p('M-7.8 -62Q-1 -66 3.4 -80.8L8.2 -78.6Q9.4 -66 8 -56L-7.6 -55Z', a) + l('M-7.8 -62Q-1 -66 3.4 -80.8', t, 1.7) + l('M-4 -58Q4 -64 6.4 -78', ad, .9, 'opacity=".8"');
      out += p('M4 -80Q12 -72 11 -42L5.4 -40Q7 -62 1 -78Z', ad);
    } else if (wear === 'frock') body = tor(-57, 7, a) + (sat ? '' : p('M-7 -58Q-10 -40 -12.6 -26Q0 -22.6 12.6 -26Q10 -40 7 -58Z', a) + p('M7 -58Q10 -40 12.6 -26L6 -24.4Q5 -42 3 -58Z', ad, 'opacity=".5"')) + l('M-4 -80Q0 -76 4 -80', t, 1.6);
    else body = tor(sat ? -50 : -51, 8.8, a) + side(sat ? -50 : -51, 8.8, ad) + l('M0 -78L0 -53', ad, 1) + p('M-4 -81L0 -76.6L4 -81Z', tint(a, .3));
    if (wear === 'salwar') body += p('M-8 -79Q0 -62 8 -79.6L5.4 -81Q0 -69 -5 -81Z', t) + l('M7.4 -79Q10 -66 9 -52', t, 3);
    if (o.stole) body += l('M-6.4 -80Q-9 -66 -7.6 -50', o.stole, 3.4) + l('M6.4 -80Q8.6 -70 7 -58', o.stole, 3.4);
    if (o.old && !fem) body += '';

    // head
    var hc = o.hc || (o.old ? GREY : HAIR), h = o.hair || (fem ? 'bun' : 'short'), hx = turn;
    head = l('M0 -80L0 -85', tint(sk, -.14), 5);
    if (h === 'bun') head += c(-5.6 - hx * .3, -90, 3.7, hc);
    if (h === 'plait') head += l('M-4.6 -90Q-9 -80 -7 -66', hc, 3) + c(-7, -65, 1.6, t);
    if (h === 'long') head += p('M-7.4 -92Q-9 -78 -6 -75L6 -75Q8.6 -80 7.2 -92Z', hc);
    if (h === 'scarf') head += p('M-8.4 -90Q-9 -101.6 0 -101.8Q9 -101.6 8.6 -89Q10 -79 8 -75Q0 -71 -8.4 -75Q-10.4 -80 -8.4 -90Z', t);
    if (h === 'pallu') head += p('M-8 -90Q-9 -101.4 0 -101.6Q8.4 -101.4 8 -91Q8 -82 9.6 -77L-8 -72Q-10 -82 -8 -90Z', a);
    head += c(-6 - hx * .1, -90, 1.6, tint(sk, -.1));
    head += p('M-6.3 -92Q-6.4 -99.4 0 -99.4Q6.4 -99.4 6.4 -92Q6.4 -83.2 .6 -82.6Q-5.6 -83 -6.3 -92Z', sk);
    if (o.back) head += c(0, -92, 6.9, h === 'bald' ? sk : hc);
    else {
      var lx = hx - 2.6, rx = hx + 2.5, ey = -91.2;
      head += (o.shut ? l('M' + N(lx - 1) + ' ' + ey + 'q1 .8 2 0M' + N(rx - 1) + ' ' + ey + 'q1 .8 2 0', '#22181a', .8) : c(lx, ey, .82, '#22181a') + c(rx, ey, .82, '#22181a'))
        + l('M' + N(lx - 1.3) + ' -93.6q1.2 -.8 2.4 -.2M' + N(rx - 1) + ' -93.8q1.2 -.6 2.4 .2', o.old ? '#8d8a8f' : '#2b2022', .7)
        + l('M' + N(hx + .2) + ' -90.6q.9 1.8 -.3 2.4', tint(sk, -.26), .75)
        + l('M' + N(hx - 1.7) + ' -86.2q1.7 ' + (o.glad ? 1.7 : o.glum ? -.7 : .8) + ' 3.4 0', tint(sk, -.5), .85);
      if (o.old) head += l('M' + N(lx - 2.6) + ' -90q-.8 .8 -.6 1.4M' + N(hx - 2.6) + ' -87.4q-.6 1 .2 1.8', tint(sk, -.22), .6);
      if (o.beard) head += p('M-6 -90Q-5.8 -82 .6 -80.4Q6.6 -82 6.3 -90Q5 -86.8 ' + N(hx + 2) + ' -87.2L' + N(hx - 2) + ' -87.2Q-4 -86.6 -6 -90Z', hc) + l('M' + N(hx - 1.5) + ' -85.6q1.5 .7 3 0', tint(sk, -.3), .9);
      if (o.tache) head += l('M' + N(hx - 2) + ' -87.4q2 -1.2 4 0', hc, 1.2);
      if (o.specs) head += '<g fill="none" stroke="#2b2f3a" stroke-width=".7"><circle cx="' + N(lx) + '" cy="' + ey + '" r="2"/><circle cx="' + N(rx) + '" cy="' + ey + '" r="2"/><path d="M' + N(lx + 2) + ' ' + ey + 'h' + N(rx - lx - 4) + '"/></g>';
      if (o.bindi) head += c(hx + .1, -94.6, .62, '#b91c1c');
    }
    if (h === 'short' || h === 'mop') head += p('M-6.8 -90.6Q-8 -101 .2 -101.4Q8 -101.2 6.8 -91.4Q6.4 -95.4 4 -96.4Q-1 -95 -4.8 -96Q-6 -94 -6.8 -90.6Z', hc);
    if (h === 'mop') head += p('M-6.6 -94Q0 -90.6 6.6 -95L6 -99L-6 -99Z', hc);
    if (h === 'thin') head += p('M-6.8 -89.4Q-8 -95 -5.4 -97.4Q-5.6 -93 -5.4 -89.6ZM6.6 -91Q7.4 -95 5.4 -97.6Q5.6 -94 6 -91Z', hc);
    if (h === 'bun' || h === 'plait' || h === 'long') head += p('M-6.9 -89.6Q-8.2 -101 .2 -101.2Q8 -101 6.8 -90.4Q6.2 -95.4 1.6 -98Q-4.6 -96 -6.9 -89.6Z', hc);
    if (h === 'scarf') head += p('M-7.6 -90Q-8 -100.6 .2 -100.8Q8 -100.6 7.6 -90Q7 -96.4 .4 -97Q-6.4 -96.4 -7.6 -90Z', t) + l('M-7 -86Q-4 -79 1.6 -79.6Q6.4 -80 7.4 -86', tint(t, -.2), 1.4);
    if (h === 'pallu') head += p('M-6.8 -91Q-7 -99.2 .4 -99.6Q6.8 -99.2 6.6 -92Q5 -96.6 1.4 -97.8Q-4 -96.4 -6.8 -91Z', o.old ? GREY : HAIR) + p('M-7.6 -88Q-8.6 -101 .2 -101.2Q8.4 -101 7.6 -88Q7.6 -97.8 .4 -98.9Q-7 -97.8 -7.6 -88Z', a) + l('M-7.4 -88Q-7 -97.9 .4 -98.9Q7.4 -97.9 7.4 -88', t, 1);
    if (h === 'turban') head += p('M-8 -93Q-9.4 -103 0 -104Q9.6 -103 8.2 -93.6Q0 -98.4 -8 -93Z', t) + l('M-7.4 -95Q0 -103 7 -100M-6 -99Q2 -99 7.6 -95.4', tint(t, -.2), 1);
    if (h === 'cap') head += p('M-6.8 -95Q-6.4 -101.6 .2 -101.8Q6.8 -101.6 6.8 -95.4Q0 -97.6 -6.8 -95Z', t) + p('M-6.8 -89.6L-6.8 -95L-5 -95.4Q-5.6 -92 -6.8 -89.6Z', hc);
    if (h === 'topi') head += p('M-6.6 -95.6L-5 -102.6Q1 -104.6 5.6 -101.6L6.8 -95.4Q0 -97.4 -6.6 -95.6Z', t) + p('M-6.8 -89.6L-6.8 -95.6L-4.8 -95.8Q-5.6 -92 -6.8 -89.6Z', hc) + l('M-3 -101L-2 -97M2 -102L2.4 -97.6', tint(t, -.3), 1);
    if (h === 'hat') head += p('M-13 -95Q0 -99 13 -95L4 -103.6Q0 -106 -4 -103.6Z', t) + l('M-12 -95Q0 -98.4 12 -95', tint(t, -.25), 1);
    if (h === 'hard') head += p('M-8 -94.4Q-7.6 -103.4 .2 -103.6Q8 -103.4 9.6 -94.4Q0 -97 -8 -94.4Z', t) + l('M-1 -103Q1 -100 0 -97', tint(t, -.2), 1.2);
    if (o.mask) head += p('M' + N(hx - 5.4) + ' -89.4Q' + N(hx) + ' -91 ' + N(Math.min(6.2, hx + 4.8)) + ' -89.4L' + N(Math.min(5, hx + 3.6)) + ' -84.4Q' + N(hx) + ' -82.6 ' + N(hx - 4.4) + ' -84.6Z', o.mask);
    if (o.kid) head = '<g transform="translate(0 25) scale(1.31)">' + head + '</g>';
    if (o.nod) head = '<g transform="rotate(' + o.nod + ' 0 -82)">' + head + '</g>';

    var up = (o.behind || '') + out + (o.armsBack ? back + front : back) + body + (o.armsBack ? '' : (o.headFirst ? '' : '')) + head + (o.armsBack ? '' : front) + (o.extra || '');
    if (o.lean) up = '<g transform="rotate(' + o.lean + ' 0 -50)">' + up + '</g>';
    var all = (o.noShade ? '' : e(1, 0, sat ? 19 : 13, 3, '#0b1530', 'opacity=".16"')) + (o.under || '');
    all += o.sit === 'floor' ? '<g transform="translate(0 ' + down + ')">' + up + '</g>' + legs : legs + (down ? '<g transform="translate(0 ' + down + ')">' + up + '</g>' : up);
    return '<g' + (o.id ? ' data-k="' + o.id + '"' : '') + (o.cls ? ' class="' + o.cls + '"' : '') + ' transform="translate(' + N(x) + ' ' + N(y) + ') scale(' + N(s * 100) / 100 * (o.d || 1) + ' ' + N(s * 100) / 100 + ')">' + all + '</g>';
  }

  // ---------- places ----------
  // a blend from top to bottom; stops are colours, evenly spaced unless given as [at, colour, opacity]
  function blend(stops, x2, y2) {
    var id = 'ga' + (++ids);
    return ['<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 === undefined ? 1 : y2) + '">' + stops.map(function (s, i) {
      var a = typeof s === 'string' ? [i / (stops.length - 1), s] : s;
      return '<stop offset="' + a[0] + '" stop-color="' + a[1] + '"' + (a[2] === undefined ? '' : ' stop-opacity="' + a[2] + '"') + '/>';
    }).join('') + '</linearGradient>', 'url(#' + id + ')'];
  }
  function wash(x, y, w, h, stops, z) { var b = blend(stops); return b[0] + r(x, y, w, h, b[1], 0, z); }
  // a soft round light
  function glow(x, y, q, col, op) { var id = 'ga' + (++ids); return '<radialGradient id="' + id + '"><stop offset="0" stop-color="' + col + '" stop-opacity="' + (op || .5) + '"/><stop offset=".45" stop-color="' + col + '" stop-opacity="' + (op || .5) * .38 + '"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></radialGradient>' + c(x, y, q, 'url(#' + id + ')'); }
  function sun(x, y, q, col) { col = col || '#ffd873'; return glow(x, y, q * 3.4, col, .7) + c(x, y, q, tint(col, .35)); }
  function moon(x, y, q) { return glow(x, y, q * 3, '#dbe6ff', .35) + c(x, y, q, '#f4f1de') + c(x + q * .3, y - q * .25, q * .18, '#ddd8bd') + c(x - q * .32, y + q * .2, q * .25, '#ddd8bd'); }
  function stars(n, w, h, seed) { var R = rng(seed || 7), o = ''; while (n--) o += c(R() * w, R() * h, .7 + R() * 1.1, '#fff', 'opacity="' + N(.4 + R() * .6) + '"'); return o; }
  function cloud(x, y, s, f, z) {
    f = f || '#ffffff';
    return '<g' + at(x, y, s) + (z ? ' ' + z : '') + '>' + p('M-62 14Q-78 13 -76 1Q-73 -12 -55 -11Q-50 -31 -28 -30Q-14 -48 8 -38Q26 -42 33 -24Q52 -29 58 -11Q78 -9 74 6Q72 14 58 14Z', f)
      + p('M-62 14Q-78 13 -76 3Q-60 6 -40 4Q-10 9 18 3Q48 8 75 1Q74 14 58 14Z', tint(f, -.1), 'opacity=".5"') + '</g>';
  }
  function birds(x, y, s, col) { return '<g' + at(x, y, s) + '>' + l('M0 0q5 -6 9 0q5 -6 10 -1M26 -12q4 -5 7 0q4 -5 8 -1M34 8q4 -5 7 0q4 -5 8 -1', col || '#334155', 1.8) + '</g>'; }
  function palm(x, y, h, o) {
    o = o || {};
    var lean = o.lean === undefined ? 18 : o.lean, G = o.leaf || '#2f7d4f', T = o.trunk || '#8a6a4a', tx = lean, ty = -h, s = '', i;
    s += p('M-5 0Q-2 ' + N(-h * .5) + ' ' + N(tx - 2.4) + ' ' + ty + 'L' + N(tx + 2.4) + ' ' + ty + 'Q5 ' + N(-h * .5) + ' 6 0Z', T) + p('M1 0Q3 ' + N(-h * .5) + ' ' + N(tx + .6) + ' ' + ty + 'L' + N(tx + 2.4) + ' ' + ty + 'Q5 ' + N(-h * .5) + ' 6 0Z', tint(T, -.25));
    for (i = 1; i < h / 13; i++) { var q = i * 13 / h, bx = tx * q * q; s += l('M' + N(bx - 3.6) + ' ' + N(-h * q) + 'q3.6 1.8 7.4 0', tint(T, -.3), 1); }
    var fr = function (a, len, col) {
      var ex = Math.cos(a) * len, ey = Math.sin(a) * len, dr = len * .5;
      return p('M' + N(tx) + ' ' + ty + 'Q' + N(tx + ex * .5) + ' ' + N(ty + ey - 9) + ' ' + N(tx + ex) + ' ' + N(ty + ey + dr) + 'Q' + N(tx + ex * .62) + ' ' + N(ty + ey + 5) + ' ' + N(tx + ex * .1) + ' ' + N(ty + 4) + 'Z', col)
        + l('M' + N(tx) + ' ' + ty + 'Q' + N(tx + ex * .5) + ' ' + N(ty + ey - 4) + ' ' + N(tx + ex * .94) + ' ' + N(ty + ey + dr * .82), tint(col, .25), .9, 'opacity=".7"');
    };
    var ln = o.span || h * .42;
    [[3.5, .9, -.25], [-.36, .9, -.25], [2.5, .92, -.15], [.64, .92, -.15], [3.05, 1, 0], [.1, 1, 0], [3.9, .92, .1], [-.76, .92, .1], [4.4, .8, .16], [-1.25, .8, .16]].forEach(function (f) { s += fr(f[0], ln * f[1], tint(G, f[2])); });
    if (o.nuts !== false) s += c(tx - 4, ty + 4, 3.4, '#8a5a2b') + c(tx + 3.4, ty + 5, 3.4, '#a16b35') + c(tx, ty + 7, 3.2, '#7a4d23');
    return '<g' + at(x, y) + '>' + s + '</g>';
  }
  function tree(x, y, s, o) {
    o = o || {};
    var G = o.leaf || '#3f8f55', T = o.trunk || '#6f4e37', d = tint(G, -.26), h = tint(G, .2);
    var bare = l('M0 0Q-2 -40 -1 -66M-1 -44Q-14 -58 -28 -72M-1 -52Q12 -64 27 -78M-1 -64Q-4 -82 -12 -98M-1 -64Q6 -84 12 -102M-20 -66Q-28 -74 -40 -78M18 -71Q28 -76 40 -84', T, 4.4) + l('M0 0Q-2 -30 -1 -56', T, 9);
    if (o.bare) return '<g' + at(x, y, s) + '>' + e(0, 0, 26, 4, '#0b1530', 'opacity=".14"') + bare + '</g>';
    return '<g' + at(x, y, s) + '>' + e(4, 0, 46, 5, '#0b1530', 'opacity=".14"') + bare
      + p('M-58 -62Q-70 -84 -50 -98Q-48 -122 -22 -124Q-6 -146 18 -132Q42 -136 48 -112Q68 -102 60 -80Q64 -60 42 -56Q26 -44 4 -52Q-18 -42 -34 -52Q-52 -50 -58 -62Z', d)
      + p('M-56 -74Q-62 -92 -44 -101Q-42 -121 -20 -121Q-5 -139 16 -127Q36 -128 40 -110Q54 -100 46 -86Q34 -74 18 -80Q2 -68 -16 -76Q-34 -64 -56 -74Z', G)
      + p('M-40 -98Q-34 -114 -18 -114Q-6 -128 10 -121Q0 -112 -10 -110Q-18 -98 -40 -98ZM14 -104Q26 -112 34 -102Q28 -94 14 -96Z', h, 'opacity=".75"') + (o.top || '') + '</g>';
  }
  function bush(x, y, s, f) { f = f || '#4c9a5b'; return '<g' + at(x, y, s) + '>' + p('M-30 0Q-38 -14 -24 -20Q-18 -34 -2 -28Q12 -36 20 -22Q36 -18 30 0Z', tint(f, -.2)) + p('M-28 -6Q-32 -16 -20 -20Q-14 -31 -1 -26Q10 -31 16 -20Q6 -12 -6 -14Q-16 -4 -28 -6Z', f) + '</g>'; }
  function grass(x, y, s, f) { return '<g' + at(x, y, s) + '>' + l('M-8 0Q-9 -8 -13 -12M-3 0Q-3 -10 -5 -16M2 0Q3 -10 6 -15M7 0Q9 -7 14 -10', f || '#3f8f55', 2.2) + '</g>'; }
  // a house front with a shaded side; kind: 'tile','flat','thatch','tin'
  function house(x, y, w, h, o) {
    o = o || {};
    var W = o.wall || '#f3d9b1', q = o.side === undefined ? w * .28 : o.side, dk = tint(W, -.2), s = '', R = o.roof || '#b4532f', k = o.kind || 'tile', rh = o.rise || h * .42;
    s += e(w / 2 + q / 2, 1, w / 2 + q / 2 + 7, 4, '#0b1530', 'opacity=".14"') + r(0, -h, w, h, W) + (q ? p('M' + w + ' ' + -h + 'l' + q + ' 0L' + (w + q) + ' -3L' + w + ' 0Z', dk) : '') + r(0, -6, w, 6, o.plinth || tint(W, -.3));
    if (k === 'flat') s += r(-4, -h - 9, w + q + 8, 10, tint(W, -.1)) + r(-4, -h - 9, w + 4, 10, tint(W, .18)) + r(0, -h + 1, w, 4, '#0b1530', 0, 'opacity=".12"');
    else {
      var ov = 9;
      s += p('M' + -ov + ' ' + (-h + 4) + 'L' + N(w * .14) + ' ' + -(h + rh) + 'L' + N(w * .86 + q) + ' ' + -(h + rh) + 'L' + (w + q + ov) + ' ' + (-h + 2) + 'L' + w + ' ' + (-h + 4) + 'Z', R)
        + p('M' + N(w * .86 + q) + ' ' + -(h + rh) + 'L' + (w + q + ov) + ' ' + (-h + 2) + 'L' + (w + 3) + ' ' + (-h + 4) + 'Z', tint(R, -.22)) + r(-1, -h + 4, w + 1, 5, '#0b1530', 0, 'opacity=".16"');
      var i, n = Math.max(3, Math.round(w / (k === 'thatch' ? 9 : 13))), ln = '';
      for (i = 1; i < n; i++) { var u = i / n; ln += 'M' + N(-ov + (w + ov) * u) + ' ' + (-h + 3) + 'L' + N(w * .14 + (w * .72 + q) * u) + ' ' + -(h + rh - 1); }
      s += l(ln, tint(R, k === 'tin' ? .28 : -.16), k === 'thatch' ? .9 : 1.3, 'opacity=".7"');
      if (k === 'tile') s += l('M' + N(-ov + (w * .14 + ov) * .5) + ' ' + N(-h - rh * .48) + 'L' + N(w * .93 + q) + ' ' + N(-h - rh * .48), tint(R, -.16), 1.2, 'opacity=".6"') + l('M' + N(w * .14) + ' ' + -(h + rh) + 'L' + N(w * .86 + q) + ' ' + -(h + rh), tint(R, .2), 3);
    }
    (o.doors || [[w * .4, 20, 34]]).forEach(function (d) { s += r(d[0], -d[2], d[1], d[2], d[3] || o.door || '#25607a') + r(d[0], -d[2], d[1] * .5, d[2], '#fff', 0, 'opacity=".1"') + r(d[0] - 2, -d[2] - 3, d[1] + 4, 3, tint(W, -.3)); });
    (o.wins || [[w * .12, h * .72, 14, 15], [w * .74, h * .72, 14, 15]]).forEach(function (v) { s += win(v[0], -v[1], v[2], v[3], o.glass); });
    return '<g' + at(x, y, o.s || 1) + '>' + s + (o.more || '') + '</g>';
  }
  function win(x, y, w, h, glass) { return r(x - 1.6, y - 1.6, w + 3.2, h + 3.2, '#ffffff', 1, 'opacity=".85"') + r(x, y, w, h, glass || '#35506b') + p('M' + N(x) + ' ' + N(y + h) + 'L' + N(x + w * .7) + ' ' + N(y) + 'L' + N(x + w) + ' ' + N(y) + 'L' + N(x + w * .3) + ' ' + N(y + h) + 'Z', '#ffffff', 'opacity=".14"') + r(x + w / 2 - .6, y, 1.2, h, '#ffffff', 0, 'opacity=".8"') + r(x - 3, y + h + 1.4, w + 6, 2.6, '#0b1530', 0, 'opacity=".18"'); }
  function pole(x, y, h, o) { o = o || {}; var C = o.f || '#6b7280'; return '<g' + at(x, y) + '>' + r(-2.4, -h, 4.8, h, C) + r(.4, -h, 2, h, '#0b1530', 0, 'opacity=".2"') + r(-15, -h + 6, 30, 3.4, C) + (o.two ? r(-12, -h + 18, 24, 3, C) : '') + c(-13, -h + 4, 2, '#e2e8f0') + c(13, -h + 4, 2, '#e2e8f0') + '</g>'; }
  function wire(x1, y1, x2, y2, sag) { return l('M' + x1 + ' ' + y1 + 'Q' + (x1 + x2) / 2 + ' ' + ((y1 + y2) / 2 + (sag || 18)) + ' ' + x2 + ' ' + y2, '#334155', 1.1, 'opacity=".7"'); }
  function ripples(x, y, w, h, n, col, seed) { var R = rng(seed || 3), o = '', i; for (i = 0; i < n; i++) { var u = R(), ln = (14 + R() * 34) * (.5 + u); o += 'M' + N(x + R() * (w - ln)) + ' ' + N(y + h * u) + 'q' + N(ln / 2) + ' ' + N(-2 - 3 * u) + ' ' + N(ln) + ' 0'; } return l(o, col || '#ffffff', 2, 'opacity=".35"'); }
  function pot(x, y, s, f) { f = f || '#a8512a'; return '<g' + at(x, y, s) + '>' + p('M-5 -20L5 -20L4 -17Q12 -13 11 -6Q9 0 0 0Q-9 0 -11 -6Q-12 -13 -4 -17Z', f) + p('M3 -17Q12 -13 11 -6Q9 0 2 0Q8 -8 3 -17Z', '#0b1530', 'opacity=".18"') + r(-6, -22, 12, 3, tint(f, .15), 1.4) + '</g>'; }
  function basket(x, y, s, fill) { return '<g' + at(x, y, s) + '>' + (fill || '') + p('M-15 -14L15 -14L11 0L-11 0Z', '#c8965a') + l('M-13.6 -9L13.6 -9M-12.4 -4.6L12.4 -4.6M-8 -14L-6 0M0 -14L0 0M8 -14L6 0', '#94683a', 1.2) + l('M-15.6 -14L15.6 -14', '#e2b77c', 2.6) + '</g>'; }
  function sack(x, y, s, f) { f = f || '#d9c39a'; return '<g' + at(x, y, s) + '>' + p('M-12 0Q-15 -16 -7 -26L7 -26Q15 -16 12 0Q0 3 -12 0Z', f) + p('M5 -26L7 -26Q15 -16 12 0L6 1Q10 -14 5 -26Z', '#0b1530', 'opacity=".14"') + l('M-7 -25Q0 -22 7 -25', tint(f, -.35), 1.6) + '</g>'; }
  var beast = function (x, y, s, d) { return '<g transform="translate(' + N(x) + ' ' + N(y) + ') scale(' + s * (d || 1) + ' ' + s + ')">'; };
  function goat(x, y, s, f, d) { f = f || '#f1ece2'; return beast(x, y, s, d) + e(2, 0, 24, 3, '#0b1530', 'opacity=".14"') + l('M-13 -16L-14 -1M-8 -15L-7 -1M9 -15L8 -1M14 -16L15 -1', tint(f, -.3), 3.2) + p('M-18 -26Q-20 -14 -10 -14L12 -14Q19 -16 18 -26Q10 -31 -8 -30Q-15 -30 -18 -26Z', f) + p('M12 -24L20 -38Q23 -42 28 -39L34 -34Q34 -31 30 -31L25 -31L20 -20Z', f) + l('M23 -40Q20 -46 15 -46M-18 -26Q-23 -28 -22 -22', tint(f, -.4), 2.2) + p('M22 -38Q17 -36 15 -33Q20 -33 23 -36Z', tint(f, -.2)) + c(28, -36, 1, '#22181a') + '</g>'; }
  function cow(x, y, s, f, d) { f = f || '#efe7da'; return beast(x, y, s, d) + e(2, 0, 46, 5, '#0b1530', 'opacity=".14"') + l('M-28 -30L-29 -2M-18 -28L-17 -2M20 -28L19 -2M30 -30L31 -2', tint(f, -.24), 6.4) + p('M-38 -54Q-42 -28 -26 -27L28 -26Q40 -30 38 -52Q30 -62 18 -58Q-6 -60 -26 -60Q-36 -60 -38 -54Z', f) + p('M16 -58Q22 -68 30 -60L38 -50Z', f) + p('M28 -56L44 -70Q50 -74 56 -70L64 -58Q64 -52 58 -52L50 -54L38 -36Z', f) + l('M46 -71Q42 -82 48 -86M54 -71Q56 -82 62 -84', '#5b4a3a', 3) + p('M44 -68Q35 -68 33 -62Q40 -60 46 -64Z', tint(f, -.2)) + c(53, -64, 1.6, '#22181a') + p('M58 -57L65 -56Q64 -51 58 -52Z', tint(f, -.35)) + l('M-38 -52Q-46 -44 -43 -24', tint(f, -.2), 2.6) + p('M-43 -24q-4 8 0 11q4 -3 2 -11Z', '#5b4a3a') + '</g>'; }
  function hen(x, y, s, d) { return beast(x, y, s, d) + l('M-1 -6L-2 0M3 -6L3 0', '#d97706', 1.4) + p('M-13 -16Q-9 -4 2 -5Q10 -6 9 -14L10 -20Q8 -24 5 -21Q3 -14 -4 -14Q-9 -13 -13 -18Z', '#9a3d1c') + p('M5 -21q1 -4 4 -3q2 -1 1 4Z', '#dc2626') + p('M10 -19l4 1l-4 1.4Z', '#f59e0b') + c(8, -19.4, .7, '#111') + '</g>'; }
  // a long open fishing or river boat, afloat at y = 0: f hull, b band
  function boat(f, b, o) {
    o = o || {}; var w = o.w || 96;
    return p('M' + -w + ' -14Q' + N(-w * .5) + ' -5 0 -5Q' + N(w * .55) + ' -6 ' + (w + 6) + ' -32Q' + N(w * .9) + ' 10 ' + N(w * .62) + ' 15L' + N(-w * .74) + ' 15Q' + N(-w * .92) + ' 8 ' + -w + ' -14Z', f)
      + p('M' + N(-w * .96) + ' -3Q' + N(-w * .5) + ' 4 0 4Q' + N(w * .55) + ' 3 ' + N(w * .97) + ' -13L' + N(w * .92) + ' -4Q' + N(w * .55) + ' 9 0 9.6Q' + N(-w * .5) + ' 9.6 ' + N(-w * .92) + ' 4Z', b)
      + p('M' + -w + ' -14Q' + N(-w * .5) + ' -5 0 -5Q' + N(w * .55) + ' -6 ' + (w + 6) + ' -32L' + (w + 2) + ' -24Q' + N(w * .55) + ' -1 0 -1Q' + N(-w * .5) + ' -1 ' + N(-w + 2) + ' -9Z', tint(f, .35));
  }

  // ---------- the frame ----------
  var scenes = {}, live = [], waiting = {};
  function kit() {
    var K = Object.create(window.GameArt); K.lights = '';
    // glows drawn over the evening tint, seen in the dark theme
    K.lamp = function (x, y, q, col) { K.lights += glow(x, y, q * 1.3, col || '#ffd27a', .75); return ''; };
    K.pane = function (x, y, w, h) { K.lights += r(x, y, w, h, '#ffd27a', 0, 'opacity=".85"'); return ''; };
    return K;
  }
  function handle(svg) {
    var memo = {};
    var get = function (id) { return memo[id] || (memo[id] = [].slice.call(svg.querySelectorAll('[data-k="' + id + '"]'))); };
    return {
      svg: svg, get: get,
      show: function (id, v) { get(id).forEach(function (n) { n.style.opacity = v === true ? 1 : v === false ? 0 : v; }); },
      move: function (id, x, y, s, rot) { get(id).forEach(function (n) { n.style.transform = 'translate(' + N(x) + 'px,' + N(y) + 'px)' + (rot ? ' rotate(' + rot + 'deg)' : '') + (s === undefined ? '' : ' scale(' + s + ')'); }); },
      count: function (id, n) { get(id).forEach(function (q) { [].forEach.call(q.children, function (ch, i) { ch.style.opacity = i < n ? 1 : 0; }); }); },
      fill: function (id, col) { get(id).forEach(function (n) { n.style.fill = col; }); },
      text: function (id, v) { get(id).forEach(function (n) { n.textContent = v; }); }
    };
  }
  function mount(el, name) {
    var S = scenes[name]; if (!S || !el) return null;
    var k = kit(), art = S.draw(k), v = S.view || [0, 0, 960, 720], box = ' x="' + v[0] + '" y="' + v[1] + '" width="' + v[2] + '" height="' + v[3] + '"';
    el.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + v.join(' ') + '" preserveAspectRatio="' + (el.getAttribute('data-fit') || S.fit || 'xMidYMid slice') + '" aria-hidden="true" focusable="false" class="ga">' + art + '<rect class="ga-dusk"' + box + ' fill="#7486c6"/><g class="ga-lit">' + k.lights + '</g></svg>';
    var m = { el: el, now: {}, h: handle(el.firstChild), set: function (s) { for (var q in s) m.now[q] = s[q]; var say = S.update && S.update(m.now, m.h, k); if (say) el.setAttribute('aria-label', say); return m; } };
    el.setAttribute('role', 'img');
    m.set(JSON.parse(JSON.stringify(S.start || {})));
    if (window.matchMedia && matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches) {
      var pl = [].slice.call(el.querySelectorAll('[data-depth]')), due = 0;
      if (pl.length) el.addEventListener('pointermove', function (ev) {
        if (due) return; due = requestAnimationFrame(function () {
          due = 0; var b = el.getBoundingClientRect(), dx = (ev.clientX - b.left) / b.width - .5;
          pl.forEach(function (n) { n.style.transform = 'translateX(' + N(-dx * n.getAttribute('data-depth')) + 'px)'; });
        });
      });
    }
    return m;
  }
  function boot() {
    [].forEach.call(document.querySelectorAll('[data-scene]'), function (el) {
      if (el.getAttribute('data-up') || !scenes[el.getAttribute('data-scene')]) return;
      el.setAttribute('data-up', '1'); var m = mount(el, el.getAttribute('data-scene')); live.push(m); m.set(waiting);
    });
  }
  window.GameArt = {
    person: person, tint: tint, rng: rng, p: p, l: l, r: r, c: c, e: e, g: g, at: at, N: N, SKIN: SKIN, joint: joint,
    blend: blend, wash: wash, glow: glow, sun: sun, moon: moon, stars: stars, cloud: cloud, birds: birds, palm: palm, tree: tree, bush: bush, grass: grass,
    house: house, win: win, pole: pole, wire: wire, ripples: ripples, pot: pot, basket: basket, sack: sack, goat: goat, cow: cow, hen: hen, boat: boat,
    // a part the game changes, and a plane that drifts a little with the pointer
    with: function (a, b) { var o = {}, q; for (q in a) o[q] = a[q]; for (q in b) o[q] = b[q]; return o; },
    k: function (id, inner, z) { return '<g data-k="' + id + '" class="ga-m"' + (z ? ' ' + z : '') + '>' + inner + '</g>'; },
    plane: function (depth, inner) { return '<g data-depth="' + depth + '" class="ga-p">' + inner + '</g>'; },
    scene: function (name, S) { scenes[name] = S; boot(); }, mount: mount,
    set: function (s) { for (var q in s) waiting[q] = s[q]; live.forEach(function (m) { m.set(s); }); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
})();
