/* Investigations (/DataNotes/): charts, the reader's guess, the assumption each
   reader can change, and the filters on the landing page. Every chart, answer
   and default result is already in the HTML, so the pages read without this. */
(function (root) {
  'use strict';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function group(n, dp) {
    var neg = n < 0, s = Math.abs(n).toFixed(dp || 0).split('.'), a = s[0], tail = a.slice(-3), head = a.slice(0, -3);
    if (head) a = head.replace(/\B(?=(\d\d)+(?!\d))/g, ',') + ',' + tail;
    return (neg ? '\u2212' : '') + a + (s[1] ? '.' + s[1] : '');
  }
  function signed(v, dp) { return (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(dp); }
  var F = {
    p0: function (v) { return v.toFixed(0) + '%'; },
    p1: function (v) { return v.toFixed(1) + '%'; },
    p2: function (v) { return v.toFixed(2) + '%'; },
    inr: function (v) { return '\u20B9' + group(v); },
    cr: function (v) { return '\u20B9' + group(v) + ' cr'; },
    lcr: function (v) { return '\u20B9' + v.toFixed(2) + ' lakh cr'; },
    lakh: function (v) { return v.toFixed(2) + ' lakh'; },
    usd: function (v) { return (v < 0 ? '\u2212' : '') + '$' + Math.abs(v).toFixed(2) + ' bn'; },
    usd1: function (v) { return (v < 0 ? '\u2212' : '') + '$' + Math.abs(v).toFixed(1) + ' bn'; },
    n: function (v) { return group(v); },
    d1: function (v) { return v.toFixed(1).replace('-', '\u2212'); },
    d2: function (v) { return v.toFixed(2).replace('-', '\u2212'); },
    paise: function (v) { return v + ' paise'; },
    s1: function (v) { return signed(v, 1); },
    s2: function (v) { return signed(v, 2); },
    s0: function (v) { return signed(v, 0); },
    su: function (v) { return (v < 0 ? '\u2212' : '+') + '$' + Math.abs(v).toFixed(2) + ' bn'; }
  };
  function f(v, k) { return v === null || v === undefined ? 'not given' : F[k || 'd1'](v); }
  function pct(v, a, b) { return Math.max(0, Math.min(100, 100 * (v - a) / (b - a))).toFixed(2); }

  /* rows: {l label, v value, t tone, n note}. ref: {v, l}. */
  function bars(o) {
    var lo = o.min || 0, hi = o.max, z = +pct(0, lo, hi);
    var h = '<ul class="iv-bars' + (lo < 0 ? ' iv-two' : '') + (o.tight ? ' iv-tight' : '') + '">';
    o.rows.forEach(function (r) {
      var x = +pct(r.v === null ? 0 : r.v, lo, hi), l = Math.min(x, z), w = Math.abs(x - z);
      h += '<li><span class="iv-l">' + esc(r.l) + (r.n ? ' <small>' + esc(r.n) + '</small>' : '') + '</span><span class="iv-t" aria-hidden="true">' +
        '<i class="c-' + (r.t || 'a') + '" style="left:' + l + '%;width:' + w.toFixed(2) + '%"></i>' +
        (lo < 0 ? '<u style="left:' + z + '%"></u>' : '') +
        (o.ref ? '<em style="left:' + pct(o.ref.v, lo, hi) + '%"></em>' : '') + '</span><b>' + f(r.v, o.f) + '</b></li>';
    });
    return h + '</ul>' + (o.ref ? '<p class="iv-ref"><span aria-hidden="true"></span>' + esc(o.ref.l) + '</p>' : '');
  }

  /* Two values on one line. rows: {l, a, b}; al, bl name the two. */
  function pairs(o) {
    var lo = o.min || 0, hi = o.max;
    var h = '<p class="iv-key"><span class="iv-ki"><span class="iv-dot c-b" aria-hidden="true"></span>' + esc(o.al) + '</span> <span class="iv-ki"><span class="iv-dot c-a" aria-hidden="true"></span>' + esc(o.bl) + '</span></p><ul class="iv-bars iv-pairs">';
    o.rows.forEach(function (r) {
      var a = pct(r.a, lo, hi), b = pct(r.b, lo, hi);
      h += '<li><span class="iv-l">' + esc(r.l) + '</span><span class="iv-t" aria-hidden="true"><s style="left:' + Math.min(a, b) + '%;width:' + Math.abs(a - b).toFixed(2) + '%"></s>' +
        '<i class="iv-dot c-b" style="left:' + a + '%"></i><i class="iv-dot c-a" style="left:' + b + '%"></i></span><b><span class="iv-sr">' + esc(o.al) + ' </span>' + f(r.a, o.f) +
        '<span aria-hidden="true"> \u2192 </span><span class="iv-sr">, ' + esc(o.bl) + ' </span>' + f(r.b, o.f) + '</b></li>';
    });
    return h + '</ul>';
  }

  /* One whole cut into parts. rows: {l, v, t}. */
  function split(o) {
    var sum = o.rows.reduce(function (s, r) { return s + r.v; }, 0);
    var h = '<div class="iv-split" aria-hidden="true">' + o.rows.map(function (r) { return '<i class="c-' + r.t + '" style="flex-grow:' + r.v + '"></i>'; }).join('') + '</div><ul class="iv-parts">';
    o.rows.forEach(function (r) {
      h += '<li><span class="iv-sq c-' + r.t + '" aria-hidden="true"></span><b>' + f(r.v, o.f) + '</b> <span>' + esc(r.l) + (o.share ? ', ' + (100 * r.v / sum).toFixed(1) + '%' : '') + '</span></li>';
    });
    return h + '</ul>';
  }

  /* One hundred marks, n of them filled. */
  function hundred(o) {
    var h = '<div class="iv-hundred" aria-hidden="true">';
    for (var i = 0; i < 100; i++) h += '<i' + (i < o.v ? ' class="c-' + (o.t || 'a') + '"' : '') + '></i>';
    return h + '</div><p class="iv-key"><span class="iv-ki"><span class="iv-dot c-' + (o.t || 'a') + '" aria-hidden="true"></span>' + esc(o.on) + '</span> <span class="iv-ki"><span class="iv-dot c-o" aria-hidden="true"></span>' + esc(o.off) + '</span></p>';
  }

  function frame(cls, w, h, inner) { return '<svg class="' + cls + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  function line(o) {
    function draw(cls, W, H, L, R, step) {
      var T = 26, B = 34, n = o.x.length, lo = o.min || 0, hi = o.max;
      var X = function (i) { return L + (W - L - R) * (o.xs ? (o.xs[i] - o.xs[0]) / (o.xs[n - 1] - o.xs[0]) : i / (n - 1)); }, show = cls === 'iv-n' ? o.labn : o.lab, Y = function (v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); }, s = '';
      o.ticks.forEach(function (t) { s += '<line class="g" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '"/><text class="ax" x="' + (L - 8) + '" y="' + (Y(t) + 4.5).toFixed(1) + '" text-anchor="end">' + f(t, o.tf || o.f) + '</text>'; });
      o.x.forEach(function (l, i) { if (show ? show.indexOf(i) > -1 : (n - 1 - i) % step === 0) s += '<text class="ax" x="' + X(i).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="' + (i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle') + '">' + esc(l) + '</text>'; });
      o.series.forEach(function (r) {
        var d = '', last = -1, on = false;
        r.v.forEach(function (v, i) { if (v === null) { if (!o.join) on = false; return; } d += (on ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); on = true; last = i; });
        s += '<path class="ln s-' + r.t + '" d="' + d + '"/>';
        if (o.dots) r.v.forEach(function (v, i) { if (v !== null) s += '<circle class="k-' + r.t + '" r="4" cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '"/>'; });
        s += '<circle class="k-' + r.t + '" r="6" cx="' + X(last).toFixed(1) + '" cy="' + Y(r.v[last]).toFixed(1) + '"/><text class="end" x="' + (X(last) - 2).toFixed(1) + '" y="' + (Y(r.v[last]) + (r.dy || -14)).toFixed(1) + '" text-anchor="end">' + f(r.v[last], o.f) + '</text>';
      });
      return frame(cls, W, H, s);
    }
    var many = o.x.length;
    return '<p class="iv-key">' + o.series.map(function (r) { return '<span class="iv-ki"><span class="iv-dot c-' + r.t + '" aria-hidden="true"></span>' + esc(r.n) + '</span>'; }).join(' ') + '</p>' +
      draw('iv-w', 1120, 400, o.pad || 62, 14, many > 14 ? 2 : 1) + draw('iv-m', 640, 370, o.pad || 62, 10, many > 14 ? 4 : many > 7 ? 2 : 1) + draw('iv-n', 350, 300, o.padn || 50, 8, many > 14 ? 5 : many > 7 ? 3 : many > 4 ? 2 : 1);
  }
  function scatter(o) {
    function draw(cls, W, H, L, small) {
      var T = 18, B = 50, R = 18, s = '';
      var X = function (v) { return L + (W - L - R) * (v - o.x0) / (o.x1 - o.x0); }, Y = function (v) { return T + (H - T - B) * (1 - (v - o.y0) / (o.y1 - o.y0)); };
      o.yt.forEach(function (t) { s += '<line class="g" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '"/><text class="ax" x="' + (L - 8) + '" y="' + (Y(t) + 4.5).toFixed(1) + '" text-anchor="end">' + f(t, o.yf || 'n') + '</text>'; });
      o.xt.forEach(function (t, i) { if (!small || i % 2 === 0) s += '<text class="ax" x="' + X(t).toFixed(1) + '" y="' + (H - 28) + '" text-anchor="middle">' + f(t, o.xf || 'n') + '</text>'; });
      s += '<text class="ax" x="' + ((L + W - R) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(o.xl) + '</text>';
      if (o.y0 < 0) s += '<line class="z" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '"/>';
      if (o.xr) s += '<line class="z" y1="' + T + '" y2="' + (H - B) + '" x1="' + X(o.xr).toFixed(1) + '" x2="' + X(o.xr).toFixed(1) + '"/>';
      o.pts.forEach(function (p) {
        s += '<circle class="pt k-' + (p.t || 'a') + '" r="' + (small ? 5.5 : 7.5) + '" cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '"/>';
      });
      /* a label takes the first of four places where it covers no point and no other label */
      var took = o.pts.map(function (p) { return [X(p.x) - 7, Y(p.y) - 7, X(p.x) + 7, Y(p.y) + 7]; });
      o.pts.forEach(function (p) {
        if (!p.lab || (small && p.lab === 2)) return;
        var x = X(p.x), y = Y(p.y), w = p.l.length * (small ? 8 : 8.6);
        [[12, 0, 'start'], [-12, 0, 'end'], [0, -19, 'middle'], [0, 19, 'middle']].some(function (c) {
          var a = c[2] === 'start' ? x + c[0] : c[2] === 'end' ? x + c[0] - w : x - w / 2, b = [a, y + c[1] - 8, a + w, y + c[1] + 8];
          if (b[0] < L || b[2] > W || b[3] > H - B + 6 || took.some(function (t) { return b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]; })) return false;
          took.push(b);
          s += '<text class="pl" x="' + (x + c[0]).toFixed(1) + '" y="' + (y + c[1] + 5).toFixed(1) + '" text-anchor="' + c[2] + '">' + esc(p.l) + '</text>'; return true;
        });
      });
      return frame(cls, W, H, s);
    }
    return '<p class="iv-key iv-yl">' + esc(o.yl) + '</p>' + draw('iv-w', 1120, 460, 52, false) + draw('iv-m', 640, 430, 46, false) + draw('iv-n', 350, 350, 36, true);
  }

  var V = { holds: 'Holds up', partly: 'Partly true', no: 'Does not hold up', unknown: 'Cannot be known from the data' };
  function mark(v) {
    var c = '<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.4"' + (v === 'unknown' ? ' stroke-dasharray="4 3.45"' : '') + '/>';
    if (v === 'holds') c += '<circle cx="12" cy="12" r="5.6" fill="currentColor"/>';
    if (v === 'partly') c += '<path d="M12 6.4a5.6 5.6 0 0 1 0 11.2z" fill="currentColor"/>';
    if (v === 'no') c += '<path d="M5.6 18.4 18.4 5.6" stroke="currentColor" stroke-width="2.4"/>';
    return '<svg class="iv-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + c + '</svg>';
  }
  function result(big, say, v, vs, chart) {
    return '<p class="iv-big">' + big + '</p><p class="iv-say">' + say + '</p>' + (v ? '<p class="iv-turn t-' + v + '">' + mark(v) + '<span>' + vs + '</span></p>' : '') + (chart || '');
  }
  function corr(a, b) {
    var n = a.length, ma = a.reduce(function (s, x) { return s + x; }, 0) / n, mb = b.reduce(function (s, x) { return s + x; }, 0) / n, sab = 0, sa = 0, sb = 0;
    a.forEach(function (x, i) { sab += (x - ma) * (b[i] - mb); sa += (x - ma) * (x - ma); sb += (b[i] - mb) * (b[i] - mb); });
    return sab / Math.sqrt(sa * sb);
  }

  /* ---- data the models use ---- */
  var D = {
    seats: [['Uttar Pradesh', 80, 120, 88, 91, 139], ['Maharashtra', 48, 72, 49, 48, 74], ['West Bengal', 42, 63, 40, 38, 58], ['Bihar', 40, 60, 46, 49, 76], ['Tamil Nadu', 39, 59, 32, 29, 44], ['Madhya Pradesh', 29, 44, 32, 33, 51], ['Karnataka', 28, 42, 27, 26, 40], ['Gujarat', 26, 39, 27, 28, 43], ['Andhra Pradesh', 25, 38, 22, 20, 31], ['Rajasthan', 25, 38, 30, 31, 48], ['Odisha', 21, 32, 18, 18, 27], ['Kerala', 20, 30, 15, 14, 21], ['Telangana', 17, 26, 15, 14, 22]],
    welfare: [['Andhra Pradesh', 49.5, 29690, 39], ['Bihar', 49.8, 11939, 96], ['Chhattisgarh', 50.3, 28377, 124], ['Gujarat', 40.2, 19862, 64], ['Haryana', 38.1, 24945, 94], ['Jharkhand', 54.8, 19459, 82], ['Karnataka', 40.7, 24154, 73], ['Kerala', 32.2, 19817, 24], ['Madhya Pradesh', 44.7, 19995, 135], ['Maharashtra', 40.6, 23812, 37], ['Odisha', 48.3, 29700, 124], ['Punjab', 21.3, 13911, 77], ['Rajasthan', 45.3, 22598, 87], ['Tamil Nadu', 33.6, 21099, 25], ['Telangana', 46.2, 36463, 48], ['Uttar Pradesh', 37.9, 12456, 154], ['Uttarakhand', 40.3, 27469, 99], ['West Bengal', 54.2, 20189, 94], ['Assam', 45.0, 19117, 84]],
    cpi: { 2006: 69.87, 2007: 74.32, 2008: 80.53, 2009: 89.29, 2010: 100, 2011: 108.91, 2012: 119.24, 2013: 131.18, 2014: 139.92, 2015: 146.79, 2016: 154.05, 2017: 159.18, 2018: 165.45, 2019: 171.62, 2020: 182.99, 2021: 192.38, 2022: 205.27, 2023: 216.86, 2024: 227.60, 2025: 233.06 },
    wage: { 2018: 177.64, 2019: 185.25, 2020: 200.51, 2021: 208.45, 2022: 222.18, 2023: 240.21, 2024: 258.93, 2025: 269.44 },
    schemes: [['Jal Jeevan Mission', 67000, 17000, 67670], ['PM Awas Yojana, rural', 54832, 32500, 54917], ['Samagra Shiksha', 41250, 38000, 42100], ['National Health Mission', 37227, 37100, 39390], ['PM Awas Yojana, urban', 25794, 7900, 22025], ['Bharatnet', 22000, 5500, 20000], ['Saksham Anganwadi and POSHAN 2.0', 21960, 20949, 23100], ['Research, Development and Innovation', 20000, 3000, 20000], ['PM Surya Ghar', 20000, 17000, 22000]],
    names: [['Bihar', 6559626, 1786601, 2153343], ['Uttar Pradesh', 28874067, 8428767, null], ['Tamil Nadu', 9737831, 2330624, 2753796], ['Karnataka', 10796339, 819714, 1008000], ['Gujarat', 7373327, 560616, 956121], ['Telangana', 7339235, 531698, 653124], ['Andhra Pradesh', 4489512, 607578, 971745], ['Madhya Pradesh', 4274160, 849082, null], ['Rajasthan', 4184891, 1048605, 1291365], ['Haryana', 3384568, 169638, 468631], ['Kerala', 2408503, 1511292, 1511292], ['Punjab', 2066635, 706292, 797263]],
    top: [['No state top-up', 0], ['Bihar', 1450], ['Uttar Pradesh', 1500], ['West Bengal', 3750], ['Andhra Pradesh', 7000], ['Madhya Pradesh', 7000], ['Telangana', 9150]]
  };

  /* ---- the assumptions a reader can change ---- */
  var M = {
    'who-gains-under-each-delimitation-rule': {
      c: [{ id: 'rule', l: 'Rule for sharing the seats', o: [['1', 'Half as many seats again for every state (the 2026 Act)'], ['2', 'The present 543 seats, shared by the 2011 census'], ['3', 'The present 543 seats, shared by projected 2026 population'], ['4', '816 seats, shared by projected 2026 population']], v: '4' }],
      run: function (s) {
        var k = +s.rule, tot = [543, 824, 543, 543, 816][k], south = ['Tamil Nadu', 'Karnataka', 'Andhra Pradesh', 'Kerala', 'Telangana'];
        var r = D.seats.map(function (x) { return { l: x[0], v: 100 * x[k + 1] / tot - 100 * x[1] / 543, n: x[1] + ' to ' + x[k + 1] + ' seats' }; }).sort(function (a, b) { return b.v - a.v; });
        r.forEach(function (x) { x.t = x.v < 0 ? 'b' : 'a'; });
        var now = 0, then = 0; D.seats.forEach(function (x) { if (south.indexOf(x[0]) > -1) { now += x[1]; then += x[k + 1]; } });
        var d = 100 * then / tot - 100 * now / 543;
        return result(f(100 * then / tot, 'p1'), 'is the share of the House held by the five large southern states under this rule. They hold ' + f(100 * now / 543, 'p1') + ' of it today, with ' + now + ' of 543 seats; here they would have ' + then + ' of ' + tot + '.',
          Math.abs(d) < 0.5 ? 'holds' : 'no', Math.abs(d) < 0.5 ? 'With this rule, the promise that shares stay as they are holds up.' : 'With this rule, the promise that shares stay as they are would not hold up.',
          '<p class="iv-cap">Change in each state\u2019s share of the House, in percentage points</p>' + bars({ rows: r, min: -2.4, max: 2.4, f: 's2', tight: 1 }));
      }
    },
    'do-names-come-back': {
      c: [{ id: 'new', l: 'Of the names added after the draft, how many belong to people who were never on the old roll?', r: [0, 100, 5], v: 30, u: '%' }],
      run: function (s) {
        var g = 13768085, l = 70820990, v = 100 * g * (1 - s.new / 100) / l;
        return result(f(v, 'p1'), 'of the names left off the draft would have come back, in the 25 states and union territories that publish how many names they added. They added 1,37,68,085 names after leaving off 7,08,20,990.', 'unknown', 'No state publishes the share you just chose, which is why the answer stays open.',
          bars({ rows: [{ l: 'Came back, on your assumption', v: v, t: 'a' }, { l: 'Added in total', v: 100 * g / l, t: 'o' }], max: 25, f: 'p1' }));
      }
    },
    'women-and-the-sir': {
      c: [{ id: 'k', l: 'What counts as a woman removed from Bihar\u2019s roll?', o: [['0', 'A name left off the draft roll'], ['1', 'The net fall in the roll, January 2025 to the final roll'], ['2', 'A name deleted between the draft and the final roll']], v: '0' }],
      run: function (s) {
        var a = [[55.4924, 'Women were 36,39,976 of the 65,59,409 names left off for which the lists give a sex.'], [100 * 22.74 / (22.74 + 15.55), 'The roll had 22.74 lakh fewer women and 15.55 lakh fewer men at the end than in January 2025. Additions are already netted off, so this is a change in the size of the roll.'], [53.92, 'Of the 3,66,742 names deleted after the draft, this share were women.']][+s.k];
        return result(f(a[0], 'p1'), a[1], 'holds', 'On every one of the three counts, women are more than half. They were 47.9% of the roll before the revision.', bars({ rows: [{ l: 'Women, on this count', v: a[0], t: 'a' }, { l: 'Women on the roll before', v: 47.8582, t: 'o' }], max: 70, f: 'p1', ref: { v: 50, l: 'The line marks half.' } }));
      }
    },
    'is-the-rise-in-womens-work-paid': {
      c: [{ id: 'h', l: 'Unpaid help in a family farm or business', k: 0, v: 0 }, { id: 'o', l: 'Self-employment, including working alone', k: 1, v: 1 }, { id: 'c', l: 'Casual daily wage work', k: 1, v: 1 }, { id: 'r', l: 'Regular salaried or wage work', k: 1, v: 1 }],
      lead: 'Tick what you would count as paid work.',
      run: function (s) {
        var p = [['h', 'Unpaid family help', 5.23, 11.27], ['o', 'Self-employed', 3.33, 9.42], ['c', 'Casual wage work', 4.46, 5.13], ['r', 'Regular wage work', 3.47, 4.88]], a = 0, b = 0;
        p.forEach(function (x) { if (s[x[0]]) { a += x[2]; b += x[3]; } });
        var d = b - a, sh = 100 * d / 14.2;
        return result(f(d, 's1'), 'points is the rise in the share of women doing work you would count, from ' + f(a, 'd1') + ' to ' + f(b, 'd1') + ' in every 100 women between 2017-18 and 2023-24. That is ' + f(sh, 'p0') + ' of the whole rise of 14.2 points.',
          sh > 90 ? 'holds' : sh > 25 ? 'partly' : 'no', sh > 90 ? 'If all of it counts, the headline rise stands as announced.' : sh > 25 ? 'On this definition, part of the announced rise is paid work.' : 'On this definition, very little of the announced rise is paid work.',
          bars({ rows: p.map(function (x) { return { l: x[1], v: x[3] - x[2], t: s[x[0]] ? 'a' : 'o' }; }), max: 7, f: 's1' }));
      }
    },
    'did-schooling-bring-jobs-in-bangladesh': {
      c: [{ id: 'a', l: 'Which women', o: [['t', 'All women'], ['r', 'Women in villages'], ['u', 'Women in towns and cities']], v: 'u' }, { id: 'y', l: 'Compare 2017 with', o: [['1', '2022'], ['2', '2023'], ['3', '2024']], v: '3' }],
      run: function (s) {
        var q = { t: ['all women', 36.35, 43.35, 41.54, 38.41], r: ['women in villages', 38.56, 51.46, 48.62, 45.35], u: ['women in towns and cities', 31.03, 24.49, 25.11, 22.52] }[s.a], v = q[1 + +s.y], d = v - q[1], y = ['', '2022', '2023', '2024'][+s.y];
        return result(f(d, 's1'), 'points is the change in the share of ' + q[0] + ' who are in the labour force, from ' + f(q[1], 'p1') + ' in 2017 to ' + f(v, 'p1') + ' in ' + y + '.', d > 1 ? 'partly' : 'no', d > 1 ? 'On this comparison more women are in the labour force. The type of work still has to be checked.' : 'On this comparison there is no rise for schooling to explain.',
          bars({ rows: [{ l: '2017', v: q[1], t: 'o' }, { l: y, v: v, t: d < 0 ? 'b' : 'a' }], max: 60, f: 'p1' }));
      }
    },
    'did-remittances-cut-poverty-in-nepal': {
      c: [{ id: 's', l: 'Share of the fall in poverty you put down to money sent home', r: [0, 100, 5], v: 35, u: '%' }],
      run: function (s) {
        var fall = 25.16 - 3.57, p = fall * s.s / 100, w = 3.57 + p;
        return result(f(p, 'd1'), 'percentage points of the 21.6-point fall between 2010-11 and 2022-23 would then come from remittances. Without them poverty would stand at ' + f(w, 'p1') + ' on the old line, where the survey found 3.6%.', s.s >= 50 ? 'holds' : s.s >= 25 ? 'partly' : 'no',
          s.s >= 50 ? 'Remittances would be the main cause. The World Bank\u2019s own estimate, about a third, is lower.' : s.s >= 25 ? 'This is close to the World Bank\u2019s estimate of about a third.' : 'This is below the World Bank\u2019s estimate of about a third.',
          bars({ rows: [{ l: 'Poor in 2010-11', v: 25.16, t: 'o' }, { l: 'Poor in 2022-23 without remittances', v: w, t: 'b' }, { l: 'Poor in 2022-23, as surveyed', v: 3.57, t: 'a' }], max: 28, f: 'p1' }));
      }
    },
    'how-much-debt-relief-did-sri-lanka-get': {
      c: [{ id: 'y', l: 'Count the relief from 2024 to the end of', o: [['2025', '2025'], ['2026', '2026'], ['2027', '2027, when the programme years end'], ['2028', '2028'], ['2030', '2030'], ['2031', '2031']], v: '2027' }],
      run: function (s) {
        var a = [[2024, 2740], [2025, 3232], [2026, 2000], [2027, 2048], [2028, 774], [2029, 571], [2030, 402], [2031, -1436]], t = 0;
        a.forEach(function (x) { if (x[0] <= +s.y) t += x[1]; });
        return result(f(t / 1000, 'usd1'), 'is what the IMF\u2019s year-by-year table adds up to by the end of ' + s.y + '. The ministry\u2019s figure for relief during the programme is over $17 billion.', 'partly', 'The yearly sums are real relief and they are smaller than the headline, because the two are counted over different years.',
          bars({ rows: a.map(function (x) { return { l: String(x[0]), v: x[1] / 1000, t: x[0] > +s.y ? 'o' : x[1] < 0 ? 'b' : 'a' }; }), min: -2, max: 4, f: 'usd1', tight: 1 }));
      }
    },
    'where-did-pakistans-flood-money-go': {
      c: [{ id: 'n', l: 'Money that counts as delivered', o: [['4.69', 'Everything disbursed, oil financing included'], ['2.75', 'Project financing only'], ['0.021', 'Grants only']], v: '2.75' }, { id: 'd', l: 'Measured against', o: [['10.987', 'Everything pledged at Geneva, $10.99 billion'], ['6.4', 'Project pledges only, $6.4 billion'], ['0.54', 'Grant pledges only, $0.54 billion'], ['16.8', 'What rebuilding needs, $16.8 billion']], v: '16.8' }],
      run: function (s) {
        var n = +s.n, d = +s.d, v = 100 * n / d, odd = (n === 0.021) !== (d === 0.54) && (n === 0.021 || d === 0.54), over = v > 100 || (n === 4.69 && d === 6.4);
        return result(over ? 'n/a' : f(v, 'p1'), over ? 'This pairs money of one kind with pledges of another, so the share has no meaning. Choose the same kind on both sides.' : 'had arrived by August 2025 on this reading: $' + n.toFixed(n < 1 ? 3 : 2) + ' billion of $' + d.toFixed(2) + ' billion.', over ? 'unknown' : v > 66 ? 'holds' : v > 40 ? 'partly' : 'no',
          over ? 'The two figures measure different things.' : v > 66 ? 'Most of it would have arrived.' : v > 40 ? 'Roughly half would have arrived.' : odd ? 'Grants are a very small part of the money.' : 'Most of it would still be missing.', over ? '' : bars({ rows: [{ l: 'Delivered', v: n, t: 'a' }, { l: 'Measured against', v: d, t: 'o' }], max: 17, f: 'usd' }));
      }
    },
    'state-welfare-budgets': {
      c: [{ id: 'w', l: 'States in the comparison', o: [['4', 'Kerala, Tamil Nadu, West Bengal and Chhattisgarh only'], ['19', 'All 19 states with a published death rate'], ['18', 'The same, leaving out Punjab']], v: '19' }, { id: 'm', l: 'Spending measured as', o: [['1', 'Share of the state budget'], ['2', 'Rupees for each resident']], v: '1' }],
      run: function (s) {
        var few = ['Kerala', 'Tamil Nadu', 'West Bengal', 'Chhattisgarh'], k = +s.m;
        var r = D.welfare.filter(function (x) { return s.w === '4' ? few.indexOf(x[0]) > -1 : s.w === '18' ? x[0] !== 'Punjab' : true; }), c = corr(r.map(function (x) { return x[k]; }), r.map(function (x) { return x[3]; }));
        var lab = ['Kerala', 'Uttar Pradesh', 'Punjab', 'Madhya Pradesh', 'Telangana', 'Jharkhand', 'Bihar', 'Andhra Pradesh', 'Tamil Nadu'];
        return result(f(c, 'd2'), 'is the correlation between spending and mothers\u2019 deaths across these ' + r.length + ' states. A value near 1 means the two rise together, and a value near 0 means there is no pattern.', c > 0.7 ? 'holds' : c > 0.4 ? 'partly' : 'no', c > 0.7 ? 'With these states the pattern looks strong, and it rests on four points.' : 'With these states there is little pattern to explain.',
          scatter({ x0: k === 1 ? 18 : 10000, x1: k === 1 ? 58 : 38000, y0: 0, y1: 170, xt: k === 1 ? [20, 30, 40, 50] : [10000, 20000, 30000], yt: [0, 50, 100, 150], xf: k === 1 ? 'p0' : 'inr', xl: k === 1 ? 'Social sector share of the state budget, 2025-26' : 'Social sector spending for each resident, 2025-26', yl: 'Mothers who died for every 1,00,000 live births, 2022-24',
            pts: r.map(function (x) { return { l: x[0], x: x[k], y: x[3], t: few.indexOf(x[0]) > -1 ? 'b' : 'a', lab: r.length < 6 || few.indexOf(x[0]) > -1 ? 1 : lab.indexOf(x[0]) > -1 ? 2 : 0 }; }) }));
      }
    },
    'all-the-growth-was-services': {
      c: [{ id: 'y', l: 'Year to test', o: [['0', '2024-25 against 2023-24'], ['1', '2025-26 against 2024-25'], ['2', 'April to November 2026-27 against the same months of 2025-26']], v: '2' }],
      run: function (s) {
        var a = [[0.35, 42.45], [4.08, 30.76], [59.60, 25.77]][+s.y], sh = 100 * a[1] / (a[0] + a[1]);
        return result(f(sh, 'p1'), 'of the growth in exports came from services in this period. Goods added $' + a[0].toFixed(2) + ' billion and services $' + a[1].toFixed(2) + ' billion.', sh > 80 ? 'holds' : 'no', sh > 80 ? 'In this period the claim holds up.' : 'In this period goods brought in most of the growth.', bars({ rows: [{ l: 'Services', v: a[1], t: 'a' }, { l: 'Goods', v: a[0], t: 'b' }], max: 62, f: 'su' }));
      }
    },
    'borrowing-to-pay-for-borrowing': {
      c: [{ id: 'i', l: 'Suppose interest costs come in above or below the estimate by', r: [-40, 40, 5], v: 0, u: '%' }],
      run: function (s) {
        var i = 1403972 * (1 + s.i / 100), b = i + 291796, v = 100 * i / b;
        return result(f(v, 'p1'), 'is interest as a share of new borrowing in 2026-27, if all other spending and revenue stay as budgeted. Interest would be ' + f(i, 'cr') + ' and borrowing ' + f(b, 'cr') + '.', 'holds', 'Interest stays well above half of new borrowing across this whole range.', bars({ rows: [{ l: 'Interest payments', v: i, t: 'b' }, { l: 'New borrowing', v: b, t: 'a' }], max: 2300000, f: 'cr' }));
      }
    },
    'announced-unspent-announced-again': {
      c: [{ id: 't', l: 'Call a scheme left unspent when its budget was revised down by at least', r: [5, 85, 5], v: 40, u: '%' }],
      run: function (s) {
        var r = D.schemes.filter(function (x) { return 100 * (x[1] - x[2]) / x[1] >= s.t; }), be = 0, re = 0, nx = 0;
        r.forEach(function (x) { be += x[1]; re += x[2]; nx += x[3]; });
        return result(String(r.length), 'of the nine largest schemes whose budgets were cut during the year meet your test. ' + (r.length ? 'They were given ' + f(be, 'cr') + ', ended at ' + f(re, 'cr') + ', and were then budgeted ' + f(nx, 'cr') + ' for 2026-27, which is ' + f(100 * nx / be, 'p0') + ' of the first figure.' : ''), 'holds', 'However you set the test, the new budget is close to the old one.',
          pairs({ al: 'Revised estimate 2025-26', bl: 'Budgeted again 2026-27', max: 70000, f: 'cr', rows: r.map(function (x) { return { l: x[0], a: x[2], b: x[3] }; }) }));
      }
    },
    'the-41-percent-that-isnt': {
      c: [{ id: 'p', l: 'Share of all central tax that goes into the pool the states divide', r: [70, 100, 1], v: 85, u: '%' }],
      run: function (s) {
        var v = 0.41 * s.p;
        return result(f(v, 'p1'), 'of all central tax reaches the states as untied money when the pool is ' + s.p + '% of the total. On the ' + f(44.04086, 'lcr') + ' budgeted for 2026-27 that is ' + f(44.04086 * v / 100, 'lcr') + '.', s.p > 98 ? 'holds' : 'no', s.p > 98 ? 'Only if almost everything is shared do the states get 41%.' : 'The states get less than 41% of the tax. The pool averaged 89.2% of it in 2010 to 2015 and 78.3% under the Fifteenth Commission.', bars({ rows: [{ l: 'Reaches the states', v: v, t: 'a' }, { l: 'The rate as announced', v: 41, t: 'o' }], max: 50, f: 'p1' }));
      }
    },
    'honorarium-not-a-wage': {
      c: [{ id: 'h', l: 'Hours worked in a day, for 26 days a month', r: [1, 10, 0.5], v: 4, u: ' hours' }, { id: 's', l: 'State top-up, December 2023', o: D.top.map(function (x) { return [String(x[1]) + (x[0] === 'Madhya Pradesh' ? '.0' : ''), x[0] + (x[1] ? ', ' + F.inr(x[1]) : '')]; }), v: '0' }],
      run: function (s) {
        var m = 4500 + parseFloat(s.s), v = m / (26 * s.h), w = 541 / 8, be = m / (26 * w);
        return result('\u20B9' + v.toFixed(0), 'an hour is what ' + f(m, 'inr') + ' a month comes to. The lowest central minimum wage for unskilled construction work, \u20B9541 for an eight-hour day, is about \u20B968 an hour.', v < w ? 'holds' : 'no', v < w ? 'The pay is below the minimum wage once the day is longer than ' + be.toFixed(1) + ' hours.' : 'With so short a day the hourly rate reaches the minimum wage.', bars({ rows: [{ l: 'Anganwadi worker, for each hour', v: v, t: 'a' }, { l: 'Minimum wage, for each hour', v: w, t: 'o' }], max: Math.max(100, v), f: 'inr' }));
      }
    },
    'the-pension-that-never-got-a-raise': {
      c: [{ id: 'y', l: 'Measure from', o: [2006, 2009, 2012, 2015, 2019, 2022].map(function (y) { return [String(y), String(y)]; }), v: '2006' }],
      run: function (s) {
        var v = 200 * D.cpi[s.y] / D.cpi[2025], need = 200 * D.cpi[2025] / D.cpi[s.y], loss = 100 - v / 2;
        return result(f(v, 'inr'), 'is what \u20B9200 bought in 2025, in the rupees of ' + s.y + '. The pension would have had to be ' + f(need, 'inr') + ' in 2025 to buy the same as in ' + s.y + '.', loss > 60 ? 'holds' : 'partly', 'The loss since ' + s.y + ' is ' + f(loss, 'p0') + '.', bars({ rows: [{ l: 'Paid in 2025', v: 200, t: 'o' }, { l: 'Worth in ' + s.y + ' rupees', v: v, t: 'b' }, { l: 'Needed to keep up', v: need, t: 'a' }], max: 700, f: 'inr' }));
      }
    },
    'the-safety-fund-nobody-spends': {
      c: [{ id: 'k', l: 'Divide the spending by', o: [['0', 'Money set aside, to 2024-25'], ['1', 'Money released, 2021'], ['2', 'Projects approved, money disbursed, 2021'], ['3', 'Projects approved, money used, 2014 to 2021']], v: '3' }],
      run: function (s) {
        var a = [[5846.08, 7712.85, 'released and utilised'], [2871.42, 4087.37, 'utilised'], [3581.11, 9288.45, 'disbursed'], [2989.57, 9549.04, 'utilised']][+s.k], v = 100 * a[0] / a[1];
        return result(f(v, 'p1'), '\u20B9' + group(a[0], 2) + ' crore ' + a[2] + ', out of \u20B9' + group(a[1], 2) + ' crore.', v > 74 ? 'holds' : 'no', v > 74 ? 'This is the figure the ministry gives.' : 'On this base the figure is well below 76%.', bars({ rows: [{ l: 'Spent or sent', v: a[0], t: 'a' }, { l: 'Measured against', v: a[1], t: 'o' }], max: 10000, f: 'cr' }));
      }
    },
    'the-wage-that-ran-to-stand-still': {
      c: [{ id: 'y', l: 'Compare 2025-26 with', o: [2018, 2019, 2020, 2021, 2022, 2023, 2024].map(function (y) { return [String(y), y + '-' + String(y + 1).slice(2)]; }), v: '2018' }],
      run: function (s) {
        var y = +s.y, n = 100 * (D.wage[2025] / D.wage[y] - 1), p = 100 * (D.cpi[2025] / D.cpi[y] - 1), r = 100 * ((1 + n / 100) / (1 + p / 100) - 1), yr = 100 * (Math.pow(1 + r / 100, 1 / (2025 - y)) - 1);
        return result(f(r, 's1') + '%', 'is the change in what a day\u2019s wage buys since ' + y + '-' + String(y + 1).slice(2) + ', which is ' + f(yr, 's1') + '% a year. The wage rose ' + f(n, 'p1') + ' and prices ' + f(p, 'p1') + '.', yr < 1 ? 'holds' : 'partly', yr < 1 ? 'From this year the wage has barely moved.' : 'From this year there is a gain, and it is small.', bars({ rows: [{ l: 'Average wage paid', v: n, t: 'a' }, { l: 'Consumer prices', v: p, t: 'b' }], max: 55, f: 'p1' }));
      }
    },
    'whose-name-on-the-house': {
      c: [{ id: 'a', l: 'Property', o: [['0', 'A house'], ['1', 'Land']], v: '0' }, { id: 's', l: 'Count a woman as an owner when', o: [['0', 'her name is on it alone or with someone else'], ['1', 'it is in her name alone']], v: '1' }],
      run: function (s) {
        var a = [[42.3, 13], [31.7, 8.3]][+s.a], v = a[+s.s];
        return result(f(v, 'p1'), 'of women aged 15 to 49 own ' + ['a house', 'land'][+s.a] + ' on this definition, in the 2019-21 survey.', 'no', 'On every definition here, fewer than half of women own property.', bars({ rows: [{ l: 'Alone or jointly', v: a[0], t: +s.s ? 'o' : 'a' }, { l: 'Alone', v: a[1], t: +s.s ? 'a' : 'o' }], max: 60, f: 'p1', ref: { v: 50, l: 'The line marks half.' } }));
      }
    },
    'thirty-seven-threat-groups': {
      c: [{ id: 'k', l: 'What to count', o: [['0', 'Labels written with a hyphen, such as GTG-16001'], ['1', 'Labels written either way, such as GTG 16005'], ['2', 'Labels, and the biology cases that have no label']], v: '1' }],
      run: function (s) {
        var k = +s.k, r = [['Surveillance', 10], ['Influence operations', 9], ['Cyber operations', 7], ['Illicit distillation', k ? 7 : 4], ['Conventional weapons', 6], ['Biological misuse', k === 2 ? 5 : 0], ['Scams and fraud', 1]], t = r.reduce(function (a, x) { return a + x[1]; }, 0);
        return result(String(t), 'is the total on this way of counting. The report itself gives no total.', 'unknown', 'None of these totals can be turned into a rate, because the report does not say how much activity was examined.', bars({ rows: r.map(function (x) { return { l: x[0], v: x[1], t: 'a' }; }), max: 11, f: 'n', tight: 1 }));
      }
    }
  };

  var api = { bars: bars, pairs: pairs, split: split, hundred: hundred, line: line, scatter: scatter, mark: mark, V: V, M: M, D: D, f: f, esc: esc, corr: corr };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  if (!root.document) return;

  /* ---- on the page ---- */
  var doc = root.document, calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function all(q, n) { return Array.prototype.slice.call((n || doc).querySelectorAll(q)); }

  function guess() {
    var box = doc.querySelector('.iv-guess'); if (!box) return;
    var form = box.querySelector('form'), ans = box.querySelector('.iv-answer'), rng = form.querySelector('input'), out = form.querySelector('output');
    var lo = +rng.min, hi = +rng.max, real = +box.dataset.answer, key = box.dataset.f, you = box.querySelector('.iv-you'), real_ = box.querySelector('.iv-real'), rail = box.querySelector('.iv-rail');
    form.hidden = false; ans.hidden = true; rail.classList.add('iv-ask');
    function show() { out.textContent = f(+rng.value, key); you.style.left = pct(+rng.value, lo, hi) + '%'; }
    you.hidden = false; show();
    rng.addEventListener('input', show);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var g = +rng.value, d = Math.abs(g - real), near = d <= (hi - lo) * 0.05;
      rail.classList.remove('iv-ask'); real_.style.left = pct(real, lo, hi) + '%';
      box.querySelector('.iv-yours').textContent = 'You said ' + f(g, key) + '. ' + (near ? 'That is very close.' : 'The evidence is ' + (real > g ? 'higher.' : 'lower.'));
      ans.hidden = false; form.hidden = true;
      var end = doc.querySelector('.iv-recall'); if (end) { end.textContent = 'You guessed ' + f(g, key) + ' at the start. The evidence says ' + f(real, key) + '.'; end.hidden = false; }
      ans.setAttribute('tabindex', '-1'); ans.focus({ preventScroll: true });
    });
  }

  function model() {
    var box = doc.querySelector('[data-model]'); if (!box) return;
    var m = M[box.dataset.model], form = box.querySelector('form'), out = box.querySelector('.iv-out'), live = box.querySelector('.iv-live'); if (!m) return;
    function read() {
      var s = {}; m.c.forEach(function (c) { var e = form.elements[c.id]; s[c.id] = 'k' in c ? e.checked : c.r ? +e.value : e.value; if (c.r) form.querySelector('[data-for=' + c.id + ']').textContent = String(e.value).replace('-', '\u2212') + c.u; });
      out.innerHTML = m.run(s); return out.querySelector('.iv-turn span');
    }
    form.hidden = false; read();
    form.addEventListener('input', read);
    form.addEventListener('change', function () { read(); live.textContent = out.querySelector('.iv-big').textContent + ' ' + out.querySelector('.iv-say').textContent + ' ' + out.querySelector('.iv-turn').textContent; });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
  }

  function filters() {
    var bar = doc.querySelector('.iv-filter'); if (!bar) return;
    var rows = all('.iv-case'), st = { v: '', c: '', s: '' }, out = doc.querySelector('.iv-count'), none = doc.querySelector('.iv-none');
    var more = doc.querySelector('.iv-all'), list = doc.querySelector('.iv-rows'), few = 8;
    bar.hidden = false;
    all('button[data-v]', bar).forEach(function (b) { var n = rows.filter(function (r) { return !b.dataset.v || r.dataset.v === b.dataset.v; }).length; b.appendChild(doc.createTextNode(' ' + n)); });
    more.addEventListener('click', function () { few = Infinity; go(); });
    function go() {
      var n = 0; rows.forEach(function (r) { var ok = (!st.v || r.dataset.v === st.v) && (!st.c || r.dataset.c === st.c) && (!st.s || r.dataset.s === st.s); r.hidden = !ok; r.classList.toggle('late', ok && n >= few); if (ok) n++; });
      list.parentNode.classList.toggle('iv-short', n > few); more.textContent = 'Show all ' + n + ' cases';
      out.textContent = n === rows.length ? 'All ' + n + ' cases' : n + (n === 1 ? ' case' : ' cases') + ' of ' + rows.length; none.hidden = n > 0;
      all('button[data-v]', bar).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === st.v)); });
      bar.querySelector('[name=c]').value = st.c; bar.querySelector('[name=s]').value = st.s;
    }
    bar.addEventListener('click', function (e) { var b = e.target.closest('button[data-v]'); if (b) { st.v = b.dataset.v; go(); } });
    bar.addEventListener('change', function (e) { if (e.target.name) { st[e.target.name] = e.target.value; go(); } });
    none.querySelector('button').addEventListener('click', function () { st = { v: '', c: '', s: '' }; go(); });
    bar.addEventListener('submit', function (e) { e.preventDefault(); }); go();
  }

  function reveal() {
    if (calm || !root.IntersectionObserver) return;
    var figs = all('.iv-fig,.iv-lead-fig').filter(function (n) { return n.getBoundingClientRect().top > root.innerHeight; });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('iv-wait'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
    figs.forEach(function (n) { n.classList.add('iv-wait'); io.observe(n); });
  }
  function start() { guess(); model(); filters(); reveal(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})(this);
