/* The Concept explorers landing: one bench, eleven working shapes. Each shape is
   drawn from the data file its own explorer uses, fetched the first time a
   reader picks it. The buttons do everything a click on the drawing does, so
   the drawing is hidden from screen readers and the words beside it are read. */
(function () {
  'use strict';
  var d = document, bench = d.getElementById('bench');
  if (!bench) return;
  var svg = d.getElementById('bench-shape'), ctl = d.getElementById('bench-ctl'), out = d.getElementById('bench-out');
  var tabs = [].slice.call(d.querySelectorAll('.bq')), pick = d.getElementById('bench-pick'), notes = d.querySelectorAll('.bnote');
  var S = {}, cur = null, NS = 'http://www.w3.org/2000/svg';
  var FILE = { wheel: 'fundamentals', ladder: 'ladder', 'power-cube': 'cube', capabilities: 'capabilities', 'gender-needs': 'gender-needs', livelihoods: 'livelihoods', 'social-model': 'social-model', 'results-chain': 'results-chain', empowerment: 'empowerment', 'who-counts': 'whocounts', 'learning-transfer': 'learning-transfer' };
  var loaded = {};
  function need(k, cb) {
    if (loaded[k]) return cb();
    var s = d.createElement('script'); s.src = '/js/' + FILE[k] + '-data.js';
    s.onload = function () { loaded[k] = 1; cb(); };
    s.onerror = function () { if (cur === k) { out.innerHTML = '<p>The drawing could not be fetched. The full explorer has it.</p>'; } };
    d.head.appendChild(s);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function n(v) { return (+v).toFixed(1); }
  function pol(r, a) { a = (a - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; }
  function wedge(r0, r1, a0, a1) { var a = pol(r1, a0), b = pol(r1, a1), c = pol(r0, a1), e = pol(r0, a0); return 'M' + n(a[0]) + ' ' + n(a[1]) + 'A' + r1 + ' ' + r1 + ' 0 0 1 ' + n(b[0]) + ' ' + n(b[1]) + 'L' + n(c[0]) + ' ' + n(c[1]) + (r0 ? 'A' + r0 + ' ' + r0 + ' 0 0 0 ' + n(e[0]) + ' ' + n(e[1]) : '') + 'Z'; }
  function poly(p) { return p.map(function (q) { return n(q[0]) + ',' + n(q[1]); }).join(' '); }
  function lines(t, max) { var o = [], c = ''; String(t).split(' ').forEach(function (w) { if ((c + ' ' + w).trim().length > max && c) { o.push(c); c = w; } else c = (c + ' ' + w).trim(); }); o.push(c); return o; }
  function text(x, y, t, max, cls, lh) { var l = lines(t, max); lh = lh || 17; return '<text class="' + (cls || '') + '" x="' + n(x) + '" y="' + n(y - (l.length - 1) * lh / 2) + '">' + l.map(function (s, i) { return '<tspan x="' + n(x) + '"' + (i ? ' dy="' + lh + '"' : '') + '>' + esc(s) + '</tspan>'; }).join('') + '</text>'; }
  function ev(e) { return e ? '<p class="stat">' + esc(e.stat) + '</p><p>' + esc(e.detail) + '</p><p class="src">' + esc(e.source) + (e.year ? ', ' + esc(e.year) : '') + '</p>' : ''; }
  function group(label, key, items) { return { label: label, key: key, items: items }; }
  function by(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }

  /* Each shape: start state, buttons, drawing (viewBox 560 by 500), words. */
  var SHAPE = {
    wheel: {
      s: { a: 0, r: 'margin' },
      ctl: function (s) { var F = window.FUNDAMENTALS; return [group('Turn to', 'a', F.axes.map(function (a, i) { return [i, a.name]; })), group('Band', 'r', F.RING_ORDER.map(function (r) { return [r, F.RING_LABEL[r]]; }))]; },
      draw: function (s) {
        var F = window.FUNDAMENTALS, R = { power: [46, 104], middle: [104, 160], margin: [160, 236] }, h = '<g transform="translate(280 258)"><path d="M0 -239l-12 -17h24z" class="tick"/><g class="turn" style="transform:rotate(' + (S.wheel.turn || 0) + 'deg)">';
        F.axes.forEach(function (a, i) {
          F.RING_ORDER.forEach(function (r) { var on = i === s.a && r === s.r; h += '<path class="w w-' + r + (i === s.a ? ' near' : '') + (on ? ' on' : '') + '" style="--k:' + a.color + '" data-set="a:' + i + ',r:' + r + '" d="' + wedge(R[r][0], R[r][1], i * 30 - 15, i * 30 + 15) + '"/>'; });
        });
        F.axes.forEach(function (a, i) { var p = pol(199, i * 30); h += '<g transform="translate(' + n(p[0]) + ' ' + n(p[1]) + ')"><g class="keep" style="transform:rotate(' + -(S.wheel.turn || 0) + 'deg)">' + text(0, 4, a.name.replace(/ & .*/, '').replace('Economic position', 'Wealth').replace('Sexual orientation', 'Sexuality'), 11, 'on-c', 14) + '</g></g>'; });
        return h + '</g><circle r="46" class="hub"/>' + text(0, 5, 'Power', 9, 'hubt') + '</g>';
      },
      set: function (s, was) { if (s.a !== was.a) { var t = S.wheel.turn || 0, want = -s.a * 30, dl = ((want - t) % 360 + 540) % 360 - 180; S.wheel.turn = t + dl; } },
      out: function (s) { var a = window.FUNDAMENTALS.axes[s.a], r = a.rings[s.r]; return '<h3>' + esc(a.name) + ': ' + esc(r.short) + '</h3><p>' + esc(r.groups) + '.</p>' + ev(r.evidence[0]); }
    },
    ladder: {
      s: { n: 4 },
      ctl: function () { return [group('Climb to', 'n', window.LADDER.rungs.map(function (r) { return [r.n, r.n + ' ' + r.name]; }))]; },
      draw: function (s) {
        var h = '<path class="rail" d="M118 492L142 12M442 492L418 12"/>';
        window.LADDER.rungs.forEach(function (r) {
          var y = 470 - (r.n - 1) * 57, on = r.n === s.n, w = 128 - (r.n - 1) * -2.9;
          h += '<g data-set="n:' + r.n + '" class="rung' + (on ? ' on' : '') + '" style="--k:' + r.color + '"><rect x="' + n(w) + '" y="' + (y - 34) + '" width="' + n(560 - 2 * w) + '" height="36" rx="6"/>' + '<text class="on-c big" x="280" y="' + (y - 10) + '">' + r.n + '. ' + esc(r.name) + '</text></g>';
          if (on) h += '<g class="man" transform="translate(500 ' + (y - 40) + ')"><circle cy="-6" r="11"/><path d="M-14 42c0-22 5-32 14-32s14 10 14 32z"/><path class="arm" d="M-8 20L-62 14"/></g>';
        });
        return h;
      },
      out: function (s) { var L = window.LADDER, r = L.rungs.filter(function (x) { return x.n === s.n; })[0]; return '<h3>' + esc(r.name) + '</h3><p class="tag">' + esc(L.BANDS[r.band].label) + '. ' + esc(L.BANDS[r.band].note) + '</p><p>' + esc(r.arnstein) + '</p>' + ev(r.evidence[0]); }
    },
    'power-cube': {
      s: { space: 'closed', level: 'national', form: 'hidden' },
      ctl: function () { return window.CUBE.dims.map(function (m) { return group(m.name, m.id, m.cats.map(function (c) { return [c.id, c.name]; })); }); },
      draw: function (s) {
        var C = window.CUBE.dims, at = function (i) { return C[i].cats.map(function (c) { return c.id; }).indexOf(s[C[i].id]); }, sx = at(0), sy = at(1), sz = at(2), u = 74, h = '';
        function P(x, y, z) { return [280 + (x - z) * u * 0.866, 246 + (x + z) * u * 0.5 - y * u]; }
        for (var z = 0; z < 3; z++) for (var y = 0; y < 3; y++) for (var x = 0; x < 3; x++) {
          /* x runs right and front, z runs left and front, y runs up */
          var on = x === sx && y === sy && z === sz, o = on ? 0.06 : 0.05, X = x - 1 + 0, Z = z - 1, Y = y - 1.2;
          var p = function (a, b, c) { return P(X + a, Y + b, Z + c); }, a0 = o, a1 = 1 - o;
          h += '<g class="cb' + (on ? ' on' : '') + (x === sx || y === sy || z === sz ? '' : ' far') + '" data-set="space:' + C[0].cats[x].id + ',level:' + C[1].cats[y].id + ',form:' + C[2].cats[z].id + '">' +
            '<polygon class="top" points="' + poly([p(a0, a1, a0), p(a1, a1, a0), p(a1, a1, a1), p(a0, a1, a1)]) + '"/><polygon class="lf" points="' + poly([p(a0, a0, a1), p(a1, a0, a1), p(a1, a1, a1), p(a0, a1, a1)]) + '"/><polygon class="rt" points="' + poly([p(a1, a0, a0), p(a1, a0, a1), p(a1, a1, a1), p(a1, a1, a0)]) + '"/></g>';
        }
        /* the chosen block is drawn again last, so it shows through the others */
        var q = function (a, b, c) { return P(sx - 1 + a, sy - 1.2 + b, sz - 1 + c); };
        h += '<g class="cb lit"><polygon class="top" points="' + poly([q(0, 1, 0), q(1, 1, 0), q(1, 1, 1), q(0, 1, 1)]) + '"/><polygon class="lf" points="' + poly([q(0, 0, 1), q(1, 0, 1), q(1, 1, 1), q(0, 1, 1)]) + '"/><polygon class="rt" points="' + poly([q(1, 0, 0), q(1, 0, 1), q(1, 1, 1), q(1, 1, 0)]) + '"/></g>';
        return h;
      },
      out: function (s) {
        var C = window.CUBE, names = C.dims.map(function (m) { return by(m.cats, s[m.id]); }), hit = C.cases.filter(function (c) { return c.space === s.space && c.level === s.level && c.form === s.form; });
        return '<h3>' + names.map(function (c) { return esc(c.name); }).join(', ') + '</h3>' + (hit.length ? hit.map(function (c) { return '<p><b>' + esc(c.name) + (c.year ? ' (' + esc(c.year) + ')' : '') + '.</b> ' + esc(c.note) + '</p>'; }).join('') : '<p>None of the eight cases on the full page sits in this block. Think of one from your own work.</p>') + names.map(function (c) { return '<p><b>' + esc(c.name) + '.</b> ' + esc(c.definition) + '</p>'; }).join('');
      }
    },
    capabilities: {
      s: { c: 'schooling' },
      list: function () { return window.CAPABILITIES.chains.filter(function (c) { return /%$/.test(c.headline.stat) && /%$/.test(c.headline.contrast); }); },
      ctl: function () { return [group('Follow', 'c', this.list().map(function (c) { return [c.id, c.name]; }))]; },
      draw: function (s) {
        var c = by(window.CAPABILITIES.chains, s.c), a = parseFloat(c.headline.stat), b = parseFloat(c.headline.contrast), H = 380, B = 452;
        function col(x, v, k) { return '<rect class="ghost" x="' + x + '" y="' + (B - H) + '" width="190" height="' + H + '" rx="10"/><rect class="fillup" style="--k:' + k + '" x="' + x + '" y="' + n(B - H * v / 100) + '" width="190" height="' + n(H * v / 100) + '" rx="10"/>'; }
        return col(56, a, '#0369a1') + col(314, b, '#b45309') + '<path class="drop" d="M250 ' + n(B - H * a / 100 + 3) + 'H282V' + n(B - H * b / 100 - 6) + 'm-9 -12l9 12l9 -12"/>' +
          '<text class="huge" x="151" y="' + (B - H - 18) + '">' + esc(c.headline.stat) + '</text><text class="huge" x="409" y="' + (B - H - 18) + '">' + esc(c.headline.contrast) + '</text><text class="lab" x="151" y="484">What is provided</text><text class="lab" x="409" y="484">' + (s.c === 'toilet' || /no toilet/.test(c.headline.contrastLabel) ? 'Still without it' : 'What people have') + '</text>';
      },
      out: function (s) { var c = by(window.CAPABILITIES.chains, s.c); return '<h3>' + esc(c.name) + '</h3><p>' + esc(c.headline.stat) + ' ' + esc(c.headline.label) + '. ' + esc(c.headline.contrast) + ' ' + esc(c.headline.contrastLabel) + '.</p><p class="tag">What stands in between</p><p>' + esc(c.factors[1].text) + '</p><p class="src">' + esc(c.evidence[0].source) + ', ' + esc(c.evidence[0].year) + '</p>'; }
    },
    'gender-needs': {
      s: { c: 'ujjwala' },
      ctl: function () { return [group('Place', 'c', window.GENDER_NEEDS.cases.map(function (c) { return [c.id, c.name]; }))]; },
      draw: function (s) {
        var G = window.GENDER_NEEDS, X = function (v) { return 60 + v * 4.6; }, Y = function (v) { return 446 - v * 4.2; };
        var h = '<rect class="qd" style="--k:#b45309" x="60" y="236" width="230" height="210"/><rect class="qd" style="--k:#0369a1" x="290" y="236" width="230" height="210"/><rect class="qd" style="--k:#6d28d9" x="60" y="26" width="230" height="210"/><rect class="qd" style="--k:#15803d" x="290" y="26" width="230" height="210"/>';
        h += '<text class="lab st" x="74" y="52">Strategic only</text><text class="lab en" x="506" y="52">Both</text><text class="lab st" x="74" y="434">Neither yet</text><text class="lab en" x="506" y="434">Practical only</text><text class="lab" x="290" y="478">Her day gets lighter &#8594;</text><text class="lab" transform="translate(38 236) rotate(-90)">Her position shifts &#8594;</text>';
        G.cases.forEach(function (c) { var q = by(G.quadrants, c.quadrant); h += '<circle data-set="c:' + c.id + '" class="pt' + (c.id === s.c ? ' on' : '') + '" style="--k:' + q.color + '" cx="' + n(X(c.relief)) + '" cy="' + n(Y(c.shift)) + '" r="' + (c.id === s.c ? 19 : 11) + '"/>'; });
        return h;
      },
      out: function (s) { var c = by(window.GENDER_NEEDS.cases, s.c); return '<h3>' + esc(c.name) + '</h3><p>' + esc(c.what) + '</p><p>' + esc(c.reading) + '</p><p class="src">The position on the chart is a judgement, explained in the full explorer.</p>'; }
    },
    livelihoods: {
      s: { a: 'marginal', b: 1 },
      ctl: function () { return [group('Draw', 'a', window.LIVELIHOODS.cases.map(function (c) { return [c.id, c.name]; }))]; },
      draw: function (s) {
        var L = window.LIVELIHOODS, h = '<g transform="translate(280 262)">', c = by(L.cases, s.a), big = L.cases[2];
        [1, 0.66, 0.33].forEach(function (f) { h += '<polygon class="web" points="' + poly(L.capitals.map(function (k, i) { return pol(200 * f, i * 72); })) + '"/>'; });
        L.capitals.forEach(function (k, i) { var p = pol(200, i * 72), t = pol(224, i * 72); h += '<path class="web" d="M0 0L' + n(p[0]) + ' ' + n(p[1]) + '"/><text class="lab' + (i === 1 || i === 2 ? ' ' : '') + '" x="' + n(t[0]) + '" y="' + n(t[1] + 6) + '">' + esc(k.name) + '</text>'; });
        function P(v) { return poly(L.capitals.map(function (k, i) { return pol(v.assets[k.id] * 2, i * 72); })); }
        if (c !== big) h += '<polygon class="cmp" points="' + P(big) + '"/>';
        return h + '<polygon class="pent" points="' + P(c) + '"/>' + L.capitals.map(function (k, i) { var p = pol(c.assets[k.id] * 2, i * 72); return '<circle class="dot" cx="' + n(p[0]) + '" cy="' + n(p[1]) + '" r="8" style="--k:' + k.color + '"/>'; }).join('') + '</g>';
      },
      out: function (s) { var c = by(window.LIVELIHOODS.cases, s.a); return '<h3>' + esc(c.name) + '</h3>' + (s.a === window.LIVELIHOODS.cases[2].id ? '' : '<p class="tag">The dashed line is a large landholder.</p>') + '<p>' + esc(c.strategy) + '</p><p>' + esc(c.reading) + '</p><p class="src">The size of each asset is a judgement, explained in the full explorer.</p>'; }
    },
    'social-model': {
      s: { d: 'building', off: '' },
      ctl: function (s) { var M = window.SOCIAL_MODEL, D = by(M.domains, s.d); return [group('Try to reach', 'd', M.domains.map(function (x) { return [x.id, x.name]; })), { label: 'Take away a barrier', key: 'off', many: 1, items: D.barriers.map(function (b) { return [b.kind, by(M.kinds, b.kind).name]; }) }]; },
      set: function (s, was) { if (s.d !== was.d) s.off = ''; },
      draw: function (s) {
        var M = window.SOCIAL_MODEL, D = by(M.domains, s.d), off = s.off.split(' '), left = D.barriers.filter(function (b) { return off.indexOf(b.kind) < 0; }).length, h = '<path class="floor" d="M14 440H546"/>';
        h += '<g class="door' + (left ? '' : ' open') + '"><rect x="462" y="250" width="78" height="190" rx="4"/><circle cx="476" cy="348" r="5"/></g>';
        D.barriers.forEach(function (b, i) { var k = by(M.kinds, b.kind), gone = off.indexOf(b.kind) >= 0, H = 90 + b.weight * 2.9, x = 150 + i * 76; h += '<g class="wall' + (gone ? ' gone' : '') + '" data-many="' + b.kind + '" style="--k:' + k.color + '"><rect x="' + x + '" y="' + n(440 - H) + '" width="58" height="' + n(H) + '" rx="4"/><text class="on-c up" transform="translate(' + (x + 35) + ' 426) rotate(-90)">' + esc(k.name) + '</text></g>'; });
        return h + '<g class="who" transform="translate(' + (left ? 78 : 424) + ' 0)"><circle cx="0" cy="316" r="20"/><path d="M-16 342h26v40h30v14H-6z"/><circle class="tyre" cx="2" cy="404" r="34"/><circle class="tyre" cx="44" cy="428" r="10"/></g>';
      },
      out: function (s) {
        var M = window.SOCIAL_MODEL, D = by(M.domains, s.d), off = s.off.split(' '), rest = D.barriers.filter(function (b) { return off.indexOf(b.kind) < 0; });
        return '<h3>' + esc(D.name) + '</h3><p class="stat">' + esc(D.outcome.stat) + '</p><p>' + esc(D.outcome.label) + '.</p>' + (rest.length ? '<p class="tag">In the way</p><p>' + esc(rest[0].text) + '</p>' : '<p class="tag">Every barrier is gone, and the person has not changed.</p><p>' + esc(M.models.social.detail) + '</p>') + '<p class="src">' + esc(D.evidence[0].source) + ', ' + esc(D.evidence[0].year) + '</p>';
      }
    },
    'results-chain': {
      s: { p: 'mgnrega', l: 'outcomes' },
      ctl: function () { var R = window.RESULTSCHAIN; return [group('Programme', 'p', R.programmes.map(function (p) { return [p.id, p.name]; })), group('Link', 'l', R.links.map(function (l) { return [l.id, l.name]; }))]; },
      draw: function (s) {
        var R = window.RESULTSCHAIN, p = by(R.programmes, s.p), h = '';
        R.links.forEach(function (l, i) {
          var st = p.chain[l.id].state, w = R.states[st], y = 58 + i * 96, on = l.id === s.l;
          if (i) h += '<path class="join j-' + st + '" d="M150 ' + (y - 58) + 'V' + (y - 38) + '"/>';
          h += '<g data-set="l:' + l.id + '" class="lk lk-' + st + (on ? ' on' : '') + '" style="--k:' + p.colour + '"><rect x="30" y="' + (y - 38) + '" width="240" height="76" rx="38"/><text class="big" x="150" y="' + (y + 7) + '">' + esc(l.name) + '</text><text class="lab st" x="292" y="' + (y + 6) + '">' + esc(w.short) + '</text></g>';
        });
        return h;
      },
      out: function (s) { var R = window.RESULTSCHAIN, p = by(R.programmes, s.p), l = by(R.links, s.l), c = p.chain[s.l]; return '<h3>' + esc(p.name) + ': ' + esc(l.name.toLowerCase()) + '</h3><p class="tag">' + esc(R.states[c.state].label) + '. ' + esc(l.question) + '</p><p>' + esc(c.detail) + '</p><p class="src">' + esc(c.source) + ', ' + esc(c.year) + '</p>'; }
    },
    empowerment: {
      s: { i: 'flfpr', v: 'a' },
      init: function (s) { s.i = window.EMPOWERMENT.indicators[3].id; },
      ctl: function () { return [group('Indicator', 'i', window.EMPOWERMENT.indicators.map(function (x) { return [x.id, x.name]; })), group('Read it', 'v', [['a', 'As usually quoted'], ['b', 'With its companion']])]; },
      draw: function (s) {
        var x = by(window.EMPOWERMENT.indicators, s.i), b = s.v === 'b', D = b ? x.companion : x.series, m = Math.max.apply(0, x.series.concat(x.companion).map(function (q) { return q.value; })), W = 500 / D.length, w = Math.min(W * 0.72, 120), h = '<path class="floor" d="M24 420H536"/>';
        D.forEach(function (q, i) { var H = q.value / m * 330, cx = 30 + W * (i + 0.5); h += '<rect class="fillup" style="--k:' + (b ? '#b45309' : '#6d28d9') + '" x="' + n(cx - w / 2) + '" y="' + n(420 - H) + '" width="' + n(w) + '" height="' + n(H) + '" rx="6"/><text class="big" x="' + n(cx) + '" y="' + n(408 - H) + '">' + q.value + '</text>' + text(cx, 452, q.label, D.length > 5 ? 9 : 12, 'lab' + (D.length > 5 ? ' sm' : ''), 16); });
        return h;
      },
      out: function (s) { var x = by(window.EMPOWERMENT.indicators, s.i); return '<h3>' + esc(x.name) + '</h3><p class="tag">' + (s.v === 'b' ? esc(x.companionTitle) : esc(x.unit)) + '</p><p>' + esc(s.v === 'b' ? x.complication : x.headline) + '</p><p class="src">' + esc(x.source) + '</p>'; }
    },
    'who-counts': {
      s: { g: 'disability' },
      init: function (s) { s.g = window.WHOCOUNTS.gaps[0].id; },
      ctl: function () { return [group('Look for', 'g', window.WHOCOUNTS.gaps.map(function (g) { return [g.id, g.name]; }))]; },
      draw: function (s) {
        var W = window.WHOCOUNTS, h = '<rect class="sheet" x="70" y="8" width="420" height="484" rx="6"/><text class="big st" x="96" y="46">Household form</text>';
        W.gaps.forEach(function (g, i) { var y = 66 + i * 52, on = g.id === s.g; h += '<g data-set="g:' + g.id + '" class="fld f-' + g.kind + (on ? ' on' : '') + '" style="--k:' + g.color + '"><rect class="bx" x="96" y="' + y + '" width="368" height="42" rx="5"/><text class="lab st" x="110" y="' + (y + 27) + '">' + esc(g.name) + '</text><text class="lab en" x="452" y="' + (y + 27) + '">' + (g.kind === 'never' ? 'no box' : g.kind === 'frozen' ? 'old' : 'too low') + '</text></g>'; });
        return h;
      },
      out: function (s) { var W = window.WHOCOUNTS, g = by(W.gaps, s.g); return '<h3>' + esc(g.name) + '</h3><p class="tag">' + esc(W.KINDS[g.kind].label) + '. ' + esc(W.KINDS[g.kind].note) + '</p><p>' + esc(g.missing) + '</p>' + ev(g.evidence[0]); }
    },
    'learning-transfer': {
      s: { f: 'practice' },
      init: function (s) { s.f = window.LTRANSFER.factors[2].id; window.LTRANSFER.factors.forEach(function (f, i) { s['v' + i] = ['stick', 'risk', 'stick', 'risk', 'drop', 'drop', 'risk', 'drop', 'risk', 'drop'][i]; }); },
      ctl: function (s) { var L = window.LTRANSFER, i = L.factors.map(function (f) { return f.id; }).indexOf(s.f); return [group('Condition', 'f', L.factors.map(function (f) { return [f.id, f.name]; })), group('In your training it is', 'v' + i, L.RING_ORDER.map(function (r) { return [r, L.RINGS[r].label]; }))]; },
      draw: function (s) {
        var L = window.LTRANSFER, R = { stick: 218, risk: 156, drop: 96 }, h = '<g transform="translate(280 250)">', k = 0;
        L.factors.forEach(function (f, i) { var v = s['v' + i], on = f.id === s.f; if (v === 'stick') k++; h += '<g data-set="f:' + f.id + '" class="lt' + (on ? ' on' : '') + '" style="--k:' + f.color + '"><path class="ghost" d="' + wedge(48, 218, i * 36 - 18, i * 36 + 18) + '"/><path class="lv" d="' + wedge(48, R[v], i * 36 - 18, i * 36 + 18) + '"/></g>'; });
        L.factors.forEach(function (f, i) { var p = pol(186, i * 36), full = s['v' + i] === 'stick'; h += text(p[0], p[1] + 4, f.name.replace('Leadership modelling', 'Leaders').replace('Social reinforcement', 'Colleagues'), 11, 'nm ' + (full ? 'on-c' : 'lab sm'), 15); });
        return h + '<circle r="46" class="hub"/><text class="hubn" y="4">' + k + '</text><text class="hubt" y="24">of 10</text></g>';
      },
      out: function (s) { var L = window.LTRANSFER, i = L.factors.map(function (f) { return f.id; }).indexOf(s.f), f = L.factors[i], v = s['v' + i], c = L.factors.filter(function (x, j) { return s['v' + j] === 'stick'; }).length; return '<h3>' + esc(f.name) + '</h3><p class="tag">' + esc(f.asks) + '</p><p>' + esc(f.levels[v]) + '</p><p><b>What to do.</b> ' + esc(f.do) + '</p><p class="src">' + c + ' of 10 conditions are met in the example drawn here. Set each one for your own training. ' + esc(f.research[0].ref) + ', ' + esc(f.research[0].year) + '</p>'; }
    }
  };

  function state(k) { if (!S[k]) { S[k] = { s: Object.assign({}, SHAPE[k].s) }; if (SHAPE[k].init) SHAPE[k].init(S[k].s); } return S[k].s; }
  function change(set, many) {
    var k = cur, s = state(k), was = Object.assign({}, s);
    if (many) { var l = s.off ? s.off.split(' ') : [], i = l.indexOf(many); if (i < 0) l.push(many); else l.splice(i, 1); s.off = l.join(' '); }
    else set.split(',').forEach(function (p) { var q = p.split(':'), v = q[1]; s[q[0]] = /^\d+$/.test(v) ? +v : v; });
    if (SHAPE[k].set) SHAPE[k].set(s, was);
    paint(true);
  }
  function paint(soft) {
    var k = cur, D = SHAPE[k], s = state(k);
    if (soft && k === 'wheel' && svg.querySelector('.turn')) {
      /* move the wheel that is there, so it is seen to turn */
      var F = window.FUNDAMENTALS, t = S.wheel.turn || 0;
      svg.querySelector('.turn').style.transform = 'rotate(' + t + 'deg)';
      svg.querySelectorAll('.keep').forEach(function (e) { e.style.transform = 'rotate(' + -t + 'deg)'; });
      svg.querySelectorAll('.w').forEach(function (e, i) { var a = Math.floor(i / 3), r = F.RING_ORDER[i % 3]; e.classList.toggle('near', a === s.a); e.classList.toggle('on', a === s.a && r === s.r); });
    } else svg.innerHTML = D.draw(s);
    svg.setAttribute('class', 'sh-' + k + (soft ? '' : ' fresh'));
    var act = d.activeElement, key = act && ctl.contains(act) ? act.getAttribute('data-id') : null;
    ctl.innerHTML = D.ctl(s).map(function (g) {
      return '<div class="cg" role="group" aria-label="' + esc(g.label) + '"><span>' + esc(g.label) + '</span>' + g.items.map(function (it) { var on = g.many ? (s.off || '').split(' ').indexOf(it[0]) >= 0 : s[g.key] === it[0]; return '<button type="button" aria-pressed="' + on + '" data-id="' + g.key + it[0] + '" ' + (g.many ? 'data-many="' + it[0] + '"' : 'data-set="' + g.key + ':' + it[0] + '"') + '>' + esc(it[1]) + '</button>'; }).join('') + '</div>';
    }).join('');
    if (key) { var b = ctl.querySelector('[data-id="' + key + '"]'); if (b) b.focus({ preventScroll: true }); }
    out.innerHTML = D.out(s);
  }
  function show(k) {
    cur = k; bench.dataset.k = k;
    tabs.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.k === k); });
    if (pick) pick.value = k;
    notes.forEach(function (e) { e.hidden = e.dataset.k !== k; });
    need(k, function () { if (cur === k) paint(false); });
  }
  function hit(e) { var t = e.target.closest('[data-set],[data-many]'); if (t) change(t.getAttribute('data-set'), t.getAttribute('data-many')); }
  svg.addEventListener('click', hit); ctl.addEventListener('click', hit);
  tabs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.k); }); });
  if (pick) pick.addEventListener('change', function () { show(pick.value); });
  bench.classList.add('live');
  show('wheel');
})();
