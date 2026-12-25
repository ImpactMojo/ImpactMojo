/* The newer charts of The Long View. Each one reads a file in data/longview/,
   draws at the real size of its frame and redraws itself when a control or a
   story step changes its state. Marks are kept by key from one drawing to the
   next, so a change of state moves them instead of replacing them (the
   transitions are in css/longview-gallery.css and stop under reduced motion).

   LVR.mount(host, id, { big:true }) returns { set, redraw, table, destroy }. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var B = 'var(--c-blue)', O = 'var(--c-orange)', G = 'var(--c-green)', V = 'var(--c-violet)', A = 'var(--c-amber)', C = 'var(--c-cyan)', S = 'var(--c-grey)';
  var INK = 'var(--chart-ink)', SOFT = 'var(--chart-soft)', GRID = 'var(--chart-grid)', PAPER = 'var(--c-paper)';
  var SA = { AFG: 'Afghanistan', BGD: 'Bangladesh', BTN: 'Bhutan', IND: 'India', MDV: 'Maldives', NPL: 'Nepal', PAK: 'Pakistan', LKA: 'Sri Lanka' };
  var EIGHT = Object.keys(SA);
  var cache = {};

  function load(name) {
    return cache[name] || (cache[name] = fetch('/data/longview/' + name + '.json').then(function (r) {
      if (!r.ok) throw new Error(name + ' ' + r.status);
      return r.json();
    }).then(function (j) { return j.data; }));
  }
  function mix(c, p) { return 'color-mix(in srgb, ' + c + ' ' + Math.round(p) + '%, var(--c-paper))'; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ''); }
  function indian(n) {
    n = Math.round(Math.abs(n));
    var s = String(n), t = s.slice(-3), h = s.slice(0, -3);
    return h ? h.replace(/\B(?=(\d\d)+(?!\d))/g, ',') + ',' + t : t;
  }
  function people(n) {
    var a = Math.abs(n);
    if (a >= 1e7) return f1(a / 1e7) + ' crore';
    if (a >= 1e5) return f1(a / 1e5) + ' lakh';
    return indian(a);
  }
  function at(series, y) { for (var i = 0; i < series.length; i++) if (series[i][0] === y) return series[i][1]; return null; }
  function last(s) { return s[s.length - 1]; }
  /* Push labels apart so that no two sit closer than gap. */
  function dodge(rows, gap, lo, hi) {
    rows.sort(function (a, b) { return a.y - b.y; });
    rows.forEach(function (r, i) { r.ly = i ? Math.max(r.y, rows[i - 1].ly + gap) : Math.max(lo, r.y); });
    for (var i = rows.length - 1, cap = hi; i >= 0; i--) { if (rows[i].ly > cap) rows[i].ly = cap; cap = rows[i].ly - gap; }
    return rows;
  }
  function path(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(''); }
  function band(x0, a0, a1, x1, b0, b1) {
    var m = (x0 + x1) / 2;
    return 'M' + x0 + ',' + a0 + 'C' + m + ',' + a0 + ' ' + m + ',' + b0 + ' ' + x1 + ',' + b0 + 'L' + x1 + ',' + b1 + 'C' + m + ',' + b1 + ' ' + m + ',' + a1 + ' ' + x0 + ',' + a1 + 'Z';
  }

  /* ---- keyed drawing ---- */
  function Pen(svg) { this.svg = svg; this.map = {}; }
  Pen.prototype.start = function (W, H) {
    this.W = W; this.H = H; this.seen = {}; this.prev = null;
    this.svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); this.svg.setAttribute('width', W); this.svg.setAttribute('height', H);
  };
  Pen.prototype.el = function (tag, key, at, txt) {
    key = tag + ' ' + key; var e = this.map[key], k;
    if (!e) {
      e = this.map[key] = document.createElementNS(NS, tag);
      this.svg.insertBefore(e, this.prev ? this.prev.nextSibling : this.svg.firstChild);
    }
    for (k in at) {
      if (k === 'move') e.style.transform = at[k];
      else if (at[k] == null) e.removeAttribute(k);
      else if (e.getAttribute(k) !== String(at[k])) e.setAttribute(k, at[k]);
    }
    if (txt != null && e.textContent !== String(txt)) e.textContent = txt;
    this.seen[key] = 1; this.prev = e;
    return e;
  };
  Pen.prototype.text = function (key, x, y, txt, o) {
    o = o || {};
    return this.el('text', key, {
      move: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' + (o.turn ? ' rotate(' + o.turn + 'deg)' : ''),
      'text-anchor': o.a || 'start', 'font-size': o.s || 12.5, 'font-weight': o.w || 500, fill: o.f || INK, opacity: o.o == null ? 1 : o.o, 'data-tip': o.tip || null
    }, txt);
  };
  Pen.prototype.line = function (key, x1, y1, x2, y2, o) {
    o = o || {};
    return this.el('path', key, { d: 'M' + x1 + ',' + y1 + 'L' + x2 + ',' + y2, stroke: o.c || GRID, 'stroke-width': o.w || 1, 'stroke-dasharray': o.dash || null, fill: 'none', opacity: o.o == null ? 1 : o.o });
  };
  Pen.prototype.end = function () {
    for (var k in this.map) if (!this.seen[k]) { this.map[k].remove(); delete this.map[k]; }
  };

  /* ---- controls ---- */
  function seg(name, label, opts) { return { type: 'seg', name: name, label: label, opts: opts }; }
  function pick(name, label, opts) { return { type: 'pick', name: name, label: label, opts: opts }; }
  function range(name, label, lo, hi, step, show) { return { type: 'range', name: name, label: label, lo: lo, hi: hi, step: step, show: show }; }
  var NATIONS = [['', 'All eight']].concat(EIGHT.map(function (k) { return [k, SA[k]]; }));
  function states(list) { return [['', 'All places']].concat(list.slice().sort(function (a, b) { return a.n < b.n ? -1 : 1; }).map(function (d) { return [d.c, d.n]; })); }

  /* Lines of the eight countries with one of them picked out. */
  function eightLines(p, series, s, o) {
    var W = p.W, H = p.H, L = o.L || 40, R = W < 520 ? 92 : 104, T = 14, Bm = 28;
    function X(y) { return L + (y - o.x0) / (o.x1 - o.x0) * (W - L - R); }
    function Y(v) { return H - Bm - (o.scale(v) - o.scale(o.lo)) / (o.scale(o.hi) - o.scale(o.lo)) * (H - T - Bm); }
    o.ticks.forEach(function (t) { p.line('g' + t, L, Y(t), W - R, Y(t)); p.text('gt' + t, L - 6, Y(t) + 4, o.tick ? o.tick(t) : t, { a: 'end', f: SOFT, s: 12 }); });
    o.years.forEach(function (y) { if (W < 520 && o.years.length > 3 && o.years.indexOf(y) % 2) return; p.text('y' + y, X(y), H - 8, y, { a: 'middle', f: SOFT, s: 12 }); });
    var ends = [], order = EIGHT.slice().sort(function (a, b) { return (a === s.hl) - (b === s.hl); });
    order.forEach(function (k) {
      var q = series[k].filter(function (d) { return d[0] >= o.x0 && d[1] <= o.hi && d[1] >= o.lo; }), on = s.hl === k, off = s.hl && !on;
      if (!q.length) return;
      var cut = o.cut || 9999, solid = q.filter(function (d) { return d[0] <= cut; }), dots = q.filter(function (d) { return d[0] >= cut; });
      var pt = function (d) { return [X(d[0]), Y(d[1])]; }, c = on ? O : B, op = off ? 0.22 : 1;
      p.el('path', 'l' + k, { d: path(solid.map(pt)), fill: 'none', stroke: c, 'stroke-width': on ? 3.5 : 2, opacity: op, 'stroke-linejoin': 'round' });
      if (dots.length > 1) p.el('path', 'p' + k, { d: path(dots.map(pt)), fill: 'none', stroke: c, 'stroke-width': on ? 3 : 2, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round', opacity: op });
      q.forEach(function (d) { p.el('circle', 'h' + k + d[0], { cx: X(d[0]).toFixed(1), cy: Y(d[1]).toFixed(1), r: on && d === last(q) ? 5 : 6, fill: on && d === last(q) ? O : 'transparent', 'data-tip': SA[k] + ', ' + d[0] + ': ' + o.fmt(d[1]) + (d[0] >= cut && cut < 9999 ? ' (projected)' : '') }); });
      ends.push({ k: k, y: Y(last(q)[1]), v: last(q)[1], on: on, off: off });
    });
    dodge(ends, 16, T + 4, H - Bm).forEach(function (e) { p.text('e' + e.k, W - R + 9, e.ly + 4, SA[e.k], { s: 12.5, w: e.on ? 700 : 500, o: e.off ? 0.62 : 1 }); });
  }

  var ZC = { north: B, central: O, east: G, northeast: V, west: A, south: C };

  var CHARTS = {
    'n-chamber': {
      init: { house: 'now', hl: '' },
      controls: function (d) { return [seg('house', 'House', [['now', '543 now'], ['tab', '816 expected'], ['up', '824 rounded up'], ['w816', '816 by people']]), pick('hl', 'State', states(d.units))]; },
      height: function (W) { return Math.round(clamp(W * 0.5, 250, 560)) + 12; },
      legend: function (d) { return d.order.map(function (z) { return [d.zones[z], ZC[z]]; }); },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, list = [], R = Math.min(W / 2 - 8, H - 26), cy = Math.min(H - 14, R + 30), r0 = R * 0.36;
        d.order.forEach(function (z) {
          d.units.filter(function (u) { return u.z === z; }).sort(function (a, b) { return b.now - a.now; }).forEach(function (u) { for (var i = 0; i < u[s.house]; i++) list.push(u); });
        });
        var N = list.length, rows = N > 600 ? 17 : 14, seats = [], sum = 0, i, r;
        for (i = 0; i < rows; i++) sum += r0 + (R - r0) * i / (rows - 1);
        var left = N;
        for (i = 0; i < rows; i++) {
          r = r0 + (R - r0) * i / (rows - 1);
          var n = i === rows - 1 ? left : Math.round(N * r / sum); left -= n;
          for (var j = 0; j < n; j++) seats.push([Math.PI * (1 - (n > 1 ? j / (n - 1) : 0.5)), r]);
        }
        seats.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
        var rr = Math.min((R - r0) / (rows - 1), Math.PI * (R + r0) / 2 * rows / N) * 0.42;
        /* Key a dot by its state and its number inside the state, so it follows its state from House to House. */
        var count = {};
        list.forEach(function (u, k) {
          var a = seats[k][0], q = seats[k][1], m = count[u.c] = (count[u.c] || 0) + 1, on = !s.hl || s.hl === u.c;
          p.el('circle', u.c + m, { cx: (W / 2 + q * Math.cos(a)).toFixed(1), cy: (cy - q * Math.sin(a)).toFixed(1), r: (on && s.hl ? rr * 1.15 : rr).toFixed(2), fill: ZC[u.z], opacity: on ? 1 : 0.2, 'data-tip': u.n + ': ' + u[s.house] + ' seats' });
        });
        var u = d.units.filter(function (x) { return x.c === s.hl; })[0], big = clamp(R * 0.17, 26, 74);
        p.text('n', W / 2, cy - 22, u ? u[s.house] : N, { a: 'middle', s: big, w: 700 }).setAttribute('class', 'head');
        p.text('t', W / 2, cy, u ? u.n + (u[s.house] === 1 ? ', one seat' : ', of ' + N + ' seats') : 'elected seats', { a: 'middle', s: W < 520 ? 12 : 15, f: SOFT });
      },
      table: function (d) { return { head: ['Place', 'Seats now', 'Minister’s table, 816', 'Every half rounded up, 824', '816 by projected population', 'Projected people, 2026'], rows: d.units.map(function (u) { return [u.n, u.now, u.tab, u.up, u.w816, u.p26]; }) }; }
    },

    'n-sir-map': {
      init: { m: 'per100', hl: '' }, needs: ['sir', 'india-map'],
      controls: function (d) { return [seg('m', 'Show', [['per100', 'Left off the draft'], ['fall', 'Fall in the roll']]), pick('hl', 'State', states(d[0].states))]; },
      height: function (W, big) { return big ? 620 : Math.round(clamp(W * 1.02, 360, 760)); },
      draw: function (p, D, s) {
        var W = p.W, H = p.H, d = D[0], m = D[1], k = Math.min(W / m.w, (H - 54) / m.h), ox = (W - m.w * k) / 2, oy = 4, by = {}, max = 35, col = s.m === 'fall' ? 'var(--c-orange)' : 'var(--c-b1)';
        d.states.forEach(function (x) { by[x.c] = x; });
        var draw = function (c) {
          var x = by[c], v = x ? x[s.m] : null, on = s.hl === c;
          var tip = (x ? x.n : { JK: 'Jammu and Kashmir', LA: 'Ladakh', HP: 'Himachal Pradesh', AS: 'Assam', TR: 'Tripura' }[c] || c) + ': ' + (v == null ? (x ? 'final roll awaited' : 'no draft roll yet or no revision') : f1(v) + (s.m === 'fall' ? ' per cent smaller' : ' of every 100 names left off'));
          var e = p.el('path', c, { d: m.states[c].d, fill: v == null ? 'var(--c-none)' : mix(col, 10 + clamp(v / max, 0, 1) * 90), stroke: on ? INK : PAPER, 'stroke-width': (on ? 2.6 : 0.8) / k, 'data-tip': tip, opacity: s.hl && !on ? 0.55 : 1, transform: 'translate(' + ox.toFixed(1) + ',' + oy + ') scale(' + k.toFixed(4) + ')' });
          return e;
        };
        Object.keys(m.states).sort(function (a, b) { return (a === s.hl) - (b === s.hl); }).forEach(draw);
        ['CH', 'DH', 'PY', 'LD', 'GA', 'AN', 'DL'].forEach(function (c) {
          var x = by[c]; if (!x || !m.states[c]) return; var v = x[s.m], l = m.states[c].l;
          p.el('circle', 'o' + c, { cx: (ox + l[0] * k).toFixed(1), cy: (oy + l[1] * k).toFixed(1), r: s.hl === c ? 9 : 6, fill: v == null ? 'var(--c-none)' : mix(col, 10 + clamp(v / max, 0, 1) * 90), stroke: INK, 'stroke-width': 1, 'data-tip': x.n + ': ' + (v == null ? 'final roll awaited' : f1(v) + (s.m === 'fall' ? ' per cent smaller' : ' of every 100 names left off')) });
        });
        if (s.hl && by[s.hl] && m.states[s.hl]) {
          var x = by[s.hl], l = m.states[s.hl].l, px = ox + l[0] * k, py = oy + l[1] * k, v = x[s.m], t = x.n + (v == null ? ', awaited' : ', ' + f1(v)), w = t.length * 7.6 + 20, rx = px + 16 + w > W ? px - 16 - w : px + 16;
          p.el('rect', 'cb', { x: rx, y: py - 30, width: w, height: 28, rx: 6, fill: INK });
          p.text('ct', rx + 10, py - 11, t, { f: PAPER, w: 700, s: 13.5 });
        }
        for (var i = 0; i < 30; i++) p.el('rect', 'r' + i, { x: (W / 2 - 120 + i * 8), y: H - 38, width: 8.4, height: 12, fill: mix(col, 10 + i * 3.1) });
        p.text('r0', W / 2 - 120, H - 10, '0', { s: 12, f: SOFT }); p.text('r1', W / 2 + 122, H - 10, max + (s.m === 'fall' ? ' per cent' : ' in every 100'), { s: 12, f: SOFT, a: 'end' });
      },
      table: function (D) { return { head: ['Place', 'Names on the old roll', 'Left off the draft', 'Left off, of every 100', 'Final roll', 'Fall in the roll, per cent'], rows: D[0].states.map(function (x) { return [x.n, x.before, x.left, x.per100, x.final == null ? 'awaited' : x.final, x.fall == null ? 'awaited' : x.fall]; }) }; }
    },

    'n-sir-flow': {
      init: { p: 'ALL' }, needs: ['sir'],
      controls: function (d) { return [pick('p', 'Place', [['ALL', 'All 28 with a final roll']].concat(d.states.filter(function (x) { return x.final != null; }).sort(function (a, b) { return a.n < b.n ? -1 : 1; }).map(function (x) { return [x.c, x.n]; })))]; },
      height: function () { return 330; },
      draw: function (p, d, s) {
        var list = d.states.filter(function (x) { return x.final != null && (s.p === 'ALL' || x.c === s.p); }), sum = function (k) { return list.reduce(function (a, x) { return a + x[k]; }, 0); };
        var b = sum('before'), l = sum('left'), f = sum('final'), dr = b - l, net = f - dr;
        var W = p.W, H = p.H, T = 34, gap = 26, w = W < 520 ? 12 : 18, L = 2, X1 = W * 0.44, X2 = W - (W < 520 ? 104 : 178), k = (H - T - gap - 24) / b;
        var top = function (i, x, t) { p.text('h' + i, x, 15, t, { s: 13, f: SOFT, w: 600 }); };
        top(0, L, 'Old roll'); top(1, X1 - 10, 'Draft roll'); top(2, X2 - (W < 520 ? 12 : 0), 'Final roll');
        var yL = T + dr * k + gap, back = Math.max(0, net), lost = Math.max(0, -net), kept = Math.min(dr, f);
        p.el('path', 'a', { d: band(L + w, T, T + dr * k, X1, T, T + dr * k), fill: B, opacity: 0.34, 'data-tip': people(dr) + ' names carried to the draft' });
        p.el('path', 'b', { d: band(L + w, T + dr * k, T + b * k, X1, yL, yL + l * k), fill: O, opacity: 0.42, 'data-tip': people(l) + ' names left off the draft' });
        p.el('path', 'c', { d: band(X1 + w, T, T + kept * k, X2, T, T + kept * k), fill: B, opacity: 0.34, 'data-tip': people(kept) + ' names' });
        p.el('path', 'e', { d: band(X1 + w, yL, yL + back * k, X2, T + dr * k, T + (dr + back) * k), fill: G, opacity: 0.55, 'data-tip': people(back) + ' more names on the final roll than on the draft' });
        p.el('path', 'f', { d: band(X1 + w, T + kept * k, T + dr * k, X2, yL + 8, yL + 8 + lost * k), fill: O, opacity: 0.42, 'data-tip': people(lost) + ' fewer names on the final roll than on the draft' });
        p.el('rect', 'n0', { x: L, y: T, width: w, height: b * k, fill: B }); p.el('rect', 'n1', { x: X1, y: T, width: w, height: dr * k, fill: B });
        p.el('rect', 'n2', { x: X1, y: yL, width: w, height: l * k, fill: O }); p.el('rect', 'n3', { x: X2, y: T, width: w, height: f * k, fill: B });
        p.text('t0', L + w + 8, T + 22, people(b), { w: 700, s: 15 }); p.text('t1', W < 520 ? X1 - 6 : X1 + w + 8, T + (W < 520 ? 52 : 22), people(dr), { w: 700, s: 15, a: W < 520 ? 'end' : 'start' });
        p.text('t2', X1 + w + 8, yL + (back > 0 && l * k < 96 ? l * k + 18 : Math.max(16, l * k / 2 + 5)), (W < 520 ? '' : 'Left off: ') + people(l), { w: 700, s: 14 });
        p.text('t3', X2 + w + 7, T + 22, people(f), { w: 700, s: 15 });
        var ty = net >= 0 ? T + dr * k + 14 : yL + 26;
        p.text('t4', X2 + w + 7, Math.min(ty, H - 24), people(net), { w: 700, s: 13 });
        p.text('t5', X2 + w + 7, Math.min(ty, H - 24) + 16, net >= 0 ? (W < 520 ? 'net gain' : 'gained after the draft') : (W < 520 ? 'net loss' : 'lost after the draft'), { s: 12, f: SOFT });
      },
      table: function (d) { return { head: ['Place', 'Old roll', 'Left off the draft', 'Final roll', 'Final roll less draft roll'], rows: d.states.filter(function (x) { return x.final != null; }).map(function (x) { return [x.n, x.before, x.left, x.final, x.net]; }) }; }
    },

    'n-sir-back': {
      init: { hl: '' }, needs: ['sir'],
      controls: function (d) { return [pick('hl', 'Place', states(d.states.filter(function (x) { return x.final != null; })))]; },
      legend: function () { return [['Names gained after the draft, for every 100 left off', B], ['Names lost after the draft, for every 100 left off', O]]; },
      height: function (W) { return W < 520 ? 560 : 340; },
      draw: function (p, d, s) {
        var L = d.states.filter(function (x) { return x.final != null; }).sort(function (a, b) { return a.n < b.n ? -1 : 1; }), n = L.length, W = p.W, H = p.H;
        var cols = 4, best = 0; for (var c = 4; c <= 14; c++) { var sz = Math.min(W / c, (H / Math.ceil(n / c)) - 22); if (sz > best) { best = sz; cols = c; } }
        if (W < 420) cols = 4;
        var cw = W / cols, ch = H / Math.ceil(n / cols), side = Math.min(cw - 14, ch - 26), u = side / 10;
        var cells = function (x, y, a, b) { var q = ''; for (var i = a; i < b; i++) q += 'M' + (x + (i % 10) * u + u * .1).toFixed(1) + ',' + (y + (9 - Math.floor(i / 10)) * u + u * .1).toFixed(1) + 'h' + (u * .8).toFixed(1) + 'v' + (u * .8).toFixed(1) + 'h-' + (u * .8).toFixed(1) + 'z'; return q; };
        L.forEach(function (x, i) {
          var v = x.net / x.left * 100, k = Math.min(100, Math.round(Math.abs(v))), X = (i % cols) * cw + 2, Y = Math.floor(i / cols) * ch + 20, off = s.hl && s.hl !== x.c;
          var tip = x.n + ': ' + (v >= 0 ? f1(v) + ' names gained for every 100 left off' : f1(-v) + ' names lost after the draft for every 100 left off');
          p.el('path', 'e' + x.c, { d: cells(X, Y, k, 100) || 'M0,0', fill: 'var(--c-none)', opacity: off ? 0.4 : 1 });
          p.el('path', 'f' + x.c, { d: cells(X, Y, 0, k) || 'M0,0', fill: v < 0 ? O : B, opacity: off ? 0.3 : 1 });
          p.el('rect', 'h' + x.c, { x: X - 3, y: Y - 18, width: cw - 4, height: side + 22, fill: 'transparent', 'data-tip': tip });
          p.text('t' + x.c, X + 1, Y - 5, x.c, { s: 12, w: 700, o: off ? 0.6 : 1 });
          p.text('v' + x.c, X + side - 1, Y - 5, (v < 0 ? '\u2212' : '') + Math.round(Math.abs(v)), { s: 12, a: 'end', f: SOFT, o: off ? 0.6 : 1 });
        });
      },
      table: function (d) { return { head: ['Place', 'Left off the draft', 'Final roll less draft roll', 'For every 100 left off'], rows: d.states.filter(function (x) { return x.final != null; }).map(function (x) { return [x.n, x.left, x.net, f1(x.net / x.left * 100)]; }) }; }
    },

    'n-sir-sex': {
      init: { hl: '' }, needs: ['sir-ratio'],
      controls: function (d) { return [pick('hl', 'Place', states(d.states))]; },
      height: function () { return 320; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, x = [44, (W - 142 + 44) / 2, W - 142], Y = function (v) { return H - 14 - (v - 885) / 195 * (H - 48); };
        ['Old roll', 'Draft', 'Final'].forEach(function (t, i) { p.text('h' + i, x[i], 14, t, { a: 'middle', s: 12.5, f: SOFT, w: 600 }); p.line('v' + i, x[i], 24, x[i], H - 8); });
        [900, 950, 1000, 1050].forEach(function (t) { p.text('g' + t, 0, Y(t) + 4, indian(t), { s: 12, f: SOFT }); p.line('gl' + t, 36, Y(t), W - 138, Y(t), { c: t === 1000 ? SOFT : GRID, dash: t === 1000 ? '4 4' : null }); });
        var ends = d.states.map(function (q) {
          var on = s.hl === q.c, off = s.hl && !on, c = on ? O : B, pts = q.r.map(function (v, i) { return [x[i], Y(v)]; });
          p.el('path', 'l' + q.c, { d: path(pts), stroke: c, 'stroke-width': on ? 3.5 : 2, fill: 'none', opacity: off ? 0.22 : 1 });
          pts.forEach(function (a, i) { p.el('circle', 'c' + q.c + i, { cx: a[0], cy: a[1], r: on ? 6 : 4.5, fill: c, stroke: PAPER, 'stroke-width': 1.5, opacity: off ? 0.3 : 1, 'data-tip': q.n + ', ' + d.stages[i].toLowerCase() + ': ' + indian(q.r[i]) + ' women for every 1,000 men' }); });
          return { q: q, y: pts[2][1], on: on, off: off };
        });
        dodge(ends, 16, 26, H - 8).forEach(function (e) { p.text('e' + e.q.c, W - 131, e.ly + 4, e.q.n, { s: 12.5, w: e.on ? 700 : 500, o: e.off ? 0.6 : 1 }); });
      },
      table: function (d) { return { head: ['Place'].concat(d.stages), rows: d.states.map(function (q) { return [q.n].concat(q.r); }) }; }
    },

    'n-vote-value': {
      init: { y: 'now', hl: '' }, needs: ['delimitation'],
      controls: function (d) { return [seg('y', 'Seats', [['now', 'As they are'], ['w543', '543 by people']]), pick('hl', 'State', states(d.units.filter(function (u) { return u.now >= 5; })))]; },
      legend: function () { return [['Above the national figure', B], ['Below it', O]]; },
      height: function () { return 330; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, big = d.units.filter(function (u) { return u.now >= 5; }), sm = d.units.filter(function (u) { return u.now < 5; });
        var pool = { c: 'xx', n: sm.length + ' smaller places together', p26: 0, now: 0, w543: 0 }; sm.forEach(function (u) { pool.p26 += u.p26; pool.now += u.now; pool.w543 += u.w543; });
        var L = big.sort(function (a, b) { return b.now / b.p26 - a.now / a.p26; }).concat([pool]), tot = d.totals.p26, nat = d.totals.now / tot * 1e7, x = 34, w = W - 36, base = H - 26, hi = Math.max.apply(0, L.map(function (u) { return Math.max(u.now, u.w543) / u.p26 * 1e7; })) + 0.2, Y = function (v) { return base - v / hi * (base - 12); };
        [2, 4, 6].forEach(function (t) { p.line('g' + t, 34, Y(t), W, Y(t)); p.text('gt' + t, 0, Y(t) + 4, t, { s: 12, f: SOFT }); });
        L.forEach(function (u) {
          var v = u[s.y] / u.p26 * 1e7, ww = u.p26 / tot * w, on = s.hl === u.c, off = s.hl && !on;
          p.el('rect', 'b' + u.c, { x: (x + 1).toFixed(1), y: Y(v).toFixed(1), width: Math.max(1, ww - 2).toFixed(1), height: Math.max(0, base - Y(v)).toFixed(1), rx: 3, fill: v >= nat ? B : O, opacity: off ? 0.3 : 1, 'data-tip': u.n + ': ' + u[s.y] + ' seats, ' + f1(v) + ' for every crore of people' });
          if (ww > 23 || on) p.text('t' + u.c, clamp(x + ww / 2, 40, W - 12), base + 17, u.c === 'xx' ? 'rest' : u.c, { a: 'middle', s: 12, w: on ? 700 : 600, o: off ? 0.6 : 1 });
          if (on) p.text('v', clamp(x + ww / 2, 70, W - 70), Y(v) - 8, u.n + ' ' + f1(v), { a: 'middle', s: 13.5, w: 700 });
          x += ww;
        });
        p.line('nat', 34, Y(nat), W, Y(nat), { c: INK, dash: '5 4', w: 1.5 }); p.text('natt', W * 0.9 - 6, Y(nat) - 9, 'India, ' + f1(nat) + ' for each crore', { a: 'end', s: 12, w: 600 });
      },
      table: function (d) { return { head: ['Place', 'Seats now', 'Projected people, 2026', 'Seats for each crore', '543 seats by people'], rows: d.units.map(function (u) { return [u.n, u.now, u.p26, f1(u.now / u.p26 * 1e7), u.w543]; }) }; }
    },

    'n-816-824': {
      init: { hl: true }, needs: ['delimitation'], height: function () { return 320; },
      controls: function () { return []; },
      draw: function (p, d, s) {
        var L = d.units.filter(function (u) { return u.up !== u.tab; }).sort(function (a, b) { return b.up - a.up; }), W = p.W, H = p.H, per = 11, u = Math.min((W - 118) / 15 - 2, W > 640 ? 34 : 13), y = 6, rowsOf = function (x) { return Math.ceil(x.up / 15); };
        var rowsN = L.reduce(function (a, x) { return a + rowsOf(x); }, 0), step = Math.min(u + 3, (H - 12 - L.length * 9) / rowsN), sq = step - 3; per = 15;
        L.forEach(function (x) {
          p.text('n' + x.c, 0, y + sq * .85, x.c === 'DH' ? 'Dadra, Daman' : x.c === 'JK' ? 'Jammu, Kashmir' : x.c === 'AN' ? 'Andamans' : x.n, { s: 12.5, w: 600 });
          for (var i = 0; i < x.up; i++) {
            var extra = i === x.up - 1;
            p.el('rect', x.c + i, { x: 110 + (i % per) * (sq + 3), y: y + Math.floor(i / per) * step, width: sq, height: sq, rx: 2.5, fill: extra ? (s.hl ? 'transparent' : 'var(--c-none)') : i < x.now ? B : 'var(--c-b4)', stroke: extra && s.hl ? O : 'none', 'stroke-width': 2.4, 'data-tip': x.n + ': ' + x.now + ' seats now, ' + x.tab + ' or ' + x.up });
          }
          y += rowsOf(x) * step + 9;
        });
      },
      legend: function () { return [['Seats now', B], ['Gained in both counts', 'var(--c-b4)'], ['The seat in doubt', O]]; },
      table: function (d) { return { head: ['Place', 'Seats now', 'In the 816', 'In the 824'], rows: d.units.filter(function (u) { return u.up !== u.tab; }).map(function (u) { return [u.n, u.now, u.tab, u.up]; }) }; }
    },

    'n-seats-by-people': {
      init: { hl: '' }, needs: ['delimitation'], height: function () { return 400; },
      controls: function () { return [seg('hl', 'Show', [['', 'All'], ['up', 'More seats'], ['down', 'Fewer seats']])]; },
      legend: function () { return [['More seats by people', B], ['Fewer', O]]; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, x0 = 128, x1 = W - 40, Y = function (v) { return H - 10 - Math.sqrt(v) / Math.sqrt(142) * (H - 44); }, le = [], re = [];
        p.text('h0', x0, 14, 'Minister’s table', { a: 'end', s: 12, f: SOFT, w: 600 }); p.text('h1', x1, 14, 'By people', { a: 'middle', s: 12, f: SOFT, w: 600 });
        d.units.forEach(function (u) {
          var df = u.w816 - u.tab, dir = df > 0 ? 'up' : 'down'; if (!df && u.tab < 20) return;
          var show = Math.abs(df) > 3, off = s.hl && (dir !== s.hl || !show), c = !show ? S : df > 0 ? B : O;
          p.el('path', 'l' + u.c, { d: path([[x0 + 8, Y(u.tab)], [x1 - 8, Y(u.w816)]]), stroke: c, 'stroke-width': show ? 2.6 : 1.2, fill: 'none', opacity: off ? 0.15 : show ? 1 : 0.4 });
          [[x0 + 8, u.tab], [x1 - 8, u.w816]].forEach(function (a, i) { p.el('circle', 'c' + i + u.c, { cx: a[0], cy: Y(a[1]), r: show ? 4.5 : 3, fill: c, opacity: off ? 0.2 : 1, 'data-tip': u.n + ': ' + u.tab + ' seats in the table, ' + u.w816 + ' by projected population' }); });
          if (show) { le.push({ u: u, y: Y(u.tab), off: off }); re.push({ u: u, y: Y(u.w816), off: off }); }
        });
        dodge(le, 14.5, 26, H - 4).forEach(function (e) { p.text('a' + e.u.c, x0, e.ly + 4, e.u.n + ' ' + e.u.tab, { a: 'end', s: 12, o: e.off ? 0.6 : 1 }); });
        dodge(re, 14.5, 26, H - 4).forEach(function (e) { p.text('b' + e.u.c, x1, e.ly + 4, e.u.w816, { s: 12.5, w: 700, o: e.off ? 0.6 : 1 }); });
      },
      table: function (d) { return { head: ['Place', 'Minister’s table, 816', '816 by projected population', 'Difference'], rows: d.units.map(function (u) { return [u.n, u.tab, u.w816, u.w816 - u.tab]; }) }; }
    },

    'n-seats-since': {
      init: { hl: 7 }, needs: ['seats-since'], height: function () { return 260; }, controls: function () { return []; },
      draw: function (p, d, s) {
        var L = d.elections.filter(function (e) { return e.pop; }), W = p.W, H = p.H, gap = W > 640 ? 16 : 7, side = L.map(function (e) { return Math.sqrt(e.pop / e.seats); });
        /* Two rows where there is height for them, so the squares can be larger. */
        var per = W > 640 && H > 400 ? Math.ceil(L.length / 2) : L.length, add = function (a, b) { return a + b; }, R = [side.slice(0, per)], base = 0;
        if (per < L.length) R.push(side.slice(per));
        var tall = R.map(function (q) { return Math.max.apply(0, q); }), k = Math.min((W - gap * (per - 1)) / Math.max.apply(0, R.map(function (q) { return q.reduce(add, 0); })), (H - 20 - R.length * 48) / tall.reduce(add, 0));
        R.forEach(function (q, row) {
          var x = 0; base = R.length > 1 ? base + (row ? 48 : 22) + tall[row] * k : Math.min(H - 46, H / 2 + tall[0] * k / 2 + 10);
          q.forEach(function (v, n) {
            var i = row * per + n, e = L[i], z = v * k, on = s.hl === i;
            p.el('rect', 'r' + i, { x: x, y: base - z, width: z, height: z, rx: 3, fill: on ? O : B, 'data-tip': e.e + ': ' + people(e.pop / e.seats) + ' people for each of ' + e.seats + ' seats' });
            p.text('v' + i, x + z / 2, base - z - 8, f1(e.pop / e.seats / 1e5), { a: 'middle', s: 12.5, w: 700 });
            p.text('y' + i, x + z / 2, base + 18, W < 330 ? '’' + e.e.slice(2) : e.e, { a: 'middle', s: 12, f: SOFT });
            x += z + gap;
          });
        });
        p.text('u', 0, base + 38, 'lakh people for each seat', { s: 12, f: SOFT });
      },
      table: function (d) { return { head: ['Election', 'Seats', 'People in India', 'People for each seat'], rows: d.elections.map(function (e) { return [e.e, e.seats, e.pop || 'not in the series', e.pop ? Math.round(e.pop / e.seats) : '']; }) }; }
    },

    'n-pyramids': {
      init: { c: 'IND', y: 2025 }, needs: ['pyramids'],
      controls: function (d) { return [pick('c', 'Country', EIGHT.map(function (k) { return [k, SA[k]]; })), range('y', 'Year', 0, d.years.length - 1, 1, function (i) { return d.years[i]; }, d.years)]; },
      legend: function () { return [['Men', B], ['Women', O], ['The shape in 1960', INK, 'line']]; },
      height: function (W, big) { return W < 520 ? 430 : 470; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, q = d.countries[s.c][s.y], z = d.countries[s.c][1960], n = d.ages.length, mid = 27, half = Math.min(W / 2 - mid, 520), cx = W / 2, bh = (H - 34) / n, max = 18, X = function (v) { return v / max * half; }, Y = function (i) { return H - 24 - (i + 1) * bh; };
        [5, 10, 15].forEach(function (t) { [-1, 1].forEach(function (g) { var x = cx + g * (mid + X(t)); p.line('g' + g + t, x, 4, x, H - 24); p.text('gt' + g + t, x, H - 6, t + '%', { a: 'middle', s: 12, f: SOFT }); }); });
        d.ages.forEach(function (a, i) {
          p.el('rect', 'm' + i, { x: cx - mid - X(q.m[i]), y: Y(i) + 1, width: X(q.m[i]), height: bh - 2, rx: 2, fill: B, 'data-tip': SA[s.c] + ', ' + s.y + ', men aged ' + a + ': ' + f1(q.m[i]) + ' per cent of men' });
          p.el('rect', 'f' + i, { x: cx + mid, y: Y(i) + 1, width: X(q.f[i]), height: bh - 2, rx: 2, fill: O, 'data-tip': SA[s.c] + ', ' + s.y + ', women aged ' + a + ': ' + f1(q.f[i]) + ' per cent of women' });
          if (i % 2 === 0) p.text('a' + i, cx, Y(i) + bh / 2 + 4, a, { a: 'middle', s: 12, f: SOFT });
        });
        [['m', -1], ['f', 1]].forEach(function (g) { var pts = []; for (var i = 0; i < n; i++) { var x = cx + g[1] * (mid + X(z[g[0]][i])); pts.push([x, Y(i) + bh], [x, Y(i)]); } p.el('path', 'o' + g[0], { d: path(pts), fill: 'none', stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }); });
        p.text('yy', 0, 46, s.y, { s: W < 520 ? 30 : 52, w: 700 }).setAttribute('class', 'head'); p.text('cc', 0, 68, SA[s.c], { s: 14, f: SOFT });
      },
      table: function (d, s) { return { head: ['Age', 'Men, ' + SA[s.c] + ' ' + s.y + ', per cent', 'Women, per cent'], rows: d.ages.map(function (a, i) { var q = d.countries[s.c][s.y]; return [a, q.m[i], q.f[i]]; }) }; }
    },

    'n-migration': {
      init: { o: '' }, needs: ['migrants'],
      controls: function () { return [pick('o', 'From', NATIONS)]; }, height: function () { return 350; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, D = Object.keys(d.dest), F = d.flows, L = W < 520 ? 88 : 104, R = W < 520 ? 112 : 176, w = 12, g = 9, from = EIGHT.slice().sort(function (a, b) { return tot(b) - tot(a); });
        function tot(k) { return D.reduce(function (a, q) { return a + F[k][q]; }, 0); }
        function got(q) { return EIGHT.reduce(function (a, k) { return a + F[k][q]; }, 0); }
        D.sort(function (a, b) { return (a === 'other') - (b === 'other') || got(b) - got(a); });
        var all = EIGHT.reduce(function (a, k) { return a + tot(k); }, 0), k0 = (H - 8 - g * 7) / all, ly = {}, ry = {}, y = 4;
        from.forEach(function (k) { ly[k] = y; y += tot(k) * k0 + g; }); y = 4; D.forEach(function (q) { ry[q] = y; y += got(q) * k0 + g; });
        var la = [], ra = [], lp = {}, rp = {}; from.forEach(function (k) { lp[k] = ly[k]; }); D.forEach(function (q) { rp[q] = ry[q]; });
        from.forEach(function (k) { D.forEach(function (q) { var v = F[k][q]; if (!v) return; var h = v * k0, on = s.o === k, off = s.o && !on; p.el('path', k + q, { d: band(L + w, lp[k], lp[k] + h, W - R - w, rp[q], rp[q] + h), fill: on ? O : B, opacity: off ? 0.1 : on ? 0.62 : 0.36, 'data-tip': SA[k] + ' to ' + d.dest[q] + ': ' + people(v) }); lp[k] += h; rp[q] += h; }); });
        from.forEach(function (k) { p.el('rect', 'l' + k, { x: L, y: ly[k], width: w, height: Math.max(1.5, tot(k) * k0), fill: s.o === k ? O : B, 'data-tip': SA[k] + ': ' + people(tot(k)) + ' people abroad' }); la.push({ k: k, y: ly[k] + tot(k) * k0 / 2 }); });
        D.forEach(function (q) { p.el('rect', 'r' + q, { x: W - R - w, y: ry[q], width: w, height: Math.max(1.5, got(q) * k0), fill: S, 'data-tip': d.dest[q] + ': ' + people(got(q)) + ' people from the eight countries' }); ra.push({ k: q, y: ry[q] + got(q) * k0 / 2 }); });
        dodge(la, 16, 8, H - 6).forEach(function (e) { p.text('a' + e.k, L - 8, e.ly + 4, SA[e.k], { a: 'end', w: s.o === e.k ? 700 : 500, o: s.o && s.o !== e.k ? 0.62 : 1 }); });
        dodge(ra, 16, 8, H - 6).forEach(function (e) { var v = s.o ? F[s.o][e.k] : got(e.k), nm = W < 520 ? { anz: 'Aus. and N.Z.', sea: 'S.E. Asia', namer: 'N. America', other: 'Elsewhere', gulf: 'Gulf states' }[e.k] || d.dest[e.k] : { anz: 'Australia, N. Zealand', namer: 'Northern America' }[e.k] || d.dest[e.k]; p.text('b' + e.k, W - R + 7, e.ly + 4, nm + (W < 520 ? '' : ' ' + (v ? people(v).replace(' lakh', ' L').replace(' crore', ' cr') : '0')), { s: 12.5 }); });
      },
      table: function (d) { var D = Object.keys(d.dest); return { head: ['From'].concat(D.map(function (q) { return d.dest[q]; })), rows: EIGHT.map(function (k) { return [SA[k]].concat(D.map(function (q) { return d.flows[k][q]; })); }) }; }
    },

    'n-poverty-line': {
      init: { x: 3 }, needs: ['poverty-line'],
      controls: function () { return [range('x', 'Poverty line', 1, 12, 0.5, function (v) { return '$' + (+v).toFixed(2) + ' a day'; })]; },
      height: function (W) { return W < 520 ? 380 : 440; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, L = 40, R = 134, T = 14, Bm = 30, ks = Object.keys(d.countries), X = function (v) { return L + v / 12 * (W - L - R); }, Y = function (v) { return H - Bm - v / 100 * (H - T - Bm); };
        [0, 25, 50, 75, 100].forEach(function (t) { p.line('g' + t, L, Y(t), W - R, Y(t)); p.text('gt' + t, L - 7, Y(t) + 4, t, { a: 'end', s: 12, f: SOFT }); });
        [0, 3, 6, 9, 12].forEach(function (t) { p.text('x' + t, X(t), H - 8, '$' + t, { a: 'middle', s: 12, f: SOFT }); });
        p.el('rect', 'wash', { x: X(0), y: T, width: X(s.x) - X(0), height: H - T - Bm, fill: O, opacity: 0.1 });
        var ends = ks.map(function (k) {
          var q = d.countries[k].curve.filter(function (a) { return a[0] <= 12; }), v = at(d.countries[k].curve, +s.x);
          p.el('path', 'l' + k, { d: path(q.map(function (a) { return [X(a[0]), Y(a[1])]; })), fill: 'none', stroke: B, 'stroke-width': 2, opacity: 0.75 });
          return { k: k, y: Y(v), v: v };
        });
        p.line('cut', X(s.x), T, X(s.x), H - Bm, { c: O, w: 3 });
        p.el('circle', 'grip', { cx: X(s.x), cy: H - Bm, r: 9, fill: O, stroke: PAPER, 'stroke-width': 3 });
        ends.forEach(function (e) { p.el('circle', 'c' + e.k, { cx: X(s.x), cy: e.y, r: 5.5, fill: B, stroke: PAPER, 'stroke-width': 2, 'data-tip': SA[e.k] + ', ' + d.countries[e.k].year + ': ' + f1(e.v) + ' of every 100 people live on less than $' + (+s.x).toFixed(2) }); });
        dodge(ends, 18, T + 6, H - Bm).forEach(function (e) { p.el('path', 'k' + e.k, { d: 'M' + (W - R + 2) + ',' + e.ly + 'L' + (W - R + 9) + ',' + e.ly, stroke: SOFT, 'stroke-width': 1 }); p.text('n' + e.k, W - R + 13, e.ly + 4, SA[e.k], { s: 12.5 }); p.text('v' + e.k, W, e.ly + 4, e.v < 0.95 ? f1(e.v) : Math.round(e.v), { a: 'end', w: 700, s: 14 }); });
        this.X = { l: X(0), k: (X(12) - X(0)) / 12 };
      },
      drag: function (svg, set) {
        var me = this, on = false;
        function go(e) { var r = svg.getBoundingClientRect(), x = (e.clientX - r.left - me.X.l) / me.X.k; set({ x: clamp(Math.round(x * 2) / 2, 1, 12) }); }
        svg.style.touchAction = 'pan-y';
        svg.addEventListener('pointerdown', function (e) { on = true; svg.setPointerCapture(e.pointerId); go(e); });
        svg.addEventListener('pointermove', function (e) { if (on) go(e); });
        ['pointerup', 'pointercancel'].forEach(function (t) { svg.addEventListener(t, function () { on = false; }); });
      },
      table: function (d) { var ks = Object.keys(d.countries); return { head: ['Line, 2021 PPP dollars a day'].concat(ks.map(function (k) { return SA[k] + ', ' + d.countries[k].year; })), rows: d.countries.IND.curve.filter(function (a) { return a[0]; }).map(function (a) { return ['$' + a[0].toFixed(2)].concat(ks.map(function (k) { return at(d.countries[k].curve, a[0]); })); }) }; }
    },

    'n-remit': {
      init: { hl: '' }, needs: ['remittances'], controls: function () { return [pick('hl', 'Country', NATIONS)]; }, height: function () { return 350; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, L = 90, R = 54, ks = EIGHT.slice().sort(function (a, b) { return last(d.series[a])[1] - last(d.series[b])[1]; }), step = (H - 28 - 130) / 7, X = function (y) { return L + (y - 1975) / 50 * (W - L - R); }, k = 124 / 33;
        [1975, 1985, 1995, 2005, 2015, 2025].forEach(function (y) { p.line('g' + y, X(y), 6, X(y), H - 24); p.text('y' + y, X(y), H - 7, y, { a: 'middle', s: 12, f: SOFT }); });
        ks.reverse().forEach(function (c, i) {
          var q = d.series[c], b = 130 + i * step, on = s.hl === c, off = s.hl && !on, top = q.map(function (a) { return [X(a[0]), b - a[1] * k]; });
          p.el('path', 'a' + c, { d: 'M' + top[0][0].toFixed(1) + ',' + b + path(top).replace('M', 'L') + 'L' + last(top)[0].toFixed(1) + ',' + b + 'Z', fill: on ? O : B, opacity: off ? 0.25 : 0.82, stroke: PAPER, 'stroke-width': 1.5 });
          p.line('b' + c, L, b, W - R, b, { c: SOFT, o: 0.5 });
          q.forEach(function (a) { p.el('rect', 'h' + c + a[0], { x: X(a[0]) - 3, y: b - Math.max(16, a[1] * k), width: 6, height: Math.max(16, a[1] * k), fill: 'transparent', 'data-tip': SA[c] + ', ' + a[0] + ': ' + f1(a[1]) + ' per cent of the economy' }); });
          p.text('n' + c, L - 8, b, SA[c], { a: 'end', s: 12.5, w: on ? 700 : 500, o: off ? 0.62 : 1 });
          p.text('v' + c, W - R + 6, b, f1(last(q)[1]) + '%', { s: 12.5, w: 700, o: off ? 0.62 : 1 });
        });
      },
      table: function (d) { return wide(d.series, 'per cent of GDP'); }
    },

    'n-debt': {
      init: { hl: '' }, needs: ['public-debt'], controls: function () { return [pick('hl', 'Country', NATIONS)]; }, height: function () { return 350; },
      draw: function (p, d, s) { var q = {}; EIGHT.forEach(function (k) { q[k] = d.series[k].filter(function (a) { return k !== 'AFG' || a[0] >= 2006; }); }); eightLines(p, q, s, { x0: 2000, x1: 2031, lo: 0, hi: 155, scale: Number, ticks: [0, 50, 100, 150], years: [2000, 2010, 2020, 2031], cut: d.projected_from - 1, fmt: function (v) { return f1(v) + ' per cent of the economy'; } }); },
      table: function (d) { return wide(d.series, 'per cent of GDP'); }
    },

    'n-budget-slope': {
      init: { side: 'from' }, needs: ['budget'], controls: function () { return [seg('side', 'Show', [['from', 'Comes from'], ['to', 'Goes to']])]; }, height: function () { return 350; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, x0 = 172, x1 = W - 34, Y = function (v) { return H - 14 - v / 25 * (H - 48); }, a = d.y2526[s.side], b = d.y2627[s.side], sh = { 'Borrowings and other liabilities': 'Borrowing', 'Finance Commission and other transfers': 'Other transfers to states', 'Centrally sponsored schemes': 'Shared schemes', 'Non-debt capital receipts': 'Capital receipts' }, l = [], r = [];
        p.text('h0', x0, 14, '2025-26', { a: 'end', s: 12.5, f: SOFT, w: 600 }); p.text('h1', x1 + 30, 14, '2026-27', { a: 'end', s: 12.5, f: SOFT, w: 600 });
        a.forEach(function (q, i) {
          var v = b[i][1], c = v > q[1] ? B : v < q[1] ? O : S, tip = q[0] + ': ' + q[1] + ' paise in 2025-26, ' + v + ' in 2026-27';
          p.el('path', 'l' + i, { d: path([[x0 + 9, Y(q[1])], [x1 - 9, Y(v)]]), stroke: c, 'stroke-width': 2.6, fill: 'none' });
          p.el('circle', 'a' + i, { cx: x0 + 9, cy: Y(q[1]), r: 4.5, fill: c, 'data-tip': tip }); p.el('circle', 'b' + i, { cx: x1 - 9, cy: Y(v), r: 4.5, fill: c, 'data-tip': tip });
          l.push({ i: i, t: (sh[q[0]] || q[0]) + ' ' + q[1], y: Y(q[1]) }); r.push({ i: i, t: v, y: Y(v) });
        });
        dodge(l, 15.5, 28, H - 4).forEach(function (e) { p.text('t' + e.i, x0 + 1, e.ly + 4, e.t, { a: 'end', s: 12 }); });
        dodge(r, 15.5, 28, H - 4).forEach(function (e) { p.text('u' + e.i, x1 + 3, e.ly + 4, e.t, { s: 13, w: 700 }); });
      },
      legend: function () { return [['Rose', B], ['Fell', O], ['No change', S]]; },
      table: function (d, s) { return { head: ['Part of each rupee', '2025-26, paise', '2026-27, paise'], rows: d.y2526[s.side].map(function (q, i) { return [q[0], q[1], d.y2627[s.side][i][1]]; }) }; }
    },

    'n-oop': {
      init: { y: 2023, hl: '' }, needs: ['pocket'],
      controls: function () { return [range('y', 'Year', 2000, 2023, 1, function (v) { return v; }), pick('hl', 'Country', NATIONS)]; },
      legend: function () { return [['Paid by the patient', O], ['Paid by government, insurance and others', B]]; },
      height: function (W) { return W < 600 ? 620 : 400; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, cols = W < 600 ? 2 : 4, rows = 8 / cols, cw = W / cols, ch = H / rows, R = Math.min(cw / 2 - 14, ch / 2 - 24);
        EIGHT.forEach(function (k, i) {
          var x = (i % cols + .5) * cw, y = Math.floor(i / cols) * ch + R + 6, v = at(d.series[k], +s.y), per = Math.PI * R, off = s.hl && s.hl !== k;
          p.el('circle', 'a' + k, { cx: x, cy: y, r: R, fill: v == null ? 'var(--c-none)' : B, opacity: off ? 0.3 : 1 });
          p.el('circle', 'b' + k, { cx: x, cy: y, r: R / 2, fill: 'none', stroke: O, 'stroke-width': R, 'stroke-dasharray': ((v || 0) / 100 * per).toFixed(1) + ' ' + (per + 2).toFixed(1), transform: 'rotate(-90 ' + x + ' ' + y + ')', opacity: off ? 0.3 : v == null ? 0 : 1 });
          p.el('circle', 'c' + k, { cx: x, cy: y, r: R * .47, fill: PAPER });
          p.el('circle', 'h' + k, { cx: x, cy: y, r: R, fill: 'transparent', 'data-tip': SA[k] + ', ' + s.y + ': ' + (v == null ? 'no figure' : 'patients paid ' + f1(v) + ' of every 100 spent on health') });
          p.text('v' + k, x, y + R * .15, v == null ? 'no figure' : Math.round(v) + '%', { a: 'middle', s: v == null ? 12 : clamp(R * .36, 16, 32), w: 700, o: off ? 0.62 : 1 });
          p.text('n' + k, x, y + R + 19, SA[k], { a: 'middle', s: 14, w: 600, o: off ? 0.62 : 1 });
        });
      },
      table: function (d) { return wide(d.series, 'per cent paid by patients'); }
    },

    'n-mmr': {
      init: { hl: '' }, needs: ['mothers'], controls: function () { return [pick('hl', 'Country', NATIONS)]; }, height: function () { return 350; },
      draw: function (p, d, s) { eightLines(p, d.series, s, { x0: 1985, x1: last(d.series.IND)[0], L: 48, lo: 12, hi: 2300, scale: Math.log, ticks: [15, 60, 250, 1000], tick: indian, years: [1985, 1995, 2005, 2015, last(d.series.IND)[0]], fmt: function (v) { return indian(v) + ' deaths for every 1,00,000 births'; } }); },
      table: function (d) { return wide(d.series, 'deaths for every 1,00,000 births'); }
    },

    'n-stripes': {
      init: { y: 2024 }, needs: ['stripes'], controls: function () { return [range('y', 'Year', 1901, 2024, 1, function (v) { return v; })]; },
      legend: function () { return [['Cooler than the average for 1961 to 1990', B], ['Warmer', O]]; },
      height: function (W) { return W < 600 ? 500 : 440; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, nar = W < 600, L = nar ? 0 : 100, R = 46, h = (H - 24) / 8, w = (W - L - R) / 124, y0 = nar ? 20 : 3;
        EIGHT.forEach(function (k, i) {
          var Y = i * h;
          d.series[k].forEach(function (a) { var v = a[1]; p.el('rect', k + a[0], { x: (L + (a[0] - 1901) * w).toFixed(2), y: (Y + y0).toFixed(1), width: (w + .3).toFixed(2), height: (h - y0 - 3).toFixed(1), fill: mix(v < 0 ? B : O, clamp(Math.abs(v) / 1.25, 0.05, 1) * 100), 'data-tip': SA[k] + ', ' + a[0] + ': ' + (v < 0 ? f1(-v) + ' degrees cooler' : f1(v) + ' degrees warmer') + ' than average' }); });
          p.text('n' + k, nar ? 0 : L - 10, nar ? Y + 14 : Y + h / 2 + 4, SA[k], { a: nar ? 'start' : 'end', s: 13, w: 600 });
          var v = at(d.series[k], +s.y); p.text('v' + k, W - R + 7, Y + (nar ? h / 2 + 12 : h / 2 + 4), v == null ? '' : (v < 0 ? '\u2212' : '+') + Math.abs(v).toFixed(1) + '°', { s: 14, w: 700 });
        });
        if (+s.y) { var x = L + (s.y - 1901) * w + w / 2; p.el('rect', 'cur', { x: x - Math.max(w, 5) / 2 - 1, y: 0, width: Math.max(w, 5) + 2, height: H - 22, fill: 'none', stroke: INK, 'stroke-width': 2, rx: 2 }); }
        [1901, 1930, 1960, 1990, 2024].forEach(function (y) { p.text('y' + y, L + (y - 1901) * w, H - 5, y, { a: y === 1901 ? 'start' : y === 2024 ? 'end' : 'middle', s: 12, f: SOFT }); });
      },
      table: function (d) { return wide(d.series, 'degrees from the 1961 to 1990 average'); }
    },

    'n-floods': {
      init: { hl: '' }, needs: ['floods'], controls: function () { return [pick('hl', 'Country', NATIONS)]; }, height: function () { return 360; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, L = W < 520 ? 82 : 96, pad = Math.min(46, W / 13) + 4, last0 = Math.max.apply(0, EIGHT.map(function (k) { return last(d.series[k])[0]; })), X = function (y) { return L + pad + (y - 2000) / (last0 - 2000) * (W - L - pad - 20); }, rows = ['IND', 'BGD', 'PAK', 'NPL', 'LKA', 'AFG', 'BTN', 'MDV'], ys = { IND: .17, BGD: .40, PAK: .60, NPL: .715, LKA: .79, AFG: .865, BTN: .925, MDV: .98 }, k = Math.min(46, W / 13) / Math.sqrt(5.04e7);
        for (var y = 2000; y <= last0; y += 5) { p.line('g' + y, X(y), 2, X(y), H - 26); p.text('y' + y, X(y), H - 6, y, { a: 'middle', s: 12, f: SOFT }); }
        rows.forEach(function (c) {
          var yy = ys[c] * (H - 34), on = s.hl === c, off = s.hl && !on;
          p.line('b' + c, L, yy, W, yy); p.text('n' + c, L - 8, yy + 4, SA[c], { a: 'end', w: on ? 700 : 500, o: off ? 0.62 : 1 });
          d.series[c].slice().sort(function (a, b) { return b[1] - a[1]; }).forEach(function (a) { if (a[1]) p.el('circle', c + a[0], { cx: X(a[0]), cy: yy, r: Math.max(1.6, Math.sqrt(a[1]) * k).toFixed(1), fill: on ? O : B, opacity: off ? 0.16 : 0.62, stroke: PAPER, 'stroke-width': 1, 'data-tip': SA[c] + ', ' + a[0] + ': ' + people(a[1]) + ' people affected' }); });
        });
        var m = s.hl && d.series[s.hl].reduce(function (a, b) { return b[1] > a[1] ? b : a; });
        if (m) p.text('top', clamp(X(m[0]), L + 70, W - 80), ys[s.hl] * (H - 34) + 5, m[0] + ': ' + people(m[1]), { a: 'middle', w: 700, s: 13.5 });
      },
      table: function (d) { return wide(d.series, 'people affected'); }
    },

    'n-women-work': {
      init: { hl: '' }, needs: ['work-gap'], controls: function () { return [pick('hl', 'Country', NATIONS)]; },
      legend: function () { return [['Men in work', B, 'line'], ['Women in work', O, 'line']]; },
      height: function (W) { return W < 600 ? 640 : 420; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, cols = W < 600 ? 2 : 4, cw = W / cols, ch = H / (8 / cols), g = W < 600 ? 14 : 26;
        EIGHT.forEach(function (k, i) {
          var x0 = (i % cols) * cw + 2, y0 = Math.floor(i / cols) * ch + 26, w = cw - g - 28, h = ch - 56, X = function (y) { return x0 + (y - 1990) / 35 * w; }, Y = function (v) { return y0 + h - v / 100 * h; }, m = d.men[k], f = d.women[k], off = s.hl && s.hl !== k, op = off ? 0.25 : 1;
          p.text('n' + k, x0, y0 - 10, SA[k], { s: 14, w: 700, o: off ? 0.62 : 1 });
          p.line('z' + k, x0, Y(0), x0 + w, Y(0), { c: SOFT, o: .6 });
          p.el('path', 'g' + k, { d: path(m.map(function (a) { return [X(a[0]), Y(a[1])]; })) + path(f.slice().reverse().map(function (a) { return [X(a[0]), Y(a[1])]; })).replace('M', 'L') + 'Z', fill: V, opacity: off ? .07 : .2 });
          var ym = Y(last(m)[1]) + 4, yf = Math.max(Y(last(f)[1]) + 4, ym + 16);
          [[m, B, 'm', ym], [f, O, 'f', yf]].forEach(function (q) { p.el('path', q[2] + k, { d: path(q[0].map(function (a) { return [X(a[0]), Y(a[1])]; })), fill: 'none', stroke: q[1], 'stroke-width': 2.6, opacity: op }); p.text('v' + q[2] + k, x0 + w + 5, q[3], Math.round(last(q[0])[1]), { s: 13, w: 700, o: off ? .62 : 1 }); });
          m.forEach(function (a, j) { p.el('rect', 'h' + k + a[0], { x: X(a[0]) - w / 70, y: y0, width: w / 35, height: h, fill: 'transparent', 'data-tip': SA[k] + ', ' + a[0] + ': ' + f1(a[1]) + ' of every 100 men and ' + f1(f[j][1]) + ' of every 100 women in work' }); });
          p.text('a' + k, x0, y0 + h + 17, '1990', { s: 12, f: SOFT }); p.text('b' + k, x0 + w, y0 + h + 17, '2025', { a: 'end', s: 12, f: SOFT });
        });
      },
      table: function (d) { var r = []; EIGHT.forEach(function (k) { d.men[k].forEach(function (a, j) { r.push([SA[k], a[0], a[1], d.women[k][j][1]]); }); }); return { head: ['Country', 'Year', 'Men in work, per cent', 'Women in work, per cent'], rows: r }; }
    },

    'n-school-steps': {
      init: { y: 2023, hl: '' }, needs: ['schooling'],
      controls: function () { return [range('y', 'Year', 1990, 2023, 1, function (v) { return v; }), pick('hl', 'Country', NATIONS)]; },
      legend: function () { return [['Women’s years of school', O], ['Men’s', B]]; },
      height: function (W) { return W < 600 ? 600 : 370; },
      draw: function (p, d, s) {
        var W = p.W, H = p.H, cols = W < 600 ? 2 : 4, cw = W / cols, ch = H / (8 / cols), n = 11;
        EIGHT.forEach(function (k, i) {
          var x0 = (i % cols) * cw + 2, y0 = Math.floor(i / cols) * ch + 26, w = (cw - 24) / 2, h = ch - 60, u = w / n, sh = h / n, off = s.hl && s.hl !== k, f = at(d.women[k], +s.y), m = at(d.men[k], +s.y);
          p.text('n' + k, x0, y0 - 9, SA[k], { s: 14, w: 700, o: off ? .62 : 1 });
          for (var j = 0; j < n; j++) [[f, O, 0], [m, B, 1]].forEach(function (q) {
            var x = q[2] ? x0 + 2 * w - (j + 1) * u : x0 + j * u, y = y0 + h - (j + 1) * sh, part = clamp((q[0] || 0) - j, 0, 1);
            p.el('rect', 'e' + k + q[2] + j, { x: x + .7, y: y, width: u - 1.4, height: (j + 1) * sh, fill: 'var(--c-none)', opacity: off ? .5 : 1 });
            p.el('rect', 'f' + k + q[2] + j, { x: x + .7, y: y + (1 - part) * (j + 1) * sh, width: u - 1.4, height: part * (j + 1) * sh, fill: q[1], opacity: off ? .25 : 1 });
          });
          p.el('rect', 'h' + k, { x: x0, y: y0, width: 2 * w, height: h, fill: 'transparent', 'data-tip': SA[k] + ', ' + s.y + ': ' + (f == null ? 'no figure' : 'women ' + f1(f) + ' years, men ' + f1(m) + ' years') });
          p.text('a' + k, x0, y0 + h + 18, f == null ? 'no figure' : f1(f), { s: 13.5, w: 700, o: off ? .62 : 1 }); p.text('b' + k, x0 + 2 * w, y0 + h + 18, m == null ? '' : f1(m), { a: 'end', s: 13.5, w: 700, o: off ? .62 : 1 });
        });
      },
      table: function (d) { var r = []; EIGHT.forEach(function (k) { d.men[k].forEach(function (a) { r.push([SA[k], a[0], at(d.women[k], a[0]), a[1]]); }); }); return { head: ['Country', 'Year', 'Women, years', 'Men, years'], rows: r }; }
    }
  };
  CHARTS['n-chamber'].needs = ['delimitation'];

  function wide(series, unit) {
    var ys = {}; EIGHT.forEach(function (k) { series[k].forEach(function (a) { ys[a[0]] = 1; }); });
    return { head: ['Year (' + unit + ')'].concat(EIGHT.map(function (k) { return SA[k]; })), rows: Object.keys(ys).sort().map(function (y) { return [+y].concat(EIGHT.map(function (k) { var v = at(series[k], +y); return v == null ? '' : v; })); }) };
  }

  /* ---- mounting ---- */
  var uid = 0;
  function mount(host, id, o) {
    o = o || {};
    var def = Object.create(CHARTS[id]), s = {}, k, alive = true, data = null, wrap = document.createElement('div'), bar = document.createElement('div'), leg = document.createElement('ul'), box = document.createElement('div'), svg = document.createElementNS(NS, 'svg'), pen = new Pen(svg), inputs = {}, n = ++uid;
    for (k in def.init) s[k] = def.init[k];
    wrap.className = 'lvr'; bar.className = 'lvr-bar'; leg.className = 'lvr-key'; box.className = 'lvr-box';
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', o.label || '');
    box.appendChild(svg); wrap.appendChild(bar); wrap.appendChild(box); wrap.appendChild(leg); host.textContent = ''; host.appendChild(wrap);

    function sync() {
      for (var q in inputs) inputs[q](s[q]);
    }
    function set(t) { for (var q in t) s[q] = t[q]; if (data) { sync(); draw(); } if (o.onset) o.onset(s); }
    function draw() {
      if (!alive || !data) return;
      var W = Math.floor(box.clientWidth); if (!W) return;
      var H = o.height ? Math.max(260, o.height(def.height(W, o.big), W)) : def.height(W, o.big);
      pen.start(W, H); def.draw(pen, data, s); pen.end();
      if (!wrap.classList.contains('ready')) requestAnimationFrame(function () { requestAnimationFrame(function () { wrap.classList.add('ready'); }); });
    }
    function control(c) {
      var d = document.createElement('div'); d.className = 'lvr-c lvr-' + c.type;
      var idd = 'lvr' + n + c.name;
      if (c.type === 'seg') {
        d.setAttribute('role', 'group'); d.setAttribute('aria-label', c.label);
        c.opts.forEach(function (q) { var b = document.createElement('button'); b.type = 'button'; b.textContent = q[1]; b.dataset.v = q[0]; b.onclick = function () { var t = {}; t[c.name] = q[0]; set(t); }; d.appendChild(b); });
        inputs[c.name] = function (v) { [].forEach.call(d.children, function (b) { b.setAttribute('aria-pressed', b.dataset.v === String(v)); }); };
      } else {
        var l = document.createElement('label'); l.htmlFor = idd; l.textContent = c.label; d.appendChild(l);
        var e = document.createElement(c.type === 'pick' ? 'select' : 'input'); e.id = idd;
        if (c.type === 'pick') { c.opts.forEach(function (q) { var p = document.createElement('option'); p.value = q[0]; p.textContent = q[1]; e.appendChild(p); }); e.onchange = function () { var t = {}; t[c.name] = e.value; set(t); }; inputs[c.name] = function (v) { e.value = v == null ? '' : v; }; d.appendChild(e); }
        else {
          e.type = 'range'; e.min = c.lo; e.max = c.hi; e.step = c.step; var out = document.createElement('output'); out.htmlFor = idd;
          var list = id === 'n-pyramids' ? data.years : null;
          e.oninput = function () { var t = {}; t[c.name] = list ? list[+e.value] : +e.value; set(t); };
          inputs[c.name] = function (v) { if (!v) { e.value = c.lo; out.textContent = ''; return; } e.value = list ? list.indexOf(+v) : v; out.textContent = c.show(+e.value); e.setAttribute('aria-valuetext', out.textContent); };
          d.appendChild(e); d.appendChild(out);
        }
      }
      return d;
    }
    var ready = Promise.all(def.needs.map(load)).then(function (r) {
      if (!alive) return; data = r.length > 1 ? r : r[0];
      def.controls(data).forEach(function (c) { bar.appendChild(control(c)); });
      if (def.legend) def.legend(data).forEach(function (q) { var li = document.createElement('li'), i = document.createElement('i'); i.style.background = q[1]; if (q[2]) i.className = q[2]; li.appendChild(i); li.appendChild(document.createTextNode(q[0])); leg.appendChild(li); });
      if (def.drag) def.drag(svg, set);
      sync(); draw();
      if (window.ResizeObserver) { var w0 = box.clientWidth; ro = new ResizeObserver(function () { if (Math.abs(box.clientWidth - w0) > 1) { w0 = box.clientWidth; draw(); } }); ro.observe(box); }
    }).catch(function () { box.innerHTML = '<p class="lvr-sorry">This chart could not load its figures. Try again in a moment.</p>'; });
    var ro = null;
    return { set: set, redraw: draw, state: s, ready: ready, table: function () { return data && def.table(data, s); }, destroy: function () { alive = false; if (ro) ro.disconnect(); host.textContent = ''; } };
  }

  window.LVR = { mount: mount, has: function (id) { return !!CHARTS[id]; }, load: load, ids: Object.keys(CHARTS), SA: SA, people: people, init: function (id) { return CHARTS[id].init; } };
})();
