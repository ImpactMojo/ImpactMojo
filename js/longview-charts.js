/* The Long View: shared chart engine. window.LV = { renderAll, drawMasters, buildCards, wireFilters, heroDots, reveal, VIZ } */
window.LV = (function() {
  var NS = "http://www.w3.org/2000/svg";
  /* One palette for every chart, light and dark. A mark names its colour in the
     code below and is painted with the variable it maps to, so a change of theme
     needs no second drawing. Words are always written in ink. */
  var CSSVARS = '--c-blue:#2563eb;--c-orange:#d9730d;--c-green:#0f9d7a;--c-violet:#7c4ddb;--c-amber:#e0a100;--c-cyan:#0891b2;--c-grey:#64748b;--c-mute:#a7b4c6;--c-b1:#1e3a8a;--c-b2:#2563eb;--c-b3:#6b9bf5;--c-b4:#b9d1fb;--c-paper:#ffffff';
  var DARKVARS = '--c-blue:#4f8df7;--c-orange:#e07b28;--c-green:#1aa583;--c-violet:#9a7bf0;--c-amber:#c79312;--c-cyan:#1796b3;--c-grey:#8291a7;--c-mute:#5d6c85;--c-b1:#9cc0ff;--c-b2:#4f8df7;--c-b3:#3566bd;--c-b4:#27467f;--c-paper:#0f1a30';
  (function () {
    if (!document.head || document.getElementById('lv-palette')) return;
    var st = document.createElement('style'); st.id = 'lv-palette';
    st.textContent = ':root{' + CSSVARS + '}:root[data-theme="dark"],html.dark{' + DARKVARS + '}@media(prefers-color-scheme:dark){:root:not([data-theme]):not(.light){' + DARKVARS + '}}';
    document.head.appendChild(st);
  })();
  var PAINT = { '#4361ee':'blue','#4f46e5':'blue','#1971c2':'blue','#6366f1':'b3','#2563eb':'cyan','#0891b2':'cyan','#0ea5a4':'cyan',
    '#0d9488':'green','#22a06b':'green','#16a34a':'green','#e11d48':'orange','#f97316':'orange','#ea580c':'orange','#d6336c':'orange',
    '#f59e0b':'amber','#eab308':'amber','#7c3aed':'violet','#9333ea':'violet','#a855f7':'violet','#64748b':'grey','#475569':'grey','#94a3b8':'mute',
    '#7d0d23':'b1','#b81d36':'b2','#e0566a':'b3','#f3a6b0':'b4' };
  function paint(v) { var n = typeof v === 'string' && PAINT[v.toLowerCase()]; return n ? 'var(--c-' + n + ')' : v; }
  function mk(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) {
      var v = attrs[k];
      if (k === 'font-weight' && +v > 700) v = 700;
      if (k === 'font-family') v = 'Inter, system-ui, sans-serif';
      if ((k === 'fill' || k === 'stroke' || k === 'stop-color') && typeof v === 'string') {
        if (tag === 'text' && k === 'fill') {
          if (v === '#fff' || v === '#ffffff') { e.setAttribute('data-on', '1'); }
          else if (PAINT[v.toLowerCase()]) v = 'var(--chart-ink, #334155)';
        } else if (k === 'stroke' && (v === '#fff' || v === '#ffffff')) v = 'var(--c-paper)';
        else v = paint(v);
        if (v.indexOf('var(') === 0) { e.style.setProperty(k, v); continue; }
      }
      e.setAttribute(k, v);
    }
    if (text != null) e.textContent = text;
    return e;
  }
  /* White words sit on marks of many colours. Once a chart is drawn, each is given
     whichever of white and near-black reads better on the mark beneath it. */
  function lum(c) { var m = (c || '').match(/[\d.]+/g); if (!m) return null; return m.slice(0, 3).map(function (x) { x = x / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }).reduce(function (a, x, i) { return a + x * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function inkOn(svg) {
    var marks = [].slice.call(svg.querySelectorAll('rect,circle,path,polygon,ellipse'));
    [].forEach.call(svg.querySelectorAll('[data-on]'), function (t) {
      var b; try { b = t.getBBox(); } catch (e) { return; }
      var x = b.x + b.width / 2, y = b.y + b.height / 2, L = null;
      marks.forEach(function (m) {
        if (!(m.compareDocumentPosition(t) & 4)) return;
        var f = getComputedStyle(m).fill; if (!f || f === 'none' || f.indexOf('url') === 0) return;
        var o = parseFloat(m.getAttribute('opacity') || m.getAttribute('fill-opacity') || 1); if (o < 0.5) return;
        var q = m.getBBox(); if (q.x > x || q.y > y || q.x + q.width < x || q.y + q.height < y) return;
        var l = lum(f); if (l != null) L = l;
      });
      if (L == null) { t.style.fill = 'var(--chart-ink, #334155)'; return; }
      t.style.fill = 1.05 / (L + 0.05) >= (L + 0.05) / 0.0535 ? '#ffffff' : '#0b1120';
    });
  }
  function clear(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function ink() { return (getComputedStyle(document.documentElement).getPropertyValue('--chart-ink') || '#475569').trim(); }
  function gridc() { return (getComputedStyle(document.documentElement).getPropertyValue('--chart-grid') || '#e8edf4').trim(); }
  function css(name, fallback) { return (getComputedStyle(document.documentElement).getPropertyValue(name) || fallback).trim() || fallback; }
  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  var W = 460, H = 290;
  var COL = { blue: '#4361ee', teal: '#0d9488', amber: '#f59e0b', red: '#e11d48', purple: '#7c3aed', green: '#16a34a', slate: '#64748b' };

  var ONLY = null;
  function grab(id) { return ONLY ? (ONLY.id === id ? ONLY.svg : null) : document.getElementById(id); }
  function frame(id) {
    var svg = grab(id); if (!svg) return null;
    clear(svg); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); return svg;
  }
  function animPath(path) {
    if (reduced() || !path.getTotalLength) return;
    var len = path.getTotalLength(); if (!len) return;
    path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
    path.style.transition = 'stroke-dashoffset 1.3s ease';
    requestAnimationFrame(function(){ path.style.strokeDashoffset = 0; });
  }
  function fadeIn(node, delay) {
    if (reduced()) return;
    node.style.opacity = 0; node.style.transition = 'opacity 0.6s ease ' + (delay || 0) + 's';
    requestAnimationFrame(function(){ node.style.opacity = 1; });
  }

  /* ---------- Generic line chart ---------- */
  /* ===== shared design helpers ===== */
  function ensureDefs(svg) { var d = svg.querySelector('defs'); if (!d) { d = mk('defs', {}); svg.insertBefore(d, svg.firstChild); } return d; }
  function vGrad(svg, gid, color, topOp, botOp) { return botOp < 0.1 ? 'color-mix(in srgb, ' + paint(color) + ' 16%, transparent)' : color; }
  function smooth(pts) {
    if (pts.length < 3) return 'M' + pts.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L');
    var d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i-1] || pts[i], p1 = pts[i], p2 = pts[i+1], p3 = pts[i+2] || p2;
      var c1x = p1[0] + (p2[0]-p0[0])/6, c1y = p1[1] + (p2[1]-p0[1])/6;
      var c2x = p2[0] - (p3[0]-p1[0])/6, c2y = p2[1] - (p3[1]-p1[1])/6;
      d += ' C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  }
  function callout(svg, x, y, anchor, lines) {
    var yy = y;
    lines.forEach(function(ln) {
      svg.appendChild(mk('text', { x: x, y: yy, 'text-anchor': anchor, 'font-size': ln.s || 11, 'font-weight': ln.w || 400, fill: ln.c || ink(), 'font-family': ln.f || 'Inter, sans-serif' }, ln.t));
      yy += ln.gap || ((ln.s || 11) + 4);
    });
  }
  function tick(svg, x, y, txt, anchor) {
    svg.appendChild(mk('text', { x: x, y: y, 'text-anchor': anchor || 'middle', 'font-size': 9.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, txt));
  }

  /* ---------- Line / area chart with annotation callout ---------- */
  function lineChart(id, data, o) {
    var svg = frame(id); if (!svg) return;
    var mL = 30, mR = 54, mT = 30, mB = 36;
    var xs = data.map(function(d){ return d.x; });
    var xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs), yMax = o.yMax, yMin = o.yMin || 0;
    function X(x){ return mL + (x - xmin) / (xmax - xmin) * (W - mL - mR); }
    function Y(y){ return H - mB - ((y - yMin) / (yMax - yMin)) * (H - mT - mB); }
    var pts = data.map(function(p){ return [X(p.x), Y(p.y)]; });
    svg.appendChild(mk('line', { x1: mL, y1: Y(yMin), x2: W - mR, y2: Y(yMin), stroke: gridc(), 'stroke-width': 1 }));
    if (o.refLine) {
      svg.appendChild(mk('line', { x1: mL, y1: Y(o.refLine.y), x2: W - mR, y2: Y(o.refLine.y), stroke: ink(), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }));
      svg.appendChild(mk('text', { x: W - mR + 4, y: Y(o.refLine.y) + 4, 'font-size': 11, fill: ink(), 'font-family': 'Inter, sans-serif' }, o.refLine.label));
    }
    var lineD = smooth(pts);
    if (o.area) {
      var fill = vGrad(svg, id + '-area', o.color, 0.32, 0.015);
      svg.appendChild(mk('path', { d: lineD + ' L' + X(xmax).toFixed(1) + ',' + Y(yMin).toFixed(1) + ' L' + X(xmin).toFixed(1) + ',' + Y(yMin).toFixed(1) + ' Z', fill: fill }));
    }
    var path = mk('path', { d: lineD, fill: 'none', stroke: o.color, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    svg.appendChild(path); animPath(path);
    data.forEach(function(p, i){
      var isEnd = (i === 0 || i === data.length - 1);
      if (isEnd || (o.labelEvery && i % o.labelEvery === 0)) tick(svg, X(p.x), H - mB + 16, o.xfmt ? o.xfmt(p.x) : p.x);
      svg.appendChild(mk('circle', { cx: X(p.x), cy: Y(p.y), r: isEnd ? 5 : 3, fill: o.color, stroke: '#fff', 'stroke-width': isEnd ? 1.6 : 0 }));
    });
    var f = data[0], l = data[data.length - 1];
    svg.appendChild(mk('text', { x: X(f.x) + 8, y: Y(f.y) - 11, 'text-anchor': 'start', 'font-size': 15, 'font-weight': 700, fill: o.color, 'font-family': 'Inter, sans-serif' }, o.valfmt(f.y)));
    svg.appendChild(mk('text', { x: X(l.x) - 6, y: Y(l.y) - 11, 'text-anchor': 'end', 'font-size': 15, 'font-weight': 700, fill: o.color, 'font-family': 'Inter, sans-serif' }, o.valfmt(l.y)));
    if (o.callout) callout(svg, o.callout.x, o.callout.y, o.callout.anchor, o.callout.lines);
  }

  /* ---------- Vertical bar chart with reference line ---------- */
  function barChart(id, data, o) {
    var svg = frame(id); if (!svg) return;
    var mL = 18, mR = 66, mT = 30, mB = 42;
    var yMax = o.yMax, n = data.length, gap = 30;
    var bw = (W - mL - mR - gap * (n - 1)) / n;
    function Y(y){ return H - mB - (y / yMax) * (H - mT - mB); }
    svg.appendChild(mk('line', { x1: mL, y1: Y(0), x2: W - mR, y2: Y(0), stroke: ink(), 'stroke-width': 1.4 }));
    data.forEach(function(dd, i){
      var x = mL + i * (bw + gap);
      var fill = vGrad(svg, id + '-b' + i, dd.color, dd.highlight ? 1 : 0.78, dd.highlight ? 0.72 : 0.5);
      var rect = mk('rect', { x: x, y: Y(dd.y), width: bw, height: Y(0) - Y(dd.y), rx: 7, fill: fill });
      svg.appendChild(rect); fadeIn(rect, i * 0.1);
      svg.appendChild(mk('text', { x: x + bw/2, y: Y(dd.y) - 9, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: dd.color, 'font-family': 'Inter, sans-serif' }, o.valfmt(dd.y)));
      svg.appendChild(mk('text', { x: x + bw/2, y: H - mB + 18, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': dd.highlight ? 700 : 400, fill: ink(), 'font-family': 'Amaranth, sans-serif' }, dd.label));
    });
    if (o.refLine) {
      var ry = Y(o.refLine.value);
      svg.appendChild(mk('line', { x1: mL, y1: ry, x2: W - mR + 6, y2: ry, stroke: ink(), 'stroke-width': 1, 'stroke-dasharray': '5,4', opacity: 0.7 }));
      svg.appendChild(mk('text', { x: W - mR + 10, y: ry - 4, 'font-size': 9.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.refLine.label));
    }
    if (o.callout) callout(svg, o.callout.x, o.callout.y, o.callout.anchor, o.callout.lines);
  }

  /* ---------- Horizontal bar chart with reference line ---------- */
  function hbarChart(id, data, o) {
    var svg = frame(id); if (!svg) return;
    var mL = 108, mR = 50, mT = 24, mB = 28;
    var xMax = o.xMax, n = data.length, gap = (o.gap != null ? o.gap : 18);
    var bh = (H - mT - mB - gap * (n - 1)) / n;
    function Xv(v){ return mL + (v / xMax) * (W - mL - mR); }
    data.forEach(function(dd, i){
      var y = mT + i * (bh + gap);
      svg.appendChild(mk('text', { x: mL - 12, y: y + bh/2 + 4, 'text-anchor': 'end', 'font-size': 12, fill: ink(), 'font-family': 'Amaranth, sans-serif' }, dd.label));
      svg.appendChild(mk('rect', { x: mL, y: y, width: W - mL - mR, height: bh, rx: 7, fill: gridc(), opacity: 0.5 }));
      var bar = mk('rect', { x: mL, y: y, width: Xv(dd.y) - mL, height: bh, rx: 7, fill: dd.color });
      svg.appendChild(bar); fadeIn(bar, i * 0.1);
      svg.appendChild(mk('text', { x: Xv(dd.y) + 8, y: y + bh/2 + 4.5, 'font-size': 14, 'font-weight': 700, fill: dd.vcolor || ink(), 'font-family': 'Inter, sans-serif' }, o.valfmt(dd.y)));
    });
    if (o.refLine) {
      var rx = Xv(o.refLine.value);
      svg.appendChild(mk('line', { x1: rx, y1: mT - 13, x2: rx, y2: H - mB + 3, stroke: ink(), 'stroke-width': 1, 'stroke-dasharray': '5,4', opacity: 0.8 }));
      svg.appendChild(mk('text', { x: rx, y: mT - 17, 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 700, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.refLine.label));
    }
  }

  /* ---------- The "honest axis" method panel ---------- */
  function ethicChart(id) {
    var svg = frame(id); if (!svg) return;
    var life = DATA.classics.life, vals = life.map(function(d){ return d[1]; });
    svg.appendChild(mk('text', { x: W/2, y: 20, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, 'Length of life in India: 70.1, 70.4 and 70.7 years'));
    function panel(ox, pw, yScaleMin, title, color) {
      var top = 44, base = H - 50, n = vals.length, gap = 18, bw = (pw - gap * (n - 1)) / n, yTop = yScaleMin ? 70.8 : 80, range = yTop - yScaleMin;
      function Y(v){ return top + (yTop - v) / range * (base - top); }
      svg.appendChild(mk('line', { x1: ox - 6, y1: base, x2: ox + pw + 4, y2: base, stroke: ink(), 'stroke-width': 1.3 }));
      vals.forEach(function(v, i){
        var x = ox + i * (bw + gap);
        var fill = vGrad(svg, id + '-' + ox + '-' + i, color, 0.95, 0.6);
        var r = mk('rect', { x: x, y: Y(v), width: bw, height: base - Y(v), rx: 4, fill: fill });
        svg.appendChild(r); fadeIn(r, i * 0.08);
        tick(svg, x + bw / 2, base + 14, life[i][0], 'middle');
      });
      svg.appendChild(mk('text', { x: ox - 9, y: base + 3, 'text-anchor': 'end', 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, yScaleMin));
      svg.appendChild(mk('text', { x: ox + pw/2, y: H - 12, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: color, 'font-family': 'Inter, sans-serif' }, title));
    }
    panel(58, 150, 70, 'axis starts at 70', COL.red);
    panel(268, 150, 0, 'axis starts at 0', COL.teal);
  }

  /* ---------- One bar a year, above or below the 1961 to 1990 average ---------- */
  function climateChart(id, d) {
    var svg = frame(id); if (!svg) return;
    var mL = 34, mR = 12, mT = 26, mB = 26, n = d.length, bw = (W - mL - mR) / n, lo = -1, hi = 1.6;
    function Y(v) { return mT + (hi - v) / (hi - lo) * (H - mT - mB); }
    [-1, -0.5, 0, 0.5, 1, 1.5].forEach(function (t) {
      svg.appendChild(mk('line', { x1: mL, x2: W - mR, y1: Y(t), y2: Y(t), stroke: t ? gridc() : ink(), 'stroke-width': 1 }));
      tick(svg, mL - 5, Y(t) + 3, (t > 0 ? '+' : t < 0 ? '\u2212' : '') + Math.abs(t), 'end');
    });
    d.forEach(function (p, i) {
      var v = p[1], y = Y(Math.max(0, v));
      svg.appendChild(mk('rect', { x: (mL + i * bw).toFixed(2), y: y.toFixed(1), width: Math.max(1, bw - 0.7).toFixed(2), height: Math.max(0.6, Math.abs(Y(0) - Y(v))).toFixed(1), fill: v < 0 ? COL.blue : COL.red }));
      if (p[0] % 20 === 0 || i === 0) tick(svg, mL + i * bw + 3, H - 9, p[0], i ? 'middle' : 'start');
    });
    svg.appendChild(mk('text', { x: mL, y: 14, 'font-size': 11, fill: ink() }, '\u00b0C above or below the 1961 to 1990 average'));
    var l = d[n - 1];
    svg.appendChild(mk('text', { x: W - mR, y: Y(1.32), 'text-anchor': 'end', 'font-size': 13, 'font-weight': 700, fill: ink() }, l[0] + ': +' + l[1].toFixed(2)));
  }

  /* ---------- Beeswarm (distribution, one dot per item) ---------- */
  function beeswarm(id, data, o) {
    var svg = frame(id); if (!svg) return;
    var vh = 162; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + vh);
    var mL = 26, mR = 22, axisY = vh - 32, vMax = o.vMax, r = 4.5, step = r * 2.1;
    function X(v){ return mL + (v / vMax) * (W - mL - mR); }
    svg.appendChild(mk('line', { x1: mL, y1: axisY, x2: W - mR, y2: axisY, stroke: ink(), 'stroke-width': 1 }));
    (o.ticks || []).forEach(function(t){ if (X(t) <= W - mR) { svg.appendChild(mk('line', { x1: X(t), y1: axisY, x2: X(t), y2: axisY + 5, stroke: ink(), 'stroke-width': 1 })); tick(svg, X(t), axisY + 16, t); } });
    if (o.ref) {
      svg.appendChild(mk('line', { x1: X(o.ref.v), y1: 34, x2: X(o.ref.v), y2: axisY, stroke: ink(), 'stroke-width': 1, 'stroke-dasharray': '5,4', opacity: 0.5 }));
      svg.appendChild(mk('text', { x: X(o.ref.v) + 4, y: 31, 'font-size': 9.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.ref.label));
    }
    var placed = [];
    data.slice().sort(function(a, b){ return a.v - b.v; }).forEach(function(d){
      var cx = X(d.v), cy = axisY - r - 2, k = 0;
      while (placed.some(function(p){ return Math.abs(p.x - cx) < step && Math.abs(p.y - cy) < step; })) { k++; cy = axisY - r - 2 - k * step; }
      placed.push({ x: cx, y: cy, d: d });
    });
    placed.forEach(function(p){ var d = p.d; svg.appendChild(mk('circle', { cx: p.x, cy: p.y, r: d.hl ? 6.5 : r, fill: d.hl ? o.hlColor : o.dotColor, 'fill-opacity': d.hl ? 1 : 0.8, stroke: d.hl ? '#fff' : 'none', 'stroke-width': d.hl ? 1.6 : 0 })); });
    // isolated outliers labelled inline (e.g. Qatar); the highlighted dot gets a key, so its label never sits on the cluster
    placed.forEach(function(p){ if (p.d.label && !p.d.hl) svg.appendChild(mk('text', { x: p.x, y: p.y - 11, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, p.d.label)); });
    var hl = data.filter(function(d){ return d.hl; })[0];
    if (hl) {
      svg.appendChild(mk('circle', { cx: mL + 5, cy: 14, r: 6, fill: o.hlColor }));
      svg.appendChild(mk('text', { x: mL + 16, y: 18, 'font-size': 11, 'font-weight': 700, fill: o.hlColor, 'font-family': 'Inter, sans-serif' }, hl.label + ', ' + hl.v + (o.hlUnit !== undefined ? o.hlUnit : ' t') ));
    }
    svg.appendChild(mk('text', { x: (mL + W - mR) / 2, y: vh - 6, 'text-anchor': 'middle', 'font-size': 9.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.axisLabel));
  }

  /* ---------- Funnel (a narrowing pipeline) ---------- */
  function funnel(id, data, o) {
    var svg = frame(id); if (!svg) return;
    var mT = 22, mB = 18, cx = W / 2 + 18, n = data.length, gap = 9, maxW = W - 200;
    var bh = (H - mT - mB - gap * (n - 1)) / n;
    function bw(v){ return (v / o.vMax) * maxW; }
    data.forEach(function(d, i){
      var y = mT + i * (bh + gap), w = bw(d.v);
      if (i < n - 1) {
        var w2 = bw(data[i+1].v), y2 = y + bh + gap;
        svg.appendChild(mk('path', { d: 'M' + (cx - w/2) + ',' + (y + bh) + ' L' + (cx + w/2) + ',' + (y + bh) + ' L' + (cx + w2/2) + ',' + y2 + ' L' + (cx - w2/2) + ',' + y2 + ' Z', fill: o.colors[i], opacity: 0.13 }));
      }
      var fill = vGrad(svg, id + '-f' + i, o.colors[i], 0.95, 0.68);
      var rect = mk('rect', { x: cx - w/2, y: y, width: w, height: bh, rx: 5, fill: fill });
      svg.appendChild(rect); fadeIn(rect, i * 0.1);
      svg.appendChild(mk('text', { x: 16, y: y + bh/2 + 4, 'font-size': 11, fill: ink(), 'font-family': 'Amaranth, sans-serif' }, d.label));
      svg.appendChild(mk('text', { x: cx + w/2 - 9, y: y + bh/2 + 4.5, 'text-anchor': 'end', 'font-size': 13, 'font-weight': 700, fill: '#fff', 'font-family': 'Inter, sans-serif' }, d.v + '%'));
    });
  }

  /* ---------- Radial donut (parts of a whole) ---------- */
  function donut(id, data, o) {
    var svg = frame(id); if (!svg) return;
    var cx = 138, cy = 150, rO = 92, rI = 54, total = data.reduce(function(s, d){ return s + d.v; }, 0);
    function arc(a0, a1) {
      var p0o = polar(cx, cy, rO, a0), p1o = polar(cx, cy, rO, a1), p1i = polar(cx, cy, rI, a1), p0i = polar(cx, cy, rI, a0);
      var lg = (a1 - a0) > 180 ? 1 : 0;
      return 'M' + p0o[0].toFixed(1) + ',' + p0o[1].toFixed(1) + ' A' + rO + ',' + rO + ' 0 ' + lg + ' 1 ' + p1o[0].toFixed(1) + ',' + p1o[1].toFixed(1) +
             ' L' + p1i[0].toFixed(1) + ',' + p1i[1].toFixed(1) + ' A' + rI + ',' + rI + ' 0 ' + lg + ' 0 ' + p0i[0].toFixed(1) + ',' + p0i[1].toFixed(1) + ' Z';
    }
    var ang = 0;
    data.forEach(function(d, i){
      var a1 = ang + d.v / total * 360;
      var p = mk('path', { d: arc(ang, a1), fill: d.color });
      svg.appendChild(p); fadeIn(p, i * 0.08);
      ang = a1;
    });
    // centre stat
    svg.appendChild(mk('text', { x: cx, y: cy - 4, 'text-anchor': 'middle', 'font-size': 28, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, o.centerBig));
    svg.appendChild(mk('text', { x: cx, y: cy + 14, 'text-anchor': 'middle', 'font-size': 11, fill: ink(), 'font-family': 'Amaranth, sans-serif' }, o.centerSub));
    // legend
    var lx = 268, ly = 44, lh = (H - 70) / data.length;
    data.forEach(function(d, i){
      var y = ly + i * lh;
      svg.appendChild(mk('rect', { x: lx, y: y - 9, width: 12, height: 12, rx: 3, fill: d.color }));
      svg.appendChild(mk('text', { x: lx + 19, y: y + 1, 'font-size': 11.5, fill: ink(), 'font-family': 'Amaranth, sans-serif' }, d.label));
      svg.appendChild(mk('text', { x: W - 16, y: y + 1, 'text-anchor': 'end', 'font-size': 12, 'font-weight': 700, fill: d.color, 'font-family': 'Inter, sans-serif' }, d.v + '%'));
    });
  }

  /* ---------- Dumbbell (gap between two values) ---------- */
  function dumbbell(id, data, o) {
    var svg = frame(id); if (!svg) return;
    var mL = 134, mR = 26, mT = 44, mB = 30;
    var n = data.length, rowH = (H - mT - mB) / n;
    var lo = (o.lo != null ? o.lo : 0), hi = (o.hi != null ? o.hi : 100);
    function X(v){ return mL + ((v - lo) / (hi - lo)) * (W - mL - mR); }
    (o.ticks || [0, 25, 50, 75, 100]).forEach(function(t){
      svg.appendChild(mk('line', { x1: X(t), y1: mT - 6, x2: X(t), y2: H - mB, stroke: gridc(), 'stroke-width': 1 }));
      tick(svg, X(t), H - mB + 15, t + '%');
    });
    // legend
    svg.appendChild(mk('circle', { cx: mL + 2, cy: 22, r: 5, fill: o.fColor }));
    svg.appendChild(mk('text', { x: mL + 12, y: 26, 'font-size': 11, 'font-weight': 700, fill: o.fColor, 'font-family': 'Inter, sans-serif' }, o.fLabel || 'Women'));
    svg.appendChild(mk('circle', { cx: mL + (o.mOffset || 78), cy: 22, r: 5, fill: o.mColor }));
    svg.appendChild(mk('text', { x: mL + (o.mOffset || 78) + 10, y: 26, 'font-size': 11, 'font-weight': 700, fill: o.mColor, 'font-family': 'Inter, sans-serif' }, o.mLabel || 'Men'));
    data.forEach(function(d, i){
      var y = mT + i * rowH + rowH / 2;
      svg.appendChild(mk('text', { x: mL - 12, y: y + 4, 'text-anchor': 'end', 'font-size': 11.5, fill: ink(), 'font-family': 'Amaranth, sans-serif' }, d.label));
      var xf = X(d.f), xm = X(d.m), lo = Math.min(xf, xm), hi = Math.max(xf, xm);
      var line = mk('line', { x1: lo, y1: y, x2: hi, y2: y, stroke: ink(), 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.45 });
      svg.appendChild(line); fadeIn(line, i * 0.08);
      svg.appendChild(mk('circle', { cx: xm, cy: y, r: 5.5, fill: o.mColor }));
      svg.appendChild(mk('circle', { cx: xf, cy: y, r: 5.5, fill: o.fColor }));
      // value labels: put each just outside its dot
      svg.appendChild(mk('text', { x: xf + (xf <= xm ? -9 : 9), y: y + 4, 'text-anchor': xf <= xm ? 'end' : 'start', 'font-size': 11, 'font-weight': 700, fill: o.fColor, 'font-family': 'Inter, sans-serif' }, d.f));
      svg.appendChild(mk('text', { x: xm + (xm < xf ? -9 : 9), y: y + 4, 'text-anchor': xm < xf ? 'end' : 'start', 'font-size': 11, 'font-weight': 700, fill: o.mColor, 'font-family': 'Inter, sans-serif' }, d.m));
    });
  }


  /* ---------- UpSet plot (which sets overlap, and how much) ----------
     A Venn diagram stops being readable at four sets and cannot be drawn
     honestly at six. An UpSet plot replaces the overlapping circles with a
     matrix: every column is one exact combination, the dots below say which
     sets are in it, and the bar above says how many members it has. It is the
     right form here because the question is not "how common is each of these"
     but "how often do they land on the same district". */
  function upset(id, v, o) {
    var svg = frame(id); if (!svg) return;
    var acc = 'var(--c-' + (o && o.acc === 2 ? 'orange' : 'blue') + ')';
    var sets = v.sets, cols = v.shown, ns = sets.length, nc = cols.length;

    var mL = 6, setW = 44, labX = mL + setW + 8, matL = 210, matR = 452;
    var barTop = 30, barH = 96, base = barTop + barH;
    var matT = base + 22, rowH = 21, colW = (matR - matL) / nc;
    var vh = matT + ns * rowH + 44;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + vh);

    // The <title> is the accessible name. frame() cleared the element, so it
    // has to be put back here or the chart has no name at all.
    svg.appendChild(mk('title', {}, o && o.alt ? o.alt : 'UpSet plot of overlapping groups'));

    var maxN = Math.max.apply(null, cols.map(function(c){ return c.n; }));
    var maxS = Math.max.apply(null, sets.map(function(s){ return s.n; }));
    var idx = {}; sets.forEach(function(s, i){ idx[s.key] = i; });

    /* ----- left: how big each set is on its own ----- */
    // The label lane is fixed and the labels are prose, so a long one used to
    // run straight through its own count ("No clean cooking fu351"). The lane is
    // now wide enough for the longest of them at full size, which is what
    // actually fixes it: measuring alone did not, because the chart draws before
    // Inter has loaded and the fallback face measures narrower, so every label
    // passed the check and then reflowed wider once the real font arrived. The
    // step-down below stays as a backstop for longer labels in future data;
    // getComputedTextLength returns 0 when the node is not laid out (a hidden
    // tab, print), and a character-count estimate would have to assume a font
    // that may not be the one in use, so in that case leave the size alone.
    var lane = (matL - 26) - labX;
    sets.forEach(function(s, i) {
      var y = matT + i * rowH, w = Math.max(2, (s.n / maxS) * setW);
      svg.appendChild(mk('rect', { x: mL + setW - w, y: y + rowH / 2 - 5, width: w, height: 10,
        rx: 3, fill: acc, opacity: 0.30 }));
      var t = mk('text', { x: labX, y: y + rowH / 2 + 4, 'font-size': 10,
        fill: ink(), 'font-family': 'Inter, sans-serif' }, s.label);
      svg.appendChild(t);
      for (var fs = 10; fs > 7.5; fs -= 0.5) {
        var wpx = t.getComputedTextLength ? t.getComputedTextLength() : 0;
        if (!wpx || wpx <= lane) break;
        t.setAttribute('font-size', fs - 0.5);
      }
      svg.appendChild(mk('text', { x: matL - 8, y: y + rowH / 2 + 4, 'text-anchor': 'end',
        'font-size': 9.5, fill: ink(), opacity: 0.75,
        'font-family': 'JetBrains Mono, monospace' }, String(s.n)));
    });

    /* ----- top: how big each exact combination is ----- */
    cols.forEach(function(c, j) {
      var cx = matL + j * colW + colW / 2;
      var h = Math.max(2, (c.n / maxN) * barH), bw = Math.min(15, colW - 7);
      var g = mk('g', {});
      var names = c.sets.map(function(k){ return sets[idx[k]].label; });
      g.appendChild(mk('title', {}, c.n + ' ' + (o && o.unit || 'districts') + ': ' +
        (names.length ? names.join(' + ') : 'none of these')));
      g.appendChild(mk('rect', { x: cx - bw / 2, y: base - h, width: bw, height: h,
        rx: 4, fill: acc }));
      g.appendChild(mk('text', { x: cx, y: base - h - 5, 'text-anchor': 'middle',
        'font-size': 9.5, 'font-weight': 700, fill: ink(),
        'font-family': 'JetBrains Mono, monospace' }, String(c.n)));
      // a generous, invisible hit area so the hover target is bigger than the mark
      g.appendChild(mk('rect', { x: matL + j * colW, y: barTop, width: colW,
        height: (matT + ns * rowH) - barTop, fill: 'transparent' }));
      svg.appendChild(g); fadeIn(g, j * 0.04);
    });

    svg.appendChild(mk('line', { x1: matL - 4, y1: base, x2: matR, y2: base,
      stroke: gridc(), 'stroke-width': 1 }));

    /* ----- the matrix: filled = in this combination ----- */
    cols.forEach(function(c, j) {
      var cx = matL + j * colW + colW / 2, on = {};
      c.sets.forEach(function(k){ on[idx[k]] = 1; });
      var rows = c.sets.map(function(k){ return idx[k]; }).sort(function(a, b){ return a - b; });
      if (rows.length > 1) {
        svg.appendChild(mk('line', { x1: cx, y1: matT + rows[0] * rowH + rowH / 2,
          x2: cx, y2: matT + rows[rows.length - 1] * rowH + rowH / 2,
          stroke: acc, 'stroke-width': 2 }));
      }
      sets.forEach(function(s, i) {
        svg.appendChild(mk('circle', { cx: cx, cy: matT + i * rowH + rowH / 2, r: 4.5,
          fill: on[i] ? acc : gridc() }));
      });
      // A column with no filled dot is the group that has none of them -- a real
      // and interesting category, but an unlabelled empty column reads as a
      // drawing fault, so it gets named.
      if (!rows.length) {
        svg.appendChild(mk('text', { x: cx, y: matT + ns * rowH + 11, 'text-anchor': 'middle',
          'font-size': 8.5, fill: ink(), opacity: 0.85,
          'font-family': 'Inter, sans-serif' }, 'none'));
      }
    });

    /* ----- what is not drawn ----- */
    if (v.hiddenCombos > 0) {
      svg.appendChild(mk('text', { x: mL, y: vh - 7, 'font-size': 9, fill: ink(),
        opacity: 0.8, 'font-family': 'Inter, sans-serif' },
        'The ' + nc + ' largest of ' + (nc + v.hiddenCombos) + ' combinations. The other ' +
        v.hiddenCombos + ' hold ' + v.hiddenDistricts + ' ' + (o && o.unit || 'districts') + '.'));
    }
    svg.appendChild(mk('text', { x: mL, y: 15, 'font-size': 9.5, fill: ink(), opacity: 0.8,
      'font-family': 'Inter, sans-serif' }, o && o.caption || ''));
  }

  /* ---------- Heatmap (matrix) ---------- */
  function heatmap(id, m, o) {
    var svg = frame(id); if (!svg) return;
    var mL = 150, mT = 40, mR = 16, mB = 16, nc = m.cols.length, nr = m.rows.length;
    var cw = (W - mL - mR) / nc, ch = (H - mT - mB) / nr, gap = 3;
    function shade(v){ if (v == null) return gridc(); var t = Math.max(0, Math.min(1, (v - o.min) / (o.max - o.min)));
      // light to deep blue
      var r = Math.round(219 + (29 - 219) * t), g = Math.round(234 + (78 - 234) * t), b = Math.round(254 + (216 - 254) * t);
      return 'rgb(' + r + ',' + g + ',' + b + ')'; }
    m.cols.forEach(function(c, j){ svg.appendChild(mk('text', { x: mL + j * cw + cw / 2, y: mT - 12, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, c)); });
    m.rows.forEach(function(rw, i){
      svg.appendChild(mk('text', { x: mL - 10, y: mT + i * ch + ch / 2 + 4, 'text-anchor': 'end', 'font-size': 11, fill: ink(), 'font-family': 'Amaranth, sans-serif' }, rw));
      m.cols.forEach(function(c, j){
        var v = m.values[i][j], x = mL + j * cw + gap / 2, y = mT + i * ch + gap / 2;
        var cell = mk('rect', { x: x, y: y, width: cw - gap, height: ch - gap, rx: 5, fill: shade(v) });
        svg.appendChild(cell); fadeIn(cell, (i + j) * 0.05);
        var t = v == null ? 0 : Math.max(0, Math.min(1, (v - o.min) / (o.max - o.min)));
        svg.appendChild(mk('text', { x: x + (cw - gap) / 2, y: y + (ch - gap) / 2 + 4, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: v == null ? ink() : '#fff', 'font-family': 'Inter, sans-serif' }, v == null ? '–' : v + '%'));
      });
    });
  }

  /* ---------- Forest plot (estimate + uncertainty range) ---------- */
  function forest(id, data, o) {
    var svg = frame(id); if (!svg) return;
    var mL = 128, mR = 40, mT = 32, mB = 34, n = data.length, rowH = (H - mT - mB) / n;
    function X(v){ return mL + (v / o.vMax) * (W - mL - mR); }
    (o.ticks || []).forEach(function(t){
      svg.appendChild(mk('line', { x1: X(t), y1: mT - 6, x2: X(t), y2: H - mB, stroke: gridc(), 'stroke-width': 1 }));
      tick(svg, X(t), H - mB + 15, t + '°');
    });
    (o.refs || []).forEach(function(rf){
      svg.appendChild(mk('line', { x1: X(rf.v), y1: mT - 7, x2: X(rf.v), y2: H - mB + 2, stroke: rf.color, 'stroke-width': 1.2, 'stroke-dasharray': '4,3' }));
      svg.appendChild(mk('text', { x: X(rf.v) + (rf.side === 'end' ? -3 : 3), y: mT - 10, 'text-anchor': rf.side || 'middle', 'font-size': 9.5, 'font-weight': 700, fill: rf.color, 'font-family': 'JetBrains Mono, monospace' }, rf.label));
    });
    data.forEach(function(d, i){
      var y = mT + i * rowH + rowH / 2;
      svg.appendChild(mk('text', { x: mL - 12, y: y + 4, 'text-anchor': 'end', 'font-size': 11, fill: ink(), 'font-family': 'Amaranth, sans-serif' }, d.label));
      var wk = mk('line', { x1: X(d.lo), y1: y, x2: X(d.hi), y2: y, stroke: d.color, 'stroke-width': 2.4, 'stroke-linecap': 'round' });
      svg.appendChild(wk); fadeIn(wk, i * 0.08);
      [d.lo, d.hi].forEach(function(v){ svg.appendChild(mk('line', { x1: X(v), y1: y - 4, x2: X(v), y2: y + 4, stroke: d.color, 'stroke-width': 2 })); });
      svg.appendChild(mk('circle', { cx: X(d.est), cy: y, r: 5, fill: d.color, stroke: '#fff', 'stroke-width': 1.4 }));
      svg.appendChild(mk('text', { x: X(d.hi) + 8, y: y + 4, 'font-size': 11.5, 'font-weight': 700, fill: d.color, 'font-family': 'Inter, sans-serif' }, d.est + '°'));
    });
  }

  /* ---------- Small multiples (a grid of mini line charts) ---------- */
  function smallMultiples(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 250; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var s = o.series, cols = o.cols || 4, rows = Math.ceil(s.length / cols);
    var gx = 8, gyTop = 8, padR = 8, padB = 18;
    var pw = (vw - gx - padR) / cols, ph = (vh - gyTop - padB) / rows, yMax = o.yMax;
    s.forEach(function(ser, i){
      var c = i % cols, r = Math.floor(i / cols), ox = gx + c * pw, oy = gyTop + r * ph;
      var plotX = ox + 6, plotY = oy + 20, plotW = pw - 16, plotH = ph - 34;
      var xs = ser.pts.map(function(p){ return p[0]; }), xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs);
      function X(x){ return plotX + (x - xmin) / (xmax - xmin) * plotW; }
      function Y(v){ return plotY + plotH - (v / yMax) * plotH; }
      var col = ser.hl ? o.hlColor : (o.color || '#4f46e5');
      svg.appendChild(mk('line', { x1: plotX, y1: plotY + plotH, x2: plotX + plotW, y2: plotY + plotH, stroke: gridc(), 'stroke-width': 1 }));
      var fill = vGrad(svg, id + '-g' + i, col, 0.22, 0.02);
      var d = ser.pts.map(function(p, j){ return (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ');
      svg.appendChild(mk('path', { d: d + ' L' + X(xmax).toFixed(1) + ',' + (plotY + plotH) + ' L' + X(xmin).toFixed(1) + ',' + (plotY + plotH) + ' Z', fill: fill }));
      svg.appendChild(mk('path', { d: d, fill: 'none', stroke: col, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      var last = ser.pts[ser.pts.length - 1], first = ser.pts[0];
      svg.appendChild(mk('circle', { cx: X(last[0]), cy: Y(last[1]), r: 2.6, fill: col }));
      svg.appendChild(mk('text', { x: ox + 6, y: oy + 12, 'font-size': 10.5, 'font-weight': ser.hl ? 800 : 700, fill: ser.hl ? o.hlColor : ink(), 'font-family': 'Inter, sans-serif' }, ser.name));
      svg.appendChild(mk('text', { x: X(first[0]), y: Y(first[1]) - 4, 'font-size': 8.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, Math.round(first[1])));
      svg.appendChild(mk('text', { x: X(last[0]), y: Y(last[1]) - 5, 'text-anchor': 'end', 'font-size': 9, 'font-weight': 700, fill: col, 'font-family': 'JetBrains Mono, monospace' }, Math.round(last[1])));
    });
    svg.appendChild(mk('text', { x: vw - padR, y: vh - 5, 'text-anchor': 'end', 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.axisLabel || '1990 → 2022' ));
  }

  /* ---------- Connected scatterplot (a path through two variables over time) ---------- */
  function connectedScatter(id, o) {
    var svg = frame(id); if (!svg) return; var vh = 300; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + vh);
    var mL = 38, mR = 16, mT = 18, mB = 46;
    function X(f){ return mL + (f / o.xMax) * (W - mL - mR); }
    function Y(l){ return (vh - mB) - (l - o.yMin) / (o.yMax - o.yMin) * (vh - mB - mT); }
    (o.xTicks || []).forEach(function(t){ svg.appendChild(mk('line', { x1: X(t), y1: mT, x2: X(t), y2: vh - mB, stroke: gridc(), 'stroke-width': 1 })); tick(svg, X(t), vh - mB + 15, t); });
    (o.yTicks || []).forEach(function(t){ svg.appendChild(mk('line', { x1: mL, y1: Y(t), x2: W - mR, y2: Y(t), stroke: gridc(), 'stroke-width': 1 })); svg.appendChild(mk('text', { x: mL - 6, y: Y(t) + 3, 'text-anchor': 'end', 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, t)); });
    svg.appendChild(mk('text', { x: (mL + W - mR) / 2, y: vh - 6, 'text-anchor': 'middle', 'font-size': 9.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.xLabel));
    svg.appendChild(mk('text', { x: 12, y: mT + 4, 'text-anchor': 'end', 'font-size': 9.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace', transform: 'rotate(-90 12 ' + (mT + 4) + ')' }, o.yLabel));
    o.series.forEach(function(ser){
      var d = ser.pts.map(function(p, j){ return (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ');
      var path = mk('path', { d: d, fill: 'none', stroke: ser.color, 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: 0.9 });
      svg.appendChild(path); animPath(path);
      ser.pts.forEach(function(p, j){ var isEnd = j === ser.pts.length - 1; svg.appendChild(mk('circle', { cx: X(p[0]), cy: Y(p[1]), r: isEnd ? 4 : 2.2, fill: isEnd ? ser.color : '#fff', stroke: ser.color, 'stroke-width': 1.4 })); });
      var last = ser.pts[ser.pts.length - 1];
      svg.appendChild(mk('text', { x: X(last[0]) + 6, y: Y(last[1]) + (ser.name === 'India' ? 11 : 3), 'font-size': 10.5, 'font-weight': 700, fill: ser.color, 'font-family': 'Inter, sans-serif' }, ser.name));
    });
  }

  /* ---------- Chord diagram (flows between categories) ---------- */
  function chord(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 320; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var cx = vw / 2, cy = vh / 2 + 4, R = 110, rib = R - 14;
    var names = o.names, cols = o.colors, M = o.matrix, n = names.length;
    function P(ang, r){ return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)]; }
    function pair(i, j){ return M[i][j] + M[j][i]; }
    var tot = names.map(function(_, i){ var s = 0; for (var j = 0; j < n; j++) if (j !== i) s += pair(i, j); return s; });
    var grand = tot.reduce(function(a, b){ return a + b; }, 0);
    var gap = 0.045, avail = 2 * Math.PI - n * gap, ang = -Math.PI / 2, arcs = [];
    for (var i = 0; i < n; i++) { var a0 = ang, a1 = a0 + avail * tot[i] / grand; arcs.push([a0, a1]); ang = a1 + gap; }
    var seg = {};
    for (i = 0; i < n; i++) { var p = arcs[i][0]; for (var j = 0; j < n; j++) { if (j === i) continue; var w = (arcs[i][1] - arcs[i][0]) * (tot[i] ? pair(i, j) / tot[i] : 0); seg[i + '-' + j] = [p, p + w]; p += w; } }
    // ribbons (one per unordered pair)
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      if (pair(i, j) <= 0) continue;
      var si = seg[i + '-' + j], sj = seg[j + '-' + i];
      var a = P(si[0], rib), b = P(si[1], rib), c = P(sj[0], rib), e = P(sj[1], rib);
      var d = 'M' + a[0].toFixed(1) + ',' + a[1].toFixed(1) +
        ' A' + rib + ',' + rib + ' 0 0 1 ' + b[0].toFixed(1) + ',' + b[1].toFixed(1) +
        ' Q' + cx + ',' + cy + ' ' + c[0].toFixed(1) + ',' + c[1].toFixed(1) +
        ' A' + rib + ',' + rib + ' 0 0 1 ' + e[0].toFixed(1) + ',' + e[1].toFixed(1) +
        ' Q' + cx + ',' + cy + ' ' + a[0].toFixed(1) + ',' + a[1].toFixed(1) + ' Z';
      var rp = mk('path', { d: d, fill: cols[tot[i] >= tot[j] ? i : j], 'fill-opacity': 0.42, stroke: 'none' });
      svg.appendChild(rp); fadeIn(rp, (i + j) * 0.05);
    }
    // arcs + labels
    for (i = 0; i < n; i++) {
      var a0 = arcs[i][0], a1 = arcs[i][1], o1 = P(a0, R), o2 = P(a1, R), i2 = P(a1, rib), i1 = P(a0, rib);
      svg.appendChild(mk('path', { d: 'M' + o1[0].toFixed(1) + ',' + o1[1].toFixed(1) + ' A' + R + ',' + R + ' 0 0 1 ' + o2[0].toFixed(1) + ',' + o2[1].toFixed(1) + ' L' + i2[0].toFixed(1) + ',' + i2[1].toFixed(1) + ' A' + rib + ',' + rib + ' 0 0 0 ' + i1[0].toFixed(1) + ',' + i1[1].toFixed(1) + ' Z', fill: cols[i] }));
      var mid = (a0 + a1) / 2, lp = P(mid, R + 12), anchor = Math.cos(mid) < -0.1 ? 'end' : (Math.cos(mid) > 0.1 ? 'start' : 'middle');
      svg.appendChild(mk('text', { x: lp[0].toFixed(1), y: lp[1].toFixed(1) + 3, 'text-anchor': anchor, 'font-size': 10.5, 'font-weight': 700, fill: cols[i], 'font-family': 'Inter, sans-serif' }, names[i]));
    }
  }

  /* ---------- Sankey (flows source -> target) ---------- */
  function sankey(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 300; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var L = o.left, Rg = o.right, F = o.flows; // F[i][j] left i -> right j
    var mT = 16, mB = 16, colW = 14, lx = 96, rx = vw - 96 - colW, H2 = vh - mT - mB;
    var ltot = L.map(function(_, i){ return Rg.reduce(function(s, _2, j){ return s + F[i][j]; }, 0); });
    var rtot = Rg.map(function(_, j){ return L.reduce(function(s, _2, i){ return s + F[i][j]; }, 0); });
    var grand = ltot.reduce(function(a, b){ return a + b; }, 0);
    var gap = 8;
    function heights(tot){ var avail = H2 - gap * (tot.length - 1); return tot.map(function(t){ return avail * t / grand; }); }
    var lh = heights(ltot), rh = heights(rtot);
    var ly = [], ry = [], y = mT; L.forEach(function(_, i){ ly.push(y); y += lh[i] + gap; }); y = mT; Rg.forEach(function(_, j){ ry.push(y); y += rh[j] + gap; });
    var loff = ly.slice(), roff = ry.slice();
    // ribbons
    for (var i = 0; i < L.length; i++) for (var j = 0; j < Rg.length; j++) {
      var f = F[i][j]; if (f <= 0) continue;
      var t = (H2 - gap * (L.length - 1)) * f / grand;
      var y0a = loff[i], y0b = y0a + t, y1a = roff[j], y1b = y1a + t;
      loff[i] = y0b; roff[j] = y1b;
      var x0 = lx + colW, x1 = rx, xm = (x0 + x1) / 2;
      var d = 'M' + x0 + ',' + y0a.toFixed(1) + ' C' + xm + ',' + y0a.toFixed(1) + ' ' + xm + ',' + y1a.toFixed(1) + ' ' + x1 + ',' + y1a.toFixed(1) +
        ' L' + x1 + ',' + y1b.toFixed(1) + ' C' + xm + ',' + y1b.toFixed(1) + ' ' + xm + ',' + y0b.toFixed(1) + ' ' + x0 + ',' + y0b.toFixed(1) + ' Z';
      var rp = mk('path', { d: d, fill: o.lcolors[i], 'fill-opacity': 0.5 }); svg.appendChild(rp); fadeIn(rp, (i + j) * 0.04);
    }
    // nodes + labels
    L.forEach(function(nm, i){ svg.appendChild(mk('rect', { x: lx, y: ly[i], width: colW, height: Math.max(2, lh[i]), rx: 2, fill: o.lcolors[i] }));
      svg.appendChild(mk('text', { x: lx - 8, y: ly[i] + lh[i] / 2 + 4, 'text-anchor': 'end', 'font-size': 10.5, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, nm)); });
    Rg.forEach(function(nm, j){ svg.appendChild(mk('rect', { x: rx, y: ry[j], width: colW, height: Math.max(2, rh[j]), rx: 2, fill: (o.rcolors && o.rcolors[j]) || o.rcolor || '#64748b' }));
      svg.appendChild(mk('text', { x: rx + colW + 8, y: ry[j] + rh[j] / 2 + 4, 'font-size': 10.5, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, nm)); });
  }

  /* ---------- 3-stage Sankey (sector -> sub-sector -> gas) ---------- */
  function sankey3(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 360; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var SE = o.sectors, GA = o.gases, subs = o.subs; // subs: [{name, si, g:[...]}]
    var nSe = SE.names.length, nG = GA.names.length, nSub = subs.length;
    function sTot(s){ return s.g.reduce(function(a, b){ return a + b; }, 0); }
    var grand = subs.reduce(function(a, s){ return a + sTot(s); }, 0);
    var mT = 14, mB = 14, colW = 12, gap = 6, Hh = vh - mT - mB;
    var maxN = Math.max(nSe, nG, nSub), ppu = (Hh - gap * (maxN - 1)) / grand;
    var x0 = 92, x1 = vw / 2 - colW / 2, x2 = vw - 92 - colW;
    function colY(heights){ var ch = heights.reduce(function(a, b){ return a + b; }, 0) + gap * (heights.length - 1); var sy = mT + (Hh - ch) / 2, ys = []; heights.forEach(function(h){ ys.push(sy); sy += h + gap; }); return ys; }
    // sector totals
    var seTot = SE.names.map(function(_, i){ return subs.filter(function(s){ return s.si === i; }).reduce(function(a, s){ return a + sTot(s); }, 0); });
    var gaTot = GA.names.map(function(_, j){ return subs.reduce(function(a, s){ return a + s.g[j]; }, 0); });
    var seY = colY(seTot.map(function(v){ return v * ppu; }));
    var subH = subs.map(function(s){ return sTot(s) * ppu; }), subY = colY(subH);
    var gaY = colY(gaTot.map(function(v){ return v * ppu; }));
    function ribbon(xa, ya0, ya1, xb, yb0, yb1, col){ var xm = (xa + xb) / 2;
      var d = 'M' + xa + ',' + ya0.toFixed(1) + ' C' + xm + ',' + ya0.toFixed(1) + ' ' + xm + ',' + yb0.toFixed(1) + ' ' + xb + ',' + yb0.toFixed(1) +
        ' L' + xb + ',' + yb1.toFixed(1) + ' C' + xm + ',' + yb1.toFixed(1) + ' ' + xm + ',' + ya1.toFixed(1) + ' ' + xa + ',' + ya1.toFixed(1) + ' Z';
      var p = mk('path', { d: d, fill: col, 'fill-opacity': 0.5 }); svg.appendChild(p); return p; }
    // stage 0 -> 1
    var seOff = seY.slice();
    subs.forEach(function(s, k){ var col = SE.colors[s.si], h = subH[k];
      ribbon(x0 + colW, seOff[s.si], seOff[s.si] + h, x1, subY[k], subY[k] + h, col); seOff[s.si] += h; });
    // stage 1 -> 2
    var subOff = subY.slice(), gaOff = gaY.slice();
    subs.forEach(function(s, k){ var col = SE.colors[s.si];
      for (var j = 0; j < nG; j++) { var v = s.g[j]; if (v <= 0) continue; var t = v * ppu;
        ribbon(x1 + colW, subOff[k], subOff[k] + t, x2, gaOff[j], gaOff[j] + t, col); subOff[k] += t; gaOff[j] += t; } });
    // nodes + labels
    SE.names.forEach(function(nm, i){ svg.appendChild(mk('rect', { x: x0, y: seY[i], width: colW, height: Math.max(2, seTot[i] * ppu), rx: 2, fill: SE.colors[i] }));
      svg.appendChild(mk('text', { x: x0 - 6, y: seY[i] + seTot[i] * ppu / 2 + 3, 'text-anchor': 'end', 'font-size': 10, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, nm)); });
    subs.forEach(function(s, k){ svg.appendChild(mk('rect', { x: x1, y: subY[k], width: colW, height: Math.max(2, subH[k]), rx: 2, fill: SE.colors[s.si] }));
      svg.appendChild(mk('text', { x: x1 + colW + 4, y: subY[k] + subH[k] / 2 + 3, 'font-size': 8, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, s.name)); });
    GA.names.forEach(function(nm, j){ svg.appendChild(mk('rect', { x: x2, y: gaY[j], width: colW, height: Math.max(2, gaTot[j] * ppu), rx: 2, fill: GA.colors[j] }));
      svg.appendChild(mk('text', { x: x2 + colW + 5, y: gaY[j] + gaTot[j] * ppu / 2 + 3, 'font-size': 10, 'font-weight': 700, fill: GA.colors[j], 'font-family': 'Inter, sans-serif' }, nm)); });
  }

  /* ---------- Waffle (small multiples of 10x10 grids) ---------- */
  function waffle(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 268; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var items = o.items, cols = o.cols || 3, rows = Math.ceil(items.length / cols);
    var cw = vw / cols, ch = vh / rows, sq = 6.2, g = 1.7, grid = 10;
    items.forEach(function(it, i){
      var c = i % cols, r = Math.floor(i / cols), ox = c * cw + 16, oy = r * ch + 10;
      var gx0 = ox, gy0 = oy + 20, filled = Math.round(it.pct);
      svg.appendChild(mk('text', { x: gx0, y: oy + 12, 'font-size': 11, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, it.label));
      for (var k = 0; k < 100; k++) {
        var rr = Math.floor(k / grid), cc = k % grid, fromBottom = (grid - 1 - rr) * grid + cc, on = fromBottom < filled;
        svg.appendChild(mk('rect', { x: gx0 + cc * (sq + g), y: gy0 + rr * (sq + g), width: sq, height: sq, rx: 1.2, fill: on ? it.color : gridc() }));
      }
      var gw = grid * (sq + g);
      svg.appendChild(mk('text', { x: gx0 + gw + 6, y: gy0 + gw / 2 + 2, 'font-size': 20, 'font-weight': 700, fill: it.color, 'font-family': 'Inter, sans-serif' }, it.pct));
      svg.appendChild(mk('text', { x: gx0 + gw + 6, y: gy0 + gw / 2 + 16, 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, 'in 100'));
    });
  }

  /* ---------- Stream graph (centred stacked area over time) ---------- */
  function streamGraph(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 300; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var mL = 10, mR = 96, mT = 14, mB = 26, years = o.years, S = o.series, n = years.length;
    var totals = years.map(function(_, t){ return S.reduce(function(s, ser){ return s + ser.vals[t]; }, 0); });
    var maxTot = Math.max.apply(null, totals), Hh = vh - mT - mB, cyc = mT + Hh / 2;
    function X(t){ return mL + t / (n - 1) * (vw - mL - mR); }
    function sY(v){ return v / maxTot * Hh; }
    var tops = [];
    for (var t = 0; t < n; t++) { var off = cyc - sY(totals[t]) / 2; tops.push([]); for (var i = 0; i < S.length; i++) { tops[t][i] = off; off += sY(S[i].vals[t]); } }
    S.forEach(function(ser, i){
      var top = [], bot = [];
      for (var t = 0; t < n; t++) { top.push([X(t), tops[t][i]]); bot.push([X(t), tops[t][i] + sY(ser.vals[t])]); }
      var d = 'M' + top.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L') + ' L' + bot.reverse().map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L') + ' Z';
      var rp = mk('path', { d: d, fill: ser.color, 'fill-opacity': 0.88 }); svg.appendChild(rp); fadeIn(rp, i * 0.06);
      var ly = tops[n-1][i] + sY(ser.vals[n-1]) / 2;
      svg.appendChild(mk('text', { x: vw - mR + 6, y: ly + 3, 'font-size': 9.5, 'font-weight': 700, fill: ser.color, 'font-family': 'Inter, sans-serif' }, ser.name));
    });
    years.forEach(function(y, t){ if (t === 0 || t === n - 1 || y === 1990) tick(svg, X(t), vh - 8, y); });
  }

  /* ---------- Population pyramid (two years, later filled + earlier outline) ---------- */
  function pyramid(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 300; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var ages = o.ages, A = o.a, B = o.b, n = ages.length, cx = vw / 2, mT = 36, mB = 22, gapc = 30, gap = 2;
    var totA = 0, totB = 0; for (var i = 0; i < n; i++) { totA += A.m[i] + A.f[i]; totB += B.m[i] + B.f[i]; }
    var bh = (vh - mT - mB) / n, half = cx - gapc - 24, maxPct = 0;
    for (i = 0; i < n; i++) maxPct = Math.max(maxPct, A.m[i] / totA * 100, A.f[i] / totA * 100, B.m[i] / totB * 100, B.f[i] / totB * 100);
    function Wd(p){ return p / maxPct * half; }
    function Yt(i){ return (vh - mB) - (i + 1) * bh; }
    for (i = 0; i < n; i++) {
      var y = Yt(i) + gap / 2, h = bh - gap;
      var wm = Wd(B.m[i] / totB * 100), wf = Wd(B.f[i] / totB * 100);
      var rm = mk('rect', { x: cx - gapc - wm, y: y, width: wm, height: h, fill: B.mcolor, 'fill-opacity': 0.85 }); svg.appendChild(rm); fadeIn(rm, i * 0.02);
      var rf = mk('rect', { x: cx + gapc, y: y, width: wf, height: h, fill: B.fcolor, 'fill-opacity': 0.85 }); svg.appendChild(rf); fadeIn(rf, i * 0.02);
      if (i % 2 === 0 || i === n - 1) svg.appendChild(mk('text', { x: cx, y: y + h / 2 + 3, 'text-anchor': 'middle', 'font-size': 7.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, ages[i]));
    }
    function outline(arr, tot, side){ var pts = []; for (var k = 0; k < n; k++) { var y0 = Yt(k) + gap / 2, y1 = y0 + bh - gap, x = cx + side * gapc + side * Wd(arr[k] / tot * 100); pts.push([x, y1]); pts.push([x, y0]); } return 'M' + pts.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L'); }
    svg.appendChild(mk('path', { d: outline(A.m, totA, -1), fill: 'none', stroke: A.color, 'stroke-width': 1.6, 'stroke-dasharray': '3,2' }));
    svg.appendChild(mk('path', { d: outline(A.f, totA, 1), fill: 'none', stroke: A.color, 'stroke-width': 1.6, 'stroke-dasharray': '3,2' }));
    svg.appendChild(mk('text', { x: cx - gapc - half / 2, y: 18, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: B.mcolor, 'font-family': 'Inter, sans-serif' }, 'Men'));
    svg.appendChild(mk('text', { x: cx + gapc + half / 2, y: 18, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: B.fcolor, 'font-family': 'Inter, sans-serif' }, 'Women'));
    // legend
    svg.appendChild(mk('rect', { x: 14, y: vh - 13, width: 12, height: 8, rx: 1, fill: B.mcolor, 'fill-opacity': 0.85 }));
    svg.appendChild(mk('text', { x: 30, y: vh - 6, 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, B.name));
    svg.appendChild(mk('line', { x1: 100, y1: vh - 9, x2: 116, y2: vh - 9, stroke: A.color, 'stroke-width': 1.6, 'stroke-dasharray': '3,2' }));
    svg.appendChild(mk('text', { x: 120, y: vh - 6, 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, A.name + ' (outline)'));
  }

  /* ---------- Hex cartogram (tile map) ---------- */
  function hexCartogram(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 340; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var cells = o.cells, s = 22;
    function raw(c){ return [c.col * 1.5 * s, c.row * Math.sqrt(3) * s + (c.col % 2) * Math.sqrt(3) * s / 2]; }
    var xs = cells.map(function(c){ return raw(c)[0]; }), ys = cells.map(function(c){ return raw(c)[1]; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var ox = (vw - (maxX - minX)) / 2 - minX, oy = (vh - 30 - (maxY - minY)) / 2 - minY + 8;
    function shade(v){ var t = Math.max(0, Math.min(1, (v - o.min) / (o.max - o.min))); var r = Math.round(219 + (29 - 219) * t), g = Math.round(234 + (78 - 234) * t), b = Math.round(254 + (216 - 254) * t); return 'rgb(' + r + ',' + g + ',' + b + ')'; }
    cells.forEach(function(c, i){
      var p = raw(c), cx = p[0] + ox, cy = p[1] + oy, pts = [];
      for (var k = 0; k < 6; k++) { var a = Math.PI / 180 * (60 * k); pts.push((cx + s * 0.92 * Math.cos(a)).toFixed(1) + ',' + (cy + s * 0.92 * Math.sin(a)).toFixed(1)); }
      var t = (c.v - o.min) / (o.max - o.min);
      var hx = mk('polygon', { points: pts.join(' '), fill: shade(c.v), stroke: '#fff', 'stroke-width': 1.4 });
      svg.appendChild(hx); fadeIn(hx, i * 0.015);
      svg.appendChild(mk('text', { x: cx, y: cy + 3.5, 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 700, fill: '#fff', 'font-family': 'Inter, sans-serif' }, c.code));
    });
    // legend
    var lx = 16, ly = vh - 14;
    var defs = mk('defs', {}); var lg = mk('linearGradient', { id: id + '-lg', x1: '0', y1: '0', x2: '1', y2: '0' });
    lg.appendChild(mk('stop', { offset: '0', 'stop-color': shade(o.min) })); lg.appendChild(mk('stop', { offset: '1', 'stop-color': shade(o.max) }));
    defs.appendChild(lg); svg.appendChild(defs);
    svg.appendChild(mk('rect', { x: lx, y: ly, width: 90, height: 9, rx: 2, fill: 'url(#' + id + '-lg)' }));
    svg.appendChild(mk('text', { x: lx, y: ly - 4, 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.min + '%' ));
    svg.appendChild(mk('text', { x: lx + 90, y: ly - 4, 'text-anchor': 'end', 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.max + '%' ));
    svg.appendChild(mk('text', { x: lx + 100, y: ly + 8, 'font-size': 9.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.legend ));
  }

  /* ---------- Sankey through a hub (sources → ₹1 → uses) ---------- */
  function sankeyHub(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 400; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var S = o.sources, U = o.uses, i;
    var tot = S.reduce(function(a, d){ return a + d.v; }, 0);
    var mT = 30, mB = 16, colW = 13, gap = 5, Hh = vh - mT - mB;
    var maxN = Math.max(S.length, U.length);
    var ppu = (Hh - gap * (maxN - 1)) / tot;
    var lx = 104, hx = vw / 2 - colW / 2, rx = vw - 104 - colW;
    function stack(list) {
      var h = list.map(function(d){ return d.v * ppu; });
      var ch = h.reduce(function(a, b){ return a + b; }, 0) + gap * (list.length - 1);
      var sy = mT + (Hh - ch) / 2, ys = [];
      h.forEach(function(hh){ ys.push(sy); sy += hh + gap; });
      return { y: ys, h: h };
    }
    var L = stack(S), R = stack(U);
    var hubH = tot * ppu, hubY = mT + (Hh - hubH) / 2;
    function ribbon(xa, ya0, ya1, xb, yb0, yb1, col, delay) {
      var xm = (xa + xb) / 2;
      var d = 'M' + xa + ',' + ya0.toFixed(1) + ' C' + xm + ',' + ya0.toFixed(1) + ' ' + xm + ',' + yb0.toFixed(1) + ' ' + xb + ',' + yb0.toFixed(1) +
        ' L' + xb + ',' + yb1.toFixed(1) + ' C' + xm + ',' + yb1.toFixed(1) + ' ' + xm + ',' + ya1.toFixed(1) + ' ' + xa + ',' + ya1.toFixed(1) + ' Z';
      var p = mk('path', { d: d, fill: col, 'fill-opacity': 0.5 });
      svg.appendChild(p); fadeIn(p, delay); return p;
    }
    // sources → hub
    var hubOff = hubY;
    S.forEach(function(d, k){ ribbon(lx + colW, L.y[k], L.y[k] + L.h[k], hx, hubOff, hubOff + L.h[k], d.color, k * 0.05); hubOff += L.h[k]; });
    // hub → uses
    hubOff = hubY;
    U.forEach(function(d, k){ var h = R.h[k]; ribbon(hx + colW, hubOff, hubOff + h, rx, R.y[k], R.y[k] + h, d.color, 0.25 + k * 0.05); hubOff += h; });
    // nodes
    S.forEach(function(d, k){ svg.appendChild(mk('rect', { x: lx, y: L.y[k], width: colW, height: Math.max(2, L.h[k]), rx: 2, fill: d.color })); });
    U.forEach(function(d, k){ svg.appendChild(mk('rect', { x: rx, y: R.y[k], width: colW, height: Math.max(2, R.h[k]), rx: 2, fill: d.color })); });
    svg.appendChild(mk('rect', { x: hx, y: hubY, width: colW, height: hubH, rx: 3, fill: ink(), 'fill-opacity': 0.85 }));
    // labels
    S.forEach(function(d, k){
      var cy = L.y[k] + L.h[k] / 2;
      svg.appendChild(mk('text', { x: lx - 7, y: cy + 3, 'text-anchor': 'end', 'font-size': 9.5, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, d.name));
      svg.appendChild(mk('text', { x: lx + colW + 4, y: cy + 3, 'font-size': 8.5, fill: d.color, 'font-family': 'JetBrains Mono, monospace' }, d.v + 'p'));
    });
    U.forEach(function(d, k){
      var cy = R.y[k] + R.h[k] / 2;
      svg.appendChild(mk('text', { x: rx + colW + 7, y: cy + 3, 'font-size': 9.5, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, d.name));
      svg.appendChild(mk('text', { x: rx - 4, y: cy + 3, 'text-anchor': 'end', 'font-size': 8.5, fill: d.color, 'font-family': 'JetBrains Mono, monospace' }, d.v + 'p'));
    });
    svg.appendChild(mk('text', { x: hx + colW / 2, y: hubY - 8, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, o.hub || '₹1'));
    svg.appendChild(mk('text', { x: 16, y: 16, 'font-size': 9.5, 'font-weight': 700, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.leftLabel || 'comes from'));
    svg.appendChild(mk('text', { x: vw - 16, y: 16, 'text-anchor': 'end', 'font-size': 9.5, 'font-weight': 700, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.rightLabel || 'goes to'));
  }

  /* ---------- Seeded PRNG + hex helpers (shared by the map forms) ---------- */
  function rng(seed) {
    var t = seed >>> 0;
    return function() {
      t = (t + 0x6D2B79F5) >>> 0;
      var r = Math.imul(t ^ (t >>> 15), t | 1);
      r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seedOf(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  var SQ3 = Math.sqrt(3);
  function hexAt(col, row, s) { return [col * 1.5 * s, row * SQ3 * s + (col % 2) * SQ3 * s / 2]; }
  function hexPts(cx, cy, r) {
    var pts = [];
    for (var k = 0; k < 6; k++) { var a = Math.PI / 3 * k; pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1)); }
    return pts.join(' ');
  }
  function inHex(dx, dy, r) {
    var ax = Math.abs(dx), ay = Math.abs(dy);
    return ay <= r * 0.8660254 && (1.7320508 * ax + ay) <= 1.7320508 * r;
  }
  function lerpCol(a, b, t) {
    function hx(c){ return [parseInt(c.slice(1,3),16), parseInt(c.slice(3,5),16), parseInt(c.slice(5,7),16)]; }
    var A = hx(a), B = hx(b), out = [];
    for (var i = 0; i < 3; i++) out.push(Math.round(A[i] + (B[i] - A[i]) * Math.max(0, Math.min(1, t))));
    return 'rgb(' + out.join(',') + ')';
  }

  /* ---------- Dot-density tile map (one dot = one unit, scattered at random) ---------- */
  function dotDensity(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 380; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var cells = o.cells;
    var cols = cells.map(function(c){ return c.col; }), rows = cells.map(function(c){ return c.row; });
    var colSpan = Math.max.apply(null, cols) - Math.min.apply(null, cols);
    var rowSpan = Math.max.apply(null, rows) - Math.min.apply(null, rows);
    // fit the grid to the frame: hexes are 2s wide, √3·s tall, columns 1.5s apart
    var s = Math.min((vw - 24) / (colSpan * 1.5 + 2), (vh - 52) / (rowSpan * 1.732 + 2.6));
    var r = s * 0.88; // a visible gutter, so one state's dot field can't be read as its neighbour's
    var raw = cells.map(function(c){ return hexAt(c.col, c.row, s); });
    var xs = raw.map(function(p){ return p[0]; }), ys = raw.map(function(p){ return p[1]; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var ox = (vw - (maxX - minX)) / 2 - minX, oy = (vh - 46 - (maxY - minY)) / 2 - minY;
    var unit = o.unit, dotR = o.dotR || 1.7, k;
    cells.forEach(function(c, i) {
      var cx = raw[i][0] + ox, cy = raw[i][1] + oy;
      svg.appendChild(mk('polygon', { points: hexPts(cx, cy, r), fill: ink(), 'fill-opacity': 0.06, stroke: gridc(), 'stroke-width': 1 }));
    });
    cells.forEach(function(c, i) {
      var cx = raw[i][0] + ox, cy = raw[i][1] + oy;
      var n = Math.round(c.v / unit); if (n <= 0) return;
      var rand = rng(seedOf(c.code + '|' + id)), g = mk('g', {});
      for (var j = 0, guard = 0; j < n && guard < n * 60; guard++) {
        var dx = (rand() * 2 - 1) * r, dy = (rand() * 2 - 1) * r * 0.8660254;
        if (!inHex(dx, dy, r * 0.94)) continue;
        g.appendChild(mk('circle', { cx: (cx + dx).toFixed(1), cy: (cy + dy).toFixed(1), r: dotR, fill: o.color, 'fill-opacity': 0.8 }));
        j++;
      }
      svg.appendChild(g); fadeIn(g, i * 0.012);
    });
    // codes last, with a halo so they stay legible over dense dots
    cells.forEach(function(c, i) {
      var cx = raw[i][0] + ox, cy = raw[i][1] + oy;
      svg.appendChild(mk('text', { x: cx, y: cy + 3, 'text-anchor': 'middle', 'font-size': 9, 'font-weight': 700,
        fill: ink(), 'fill-opacity': 0.75, stroke: 'var(--color-bg-card, #fff)', 'stroke-width': 2.8, 'stroke-opacity': 0.9,
        'paint-order': 'stroke fill', 'font-family': 'JetBrains Mono, monospace' }, c.code));
    });
    // legend: a sample of dots at the same density
    var lx = 16, ly = vh - 18;
    var lr = rng(seedOf('legend|' + id));
    for (k = 0; k < 10; k++) svg.appendChild(mk('circle', { cx: (lx + lr() * 42).toFixed(1), cy: (ly - 6 + lr() * 12).toFixed(1), r: dotR, fill: o.color, 'fill-opacity': 0.8 }));
    svg.appendChild(mk('text', { x: lx + 52, y: ly + 3, 'font-size': 9.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.legend));
  }

  /* ---------- Dorling cartogram (circles sized by value, nudged apart) ---------- */
  function dorling(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 400; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var pad = 14, top = 8, bot = 46;
    // stretch the hand-placed anchors across the whole frame
    var axs = o.nodes.map(function(d){ return d.x; }), ays = o.nodes.map(function(d){ return d.y; });
    var x0 = Math.min.apply(null, axs), x1 = Math.max.apply(null, axs);
    var y0 = Math.min.apply(null, ays), y1 = Math.max.apply(null, ays);
    var nodes = o.nodes.map(function(d) {
      var px = pad + (d.x - x0) / (x1 - x0) * (vw - 2 * pad);
      var py = top + (d.y - y0) / (y1 - y0) * (vh - top - bot);
      return { code: d.code, size: d.size, v: d.v, ax: px, ay: py, x: px, y: py, r: o.k * Math.sqrt(d.size) };
    });
    for (var it = 0; it < 260; it++) {
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        a.x += (a.ax - a.x) * 0.045; a.y += (a.ay - a.y) * 0.045;
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j], dx = b.x - a.x, dy = b.y - a.y;
          var d = Math.sqrt(dx * dx + dy * dy) || 0.01, min = a.r + b.r + 1.2;
          if (d < min) {
            var push = (min - d) / d * 0.5, mx = dx * push, my = dy * push;
            var wa = b.r / (a.r + b.r), wb = a.r / (a.r + b.r);
            a.x -= mx * 2 * wa; a.y -= my * 2 * wa; b.x += mx * 2 * wb; b.y += my * 2 * wb;
          }
        }
        a.x = Math.max(a.r + 2, Math.min(vw - a.r - 2, a.x));
        a.y = Math.max(a.r + top - 6, Math.min(vh - bot - a.r + 6, a.y));
      }
    }
    function shade(v) { return lerpCol(o.lowColor, o.highColor, (v - o.min) / (o.max - o.min)); }
    nodes.forEach(function(n, i) {
      var g = mk('g', {});
      g.appendChild(mk('circle', { cx: n.x.toFixed(1), cy: n.y.toFixed(1), r: n.r.toFixed(1), fill: shade(n.v), stroke: '#fff', 'stroke-width': 1.1, 'stroke-opacity': 0.75 }));
      if (n.r >= 7.4) {
        var dark = (n.v - o.min) / (o.max - o.min) > 0.5;
        var fs = Math.max(6.5, Math.min(12, n.r * 0.55));
        g.appendChild(mk('text', { x: n.x.toFixed(1), y: (n.y + fs * 0.34).toFixed(1), 'text-anchor': 'middle', 'font-size': fs.toFixed(1), 'font-weight': 700, fill: '#fff', 'font-family': 'Inter, sans-serif' }, n.code));
      }
      svg.appendChild(g); fadeIn(g, i * 0.02);
    });
    var lx = 16, lw = 150, ly = vh - 12;
    var lg = mk('linearGradient', { id: id + '-dg', x1: '0', y1: '0', x2: '1', y2: '0' });
    lg.appendChild(mk('stop', { offset: '0', 'stop-color': o.lowColor }));
    lg.appendChild(mk('stop', { offset: '1', 'stop-color': o.highColor }));
    ensureDefs(svg).appendChild(lg);
    svg.appendChild(mk('text', { x: lx, y: ly - 22, 'font-size': 9.5, 'font-weight': 700, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.legend));
    svg.appendChild(mk('rect', { x: lx, y: ly - 16, width: lw, height: 9, rx: 2, fill: 'url(#' + id + '-dg)' }));
    svg.appendChild(mk('text', { x: lx, y: ly, 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.minLabel));
    svg.appendChild(mk('text', { x: lx + lw, y: ly, 'text-anchor': 'end', 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.maxLabel));
  }

  /* ---------- Tilegram (one tile = one unit; states built from tiles) ---------- */
  function tilegram(id, o) {
    var svg = frame(id); if (!svg) return; var vw = 460, vh = 470; svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var tiles = [];
    o.groups.forEach(function(g) {
      g.t.split(' ').forEach(function(cr) {
        var p = cr.split(',');
        tiles.push({ code: g.s, zone: g.z, col: +p[0], row: +p[1] });
      });
    });
    var mapW = 292, s = 15.4;
    var raw = tiles.map(function(t){ return hexAt(t.col, t.row, s); });
    var xs = raw.map(function(p){ return p[0]; }), ys = raw.map(function(p){ return p[1]; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var ox = (mapW - (maxX - minX)) / 2 - minX + 6, oy = (vh - 16 - (maxY - minY)) / 2 - minY;
    var zc = o.zones.reduce(function(m, z){ m[z.id] = z.color; return m; }, {});
    var at = {}, cent = {};
    tiles.forEach(function(t){ at[t.col + ',' + t.row] = t.code; });
    // neighbour offsets per hex edge (0:SE 1:S 2:SW 3:NW 4:N 5:NE), odd columns sit half a row lower
    function nb(t, k) {
      var c = t.col, r = t.row, odd = c % 2 ? 1 : 0;
      if (k === 1) return [c, r + 1];
      if (k === 4) return [c, r - 1];
      if (k === 0) return [c + 1, r + odd];
      if (k === 5) return [c + 1, r - 1 + odd];
      if (k === 2) return [c - 1, r + odd];
      return [c - 1, r - 1 + odd];
    }
    tiles.forEach(function(t, i) {
      var cx = raw[i][0] + ox, cy = raw[i][1] + oy;
      var hx = mk('polygon', { points: hexPts(cx, cy, s * 0.98), fill: zc[t.zone], 'fill-opacity': 0.86, stroke: 'var(--color-bg-card, #fff)', 'stroke-width': 1 });
      svg.appendChild(hx); fadeIn(hx, i * 0.006);
      var c = cent[t.code] || (cent[t.code] = { x: 0, y: 0, n: 0, tiles: [] });
      c.x += cx; c.y += cy; c.n++; c.tiles.push([cx, cy]);
    });
    // state outlines: draw only those hex edges whose neighbour is a different state
    tiles.forEach(function(t, i) {
      var cx = raw[i][0] + ox, cy = raw[i][1] + oy, rr = s * 0.98, d = '';
      for (var k = 0; k < 6; k++) {
        var n = nb(t, k); if (at[n[0] + ',' + n[1]] === t.code) continue;
        var a0 = Math.PI / 3 * k, a1 = Math.PI / 3 * (k + 1);
        d += 'M' + (cx + rr * Math.cos(a0)).toFixed(1) + ',' + (cy + rr * Math.sin(a0)).toFixed(1) +
             'L' + (cx + rr * Math.cos(a1)).toFixed(1) + ',' + (cy + rr * Math.sin(a1)).toFixed(1);
      }
      if (d) svg.appendChild(mk('path', { d: d, fill: 'none', stroke: ink(), 'stroke-opacity': 0.5, 'stroke-width': 1.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    });
    Object.keys(cent).forEach(function(code) {
      var c = cent[code], mx = c.x / c.n, my = c.y / c.n, best = c.tiles[0], bd = Infinity;
      c.tiles.forEach(function(p){ var d = (p[0] - mx) * (p[0] - mx) + (p[1] - my) * (p[1] - my); if (d < bd) { bd = d; best = p; } });
      svg.appendChild(mk('text', { x: best[0].toFixed(1), y: (best[1] + 3.4).toFixed(1), 'text-anchor': 'middle',
        'font-size': c.n >= 3 ? 10 : 8, 'font-weight': 700, fill: '#fff', 'font-family': 'Inter, sans-serif' }, code));
    });
    // legend: zones, their tile counts and share
    var counts = {};
    tiles.forEach(function(t){ counts[t.zone] = (counts[t.zone] || 0) + 1; });
    var lx = mapW + 22, ly = 44;
    svg.appendChild(mk('text', { x: lx, y: ly - 20, 'font-size': 9.5, 'font-weight': 700, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.legendTitle));
    o.zones.forEach(function(z, i) {
      var y = ly + i * 30;
      svg.appendChild(mk('polygon', { points: hexPts(lx + 8, y, 8), fill: z.color, 'fill-opacity': 0.88 }));
      svg.appendChild(mk('text', { x: lx + 22, y: y - 1, 'font-size': 10, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, z.name));
      svg.appendChild(mk('text', { x: lx + 22, y: y + 11, 'font-size': 9, fill: ink(), 'fill-opacity': 0.7, 'font-family': 'JetBrains Mono, monospace' }, counts[z.id] + ' hexes · ' + Math.round(counts[z.id] / tiles.length * 100) + '%'));
    });
    svg.appendChild(mk('text', { x: lx, y: ly + o.zones.length * 30 + 12, 'font-size': 9, fill: ink(), 'fill-opacity': 0.75, 'font-family': 'JetBrains Mono, monospace' }, tiles.length + ' hexes'));
    svg.appendChild(mk('text', { x: lx, y: ly + o.zones.length * 30 + 25, 'font-size': 9, fill: ink(), 'fill-opacity': 0.75, 'font-family': 'JetBrains Mono, monospace' }, o.unitLabel));
  }

  /* ---------- Framework: Arnstein's ladder ---------- */
  function ladder(id) {
    var svg = frame(id); if (!svg) return;
    var rungs = [
      ['Manipulation', COL.red], ['Therapy', COL.red],
      ['Informing', COL.amber], ['Consultation', COL.amber], ['Placation', COL.amber],
      ['Partnership', COL.green], ['Delegated power', COL.green], ['Citizen control', COL.green]
    ];
    var bands = [['Nonparticipation', COL.red, 0, 2], ['Tokenism', COL.amber, 2, 5], ['Citizen power', COL.green, 5, 8]];
    var mT = 16, mB = 14, x = 150, rw = 250, n = rungs.length;
    var rh = (H - mT - mB - (n - 1) * 6) / n;
    rungs.forEach(function(r, i){
      var idx = n - 1 - i; // draw top rung first
      var y = mT + i * (rh + 6);
      var rect = mk('rect', { x: x, y: y, width: rw, height: rh, rx: 5, fill: rungs[idx][1], opacity: 0.9 });
      svg.appendChild(rect); fadeIn(rect, i * 0.06);
      svg.appendChild(mk('text', { x: x + 12, y: y + rh/2 + 4, 'font-size': 12, 'font-weight': 700, fill: '#fff', 'font-family': 'Inter, sans-serif' }, (idx + 1) + '. ' + rungs[idx][0]));
    });
    bands.forEach(function(b){
      var yTop = mT + (n - 1 - (b[3] - 1)) * (rh + 6);
      var yBot = mT + (n - 1 - b[2]) * (rh + 6) + rh;
      svg.appendChild(mk('line', { x1: x - 10, y1: yTop + 2, x2: x - 10, y2: yBot - 2, stroke: b[1], 'stroke-width': 3 }));
      svg.appendChild(mk('text', { x: x - 18, y: (yTop + yBot)/2 + 4, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 700, fill: b[1], 'font-family': 'Inter, sans-serif' }, b[0]));
    });
    // upward arrow
    svg.appendChild(mk('path', { d: 'M' + (x + rw + 18) + ',' + (H - mB) + ' L' + (x + rw + 18) + ',' + (mT + 10), stroke: ink(), 'stroke-width': 1.5, 'marker-end': 'url(#arrUp)' }));
    var defs = mk('defs', {});
    var marker = mk('marker', { id: 'arrUp', markerWidth: 8, markerHeight: 8, refX: 4, refY: 6, orient: 'auto' });
    marker.appendChild(mk('path', { d: 'M0,6 L4,0 L8,6', fill: 'none', stroke: ink(), 'stroke-width': 1.5 }));
    defs.appendChild(marker); svg.appendChild(defs);
    svg.appendChild(mk('text', { x: x + rw + 30, y: H/2, 'text-anchor': 'middle', 'font-size': 10, fill: ink(), 'font-family': 'JetBrains Mono, monospace', transform: 'rotate(-90 ' + (x + rw + 30) + ' ' + (H/2) + ')' }, 'more power'));
  }

  /* ---------- Framework: results chain ---------- */
  function resultsChain(id) {
    var svg = frame(id); if (!svg) return;
    var steps = [['Inputs', COL.slate], ['Activities', COL.slate], ['Outputs', COL.blue], ['Outcomes', COL.teal], ['Impact', COL.purple]];
    var n = steps.length, bw = 70, by = H/2 - 22, bh = 44, gap = (W - 24 - n * bw) / (n - 1);
    steps.forEach(function(s, i){
      var x = 12 + i * (bw + gap);
      var rect = mk('rect', { x: x, y: by, width: bw, height: bh, rx: 8, fill: s[1], opacity: 0.92 });
      svg.appendChild(rect); fadeIn(rect, i * 0.1);
      svg.appendChild(mk('text', { x: x + bw/2, y: by + bh/2 + 4, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: '#fff', 'font-family': 'Inter, sans-serif' }, s[1]===COL.slate? s[0] : s[0]));
      if (i < n - 1) {
        var ax = x + bw, ax2 = x + bw + gap;
        svg.appendChild(mk('path', { d: 'M' + (ax + 3) + ',' + (by + bh/2) + ' L' + (ax2 - 3) + ',' + (by + bh/2), stroke: ink(), 'stroke-width': 1.6, 'marker-end': 'url(#arrR)' }));
      }
    });
    var defs = mk('defs', {});
    var marker = mk('marker', { id: 'arrR', markerWidth: 8, markerHeight: 8, refX: 6, refY: 4, orient: 'auto' });
    marker.appendChild(mk('path', { d: 'M0,0 L8,4 L0,8', fill: ink() }));
    defs.appendChild(marker); svg.appendChild(defs);
    // attribution gap between Outputs (i=2) and Outcomes (i=3)
    var gx = 12 + 2 * (bw + gap) + bw + gap/2;
    svg.appendChild(mk('line', { x1: gx, y1: by - 22, x2: gx, y2: by + bh + 22, stroke: COL.red, 'stroke-width': 1.5, 'stroke-dasharray': '4,4' }));
    svg.appendChild(mk('text', { x: gx, y: by - 28, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: COL.red, 'font-family': 'Inter, sans-serif' }, 'the attribution gap'));
    svg.appendChild(mk('text', { x: W/2, y: H - 14, 'text-anchor': 'middle', 'font-size': 10, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, 'what we control  →  what we hope to cause'));
  }

  /* ---------- Framework: poverty trap loop ---------- */
  function trapLoop(id) {
    var svg = frame(id); if (!svg) return;
    var cx = W/2, cy = H/2 + 2, r = 86, nr = 33;
    var nodes = [['Low', 'income', COL.red], ['Low', 'savings', COL.amber], ['Low', 'investment', COL.purple], ['Low', 'productivity', COL.blue]];
    var pts = nodes.map(function(_, i){ var a = (i / nodes.length) * 2 * Math.PI - Math.PI/2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    var defs = mk('defs', {});
    var marker = mk('marker', { id: id + '-arr', markerWidth: 10, markerHeight: 10, refX: 7, refY: 5, orient: 'auto' });
    marker.appendChild(mk('path', { d: 'M0,0 L10,5 L0,10 Z', fill: '#e11d48' }));
    defs.appendChild(marker); svg.appendChild(defs);
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[(i+1) % pts.length];
      var a0 = Math.atan2(p[1]-cy, p[0]-cx), a1 = Math.atan2(q[1]-cy, q[0]-cx);
      // start/end on the node rims, arc bowed outward
      var sx = p[0] + Math.cos(a0 + 0.7) * 0, sy = p[1];
      var s = [cx + (r) * Math.cos(a0 + 0.42), cy + (r) * Math.sin(a0 + 0.42)];
      var e = [cx + (r) * Math.cos(a1 - 0.42), cy + (r) * Math.sin(a1 - 0.42)];
      var mcx = (s[0]+e[0])/2, mcy = (s[1]+e[1])/2, ol = Math.hypot(mcx-cx, mcy-cy);
      var ctrl = [mcx + (mcx-cx)/ol * 26, mcy + (mcy-cy)/ol * 26];
      var path = mk('path', { d: 'M' + s[0].toFixed(1) + ',' + s[1].toFixed(1) + ' Q' + ctrl[0].toFixed(1) + ',' + ctrl[1].toFixed(1) + ' ' + e[0].toFixed(1) + ',' + e[1].toFixed(1), fill: 'none', stroke: '#e11d48', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'marker-end': 'url(#' + id + '-arr)' });
      svg.appendChild(path); animPath(path);
    }
    pts.forEach(function(p, i){
      var g = mk('g', {}); fadeIn(g, i * 0.12);
      g.appendChild(mk('circle', { cx: p[0], cy: p[1], r: nr, fill: nodes[i][2] }));
      g.appendChild(mk('text', { x: p[0], y: p[1] - 2, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 600, fill: '#fff', 'font-family': 'Inter, sans-serif' }, nodes[i][0]));
      g.appendChild(mk('text', { x: p[0], y: p[1] + 11, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#fff', 'font-family': 'Inter, sans-serif' }, nodes[i][1]));
      svg.appendChild(g);
    });
    svg.appendChild(mk('text', { x: cx, y: cy - 2, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#e11d48', 'font-family': 'Inter, sans-serif' }, 'self-' ));
    svg.appendChild(mk('text', { x: cx, y: cy + 11, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#e11d48', 'font-family': 'Inter, sans-serif' }, 'reinforcing'));
  }

  /* ---------- Framework: intersectionality venn ---------- */
  function venn(id) {
    var svg = frame(id); if (!svg) return;
    var r = 62;
    var circles = [['Gender', COL.red, 230, 106], ['Caste', '#2563eb', 192, 168], ['Class', COL.amber, 268, 168]];
    circles.forEach(function(c, i){
      var circ = mk('circle', { cx: c[2], cy: c[3], r: r, fill: c[1], 'fill-opacity': 0.18, stroke: c[1], 'stroke-width': 2.5 });
      svg.appendChild(circ); fadeIn(circ, i * 0.12);
    });
    svg.appendChild(mk('text', { x: 230, y: 36, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: COL.red, 'font-family': 'Inter, sans-serif' }, 'Gender'));
    svg.appendChild(mk('text', { x: 138, y: 250, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#2563eb', 'font-family': 'Inter, sans-serif' }, 'Caste'));
    svg.appendChild(mk('text', { x: 322, y: 250, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: COL.amber, 'font-family': 'Inter, sans-serif' }, 'Class'));
    // central intersection: a clear, readable highlight
    var ccx = 230, ccy = 149;
    svg.appendChild(mk('rect', { x: ccx - 44, y: ccy - 15, width: 88, height: 31, rx: 9, fill: '#ffffff', stroke: '#1f2937', 'stroke-width': 1.3 }));
    svg.appendChild(mk('text', { x: ccx, y: ccy - 1, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: '#1f2937', 'font-family': 'Inter, sans-serif' }, 'compounded'));
    svg.appendChild(mk('text', { x: ccx, y: ccy + 11, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: '#1f2937', 'font-family': 'Inter, sans-serif' }, 'disadvantage'));
  }

  /* ---------- Framework: systems iceberg ---------- */
  function iceberg(id) {
    var svg = frame(id); if (!svg) return;
    var waterY = 100, cx = 230;
    svg.appendChild(mk('rect', { x: 0, y: waterY, width: W, height: H - waterY, fill: '#4361ee', 'fill-opacity': 0.06 }));
    var berg = mk('path', { d: 'M204,44 L236,36 L262,52 L288,100 L318,160 L294,212 L252,252 L208,252 L166,212 L142,160 L172,100 L188,66 Z', fill: '#cfe3f5', stroke: '#7da9d8', 'stroke-width': 1.5 });
    svg.appendChild(berg); fadeIn(berg, 0);
    svg.appendChild(mk('line', { x1: 0, y1: waterY, x2: W, y2: waterY, stroke: '#4361ee', 'stroke-width': 1.4, 'stroke-dasharray': '6,4', opacity: 0.7 }));
    svg.appendChild(mk('text', { x: 8, y: waterY - 7, 'font-size': 9.5, fill: '#4361ee', 'font-family': 'JetBrains Mono, monospace' }, 'sea level'));
    svg.appendChild(mk('text', { x: cx, y: 66, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#13335f', 'font-family': 'Inter, sans-serif' }, 'Events'));
    svg.appendChild(mk('text', { x: cx, y: 82, 'text-anchor': 'middle', 'font-size': 9.5, fill: '#13335f', 'font-family': 'JetBrains Mono, monospace' }, 'what we see'));
    [['Patterns', 146], ['Structures', 184], ['Mental models', 218]].forEach(function(l){
      svg.appendChild(mk('text', { x: cx, y: l[1], 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: '#13335f', 'font-family': 'Inter, sans-serif' }, l[0]));
    });
  }

  /* ---------- Framework: make your own (closing) ---------- */
  function makeYourOwn(id) {
    var svg = frame(id); if (!svg) return;
    var cy = H/2;
    // tiny line
    var d = 'M40,' + (cy+30) + ' L90,' + (cy-10) + ' L140,' + (cy+10) + ' L190,' + (cy-40);
    var p = mk('path', { d: d, fill: 'none', stroke: COL.teal, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    svg.appendChild(p); animPath(p);
    // tiny bars
    [[260,40,COL.blue],[300,70,COL.amber],[340,30,COL.purple],[380,60,COL.red]].forEach(function(b, i){
      var rect = mk('rect', { x: b[0], y: cy + 30 - b[1], width: 26, height: b[1], rx: 4, fill: b[2], opacity: 0.9 });
      svg.appendChild(rect); fadeIn(rect, 0.6 + i*0.1);
    });
    svg.appendChild(mk('text', { x: W/2, y: H - 20, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, 'your numbers go here' ));
  }

  /* ---------- Population-vs-wealth split flow (who owns what) ---------- */
  /* Two bars on one scale, one split by people, one by a resource (wealth/income) —
     with ribbons linking each group across the two, so the disparity becomes a shape. */
  function splitFlow(id, o) {
    var svg = frame(id); if (!svg) return;
    var groups = o.groups, topKey = o.topKey || 'pop', botKey = o.botKey || 'wealth';
    var padL = 56, padR = 14, fullW = W - padL - padR;
    var topY = 50, botY = 178, barH = 32, ribA = topY + barH, ribB = botY, my = (ribA + ribB) / 2;

    function segs(key) { var out = [], acc = 0; groups.forEach(function (g) { var w = g[key] / 100 * fullW; out.push([padL + acc, w]); acc += w; }); return out; }
    var A = segs(topKey), B = segs(botKey);

    // ribbons (behind the bars)
    groups.forEach(function (g, i) {
      var a = A[i], b = B[i];
      var d = 'M' + a[0].toFixed(1) + ',' + ribA + ' C' + a[0].toFixed(1) + ',' + my + ' ' + b[0].toFixed(1) + ',' + my + ' ' + b[0].toFixed(1) + ',' + ribB +
        ' L' + (b[0] + b[1]).toFixed(1) + ',' + ribB + ' C' + (b[0] + b[1]).toFixed(1) + ',' + my + ' ' + (a[0] + a[1]).toFixed(1) + ',' + my + ' ' + (a[0] + a[1]).toFixed(1) + ',' + ribA + ' Z';
      var rib = mk('path', { d: d, fill: g.color, 'fill-opacity': (g.hl ? 0.5 : 0.26) });
      svg.appendChild(rib); fadeIn(rib, 0.15 + i * 0.07);
    });

    // bars + percentage labels
    function bar(xs, key, y) {
      groups.forEach(function (g, i) {
        var s = xs[i];
        var r = mk('rect', { x: s[0].toFixed(1), y: y, width: Math.max(s[1], 0.6).toFixed(1), height: barH, fill: g.color, rx: 1.5 });
        svg.appendChild(r); fadeIn(r, 0.05 + i * 0.05);
        var lbl = (Math.round(g[key] * 10) / 10) + '%', cx = s[0] + s[1] / 2;
        if (s[1] >= 28) {
          svg.appendChild(mk('text', { x: cx.toFixed(1), y: y + barH / 2 + 3.5, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#fff', 'font-family': 'Inter, sans-serif' }, lbl));
        } else {
          var above = (y === topY), ly = above ? y - 6 : y + barH + 12, ty1 = above ? y - 4 : y + barH, ty2 = above ? y - 1 : y + barH + 3;
          svg.appendChild(mk('line', { x1: cx.toFixed(1), x2: cx.toFixed(1), y1: ty1, y2: ty2, stroke: g.color, 'stroke-width': 1 }));
          svg.appendChild(mk('text', { x: cx.toFixed(1), y: ly, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: g.color, 'font-family': 'Inter, sans-serif' }, lbl));
        }
      });
    }
    bar(A, topKey, topY); bar(B, botKey, botY);

    // row labels in the left gutter
    svg.appendChild(mk('text', { x: padL - 8, y: topY + barH / 2 + 3.5, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, o.topLabel || 'People'));
    svg.appendChild(mk('text', { x: padL - 8, y: botY + barH / 2 + 3.5, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 700, fill: ink(), 'font-family': 'Inter, sans-serif' }, o.botLabel || 'Wealth'));

    // legend (group names) along the bottom
    var ly = H - 14, lx = padL;
    groups.forEach(function (g) {
      svg.appendChild(mk('rect', { x: lx, y: ly - 8, width: 10, height: 10, rx: 2, fill: g.color }));
      svg.appendChild(mk('text', { x: lx + 14, y: ly + 1, 'font-size': 10.5, 'font-weight': g.hl ? 700 : 500, fill: ink(), 'font-family': 'Inter, sans-serif' }, g.label));
      lx += 14 + g.label.length * 5.7 + 16;
    });
  }

  /* ---------- Render everything ---------- */
  /* ---------- Bump chart: rank over time ---------- */
  function bumpChart(id, o) {
    var svg = frame(id); if (!svg) return;
    var mL = 34, mR = 108, mT = 22, mB = 26;
    var years = o.years, n = years.length, rmax = o.rankMax || 6;
    function X(i){ return mL + i * (W - mL - mR) / (n - 1); }
    function Y(r){ return mT + (r - 1) * (H - mT - mB) / (rmax - 1); }
    for (var r = 1; r <= rmax; r++) {
      svg.appendChild(mk('line', { x1: mL, y1: Y(r), x2: W - mR, y2: Y(r), stroke: gridc(), 'stroke-width': 1 }));
      svg.appendChild(mk('text', { x: mL - 8, y: Y(r) + 3.5, 'text-anchor': 'end', 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, r));
    }
    years.forEach(function(yr, i){ tick(svg, X(i), H - mB + 16, yr); });
    o.series.forEach(function(s, si){
      var pts = s.ranks.map(function(rk, i){ return [X(i), Y(rk)]; });
      var d = 'M' + pts.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L');
      var path = mk('path', { d: d, fill: 'none', stroke: s.color, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: 0.92 });
      svg.appendChild(path); animPath(path);
      pts.forEach(function(p){ svg.appendChild(mk('circle', { cx: p[0], cy: p[1], r: 4.5, fill: s.color, stroke: '#fff', 'stroke-width': 1.5 })); });
      var last = pts[n - 1];
      svg.appendChild(mk('text', { x: last[0] + 9, y: last[1] + 3.5, 'text-anchor': 'start', 'font-size': 11, 'font-weight': 700, fill: s.color, 'font-family': 'Inter, sans-serif' }, s.name));
    });
    svg.appendChild(mk('text', { x: mL - 8, y: mT - 8, 'text-anchor': 'end', 'font-size': 8.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, 'rank'));
  }

  /* ---------- Radial (polar) area: a value around a 12-point clock ---------- */
  function radialArea(id, o) {
    var svg = frame(id); if (!svg) return;
    var cx = W / 2, cy = H / 2 + 6, rIn = 14, rOut = 108;
    var vals = o.values, n = vals.length, max = o.max;
    function ang(i){ return -Math.PI / 2 + i * 2 * Math.PI / n; }
    function R(v){ return rIn + (v / max) * (rOut - rIn); }
    (o.rings || []).forEach(function(rv){
      svg.appendChild(mk('circle', { cx: cx, cy: cy, r: R(rv), fill: 'none', stroke: gridc(), 'stroke-width': 1 }));
      svg.appendChild(mk('text', { x: cx + 3, y: cy - R(rv) - 2, 'font-size': 8, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, rv));
    });
    var pts = vals.map(function(v, i){ var a = ang(i); return [cx + R(v) * Math.cos(a), cy + R(v) * Math.sin(a)]; });
    var d = 'M' + pts.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L') + ' Z';
    svg.appendChild(mk('path', { d: d, fill: o.color, 'fill-opacity': 0.26, stroke: o.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
    vals.forEach(function(v, i){
      var a = ang(i), p = pts[i], hot = o.highlight && o.highlight.indexOf(i) >= 0;
      svg.appendChild(mk('circle', { cx: p[0], cy: p[1], r: hot ? 4 : 2.6, fill: hot ? o.hot : o.color }));
      var lr = rOut + 15, lx = cx + lr * Math.cos(a), ly = cy + lr * Math.sin(a) + 3;
      svg.appendChild(mk('text', { x: lx, y: ly, 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': hot ? 700 : 400, fill: hot ? o.hot : ink(), 'font-family': 'Inter, sans-serif' }, o.labels[i]));
    });
    if (o.center) {
      svg.appendChild(mk('text', { x: cx, y: cy - 2, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: o.hot, 'font-family': 'Inter, sans-serif' }, o.center.big));
      svg.appendChild(mk('text', { x: cx, y: cy + 11, 'text-anchor': 'middle', 'font-size': 8.5, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.center.small));
    }
  }

  /* ---------- Bubble chart (log-x): wealth vs health, size = population ---------- */
  function bubbleChart(id, o) {
    var svg = frame(id); if (!svg) return;
    var mL = 30, mR = 12, mT = 12, mB = 30;
    var lo = Math.log(o.xMin), hi = Math.log(o.xMax);
    function X(v){ return mL + (Math.log(v) - lo) / (hi - lo) * (W - mL - mR); }
    function Y(v){ return H - mB - (v - o.yMin) / (o.yMax - o.yMin) * (H - mT - mB); }
    var maxPopRoot = Math.sqrt(Math.max.apply(null, o.points.map(function(p){ return p.pop; })));
    function R(pop){ return 5 + Math.sqrt(pop) / maxPopRoot * 30; }
    o.xticks.forEach(function(t){ var x = X(t); svg.appendChild(mk('line', { x1: x, y1: mT, x2: x, y2: H - mB, stroke: gridc(), 'stroke-width': 1 })); tick(svg, x, H - mB + 15, t >= 1000 ? (t / 1000) + 'k' : t); });
    o.yticks.forEach(function(t){ var y = Y(t); svg.appendChild(mk('line', { x1: mL, y1: y, x2: W - mR, y2: y, stroke: gridc(), 'stroke-width': 1 })); svg.appendChild(mk('text', { x: mL - 6, y: y + 3, 'text-anchor': 'end', 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, t)); });
    o.points.slice().sort(function(a, b){ return b.pop - a.pop; }).forEach(function(p, i){
      var cx = X(p.x), cy = Y(p.y), r = R(p.pop);
      var c = mk('circle', { cx: cx, cy: cy, r: r, fill: p.color, 'fill-opacity': 0.6, stroke: p.color, 'stroke-width': 1.4 });
      svg.appendChild(c); fadeIn(c, i * 0.05);
    });
    // names go on after every bubble, so a later bubble cannot cover one
    o.points.forEach(function(p){
      var cx = X(p.x), cy = Y(p.y), r = R(p.pop);
      if (p.label) svg.appendChild(mk('text', { x: cx, y: cy + 3, 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 700, fill: '#fff', 'font-family': 'Inter, sans-serif' }, p.label));
      else if (p.note) svg.appendChild(mk('text', { x: cx, y: p.under ? cy + r + 9 : cy - r - 3, 'text-anchor': 'middle', 'font-size': 9, 'font-weight': 600, fill: ink(), 'font-family': 'Inter, sans-serif' }, p.note));
    });
    // region legend (top-left = high life, low GDP; sparse)
    (o.legend || []).forEach(function(lg, i){
      var lx = W - mR - 176 + (i % 2) * 92, ly = H - mB - 38 + Math.floor(i / 2) * 13;
      svg.appendChild(mk('circle', { cx: lx, cy: ly - 3, r: 4, fill: lg.color, 'fill-opacity': 0.75 }));
      svg.appendChild(mk('text', { x: lx + 8, y: ly, 'font-size': 8.5, fill: ink(), 'font-family': 'Inter, sans-serif' }, lg.name));
    });
    svg.appendChild(mk('text', { x: (mL + W - mR) / 2, y: H - 2, 'text-anchor': 'middle', 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace' }, o.xlabel));
    var ymid = mT + (H - mT - mB) / 2;
    svg.appendChild(mk('text', { x: 9, y: ymid, 'text-anchor': 'middle', 'font-size': 9, fill: ink(), 'font-family': 'JetBrains Mono, monospace', transform: 'rotate(-90 9 ' + ymid + ')' }, o.ylabel));
  }

  /* LV-DATA:start (written by scripts/build-longview.py from data/longview/) */
  var DATA = {"world":[[1981,47.11],[1982,46.72],[1983,46.13],[1984,45.49],[1985,44.71],[1986,43.78],[1987,43.34],[1988,42.1],[1989,43.62],[1990,43.41],[1991,43.12],[1992,42.51],[1993,42.06],[1994,40.73],[1995,39.4],[1996,38.07],[1997,37.69],[1998,37.92],[1999,37.33],[2000,36.2],[2001,35.25],[2002,33.74],[2003,32.15],[2004,30.26],[2005,28.33],[2006,26.99],[2007,25.29],[2008,24.14],[2009,23.06],[2010,20.98],[2011,19.1],[2012,17.83],[2013,15.5],[2014,14.51],[2015,13.42],[2016,12.57],[2017,11.79],[2018,11.12],[2019,10.76],[2020,11.41],[2021,11.32],[2022,10.87],[2023,10.47],[2024,10.12],[2025,9.95],[2026,9.79]],"trends":{"u5":[[1990,127],[1995,109.7],[2000,91.8],[2005,74.3],[2010,58.1],[2015,43.7],[2020,33],[2024,26.6]],"le":[[1960,45.6],[1970,48.6],[1980,53.6],[1990,58.6],[2000,62.7],[2010,67.2],[2019,70.7],[2021,67.3],[2024,72.2]],"urban":[[1960,17.9],[1980,23.5],[2000,27.6],[2010,30.9],[2020,34.1],[2025,35.7]],"transition":{"NGA":[[6.36,37.2],[6.85,46.0],[6.12,47.1],[4.38,54.6]],"IND":[[5.92,45.6],[4.78,53.6],[3.35,62.7],[1.96,72.2]],"BGD":[[6.74,44.0],[6.33,52.3],[3.28,62.0],[2.14,74.9]],"CHN":[[4.45,33.4],[2.74,64.2],[1.63,72.3],[1.01,78.0]],"KOR":[[5.99,53.8],[2.82,66.0],[1.48,75.9],[0.75,83.6]]},"decline":{"AFG":[[1990,181.4],[2000,131.7],[2010,88],[2024,53]],"BGD":[[1990,146.5],[2000,85.5],[2010,48.7],[2024,30.5]],"BTN":[[1990,128],[2000,77.7],[2010,40.5],[2024,17.2]],"IND":[[1990,127],[2000,91.8],[2010,58.1],[2024,26.6]],"MDV":[[1990,87],[2000,39.5],[2010,13.8],[2024,5.4]],"NPL":[[1990,138.4],[2000,78.7],[2010,47.9],[2024,25.1]],"PAK":[[1990,140.4],[2000,107.9],[2010,86.5],[2024,56]],"LKA":[[1990,23.3],[2000,16.3],[2010,11.2],[2024,5.9]]},"gap":{"AFG":[2236.0,66.3,42.6],"BGD":[9661.0,74.9,173.6],"BTN":[17819.0,73.3,0.8],"IND":[10764.0,72.2,1450.9],"MDV":[26295.0,81.3,0.5],"NPL":[5746.0,70.6,29.7],"PAK":[6264.0,67.8,251.3],"LKA":[15701.0,77.7,21.9],"CHN":[27140.0,78.0,1409.0],"USA":[86170.0,78.9,340.0],"NGA":[9100.0,54.6,232.7],"BRA":[22371.0,76.0,212.0],"JPN":[54156.0,84.0,124.0],"DEU":[74947.0,80.8,83.5],"IDN":[16472.0,71.3,283.5],"ETH":[3292.0,67.6,132.1],"ZAF":[16122.0,66.3,64.0],"VNM":[16388.0,74.7,101.0]}},"electricity":[["Coal",70.82],["Solar",9.42],["Hydro",8.55],["Wind",5.0],["Nuclear",2.59],["Gas",2.33],["Bioenergy",1.11],["Oil",0.2]],"output":{"AGR":16.5,"IND":25.2,"SRV":49.1,"TAX":9.2},"stripesIND":[[1901,-0.04],[1902,0.23],[1903,-0.34],[1904,-0.31],[1905,-0.42],[1906,-0.21],[1907,-0.34],[1908,-0.33],[1909,-0.41],[1910,-0.52],[1911,-0.14],[1912,-0.04],[1913,-0.32],[1914,-0.21],[1915,0.21],[1916,-0.21],[1917,-0.88],[1918,-0.23],[1919,-0.24],[1920,-0.05],[1921,0.28],[1922,-0.1],[1923,-0.09],[1924,0.06],[1925,-0.39],[1926,-0.25],[1927,-0.34],[1928,0.05],[1929,-0.11],[1930,-0.23],[1931,0.11],[1932,-0.04],[1933,-0.54],[1934,-0.36],[1935,-0.29],[1936,-0.26],[1937,-0.36],[1938,-0.14],[1939,-0.14],[1940,-0.17],[1941,0.6],[1942,0.09],[1943,-0.2],[1944,-0.23],[1945,-0.47],[1946,0.05],[1947,0.17],[1948,0.07],[1949,-0.08],[1950,-0.46],[1951,0.06],[1952,0.21],[1953,0.44],[1954,-0.0],[1955,-0.22],[1956,-0.31],[1957,-0.23],[1958,0.48],[1959,0.02],[1960,-0.03],[1961,-0.37],[1962,-0.28],[1963,-0.1],[1964,-0.14],[1965,-0.01],[1966,0.25],[1967,-0.18],[1968,-0.29],[1969,0.34],[1970,-0.07],[1971,-0.54],[1972,0.02],[1973,0.15],[1974,-0.04],[1975,-0.37],[1976,-0.05],[1977,0.09],[1978,-0.1],[1979,0.37],[1980,0.38],[1981,0.03],[1982,-0.01],[1983,-0.26],[1984,-0.06],[1985,0.25],[1986,0.07],[1987,0.51],[1988,0.51],[1989,-0.05],[1990,0.03],[1991,0.17],[1992,0.03],[1993,0.25],[1994,0.1],[1995,0.26],[1996,0.31],[1997,-0.22],[1998,0.53],[1999,0.41],[2000,0.35],[2001,0.47],[2002,0.74],[2003,0.48],[2004,0.56],[2005,0.31],[2006,0.57],[2007,0.6],[2008,0.36],[2009,1.11],[2010,1.04],[2011,0.42],[2012,0.38],[2013,0.25],[2014,0.4],[2015,0.52],[2016,0.9],[2017,0.77],[2018,0.64],[2019,0.57],[2020,0.41],[2021,0.61],[2022,0.72],[2023,0.57],[2024,0.97]],"regions":[[0,6.7,10.58,0.06,2.73,0.63],[1.29,0,20.0,0.44,19.72,4.95],[0.58,4.95,0,1.16,6.57,2.51],[0.03,0.41,6.12,0,27.39,0.29],[0.05,0.61,1.14,1.3,0,0.25],[0.01,0.09,0.27,0.01,0.06,0]],"where":{"year":2025,"regions":["East Asia & Pacific","South Asia","Sub-Saharan Africa","Europe & Central Asia","Middle East, North Africa, Afghanistan & Pakistan","Latin America & Caribbean","North America"],"income":["Low income","Lower middle income","Upper middle income","High income"],"flows":[[0.027,0.094,2.023,0.224],[0.0,1.67,0.022,0.0],[0.63,0.618,0.074,0.0],[0.0,0.055,0.198,0.68],[0.111,0.437,0.206,0.074],[0.0,0.071,0.556,0.04],[0.0,0.0,0.0,0.384]],"unclassified":0.0},"ghg":[{"n":"Power and refining","s":"Energy","co2":1259.0,"ch4":0.3,"n2o":5.9,"f":0},{"n":"Industry fuel","s":"Energy","co2":388.3,"ch4":0.7,"n2o":1.6,"f":0},{"n":"Transport","s":"Energy","co2":288.9,"ch4":1.3,"n2o":7.1,"f":0},{"n":"Buildings and farms","s":"Energy","co2":242.4,"ch4":5.1,"n2o":10.5,"f":0},{"n":"Fugitive","s":"Energy","co2":2.4,"ch4":24.5,"n2o":0.0,"f":0},{"n":"Livestock","s":"Agriculture","co2":0.0,"ch4":226.5,"n2o":9.3,"f":0},{"n":"Rice","s":"Agriculture","co2":0.0,"ch4":67.7,"n2o":0.0,"f":0},{"n":"Soils and burning","s":"Agriculture","co2":0.0,"ch4":5.9,"n2o":96.7,"f":0},{"n":"Industrial processes","s":"Industry","co2":201.0,"ch4":4.9,"n2o":2.5,"f":30.2},{"n":"Solid waste and sewage","s":"Waste","co2":0.0,"ch4":57.2,"n2o":18.0,"f":0}],"regionsPop":{"years":[1960,1970,1980,1990,2000,2010,2020,2025],"unit":"million","series":{"Latin America & Caribbean":[219.0,285.0,360.0,441.0,520.0,588.0,645.0,667.0],"Middle East, North Africa, Afghanistan & Pakistan":[158.0,208.0,279.0,383.0,495.0,625.0,756.0,828.0],"Sub-Saharan Africa":[228.0,294.0,390.0,521.0,681.0,894.0,1168.0,1322.0],"Europe & Central Asia":[668.0,739.0,795.0,845.0,865.0,891.0,924.0,933.0],"East Asia & Pacific":[1032.0,1274.0,1537.0,1797.0,2028.0,2191.0,2346.0,2368.0],"South Asia":[508.0,640.0,806.0,1013.0,1237.0,1445.0,1621.0,1692.0],"North America":[199.0,226.0,252.0,277.0,313.0,343.0,370.0,384.0]}},"budget":{"to":[["States' share of taxes",22],["Interest",20],["Central sector schemes",17],["Defence",11],["Centrally sponsored schemes",8],["Finance Commission and other transfers",7],["Major subsidies",6],["Civil pension",2],["Other expenditure",7]],"from":[["Borrowings and other liabilities",24],["Income tax",21],["GST and other taxes",15],["Corporation tax",18],["Non-tax receipts",10],["Union excise",6],["Customs",4],["Non-debt capital receipts",2]]},"poorDots":[{"code":"AP","col":4,"row":5,"n":"Andhra Pradesh","rate":6.06,"v":0.32},{"code":"AR","col":8,"row":1,"n":"Arunachal Pradesh","rate":13.76,"v":0.02},{"code":"AS","col":7,"row":2,"n":"Assam","rate":19.35,"v":0.69},{"code":"BR","col":5,"row":2,"n":"Bihar","rate":33.76,"v":4.25},{"code":"CG","col":4,"row":3,"n":"Chhattisgarh","rate":16.37,"v":0.49},{"code":"GA","col":1,"row":5,"n":"Goa","rate":0.84,"v":0.0},{"code":"GJ","col":0,"row":4,"n":"Gujarat","rate":11.66,"v":0.83},{"code":"HR","col":2,"row":2,"n":"Haryana","rate":7.07,"v":0.21},{"code":"HP","col":3,"row":1,"n":"Himachal Pradesh","rate":4.93,"v":0.04},{"code":"JH","col":5,"row":3,"n":"Jharkhand","rate":28.81,"v":1.13},{"code":"KA","col":2,"row":5,"n":"Karnataka","rate":7.58,"v":0.51},{"code":"KL","col":2,"row":6,"n":"Kerala","rate":0.55,"v":0.02},{"code":"MP","col":3,"row":3,"n":"Madhya Pradesh","rate":20.63,"v":1.78},{"code":"MH","col":2,"row":4,"n":"Maharashtra","rate":7.81,"v":0.98},{"code":"MN","col":8,"row":3,"n":"Manipur","rate":8.1,"v":0.03},{"code":"ML","col":6,"row":2,"n":"Meghalaya","rate":27.79,"v":0.09},{"code":"MZ","col":9,"row":3,"n":"Mizoram","rate":5.3,"v":0.01},{"code":"NL","col":8,"row":2,"n":"Nagaland","rate":15.43,"v":0.03},{"code":"OD","col":5,"row":4,"n":"Odisha","rate":15.68,"v":0.69},{"code":"PB","col":2,"row":1,"n":"Punjab","rate":4.75,"v":0.15},{"code":"RJ","col":1,"row":3,"n":"Rajasthan","rate":15.31,"v":1.23},{"code":"SK","col":6,"row":1,"n":"Sikkim","rate":2.6,"v":0.0},{"code":"TN","col":3,"row":6,"n":"Tamil Nadu","rate":2.2,"v":0.17},{"code":"TS","col":4,"row":4,"n":"Telangana","rate":5.88,"v":0.22},{"code":"TR","col":7,"row":3,"n":"Tripura","rate":13.11,"v":0.05},{"code":"UP","col":4,"row":2,"n":"Uttar Pradesh","rate":22.93,"v":5.38},{"code":"UK","col":4,"row":1,"n":"Uttarakhand","rate":9.67,"v":0.11},{"code":"WB","col":6,"row":3,"n":"West Bengal","rate":11.89,"v":1.18},{"code":"DL","col":3,"row":2,"n":"Delhi","rate":3.43,"v":0.07},{"code":"JK","col":2,"row":0,"n":"Jammu & Kashmir","rate":4.8,"v":0.07},{"code":"LA","col":3,"row":0,"n":"Ladakh","rate":3.53,"v":0.0}],"sir":{"total":{"places":31,"left":133903307,"dead":27969558,"moved":95635923,"dup":10148459,"per100":14.082,"shares":{"dead":20.9112,"shifted_absent_other":71.5014,"duplicate":7.5874}},"states":[{"n":"Bihar","per100":8.3065},{"n":"Uttar Pradesh","per100":18.6972},{"n":"Tamil Nadu","per100":15.1882},{"n":"Gujarat","per100":14.502},{"n":"West Bengal","per100":7.5954},{"n":"Madhya Pradesh","per100":7.4455},{"n":"Rajasthan","per100":7.6568},{"n":"Chhattisgarh","per100":12.8814},{"n":"Kerala","per100":8.6479},{"n":"Puducherry","per100":10.1282},{"n":"Goa","per100":8.4421},{"n":"Andaman and Nicobar Islands","per100":20.6228},{"n":"Lakshadweep","per100":2.4718},{"n":"Maharashtra","per100":21.1422},{"n":"Karnataka","per100":19.4766},{"n":"Telangana","per100":21.6967},{"n":"Delhi","per100":32.7817},{"n":"Andhra Pradesh","per100":10.7849},{"n":"Jharkhand","per100":16.4832},{"n":"Haryana","per100":16.3855},{"n":"Punjab","per100":9.6297},{"n":"Odisha","per100":6.0257},{"n":"Uttarakhand","per100":10.3882},{"n":"Meghalaya","per100":7.6778},{"n":"Arunachal Pradesh","per100":19.0939},{"n":"Manipur","per100":7.581},{"n":"Nagaland","per100":11.6233},{"n":"Dadra and Nagar Haveli and Daman and Diu","per100":29.6456},{"n":"Chandigarh","per100":12.8082},{"n":"Mizoram","per100":5.2752},{"n":"Sikkim","per100":8.009}]},"sirWomen":[{"c":"BR","n":"Bihar","out":55.4924,"roll":47.8582,"q":"lists"},{"c":"UP","n":"Uttar Pradesh","out":53.63,"roll":46.76,"q":"rounded"},{"c":"GJ","n":"Gujarat","out":51.42,"roll":48.82,"q":"rounded"},{"c":"WB","n":"West Bengal","out":53.53,"roll":49.23,"q":"exact"},{"c":"MP","n":"Madhya Pradesh","out":55.32,"roll":48.8,"q":"exact"},{"c":"KA","n":"Karnataka","out":49.69,"roll":50.22,"q":"exact"},{"c":"DL","n":"Delhi","out":42.77,"roll":46.85,"q":"exact"},{"c":"OD","n":"Odisha","out":56.96,"roll":49.44,"q":"exact"},{"c":"CH","n":"Chandigarh","out":48.34,"roll":48.93,"q":"exact"},{"c":"AP","n":"Andhra Pradesh","out":51.2169,"roll":50.9938,"q":"exact"},{"c":"GA","n":"Goa","out":49.4702,"roll":51.5739,"q":"exact"},{"c":"MN","n":"Manipur","out":55.9646,"roll":51.7162,"q":"exact"},{"c":"ML","n":"Meghalaya","out":41.4074,"roll":50.6842,"q":"exact"}],"classics":{"rose":[["Apr 1854",1.4,0,7],["May 1854",6.2,0,4.6],["Jun 1854",4.7,0,2.5],["Jul 1854",150,0,9.6],["Aug 1854",328.5,0.4,11.9],["Sep 1854",312.2,32.1,27.7],["Oct 1854",197,51.7,50.1],["Nov 1854",340.6,115.8,42.8],["Dec 1854",631.5,41.7,48],["Jan 1855",1022.8,30.7,120],["Feb 1855",822.8,16.3,140.1],["Mar 1855",480.3,12.8,68.6]],"minard":{"troops":[[24,54.9,340000,"A",1],[24.5,55,340000,"A",1],[25.5,54.5,340000,"A",1],[26,54.7,320000,"A",1],[27,54.8,300000,"A",1],[28,54.9,280000,"A",1],[28.5,55,240000,"A",1],[29,55.1,210000,"A",1],[30,55.2,180000,"A",1],[30.3,55.3,175000,"A",1],[32,54.8,145000,"A",1],[33.2,54.9,140000,"A",1],[34.4,55.5,127100,"A",1],[35.5,55.4,100000,"A",1],[36,55.5,100000,"A",1],[37.6,55.8,100000,"A",1],[37.7,55.7,100000,"R",1],[37.5,55.7,98000,"R",1],[37,55,97000,"R",1],[36.8,55,96000,"R",1],[35.4,55.3,87000,"R",1],[34.3,55.2,55000,"R",1],[33.3,54.8,37000,"R",1],[32,54.6,24000,"R",1],[30.4,54.4,20000,"R",1],[29.2,54.3,20000,"R",1],[28.5,54.2,20000,"R",1],[28.3,54.3,20000,"R",1],[27.5,54.5,20000,"R",1],[26.8,54.3,12000,"R",1],[26.4,54.4,14000,"R",1],[25,54.4,8000,"R",1],[24.4,54.4,4000,"R",1],[24.2,54.4,4000,"R",1],[24.1,54.4,4000,"R",1],[24,55.1,60000,"A",2],[24.5,55.2,60000,"A",2],[25.5,54.7,60000,"A",2],[26.6,55.7,40000,"A",2],[27.4,55.6,33000,"A",2],[28.7,55.5,33000,"A",2],[28.7,55.5,33000,"R",2],[29.2,54.2,30000,"R",2],[28.5,54.1,30000,"R",2],[28.3,54.2,28000,"R",2],[24,55.2,22000,"A",3],[24.5,55.3,22000,"A",3],[24.6,55.8,6000,"A",3],[24.6,55.8,6000,"R",3],[24.2,54.4,6000,"R",3],[24.1,54.4,6000,"R",3]],"temp":[[37.6,0],[36,0],[33.2,-9],[32,-21],[29.2,-11],[28.5,-20],[27.2,-24],[26.7,-30],[25.3,-26]]},"snow":{"deaths":[[13.6,11.1],[9.9,12.6],[14.7,10.2],[15.2,10.0],[13.2,13.0],[13.8,8.9],[13.1,10.6],[11.0,11.9],[15.2,11.7],[11.1,9.6],[11.7,13.6],[12.3,11.5],[10.6,11.9],[14.6,10.6],[16.6,14.3],[9.5,10.7],[13.3,10.7],[15.0,10.2],[15.1,10.0],[10.9,9.8],[12.5,12.0],[11.8,11.8],[12.2,10.4],[13.9,12.8],[12.3,11.9],[11.0,11.9],[11.0,9.8],[13.5,13.3],[10.8,11.7],[12.2,13.6],[13.9,14.0],[12.5,11.6],[15.7,12.7],[12.9,9.9],[13.0,10.2],[13.7,11.4],[13.1,11.1],[13.4,11.1],[14.8,9.4],[13.2,13.2],[9.8,12.5],[12.5,12.0],[13.4,10.2],[14.4,11.6],[16.0,14.2],[10.9,12.0],[12.5,13.4],[15.8,12.4],[16.5,14.3],[11.2,8.6],[15.8,12.2],[11.0,9.8],[11.7,13.6],[11.5,12.3],[11.8,15.1],[13.0,13.9],[14.1,13.1],[14.8,10.0],[12.6,11.0],[14.6,12.9],[12.5,11.2],[14.5,8.7],[9.2,10.8],[17.9,7.2],[11.2,14.7],[9.5,10.7],[10.8,9.9],[16.1,14.1],[10.4,10.6],[13.7,9.0],[15.8,13.9],[12.2,11.8],[11.5,10.7],[15.4,11.2],[15.9,12.2],[10.2,11.9],[14.0,12.8],[16.5,11.4],[17.5,11.2],[13.8,8.9],[14.1,10.6],[14.7,11.5],[12.6,13.4],[11.7,10.4],[14.4,12.6],[15.2,17.0],[15.8,13.9],[13.9,12.7],[15.2,11.6],[13.2,12.9],[12.7,11.3],[15.1,13.2],[12.8,11.6],[13.6,13.2],[14.0,13.1],[15.4,13.3],[14.8,14.9],[10.3,11.4],[10.5,11.6],[9.9,12.3],[14.2,9.2],[13.6,12.5],[15.0,9.8],[15.7,12.4],[9.2,12.0],[16.8,11.4],[13.3,10.3],[10.6,11.6],[8.3,7.2],[13.4,13.0],[14.5,8.7],[16.8,11.4],[14.7,11.9],[10.3,11.4],[13.2,11.2],[9.1,13.2],[15.2,10.0],[8.4,7.4],[15.3,9.8],[13.3,12.4],[13.2,9.7],[12.6,11.5],[13.9,11.0],[13.5,12.5],[15.2,17.0],[11.6,11.1],[9.4,10.8],[11.4,9.6],[11.2,14.8],[11.9,10.2],[15.0,10.2],[13.6,11.5],[14.1,13.6],[10.5,11.2],[10.3,9.5],[13.8,12.7],[13.4,12.4],[12.6,11.0],[15.7,13.9],[13.8,8.9],[13.2,12.3],[15.1,10.1],[13.2,10.5],[14.6,11.4],[14.4,10.3],[15.0,14.1],[13.1,10.6],[13.4,8.8],[11.8,9.5],[16.0,14.4],[10.6,10.9],[14.6,10.6],[9.3,12.2],[14.5,11.5],[10.5,12.3],[14.0,12.8],[10.6,11.6],[10.6,11.7],[15.7,6.1],[11.8,11.2],[11.8,10.3],[11.6,11.1],[15.8,14.0],[10.7,11.7],[13.4,13.3],[11.2,11.5],[15.5,12.8],[14.0,10.7],[13.4,12.5],[14.6,16.2],[15.3,13.4],[14.5,8.8],[11.4,9.9],[12.5,11.2],[13.8,11.2],[10.6,11.0],[10.5,11.0],[14.8,10.8],[14.2,12.0],[13.3,12.0],[10.4,11.8],[12.5,10.6],[15.0,12.0],[10.6,9.9],[13.1,11.1],[10.1,11.5],[11.2,11.4],[12.9,11.7],[12.2,10.0],[12.4,11.3],[11.9,10.2],[11.5,11.4],[11.7,13.6],[12.5,11.5],[14.8,12.3],[14.0,12.7],[12.5,13.4],[9.2,12.3],[10.4,11.3],[12.7,9.2],[9.1,6.3],[8.3,7.1],[15.3,13.6],[11.2,11.4],[11.8,11.2],[12.7,11.3],[11.8,11.2],[12.2,13.6],[12.7,11.3],[13.6,13.4],[8.8,15.1],[12.2,11.3],[16.2,14.3],[12.8,11.6],[13.6,13.4],[12.7,10.2],[15.0,11.9],[13.9,12.7],[13.6,9.1],[12.5,13.0],[9.9,12.4],[17.6,7.3],[11.1,11.1],[16.7,14.4],[9.7,11.0],[13.4,13.0],[13.1,10.6],[13.7,10.1],[11.7,11.1],[13.1,11.8],[13.1,11.8],[12.3,11.9],[14.9,12.8],[11.5,12.6],[12.9,11.6],[11.0,11.2],[15.8,14.0],[12.9,10.3],[12.3,11.5],[9.8,11.8],[12.7,11.3],[12.7,12.1],[16.0,9.2],[11.0,11.9],[14.1,9.3],[11.0,11.7],[14.5,8.7],[15.6,11.3],[9.6,11.8],[15.5,11.1],[14.4,12.2],[11.4,9.9],[13.7,11.3],[11.4,11.0],[16.0,9.1],[9.9,11.9],[10.8,9.7],[12.6,11.6],[9.3,10.7],[13.8,13.8],[13.8,13.8],[14.7,10.0],[15.3,10.0],[14.1,12.4],[13.8,10.1],[11.0,11.3],[12.4,10.5],[14.8,10.0],[15.0,13.6],[15.4,13.5],[12.8,14.3],[11.3,9.8],[10.5,11.8],[11.0,11.2],[13.4,9.5],[10.3,11.4],[9.6,11.8],[14.5,12.3],[11.5,11.4],[12.7,10.7],[15.0,12.0],[12.3,14.8],[12.9,10.8],[15.3,9.1],[15.8,9.6],[13.1,13.9],[12.9,11.7],[15.3,12.1],[13.0,11.8],[12.5,11.2],[15.8,13.0],[14.0,13.4],[13.0,14.4],[13.9,14.6],[10.9,9.7],[16.0,14.0],[15.1,10.1],[13.5,12.6],[11.6,12.3],[10.7,12.0],[16.8,11.6],[13.9,14.6],[13.7,11.1],[13.3,9.6],[15.7,12.4],[15.5,11.2],[11.0,11.2],[15.5,11.1],[11.7,9.6],[12.4,11.4],[11.1,11.5],[9.6,10.9],[8.3,7.2],[14.0,13.3],[13.2,13.0],[15.3,9.3],[15.5,11.2],[15.4,7.3],[16.1,14.3],[12.4,13.7],[12.2,11.8],[15.1,11.7],[14.0,12.9],[9.6,10.9],[16.3,14.3],[12.6,10.6],[10.5,12.9],[14.0,12.8],[15.5,11.3],[11.0,11.2],[13.3,12.9],[13.9,13.6],[13.3,9.6],[12.7,10.7],[15.4,11.2],[15.7,13.9],[13.8,11.1],[11.7,10.5],[16.1,14.3],[12.6,11.0],[15.4,11.3],[16.3,14.4],[12.5,12.1],[15.7,12.9],[11.5,12.6],[14.2,12.1],[16.3,10.1],[13.6,11.2],[12.6,10.4],[11.7,11.2],[8.8,10.9],[10.9,14.7],[11.6,11.1],[13.0,11.2],[13.7,11.3],[11.1,11.8],[14.6,12.3],[10.4,11.6],[13.1,12.3],[11.9,14.2],[13.3,10.3],[9.9,12.2],[12.7,12.8],[9.3,10.6],[11.6,9.5],[13.1,12.3],[11.4,11.0],[13.6,11.5],[11.8,13.6],[16.3,14.4],[8.7,12.1],[15.7,12.2],[12.2,11.4],[14.8,14.1],[13.5,8.9],[15.7,12.9],[11.9,14.2],[12.5,12.8],[14.4,13.1],[12.2,14.1],[15.3,11.4],[11.5,10.8],[9.0,11.2],[10.8,8.8],[14.9,10.1],[13.2,11.9],[13.4,8.8],[14.4,12.0],[12.2,11.4],[12.0,14.6],[13.6,11.6],[8.8,12.0],[13.4,11.0],[12.6,12.8],[15.6,14.2],[12.5,12.0],[12.4,11.3],[12.4,11.4],[13.4,12.6],[12.0,11.4],[9.9,11.8],[12.1,13.6],[14.4,13.1],[15.7,12.9],[13.8,11.1],[11.4,10.9],[13.8,14.2],[15.6,11.3],[15.0,10.2],[14.1,13.1],[13.2,9.8],[13.3,13.0],[10.9,12.0],[12.1,10.0],[14.0,13.9],[11.3,10.8],[13.4,13.0],[13.5,12.5],[14.8,12.0],[13.0,11.0],[12.4,11.3],[12.3,14.8],[13.1,12.4],[14.8,13.2],[9.8,12.5],[14.1,10.6],[12.0,14.6],[16.1,14.2],[12.7,11.3],[14.7,10.1],[8.8,12.1],[10.5,12.3],[12.2,14.2],[11.7,13.6],[8.3,11.6],[12.4,13.2],[16.7,8.4],[15.7,7.2],[16.1,14.3],[14.3,10.5],[9.7,12.4],[13.3,12.9],[16.1,10.0],[14.4,10.4],[13.4,10.9],[14.5,9.0],[14.6,11.4],[13.7,13.9],[16.2,14.2],[16.3,14.4],[12.8,14.3],[13.4,11.9],[11.2,8.6],[11.6,12.2],[14.7,11.9],[9.4,10.8],[9.5,10.7],[15.7,11.6],[14.3,12.5],[14.2,13.4],[11.5,10.4],[15.0,10.4],[13.1,12.4],[11.0,12.0],[11.9,14.2],[13.5,8.9],[14.1,13.1],[10.9,16.5],[14.2,9.4],[10.4,11.2],[15.6,11.3],[11.3,11.5],[13.0,9.6],[13.6,13.1],[11.1,11.6],[14.6,11.4],[15.2,8.6],[13.4,10.4],[16.1,10.9],[14.3,10.4],[16.4,14.4],[12.6,15.0],[13.3,10.8],[11.0,12.1],[10.1,10.6],[15.6,12.6],[14.2,13.4],[13.4,12.5],[10.8,11.6],[13.2,10.6],[13.8,12.6],[11.4,11.0],[12.9,9.8],[13.6,11.1],[13.3,14.3],[12.2,11.4],[14.4,10.3],[8.9,12.1],[15.5,14.2],[14.3,10.4],[10.0,11.3],[13.2,14.3],[10.5,12.5],[9.5,10.6],[10.4,11.2],[10.9,14.6],[13.3,11.0],[12.6,11.0],[13.1,14.2],[11.6,10.5],[13.6,10.1],[13.4,13.1],[13.7,11.1],[10.7,12.5],[12.2,14.1],[14.0,13.3],[14.8,9.2],[15.1,10.1],[16.2,9.9],[15.3,11.4],[12.5,11.1],[14.7,11.4],[12.5,11.1],[10.9,14.7],[15.7,12.9],[11.7,12.6],[9.5,11.5],[13.3,14.8],[13.6,15.3],[13.4,10.3],[13.5,12.5],[11.1,11.1],[12.9,10.9],[12.8,16.0],[15.3,9.8],[12.8,11.3],[9.2,11.1],[14.4,12.0],[15.6,10.9],[10.4,11.2],[13.0,10.7],[13.2,11.9],[11.0,9.7],[13.5,11.0],[9.6,10.6],[14.5,10.6],[12.5,11.1],[10.7,12.5],[13.3,12.9],[9.4,11.0],[13.4,11.9],[13.5,11.1],[13.5,11.0],[13.6,9.1],[14.3,15.6],[9.6,10.6],[14.1,15.5],[12.9,13.8],[15.4,13.8],[13.8,12.7],[11.4,9.9],[12.4,11.4],[12.7,11.3],[13.6,11.5],[14.1,13.1],[15.1,10.1],[15.3,13.6],[14.7,10.2],[13.4,12.5],[12.3,11.9],[14.3,10.4],[12.4,11.6],[12.1,10.3],[12.4,11.5],[15.1,10.2],[17.3,11.6],[12.4,11.9],[15.0,12.5]],"pumps":[["Oxford Market",8.7,17.9],["Castle St E",11.0,18.5],["Oxford St #1",13.4,17.4],["Oxford St #2",14.9,17.8],["Gt Marlborough",8.7,14.9],["Crown Chapel",8.9,12.8],["Broad St",12.6,11.7],["Warwick",10.7,7.4],["Briddle St",13.5,8.0],["So Soho",16.4,9.3],["Dean St",18.9,9.7],["Coventry St",16.0,5.0],["Vigo St",9.0,5.1]],"streets":[[[16.7,18.7],[17.7,18.7]],[[14.5,18.7],[16.7,18.7]],[[12.8,18.6],[14.5,18.7]],[[11.6,18.6],[12.8,18.6]],[[11.0,18.6],[11.6,18.6]],[[10.8,18.6],[11.0,18.6]],[[8.5,18.5],[10.8,18.6]],[[7.4,18.5],[8.5,18.5]],[[6.7,18.5],[7.4,18.5]],[[6.5,18.5],[6.7,18.5]],[[5.0,18.4],[6.5,18.5]],[[3.4,18.4],[5.0,18.4]],[[9.7,18.2],[10.8,18.6]],[[17.7,18.7],[19.5,18.7],[19.5,18.1]],[[8.7,18.1],[8.5,18.5]],[[5.1,18.1],[6.5,18.5]],[[5.0,18.4],[5.1,18.1]],[[8.8,17.9],[9.7,18.2]],[[8.8,17.9],[8.7,18.1]],[[17.4,17.9],[18.7,18.1],[19.5,18.1]],[[17.4,17.9],[17.5,18.4],[17.7,18.7]],[[17.2,17.9],[17.4,17.9]],[[17.2,17.9],[16.7,18.7]],[[7.9,17.7],[7.9,17.9],[8.7,18.1]],[[16.1,17.6],[17.2,17.9]],[[16.1,17.6],[15.9,18.3],[15.5,18.2],[15.4,18.3],[15.3,18.5]],[[3.7,17.6],[5.1,18.1]],[[7.6,17.6],[7.9,17.7]],[[7.4,18.5],[7.6,17.6]],[[3.4,17.5],[3.7,17.6]],[[3.4,17.5],[3.4,18.4]],[[15.6,17.5],[16.1,17.6]],[[15.0,17.4],[15.6,17.5]],[[15.0,17.4],[14.5,18.7]],[[7.0,17.4],[7.6,17.6]],[[7.0,17.4],[6.7,18.5]],[[19.5,18.1],[19.5,17.3]],[[14.2,17.3],[14.8,17.4],[15.0,17.4]],[[8.8,17.2],[8.9,17.3],[8.8,17.9]],[[19.4,17.2],[19.5,17.3]],[[18.5,17.3],[19.2,17.6],[19.4,17.2]],[[13.4,17.1],[13.8,17.2],[14.2,17.3]],[[13.4,17.1],[12.8,18.6]],[[11.5,17.1],[11.0,18.6]],[[8.2,17.0],[8.8,17.2]],[[8.1,17.0],[8.2,17.0]],[[7.9,17.7],[8.1,17.0]],[[5.4,16.9],[7.0,17.4]],[[5.1,18.1],[5.4,16.9]],[[12.3,16.9],[12.7,17.0],[13.4,17.1]],[[12.2,16.9],[12.3,16.9]],[[14.2,17.3],[14.3,16.5],[14.4,16.5]],[[15.3,16.4],[15.0,17.4]],[[15.4,16.1],[16.1,16.4]],[[15.3,16.4],[15.4,16.1]],[[14.0,15.8],[15.1,16.4],[15.3,16.4]],[[14.0,15.8],[13.4,17.1]],[[15.4,16.1],[15.5,15.8],[15.6,15.6]],[[13.6,15.6],[14.0,15.8]],[[14.4,15.0],[14.0,15.8]],[[12.2,16.9],[11.6,18.6]],[[19.5,17.3],[19.5,16.8]],[[19.4,17.2],[19.5,16.8]],[[11.2,16.7],[12.2,16.9]],[[3.7,17.6],[4.2,16.7]],[[8.1,17.0],[7.2,16.7]],[[7.2,16.7],[7.0,17.4]],[[10.8,16.6],[11.2,16.7]],[[4.3,16.6],[5.4,16.9]],[[4.2,16.7],[4.3,16.6]],[[17.2,17.9],[17.7,16.6]],[[10.3,16.6],[10.8,16.6]],[[9.7,18.2],[10.3,16.6]],[[19.5,16.8],[19.5,16.5]],[[15.6,17.5],[16.1,16.4]],[[9.5,16.4],[10.3,16.6]],[[9.3,17.0],[9.5,16.4]],[[4.2,16.7],[3.4,16.4]],[[3.4,16.4],[3.4,17.5]],[[9.1,16.3],[9.5,16.4]],[[9.0,16.3],[9.1,16.3]],[[8.8,17.2],[9.0,16.3]],[[8.4,16.2],[9.0,16.3]],[[8.2,17.0],[8.4,16.2]],[[18.7,16.1],[19.5,16.5]],[[18.7,16.1],[18.4,16.9],[17.7,16.6]],[[7.9,16.1],[8.4,16.2]],[[3.5,16.0],[3.9,16.2]],[[3.4,16.4],[3.5,16.0]],[[7.4,16.0],[7.9,16.1]],[[7.4,16.0],[7.2,16.7]],[[16.1,16.4],[16.3,15.9]],[[10.8,16.6],[11.0,15.9]],[[6.6,15.8],[7.4,16.0]],[[5.7,15.6],[6.6,15.8]],[[5.4,16.9],[5.7,15.6]],[[15.6,15.6],[16.3,15.9]],[[17.7,16.6],[17.1,16.3],[17.4,15.5]],[[5.0,15.5],[5.7,15.6]],[[4.9,15.5],[5.0,15.5]],[[4.3,16.6],[4.9,15.5]],[[18.9,15.4],[19.1,15.4],[18.7,16.1]],[[13.1,15.4],[13.6,15.6]],[[12.3,16.9],[13.1,15.4]],[[15.6,15.6],[15.7,15.3]],[[10.3,15.7],[9.5,15.3]],[[9.1,16.3],[9.5,15.3]],[[13.6,15.6],[13.7,15.4],[13.6,15.3]],[[3.7,15.2],[4.9,15.5]],[[3.5,16.0],[3.7,15.2]],[[16.6,15.2],[17.4,15.5]],[[16.3,15.9],[16.6,15.2]],[[3.4,15.2],[3.7,15.2]],[[3.4,15.2],[3.4,16.4]],[[18.4,15.1],[18.9,15.4]],[[9.1,15.1],[9.5,15.3]],[[9.1,15.1],[8.8,15.8]],[[13.1,15.4],[12.2,14.9]],[[17.9,14.9],[18.4,15.1]],[[15.7,15.3],[15.8,14.8],[16.6,15.2]],[[17.4,15.5],[17.7,14.8],[17.9,14.9]],[[11.8,14.8],[11.4,15.6],[11.2,16.7]],[[14.5,14.8],[15.7,15.3]],[[14.4,15.0],[14.5,14.8]],[[13.9,14.7],[14.4,15.0]],[[7.9,16.1],[8.0,15.2],[8.0,15.1],[8.2,14.7],[9.1,15.1]],[[16.6,15.2],[16.7,15.0],[16.9,14.5]],[[13.5,14.5],[13.9,14.7]],[[13.5,14.5],[13.1,15.4]],[[7.2,14.4],[6.8,15.3],[6.6,15.8]],[[6.0,14.4],[6.0,14.6],[5.7,15.6]],[[5.4,14.2],[6.0,14.4]],[[5.0,15.5],[5.1,14.9],[5.2,15.0],[5.4,14.2]],[[12.7,14.1],[13.5,14.5]],[[10.0,14.1],[11.8,14.8]],[[9.5,15.3],[10.0,14.1]],[[15.9,14.0],[16.0,14.1],[15.9,14.1],[16.9,14.5]],[[15.5,14.1],[15.7,14.2],[15.9,14.0]],[[12.2,13.9],[12.7,14.1]],[[11.8,14.8],[12.2,13.9]],[[15.6,13.8],[15.9,14.0]],[[19.5,16.5],[19.6,13.8]],[[18.9,15.4],[19.6,13.8]],[[6.1,13.8],[7.2,14.4]],[[6.1,13.8],[6.0,14.4]],[[16.9,14.5],[17.2,13.8]],[[19.6,13.8],[19.6,13.7]],[[11.8,13.6],[12.2,13.9]],[[15.1,13.6],[15.6,13.8]],[[14.5,14.8],[15.1,13.6]],[[8.9,13.6],[10.0,14.1]],[[14.0,13.5],[13.5,14.5]],[[13.9,14.7],[14.3,14.0],[14.6,13.5]],[[19.1,13.5],[19.6,13.7]],[[18.4,15.1],[19.0,13.8],[19.1,13.5]],[[15.1,13.6],[15.3,13.4]],[[18.7,13.2],[19.1,13.5]],[[17.9,14.9],[18.4,13.9],[18.7,13.2]],[[13.4,13.2],[14.0,13.5]],[[12.7,14.1],[12.8,13.9],[12.9,13.6],[13.1,13.7],[13.4,13.2]],[[7.9,13.1],[8.9,13.6]],[[7.9,13.1],[7.2,14.4]],[[15.6,13.8],[15.8,13.3],[15.5,13.1]],[[15.3,13.4],[15.5,13.1]],[[14.8,13.1],[15.3,13.4]],[[6.5,13.0],[6.2,13.5],[6.1,13.8]],[[13.4,13.2],[13.1,13.0]],[[14.4,12.9],[14.8,13.1]],[[14.4,12.9],[14.0,13.5]],[[8.9,13.6],[8.9,12.8]],[[14.4,12.7],[14.4,12.9]],[[7.2,12.7],[7.9,13.1]],[[18.7,13.2],[17.7,12.6]],[[17.2,13.8],[17.6,12.9],[17.7,12.6]],[[5.2,12.6],[6.5,13.0]],[[6.8,12.5],[7.2,12.7]],[[6.8,12.5],[6.5,13.0]],[[13.9,12.5],[14.4,12.7]],[[7.4,12.5],[7.9,12.7]],[[7.4,12.5],[7.2,12.7]],[[9.1,12.4],[9.6,12.7]],[[8.9,12.8],[8.9,12.6],[9.1,12.4]],[[4.2,12.3],[5.2,12.6]],[[5.4,14.2],[3.8,13.7],[4.2,12.3]],[[9.6,12.7],[9.9,12.3]],[[14.4,12.7],[14.7,12.2]],[[13.4,12.2],[13.9,12.5]],[[15.5,13.1],[15.9,12.1]],[[16.9,12.1],[16.5,13.0],[16.4,13.0],[16.3,13.4],[17.2,13.8]],[[8.9,12.8],[7.8,12.1]],[[7.8,12.1],[7.4,12.5]],[[17.7,12.6],[18.0,12.0]],[[13.0,12.0],[13.4,12.2]],[[12.2,13.9],[13.0,12.0]],[[9.9,12.3],[10.1,12.0]],[[14.2,12.0],[14.7,12.2]],[[13.9,12.5],[14.2,12.0]],[[14.8,13.1],[15.3,12.1],[15.3,12.0],[15.5,12.1],[15.5,12.0],[15.9,12.1]],[[9.4,11.9],[9.9,12.3]],[[9.1,12.4],[9.4,11.9]],[[9.6,12.7],[10.4,13.0],[10.8,11.9]],[[9.4,11.9],[9.4,11.9]],[[13.0,12.0],[12.7,11.8]],[[15.9,12.1],[16.1,11.7]],[[19.6,13.7],[19.7,11.7]],[[10.1,12.0],[9.6,11.7]],[[9.4,11.9],[9.6,11.7]],[[8.1,11.6],[9.1,12.4]],[[8.1,11.6],[7.8,12.1]],[[18.0,12.0],[18.2,11.6]],[[10.3,11.6],[10.8,11.9]],[[10.1,12.0],[10.3,11.6]],[[19.4,11.5],[19.7,11.7]],[[18.7,13.2],[19.0,12.5],[19.4,11.5]],[[14.2,12.0],[14.4,11.5]],[[12.7,11.8],[12.0,11.5]],[[12.0,11.5],[11.6,12.5],[11.8,12.6]],[[9.4,11.9],[9.2,11.7],[9.1,11.7],[8.8,11.4]],[[5.9,11.3],[6.8,12.5]],[[5.2,12.6],[5.5,11.6],[5.9,11.3]],[[15.3,11.3],[15.6,11.5],[15.8,11.6],[16.1,11.7]],[[14.7,12.2],[15.3,11.3]],[[7.4,11.3],[6.8,12.5]],[[13.9,11.3],[13.4,12.2]],[[14.4,11.5],[13.9,11.2]],[[13.9,11.2],[13.9,11.3]],[[9.8,11.2],[10.3,11.6]],[[9.6,11.7],[9.8,11.2]],[[7.5,11.2],[8.1,11.6]],[[7.4,11.3],[7.5,11.2]],[[15.3,11.3],[15.4,11.1]],[[16.3,11.1],[16.8,11.5],[17.1,11.7],[17.4,11.8],[17.5,11.8],[18.0,12.0]],[[16.1,11.7],[16.3,11.2],[16.3,11.1]],[[12.0,11.5],[11.2,11.1]],[[10.8,11.9],[11.2,11.1]],[[15.5,11.0],[15.8,11.2]],[[15.4,11.1],[15.5,11.0]],[[18.5,10.9],[18.8,11.2],[19.4,11.5]],[[18.2,11.6],[18.5,10.9]],[[19.7,11.7],[19.7,10.9]],[[19.4,11.5],[19.7,10.9]],[[13.1,10.9],[13.9,11.3]],[[12.7,11.8],[12.8,11.5],[13.1,11.0],[13.1,10.9]],[[15.4,11.1],[14.8,10.9]],[[14.4,11.5],[14.7,11.1],[14.8,10.9]],[[9.4,10.8],[9.8,11.2]],[[9.4,10.8],[9.0,11.3]],[[19.7,10.9],[19.7,10.8]],[[10.3,11.6],[10.8,10.8]],[[5.4,10.7],[5.9,11.3]],[[4.9,11.5],[5.1,10.9],[5.4,10.7]],[[15.6,10.6],[16.3,11.1]],[[15.5,11.0],[15.6,10.6]],[[15.6,10.6],[15.6,10.6]],[[10.8,10.8],[10.9,10.6]],[[12.6,10.6],[13.1,10.9]],[[9.0,10.5],[9.4,10.8]],[[8.1,11.6],[9.0,10.5]],[[14.8,10.9],[14.2,10.5],[13.9,11.2]],[[10.4,10.5],[10.8,10.8]],[[9.8,11.2],[10.4,10.5]],[[12.5,10.5],[12.6,10.6]],[[12.3,10.9],[12.5,10.5]],[[15.2,10.3],[15.6,10.6]],[[14.8,10.9],[15.0,10.6],[15.2,10.3]],[[5.1,10.3],[5.4,10.7]],[[16.6,10.3],[16.9,10.6],[17.1,10.7],[17.3,10.9],[17.5,11.1],[17.8,11.4],[18.2,11.6]],[[16.3,11.1],[16.4,10.8],[16.6,10.3]],[[15.2,10.3],[15.1,10.3]],[[12.1,10.2],[12.5,10.5]],[[18.8,10.2],[19.7,10.8]],[[18.5,10.9],[18.6,10.7],[18.8,10.2]],[[5.1,10.3],[5.1,10.4],[4.3,10.2]],[[4.3,10.2],[3.7,12.0],[4.2,12.3]],[[11.8,10.1],[12.1,10.2]],[[11.2,11.1],[11.6,10.5],[11.8,10.1]],[[15.1,10.3],[15.2,10.1]],[[16.6,10.3],[16.9,10.0]],[[7.5,11.2],[8.1,10.0]],[[19.7,10.8],[19.7,10.0]],[[17.0,10.0],[17.2,10.1],[17.6,10.4],[18.5,10.9]],[[16.9,10.0],[17.0,10.0]],[[15.1,10.3],[14.5,9.9]],[[4.3,10.2],[3.5,9.9]],[[3.5,9.9],[3.4,15.2]],[[16.0,9.8],[16.6,10.3]],[[15.6,10.6],[16.0,9.8]],[[9.0,10.5],[9.6,9.8]],[[11.8,10.1],[11.5,9.8]],[[15.2,10.1],[14.8,9.8]],[[17.0,10.0],[17.2,9.7]],[[15.8,9.7],[16.0,9.8]],[[15.8,9.7],[15.5,10.0]],[[19.1,9.6],[19.7,10.0]],[[18.8,10.2],[19.1,9.6]],[[15.6,9.5],[15.7,9.6],[15.8,9.7]],[[15.2,10.1],[15.6,9.5]],[[6.1,9.5],[7.4,11.3]],[[6.1,9.5],[5.3,10.1],[5.1,10.3],[5.1,10.3]],[[11.5,9.8],[11.0,9.5]],[[10.4,10.5],[11.0,9.5]],[[16.3,9.5],[16.9,10.0]],[[16.0,9.8],[16.3,9.5]],[[15.4,9.3],[15.6,9.5]],[[8.1,10.0],[6.8,9.2]],[[8.6,9.2],[9.6,9.8]],[[8.1,10.0],[8.6,9.2]],[[11.0,9.5],[10.6,9.2]],[[10.6,9.2],[9.7,10.4]],[[19.1,9.6],[19.3,9.1]],[[17.2,9.7],[16.6,9.1]],[[16.4,9.3],[16.6,9.1]],[[8.6,9.2],[8.7,9.1]],[[6.5,9.0],[6.1,9.5]],[[12.0,9.0],[11.5,9.8]],[[15.0,9.0],[15.3,9.2],[15.4,9.3]],[[15.0,9.0],[14.7,9.4],[14.5,9.6],[14.0,10.4]],[[10.6,9.2],[10.3,8.9]],[[9.6,9.8],[10.3,8.9]],[[16.3,9.5],[15.7,8.9]],[[15.7,8.9],[15.4,9.3]],[[14.7,8.7],[14.9,8.9],[15.0,9.0]],[[19.1,9.6],[17.9,8.7]],[[17.2,9.7],[17.9,8.7]],[[14.7,8.7],[14.7,8.7]],[[13.1,10.9],[13.2,10.8],[13.8,9.9],[14.3,9.2],[14.7,8.7]],[[16.6,9.1],[16.8,8.7]],[[10.3,8.9],[9.9,8.6]],[[16.8,8.7],[16.9,8.5]],[[11.1,8.4],[12.0,9.0]],[[11.1,8.4],[10.6,9.2]],[[15.7,8.9],[15.7,8.8],[15.6,8.8],[15.5,8.6],[15.4,8.5],[15.1,8.3]],[[14.7,8.7],[15.1,8.3]],[[18.1,8.3],[18.4,8.5],[18.7,8.7],[18.9,8.8],[19.3,9.1]],[[17.9,8.7],[18.1,8.3]],[[9.9,8.6],[9.7,8.5],[9.2,8.2]],[[8.7,9.1],[9.1,8.4],[9.2,8.2]],[[16.9,8.5],[16.5,8.2]],[[15.1,8.3],[15.2,8.2]],[[14.1,8.2],[14.4,8.4],[14.7,8.7]],[[12.6,10.6],[13.4,9.2],[13.8,8.6],[14.1,8.2]],[[12.7,8.1],[12.0,9.0]],[[5.0,8.1],[6.1,9.5]],[[5.0,8.1],[4.3,10.2]],[[17.1,8.1],[17.9,8.7]],[[16.9,8.5],[17.1,8.1]],[[9.2,8.2],[9.2,8.1]],[[3.6,8.1],[3.5,9.9]],[[7.0,8.0],[8.7,9.1]],[[9.0,8.0],[9.2,8.1]],[[9.2,8.1],[9.4,7.9]],[[18.3,7.8],[19.6,8.6],[19.3,9.1]],[[18.1,8.3],[18.3,7.8]],[[7.0,8.0],[6.9,8.3],[6.2,7.8]],[[15.5,7.8],[16.8,8.7]],[[15.2,8.2],[15.5,7.8]],[[13.7,7.8],[14.1,8.2]],[[12.1,10.2],[12.7,9.0],[13.7,7.8]],[[15.5,7.8],[15.6,7.7]],[[19.7,10.0],[19.8,7.7]],[[15.3,7.5],[15.3,7.6],[15.6,7.7]],[[8.2,7.5],[9.0,8.0]],[[14.2,7.5],[14.4,7.8],[14.6,7.7],[15.2,8.2]],[[15.0,7.5],[15.3,7.8]],[[15.1,7.9],[14.8,7.7],[15.0,7.5]],[[18.3,7.8],[18.5,7.5]],[[8.6,7.5],[9.4,7.9]],[[11.8,7.4],[12.7,8.1]],[[11.8,7.4],[11.1,8.4]],[[19.3,7.4],[19.8,7.7]],[[9.9,8.6],[10.6,7.4]],[[15.1,7.3],[15.3,7.5]],[[15.0,7.5],[15.1,7.3]],[[13.2,7.3],[13.5,7.6],[13.7,7.8]],[[13.2,7.3],[12.7,8.1]],[[15.3,7.5],[15.5,7.3]],[[8.2,7.2],[8.6,7.5]],[[12.0,7.1],[11.8,7.4]],[[17.6,7.1],[18.5,7.5]],[[17.1,8.1],[17.4,7.5],[17.6,7.1]],[[4.3,7.1],[5.0,8.1]],[[4.3,7.1],[3.6,8.1]],[[18.7,7.1],[19.3,7.4]],[[18.5,7.5],[18.7,7.1]],[[6.2,7.8],[5.7,7.4],[5.6,7.3],[5.6,7.2],[5.6,7.2],[5.4,7.0]],[[15.6,7.7],[15.7,7.4],[15.9,7.0]],[[10.6,7.4],[9.9,7.0]],[[9.4,7.9],[9.9,7.0]],[[6.7,7.0],[6.2,7.8]],[[15.9,7.0],[15.4,6.9],[15.3,7.1]],[[13.5,6.9],[13.9,7.2]],[[13.5,6.9],[13.2,7.3]],[[11.5,7.0],[11.7,6.8],[12.0,7.1]],[[15.9,6.8],[16.3,7.0],[16.8,7.3]],[[15.9,7.0],[15.9,6.8]],[[4.3,7.1],[3.6,6.6]],[[3.6,6.6],[3.6,8.1]],[[15.9,6.8],[16.0,6.7],[16.0,6.6]],[[12.4,6.6],[12.7,6.9],[13.2,7.3]],[[12.4,6.6],[12.0,7.1]],[[9.9,7.0],[9.2,6.5]],[[9.2,6.5],[8.6,7.5]],[[16.0,6.6],[15.0,6.5]],[[14.1,6.8],[14.6,7.3],[14.8,7.1],[14.8,7.0],[14.9,6.9],[15.0,6.5]],[[19.8,7.7],[19.8,6.5]],[[19.3,7.4],[19.8,6.5]],[[5.9,6.4],[6.7,7.0]],[[9.9,7.0],[10.2,6.4]],[[9.2,6.5],[9.0,6.4]],[[14.0,6.3],[15.0,6.5]],[[14.0,6.3],[13.5,6.9]],[[9.0,6.4],[8.9,6.3]],[[10.0,6.3],[10.2,6.4]],[[19.8,6.5],[19.1,6.1]],[[18.7,7.1],[18.9,6.5],[19.1,6.2],[19.1,6.1]],[[16.0,6.6],[16.1,6.3],[16.2,6.1]],[[9.0,6.4],[9.2,6.1]],[[9.6,6.0],[10.0,6.3]],[[19.8,6.5],[19.8,6.4],[19.8,6.0]],[[15.6,6.0],[16.2,6.1]],[[11.7,5.9],[12.4,6.6]],[[10.6,7.4],[11.2,6.6],[11.7,5.9]],[[11.7,5.9],[11.5,6.0]],[[5.0,5.9],[5.9,6.4]],[[5.0,5.9],[4.3,7.1]],[[19.1,6.1],[19.1,6.0],[19.1,5.8]],[[12.6,5.8],[12.4,6.6]],[[12.6,5.8],[11.7,5.9]],[[12.9,5.8],[13.0,6.2],[13.1,6.4]],[[12.9,5.8],[12.8,5.8],[12.6,5.8]],[[19.3,5.7],[19.8,6.0]],[[19.1,5.8],[19.3,5.7]],[[19.1,5.8],[18.3,5.6]],[[17.6,7.1],[17.9,6.5],[18.3,5.6]],[[11.5,6.0],[10.6,5.6]],[[10.2,6.4],[10.6,5.6]],[[18.3,5.6],[18.1,5.6]],[[14.5,5.6],[14.2,6.0],[14.0,6.3]],[[14.5,5.6],[12.9,5.8]],[[5.2,5.5],[5.0,5.9]],[[18.1,5.6],[17.6,5.5]],[[17.6,5.5],[17.0,6.7]],[[17.6,5.5],[17.5,5.4]],[[14.9,5.4],[14.6,5.5],[14.5,5.6]],[[10.6,5.6],[9.7,5.3]],[[17.5,5.4],[17.0,5.3],[16.9,5.3],[16.6,5.2]],[[16.2,6.1],[16.3,6.0],[16.5,5.5],[16.6,5.2]],[[19.3,5.7],[19.5,5.1]],[[16.6,5.2],[16.5,5.1],[16.4,5.1],[16.2,5.1],[16.0,5.1],[15.7,5.2],[15.1,5.4],[14.9,5.4]],[[9.7,5.3],[8.9,5.1],[8.8,5.1]],[[8.8,5.1],[7.0,8.0]],[[16.6,5.2],[16.7,5.1]],[[14.7,5.1],[14.9,5.4]],[[4.5,5.0],[5.2,5.5]],[[10.6,5.6],[10.6,5.6],[10.7,5.5],[10.8,5.3],[10.9,5.2],[11.1,5.1],[11.3,5.0]],[[6.8,4.9],[5.9,6.4]],[[8.8,5.1],[8.6,5.1],[8.0,4.8]],[[8.0,4.8],[6.7,7.0]],[[6.8,4.9],[6.3,4.6],[6.0,4.9],[5.8,5.2],[5.6,5.5]],[[16.7,5.1],[15.8,4.6]],[[18.7,4.6],[19.5,5.1]],[[18.7,4.6],[18.1,5.6]],[[13.2,4.6],[13.4,4.6],[13.6,4.6],[13.7,4.7],[13.8,4.7],[14.0,4.8],[14.1,4.9],[14.3,4.9],[14.4,5.0],[14.5,5.0],[14.7,5.1]],[[13.2,4.6],[12.6,5.8]],[[19.8,6.0],[19.9,4.6]],[[19.5,5.1],[19.9,4.6]],[[3.7,4.5],[4.5,5.0]],[[3.6,4.4],[3.7,4.5]],[[3.6,4.4],[3.6,6.6]],[[16.7,5.1],[16.9,5.1],[17.4,4.3]],[[15.8,4.6],[15.1,4.3]],[[14.7,5.1],[15.1,4.3]],[[17.5,4.3],[18.0,4.6],[17.5,5.4]],[[17.4,4.3],[17.5,4.3]],[[8.0,4.8],[7.2,4.2]],[[7.2,4.2],[6.8,4.9]],[[17.5,4.3],[17.6,4.1]],[[19.1,4.0],[19.9,4.6]],[[19.1,4.0],[18.7,4.6]],[[7.2,4.2],[6.6,3.8]],[[6.6,3.8],[5.2,5.5]],[[16.5,3.8],[17.4,4.3]],[[19.9,4.6],[19.9,4.5],[19.9,3.7],[19.3,3.7]],[[19.3,3.7],[19.1,4.0]],[[16.4,3.7],[16.5,3.8]],[[16.4,3.7],[15.8,4.6]],[[19.3,3.7],[18.5,3.7]],[[18.5,3.7],[19.1,4.0]],[[18.5,3.7],[17.9,3.6]],[[17.6,4.1],[17.9,3.6]],[[17.9,3.6],[16.8,3.6]],[[16.8,3.6],[17.6,4.1]],[[16.8,3.6],[16.8,3.6],[16.7,3.6]],[[16.5,3.8],[16.7,3.6]],[[16.7,3.6],[16.2,3.6]],[[16.2,3.6],[16.4,3.7]],[[11.6,3.6],[12.0,3.8]],[[16.2,3.6],[15.5,3.6]],[[15.5,3.6],[15.1,4.3]],[[15.5,3.6],[13.7,3.5]],[[15.1,4.3],[13.7,3.5]],[[13.7,3.5],[13.2,4.6]],[[13.7,3.5],[12.1,3.5]],[[12.0,3.8],[12.1,3.5]],[[12.1,3.5],[11.7,3.5]],[[11.6,3.6],[11.7,3.5]],[[11.7,3.5],[10.8,3.4]],[[9.7,5.3],[10.8,3.4]],[[10.8,3.4],[9.8,3.4]],[[9.8,3.4],[8.8,5.1]],[[9.8,3.4],[7.8,3.4]],[[7.2,4.2],[7.8,3.4]],[[7.8,3.4],[7.0,3.3]],[[6.6,3.8],[7.0,3.3]],[[7.0,3.3],[5.7,3.3]],[[4.5,5.0],[5.7,3.3]],[[5.7,3.3],[4.5,3.3]],[[3.7,4.5],[4.5,3.3]],[[4.5,3.3],[3.7,3.2],[3.6,4.4]],[[11.7,4.8],[11.9,5.2],[11.5,6.0]],[[11.7,4.8],[11.7,4.8]],[[11.3,5.0],[11.5,4.8],[11.7,4.8]],[[11.7,4.8],[11.9,4.7],[12.1,4.6],[12.2,4.6]],[[12.2,4.6],[12.3,4.6],[12.5,4.6],[12.8,4.6],[13.0,4.6],[13.1,4.6],[13.2,4.6]],[[12.3,3.9],[12.5,4.0]],[[12.2,4.6],[12.2,4.2],[12.3,3.9]],[[12.0,3.8],[12.3,3.9]],[[11.3,5.0],[11.1,4.5],[11.6,3.6]]]},"dubois":[[1875,21186],[1880,498532],[1885,736170],[1890,1173624],[1895,1322694],[1899,1434975]],"life":[[2017,70.1],[2018,70.4],[2019,70.7]]},"rainIND":[11.9,12.9,16.8,30.6,52.9,152.1,283.4,255.3,177.5,80.8,25.9,10.0]};
  /* LV-DATA:end */
  var SA = { AFG:'Afghanistan', BGD:'Bangladesh', BTN:'Bhutan', IND:'India', LKA:'Sri Lanka', MDV:'Maldives', NPL:'Nepal', PAK:'Pakistan' };
  function add(a, b) { return a + b; }
  function yy(x) { return "'" + String(x).slice(2); }
  function xy(a) { return a.map(function(p){ return { x: p[0], y: p[1] }; }); }
  function pick(a, years) { return xy(a.filter(function(p){ return years.indexOf(p[0]) > -1; })); }

  /* Draw one chart into a given svg. Every other call in renderAll finds no
     element while ONLY is set, so it costs next to nothing. */
  /* What each chart was given to draw, kept so that a reader can download it. */
  var RAW = {};
  function keep(fn) { return function (id, a) { RAW[id] = a; return fn.apply(null, arguments); }; }
  lineChart = keep(lineChart);
  barChart = keep(barChart);
  hbarChart = keep(hbarChart);
  climateChart = keep(climateChart);
  beeswarm = keep(beeswarm);
  funnel = keep(funnel);
  donut = keep(donut);
  dumbbell = keep(dumbbell);
  upset = keep(upset);
  heatmap = keep(heatmap);
  forest = keep(forest);
  smallMultiples = keep(smallMultiples);
  connectedScatter = keep(connectedScatter);
  chord = keep(chord);
  sankey = keep(sankey);
  sankey3 = keep(sankey3);
  waffle = keep(waffle);
  streamGraph = keep(streamGraph);
  pyramid = keep(pyramid);
  hexCartogram = keep(hexCartogram);
  sankeyHub = keep(sankeyHub);
  dotDensity = keep(dotDensity);
  dorling = keep(dorling);
  tilegram = keep(tilegram);
  splitFlow = keep(splitFlow);
  bumpChart = keep(bumpChart);
  radialArea = keep(radialArea);
  bubbleChart = keep(bubbleChart);

  function drawInto(id, svg) {
    ONLY = { id: id, svg: svg };
    try { if (id.indexOf('viz-') === 0) drawMasters(); else renderAll(); } finally { ONLY = null; }
    inkOn(svg);
    /* The older drawings leave room around themselves; hang them trimmed. */
    try { var b = svg.getBBox(); if (b.width) svg.setAttribute('viewBox', [b.x - 6, b.y - 6, b.width + 12, b.height + 12].map(function (n) { return n.toFixed(1); }).join(' ')); } catch (e) {}
  }

  function renderAll() {
    lineChart('c-poverty', pick(DATA.world, [1981,1990,2000,2010,2015,2019,2023]),
      { yMax: 54, color: '#0d9488', area: true, valfmt: function(v){return v.toFixed(1)+'%';}, xfmt: yy });

    lineChart('c-u5mr', xy(DATA.trends.u5),
      { yMax: 138, color: '#4f46e5', area: true, valfmt: function(v){return Math.round(v);}, labelEvery: 2, xfmt: yy });

    splitFlow('c-wealth',
      { topLabel:'People', botLabel:'Wealth',
        groups:[
          {label:'Bottom 50%', pop:50, wealth:6.4,  color:'#f3a6b0'},
          {label:'Middle 40%', pop:40, wealth:28.6, color:'#e0566a'},
          {label:'Next 9%',    pop:9,  wealth:24.9, color:'#b81d36'},
          {label:'Top 1%',     pop:1,  wealth:40.1, color:'#7d0d23', hl:true}
        ]});

    hbarChart('c-caste',
      [{label:'Sched. Tribes',y:44.4,color:'#7d0d23'},{label:'Sched. Castes',y:29.2,color:'#b81d36'},{label:'OBC',y:24.5,color:'#e0566a'},{label:'Others',y:14.9,color:'#f3a6b0'}],
      { xMax: 50, valfmt: function(v){return v+'%';}, refLine: { value: 24.85, label: 'national 24.8%' } });

    beeswarm('c-co2',
      [{n:'Qatar',v:43.55,label:'Qatar'},{n:'Kuwait',v:24.90},{n:'UAE',v:20.22},{n:'Saudi',v:17.15},
       {n:'Canada',v:14.91},{n:'Russia',v:14.45},{n:'Australia',v:14.21},{n:'USA',v:13.83},
       {n:'S Korea',v:11.04},{n:'China',v:9.24},{n:'Iran',v:9.10},{n:'Poland',v:7.63},
       {n:'Japan',v:7.54},{n:'Germany',v:7.06},{n:'S Africa',v:6.56},{n:'UK',v:4.42},{n:'France',v:4.25},
       {n:'Indonesia',v:2.41},{n:'Brazil',v:2.20},{n:'India',v:2.07,hl:true,label:'India'},
       {n:'Pakistan',v:0.91},{n:'Bangladesh',v:0.71},{n:'Nigeria',v:0.58},{n:'Ethiopia',v:0.14},{n:'DR Congo',v:0.04}],
      { vMax: 46, ticks: [0,10,20,30,40], dotColor: '#94a3b8', hlColor: '#0d9488',
        ref: { v: 4.7, label: 'world avg' }, axisLabel: 'tonnes CO₂ per person, per year (2023)' });

    funnel('c-pipeline',
      [{label:'Primary (1–5)',v:104.8},{label:'Upper primary',v:94.9},{label:'Secondary',v:79.4},{label:'Higher secondary',v:58.2},{label:'Higher education',v:28.5}],
      { vMax: 104.8, colors: ['#0d9488','#22a06b','#eab308','#f97316','#e11d48'] });

    donut('c-energy', DATA.electricity.map(function(d, i){ return { label: d[0], v: +d[1].toFixed(1), color: ['#475569','#f59e0b','#2563eb','#0d9488','#7c3aed','#94a3b8','#f97316','#4f46e5'][i] }; }),
      { centerBig: Math.round(DATA.electricity.reduce(function(a, d){ return a + (/Coal|Gas|Oil/.test(d[0]) ? d[1] : 0); }, 0)) + '%', centerSub: 'coal, gas and oil' });

    dumbbell('c-gender',
      [{label:'Adult literacy',m:84.7,f:70.3},{label:'College enrolment',m:28.3,f:28.5},
       {label:'In the labour force',m:78.8,f:41.7},{label:'Lok Sabha seats',m:86.4,f:13.6}],
      { mColor: '#1971c2', fColor: '#d6336c' });

    heatmap('c-nfhs',
      { cols: ['NFHS-3 ’05', 'NFHS-4 ’15', 'NFHS-5 ’21', 'NFHS-6 ’24'],
        rows: ['Institutional births', 'Full immunisation', 'Woman uses a bank a/c', 'Child not stunted', 'Woman not anaemic'],
        values: [[39,79,89,91],[44,62,76,83],[null,53,79,89],[52,62,64,71],[45,47,43,null]] },
      { min: 38, max: 92 });

    if (window.LV_UPSET) {
      upset('c-upset-deprivation', window.LV_UPSET.deprivation,
        { acc: 1, unit: 'districts',
          caption: 'Each column is one exact combination. 707 districts, NFHS-5.',
          alt: 'UpSet plot: how six deprivations overlap across 707 Indian districts. '
             + 'The largest single group is 129 districts carrying five at once: every '
             + 'one except sanitation.' });

      upset('c-upset-backwards', window.LV_UPSET.backwards,
        { acc: 2, unit: 'districts',
          caption: 'Districts that moved the wrong way, NFHS-4 to NFHS-5. 575 districts.',
          alt: 'UpSet plot: which indicators went backwards between the two survey rounds. '
             + 'The largest group is 128 districts where both women\u2019s and '
             + 'children\u2019s anaemia worsened together.' });
    }

    forest('c-forest',
      [{label:'Net zero ~2050', est:1.4, lo:1.0, hi:1.8, color:'#16a34a'},
       {label:'Strong cuts', est:1.8, lo:1.3, hi:2.4, color:'#0d9488'},
       {label:'Middle of the road', est:2.7, lo:2.1, hi:3.5, color:'#eab308'},
       {label:'High emissions', est:3.6, lo:2.8, hi:4.6, color:'#f97316'},
       {label:'Very high emissions', est:4.4, lo:3.3, hi:5.7, color:'#e11d48'}],
      { vMax: 6, ticks: [0,2,4,6], refs: [{v:1.5, label:'1.5°', color:'#16a34a', side:'end'}, {v:2.0, label:'2° Paris', color:'#e11d48', side:'start'}] });

    lineChart('c-flfp',
      [{x:2017.5,y:23.3},{x:2021.5,y:32.8},{x:2022.5,y:37.0},{x:2023.5,y:41.7}],
      { yMax: 50, color: '#7c3aed', area: true, valfmt: function(v){return v.toFixed(1)+'%';},
        xfmt: function(x){var a=Math.floor(x); return "'"+String(a).slice(2)+"–"+String(a+1).slice(2);} });

    climateChart('c-climate', DATA.stripesIND);

    lineChart('c-le', xy(DATA.trends.le),
      { yMax: 80, color: '#0d9488', area: true, valfmt: function(v){return Math.round(v);}, labelEvery: 2, xfmt: yy });

    lineChart('c-solar',
      [{x:2014,y:2.6},{x:2016,y:6.8},{x:2018,y:21.7},{x:2020,y:34.6},{x:2022,y:54.0},{x:2024,y:81.8}],
      { yMax: 95, color: '#f59e0b', area: true, valfmt: function(v){return Math.round(v)+' GW';}, xfmt: function(x){return "'"+String(x).slice(2);} });

    lineChart('c-urban', xy(DATA.trends.urban),
      { yMax: 42, color: '#4361ee', area: true, valfmt: function(v){return v.toFixed(1)+'%';}, xfmt: yy });

    donut('c-gdp', [{label:'Services',v:DATA.output.SRV,color:'#4f46e5'},{label:'Industry',v:DATA.output.IND,color:'#f97316'},{label:'Agriculture',v:DATA.output.AGR,color:'#0d9488'},{label:'Taxes less subsidies',v:DATA.output.TAX,color:'#94a3b8'}],
      { centerBig: Math.round(DATA.output.SRV) + '%', centerSub: 'services' });

    hbarChart('c-literacy',
      [{label:'Kerala',y:96.2,color:'#0d9488'},{label:'Delhi',y:88.7,color:'#22a06b'},{label:'Maharashtra',y:84.8,color:'#4f46e5'},{label:'Tamil Nadu',y:82.9,color:'#6366f1'},{label:'Bihar',y:70.9,color:'#f97316'},{label:'Rajasthan',y:69.7,color:'#e11d48'}],
      { xMax: 100, valfmt: function(v){return v+'%';}, refLine: { value: 77.7, label: 'national 78%' } });

    beeswarm('c-womenparl',
      [{n:'Rwanda',v:61.3,label:'Rwanda'},{n:'Cuba',v:55.7},{n:'Nicaragua',v:53.9},{n:'Mexico',v:50.4},
       {n:'South Africa',v:44.7},{n:'UK',v:34.6},{n:'USA',v:29.0},{n:'China',v:26.5},
       {n:'Bangladesh',v:20.9},{n:'Japan',v:16.0},{n:'India',v:13.6,hl:true,label:'India'},
       {n:'Sri Lanka',v:5.3},{n:'Nigeria',v:4.4}],
      { vMax: 65, ticks: [0,20,40,60], dotColor: '#94a3b8', hlColor: '#d6336c', hlUnit: '%',
        ref: { v: 26.9, label: 'world avg' }, axisLabel: 'women in the lower house of parliament, 2024 (%)' });

    smallMultiples('c-decline',
      { yMax: 190, cols: 4, color: '#64748b', hlColor: '#0d9488', axisLabel: 'under-five deaths per 1,000 births, 1990 to 2024',
        series: Object.keys(SA).map(function(c){ return { name: SA[c], pts: DATA.trends.decline[c], hl: c === 'IND' }; }) });

    connectedScatter('c-transition',
      { xMax: 7.2, yMin: 30, yMax: 88, xTicks: [1,2,3,4,5,6,7], yTicks: [40,50,60,70,80],
        xLabel: 'babies per woman', yLabel: 'life expectancy',
        series: [['NGA','Nigeria','#f59e0b'],['IND','India','#4f46e5'],['BGD','Bangladesh','#0d9488'],['CHN','China','#e11d48'],['KOR','S. Korea','#7c3aed']].map(function(d){ return { name: d[1], color: d[2], pts: DATA.trends.transition[d[0]] }; }) });

    chord('c-migration',
      { names: ['Africa','Asia','Europe','Lat. America','N. America','Oceania'],
        colors: ['#f59e0b','#e11d48','#4f46e5','#0d9488','#7c3aed','#64748b'], matrix: DATA.regions });

    sankey('c-where',
      { left: DATA.where.regions.map(function(r){ return { 'East Asia & Pacific':'East Asia, Pacific', 'Sub-Saharan Africa':'Sub-Sah. Africa', 'Europe & Central Asia':'Europe, C. Asia', 'Middle East, North Africa, Afghanistan & Pakistan':'MENA, Afg., Pak.', 'Latin America & Caribbean':'Latin America' }[r] || r; }),
        right: ['Low income','Lower-middle','Upper-middle','High income'],
        lcolors: ['#e11d48','#4f46e5','#f59e0b','#7c3aed','#0891b2','#0d9488','#64748b'],
        flows: DATA.where.flows });

    sankey('c-ghg',
      { left: ['Energy','Agriculture','Industry','Waste'], right: ['CO\u2082','Methane','Nitrous oxide','F-gases'],
        lcolors: ['#64748b','#16a34a','#7c3aed','#f59e0b'], rcolors: ['#64748b','#ea580c','#9333ea','#0891b2'],
        flows: ['Energy','Agriculture','Industry','Waste'].map(function(sec){ return ['co2','ch4','n2o','f'].map(function(k){ return DATA.ghg.reduce(function(a, r){ return a + (r.s === sec ? r[k] : 0); }, 0); }); }) });

    sankey3('c-ghg3',
      { sectors: { names: ['Energy','Agriculture','Industry','Waste'], colors: ['#64748b','#16a34a','#7c3aed','#f59e0b'] },
        gases: { names: ['CO\u2082','Methane','N\u2082O','F-gases'], colors: ['#64748b','#ea580c','#9333ea','#0891b2'] },
        subs: DATA.ghg.map(function(r){ return { name: { 'Power and refining':'Power', 'Industry fuel':'Industry (fuel)', 'Buildings and farms':'Buildings', 'Soils and burning':'Soils', 'Industrial processes':'Processes', 'Solid waste and sewage':'Waste' }[r.n] || r.n,
          si: ['Energy','Agriculture','Industry','Waste'].indexOf(r.s), g: [r.co2, r.ch4, r.n2o, r.f] }; }) });

    waffle('c-waffle',
      { items: [
        { label:'Electricity', pct:98, color:'#f59e0b' },
        { label:'A toilet', pct:70, color:'#0d9488' },
        { label:'Clean fuel', pct:59, color:'#e11d48' },
        { label:'A bank a/c', pct:89, color:'#4f46e5' },
        { label:'The internet', pct:65, color:'#7c3aed' },
        { label:'Health cover', pct:60, color:'#2563eb' }
      ] });

    streamGraph('c-stream',
      { years: DATA.regionsPop.years, series: [['East Asia & Pacific','East Asia','#e11d48'],['South Asia','South Asia','#4f46e5'],['Sub-Saharan Africa','Africa','#f59e0b'],['Middle East, North Africa, Afghanistan & Pakistan','MENA, Afg., Pak.','#0d9488'],['Europe & Central Asia','Europe','#7c3aed'],['Latin America & Caribbean','Lat. America','#0ea5a4'],['North America','N. America','#64748b']]
        .map(function(d){ return { name: d[1], color: d[2], vals: DATA.regionsPop.series[d[0]] }; }) });

    pyramid('c-pyramid',
      { ages: ['0-4','5-9','10-14','15-19','20-24','25-29','30-34','35-39','40-44','45-49','50-54','55-59','60-64','65-69','70-74','75-79','80+'],
        a: { name:'1990', color:'#94a3b8', m:[64,58,51,45,40,36,32,28,21,17,15,13,10,7,5,3,1], f:[60,53,47,42,37,33,29,25,19,16,15,12,10,7,5,3,3] },
        b: { name:'2050', mcolor:'#4361ee', fcolor:'#d6336c', m:[49,51,53,55,56,57,59,62,64,65,62,56,50,42,31,22,23], f:[47,48,51,52,53,53,55,57,58,60,57,54,49,42,33,25,30] } });

    hexCartogram('c-states',
      { min: 50, max: 92, legend: 'female literacy ↑', cells: [
        {code:'JK',col:2,row:0,v:67},{code:'LA',col:3,row:0,v:77},
        {code:'PB',col:2,row:1,v:71},{code:'HP',col:3,row:1,v:76},{code:'UK',col:4,row:1,v:70},{code:'SK',col:6,row:1,v:76},{code:'AR',col:8,row:1,v:59},
        {code:'HR',col:2,row:2,v:66},{code:'DL',col:3,row:2,v:81},{code:'UP',col:4,row:2,v:59},{code:'BR',col:5,row:2,v:53},{code:'ML',col:6,row:2,v:73},{code:'AS',col:7,row:2,v:67},{code:'NL',col:8,row:2,v:76},
        {code:'RJ',col:1,row:3,v:52},{code:'MP',col:3,row:3,v:60},{code:'CG',col:4,row:3,v:60},{code:'JH',col:5,row:3,v:56},{code:'WB',col:6,row:3,v:71},{code:'TR',col:7,row:3,v:83},{code:'MN',col:8,row:3,v:73},{code:'MZ',col:9,row:3,v:89},
        {code:'GJ',col:0,row:4,v:70},{code:'MH',col:2,row:4,v:75},{code:'TS',col:4,row:4,v:58},{code:'OD',col:5,row:4,v:64},
        {code:'GA',col:1,row:5,v:82},{code:'KA',col:2,row:5,v:68},{code:'AP',col:4,row:5,v:60},
        {code:'KL',col:2,row:6,v:92},{code:'TN',col:3,row:6,v:73}
      ] });

    sankeyHub('c-rupee',
      { hub: '\u20b91', leftLabel: 'comes from', rightLabel: 'goes to',
        sources: DATA.budget.from.map(function(d, i){ return { name: { 'Borrowings and other liabilities':'Borrowings', 'GST and other taxes':'GST & other', 'Non-debt capital receipts':'Capital receipts' }[d[0]] || d[0], v: d[1], color: ['#e11d48','#4f46e5','#0d9488','#6366f1','#0891b2','#f59e0b','#7c3aed','#64748b'][i] }; }),
        uses: DATA.budget.to.map(function(d, i){ return { name: { "States' share of taxes":"States' share", 'Central sector schemes':'Central schemes', 'Centrally sponsored schemes':'Sponsored schemes', 'Finance Commission and other transfers':'FC transfers', 'Major subsidies':'Subsidies', 'Other expenditure':'Other spending' }[d[0]] || d[0], v: d[1], color: ['#0d9488','#e11d48','#4f46e5','#64748b','#6366f1','#22a06b','#f59e0b','#7c3aed','#94a3b8'][i] }; }) });

    dotDensity('c-poor-dots', { unit: 0.1, color: '#e11d48', legend: 'one dot = 10 lakh people in poverty', cells: DATA.poorDots });

    // The Special Intensive Revision of electoral rolls, 2025-26. Figures from
    // the SIR analyses hub (offtheroll.in, INDIA-DATA repository, data as of
    // 10 October 2026): Chief Electoral Officers' draft-roll returns and the
    // Election Commission's results. Tamil Nadu's split by sex is unverified and
    // Kerala's is a proxy, so neither is in c-sir-women.
    beeswarm('c-sir-states', DATA.sir.states.map(function(d){ return { n: d.n, v: +d.per100.toFixed(1), hl: d.n === 'Delhi', label: d.n === 'Delhi' ? 'Delhi' : undefined }; }),
      { vMax: 36, ticks: [0, 10, 20, 30], dotColor: '#6366f1', hlColor: '#e11d48', hlUnit: ' of every 100 names',
        ref: { v: +DATA.sir.total.per100.toFixed(1), label: 'all 31, ' + DATA.sir.total.per100.toFixed(1) }, axisLabel: 'names left off the draft, for every 100 on the roll before' });

    donut('c-sir-reasons',
      [{label:'Shifted, absent, other',v:+DATA.sir.total.shares.shifted_absent_other.toFixed(1),color:'#b81d36'},{label:'Dead',v:+DATA.sir.total.shares.dead.toFixed(1),color:'#475569'},{label:'Duplicate',v:+DATA.sir.total.shares.duplicate.toFixed(1),color:'#f59e0b'}],
      { centerBig: (DATA.sir.total.left / 1e7).toFixed(1) + ' cr', centerSub: 'names left off' });

    dumbbell('c-sir-women', DATA.sirWomen.slice().sort(function(a, b){ return a.n < b.n ? -1 : 1; }).map(function(d){ return { label: d.n, f: +d.out.toFixed(1), m: +d.roll.toFixed(1) }; }),
      { lo: 38, hi: 60, ticks: [40, 45, 50, 55, 60], fColor: '#b81d36', mColor: '#64748b',
        fLabel: 'Share of names removed', mLabel: 'Share of the roll', mOffset: 168 });

    barChart('c-sir-margins',
      [{label:'Tamil Nadu',y:90.2,color:'#7d0d23',highlight:true},{label:'Bihar',y:71.6,color:'#7d0d23',highlight:true},
       {label:'West Bengal',y:47.3,color:'#94a3b8'},{label:'Kerala',y:27.1,color:'#94a3b8'}],
      { yMax: 100, valfmt: function(v){return Math.round(v)+'%';} });

    lineChart('c-sir-roll',
      [{x:1985,y:109.5},{x:1989,y:107.2},{x:1991,y:104.4},{x:1996,y:106.6},{x:1998,y:103.7},{x:1999,y:103.4},
       {x:2004,y:98.9},{x:2009,y:94.1},{x:2014,y:98.2},{x:2019,y:97.3},{x:2024,y:96.3}],
      { yMin: 85, yMax: 115, refLine: { y: 100, label: '100' }, color: '#7d0d23', area: false, labelEvery: 2, valfmt: function(v){return v.toFixed(1);}, xfmt: function(x){return "'"+String(x).slice(2);} });

    dorling('c-seats',
      { k: 9.2, min: 16.7, max: 27.4, lowColor: '#dbeafe', highColor: '#1e3a8a',
        minLabel: '16.7 lakh', maxLabel: '27.4 lakh', legend: 'people per MP →',
        nodes: [
          {code:'JK',x:28,y:3,  size:1.25, v:25.0},{code:'HP',x:34,y:10, size:0.69, v:17.2},
          {code:'PB',x:27,y:12, size:2.77, v:21.3},{code:'UK',x:39,y:14, size:1.01, v:20.2},
          {code:'HR',x:31,y:17, size:2.54, v:25.4},{code:'DL',x:36,y:19, size:1.68, v:24.0},
          {code:'RJ',x:19,y:25, size:6.85, v:27.4},{code:'UP',x:44,y:24, size:19.98,v:25.0},
          {code:'BR',x:61,y:28, size:10.41,v:26.0},{code:'AS',x:74,y:24, size:3.12, v:22.3},
          {code:'WB',x:68,y:37, size:9.13, v:21.7},{code:'JH',x:58,y:36, size:3.30, v:23.6},
          {code:'GJ',x:11,y:39, size:6.04, v:23.2},{code:'MP',x:33,y:36, size:7.26, v:25.0},
          {code:'CG',x:47,y:43, size:2.55, v:23.2},{code:'OD',x:58,y:46, size:4.20, v:20.0},
          {code:'MH',x:24,y:50, size:11.24,v:23.4},{code:'TS',x:36,y:57, size:3.51, v:20.6},
          {code:'AP',x:42,y:65, size:4.94, v:19.8},{code:'KA',x:26,y:66, size:6.11, v:21.8},
          {code:'TN',x:36,y:79, size:7.21, v:18.5},{code:'KL',x:25,y:80, size:3.34, v:16.7}
        ] });

    tilegram('c-tilegram',
      { legendTitle: 'by zone', unitLabel: '1 hex ≈ 1 crore',
        zones: [
          { id:'N',  name:'North',      color:'#4f46e5' },
          { id:'E',  name:'East',       color:'#e11d48' },
          { id:'S',  name:'South',      color:'#16a34a' },
          { id:'W',  name:'West',       color:'#0891b2' },
          { id:'C',  name:'Central',    color:'#f59e0b' },
          { id:'NE', name:'North-East', color:'#a855f7' }
        ],
        groups: [
          { s:'JK', z:'N',  t:'6,0' },
          { s:'HP', z:'N',  t:'6,1' },
          { s:'PB', z:'N',  t:'5,1 4,2 5,2' },
          { s:'UK', z:'N',  t:'7,1' },
          { s:'HR', z:'N',  t:'6,2 4,3 5,3' },
          { s:'DL', z:'N',  t:'6,3 5,4' },
          { s:'RJ', z:'N',  t:'2,3 3,3 2,4 3,4 4,4 2,5 3,5' },
          { s:'UP', z:'N',  t:'7,2 8,2 9,2 7,3 8,3 9,3 6,4 7,4 8,4 9,4 4,5 5,5 6,5 7,5 8,5 6,6 7,6 8,6 6,7 7,7' },
          { s:'BR', z:'E',  t:'10,3 10,4 11,4 9,5 10,5 9,6 10,6 11,6 8,7 9,7' },
          { s:'AS', z:'NE', t:'11,2 12,2 11,3' },
          { s:'NE', z:'NE', t:'12,3' },
          { s:'GJ', z:'W',  t:'1,6 2,6 1,7 2,7 1,8 2,8' },
          { s:'MP', z:'C',  t:'3,6 4,6 5,6 3,7 4,7 5,7 4,8' },
          { s:'WB', z:'E',  t:'11,5 12,6 10,7 11,7 12,7 10,8 11,8 10,9 11,9' },
          { s:'JH', z:'E',  t:'7,8 8,8 9,8' },
          { s:'CG', z:'C',  t:'5,8 6,8 5,9' },
          { s:'OD', z:'E',  t:'6,9 7,9 8,9 9,9' },
          { s:'MH', z:'W',  t:'3,8 2,9 3,9 4,9 2,10 3,10 4,10 2,11 3,11 4,11 3,12' },
          { s:'TS', z:'S',  t:'5,10 6,10 5,11 6,11' },
          { s:'AP', z:'S',  t:'7,10 8,10 7,11 8,11 7,12' },
          { s:'KA', z:'S',  t:'4,12 5,12 6,12 4,13 5,13 4,14' },
          { s:'TN', z:'S',  t:'6,13 7,13 5,14 6,14 7,14 4,15 5,15' },
          { s:'KL', z:'S',  t:'3,13 3,14 3,15' },
          { s:'UT', z:'W',  t:'2,12' }
        ] });

    ethicChart('c-ethic');

    bumpChart('c-bump',
      { years: [1990, 2010, 2023, 2050], rankMax: 10, series: [
        { name: 'India',      color: COL.teal,   ranks: [2, 2, 1, 1] },
        { name: 'China',      color: COL.blue,   ranks: [1, 1, 2, 2] },
        { name: 'Nigeria',    color: COL.slate,  ranks: [10, 7, 6, 5] },
        { name: 'United States', color: COL.red, ranks: [3, 3, 3, 3] },
        { name: 'Pakistan',   color: COL.amber,  ranks: [8, 6, 5, 4] },
        { name: 'Indonesia',  color: COL.purple, ranks: [4, 4, 4, 6] }
      ] });

    radialArea('c-monsoon',
      { labels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
        values: DATA.rainIND, max: 300, rings: [100, 200, 300], color: COL.blue, hot: COL.teal,
        highlight: [5, 6, 7, 8],
        center: { big: Math.round(100 * DATA.rainIND.slice(5, 9).reduce(add, 0) / DATA.rainIND.reduce(add, 0)) + '%', small: 'Jun to Sep' } });

    bubbleChart('c-gapminder',
      { xMin: 1700, xMax: 120000, yMin: 50, yMax: 86,
        xticks: [2500, 5000, 10000, 20000, 50000], yticks: [55, 60, 65, 70, 75, 80, 85],
        xlabel: 'GDP per person (PPP $, log)', ylabel: 'life expectancy (yrs)',
        legend: [ { name: 'South Asia', color: COL.teal }, { name: 'East Asia', color: COL.blue },
                  { name: 'SE Asia', color: COL.purple }, { name: 'Africa', color: COL.amber },
                  { name: 'Americas', color: COL.red }, { name: 'Europe', color: COL.slate } ],
        points: [['IND','India',COL.teal],['CHN','China',COL.blue],['PAK','Pakistan',COL.teal],['BGD','Bangladesh',COL.teal],['NPL','Nepal',COL.teal],['LKA','Sri Lanka',COL.teal],['BTN','',COL.teal],['MDV','',COL.teal],['AFG','Afghanistan',COL.teal],['USA','USA',COL.red],['BRA','',COL.red],['NGA','Nigeria',COL.amber],['ETH','Ethiopia',COL.amber],['ZAF','',COL.amber],['JPN','Japan',COL.blue],['DEU','Germany',COL.slate],['IDN','Indonesia',COL.purple],['VNM','',COL.purple]]
          .filter(function(d){ return DATA.trends.gap[d[0]]; }).map(function(d){ var g = DATA.trends.gap[d[0]], o = { x: g[0], y: g[1], pop: g[2], color: d[2] }; if (d[1] === 'India' || d[1] === 'China') o.label = d[1]; else if (d[1]) { o.note = d[1]; o.under = /USA|Indonesia|Pakistan/.test(d[1]); } return o; }) });

    ladder('f-ladder');
    resultsChain('f-toc');
    trapLoop('f-trap');
    venn('f-venn');
    iceberg('f-iceberg');
    makeYourOwn('f-make');
    if (!ONLY) [].forEach.call(document.querySelectorAll('svg[id^="c-"],svg[id^="f-"]'), inkOn);
  }

  /* ============================================================
     MASTERS' WING: recreated public-domain classics (drawn once)
     ============================================================ */
  function el(name, attrs) { var n = document.createElementNS(NS, name); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }
  function polar(cx, cy, r, deg) { var a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
  function wedgePath(cx, cy, r, a0, a1) {
    var p0 = polar(cx, cy, r, a0), p1 = polar(cx, cy, r, a1);
    var large = (a1 - a0) > 180 ? 1 : 0;
    return "M" + cx + "," + cy + " L" + p0[0].toFixed(1) + "," + p0[1].toFixed(1) +
           " A" + r + "," + r + " 0 " + large + " 1 " + p1[0].toFixed(1) + "," + p1[1].toFixed(1) + " Z";
  }

  function plateTokens() {
    var dk = document.documentElement.getAttribute('data-theme') === 'dark';
    return { dk: dk, ink: dk ? '#e8ecf8' : '#1a2236', mut: dk ? '#9aa6c8' : '#5b6678', grid: dk ? 'rgba(255,255,255,0.07)' : 'rgba(20,30,60,0.08)', sep: dk ? '#0e1326' : '#cdbfa3' };
  }
  function drawRose() {
    var svg = grab('viz-rose'); if (!svg) return;
    clear(svg); var T = plateTokens(), rows = DATA.classics.rose;
    var cx = 206, cy = 150, step = 360 / rows.length, scale = 138 / Math.sqrt(1022.8);
    var fills = [T.dk ? '#5b8fd0' : '#3b6fb0', T.dk ? '#e0675b' : '#c0392b', T.dk ? '#cbd3e6' : '#2b3450'];
    rows.forEach(function (d, i) {
      // Each wedge is measured from the centre, as Nightingale drew them, and its area is the rate.
      [0, 1, 2].sort(function (a, b) { return d[b + 1] - d[a + 1]; }).forEach(function (k) {
        if (!d[k + 1]) return;
        var path = el('path', { d: wedgePath(cx, cy, Math.sqrt(d[k + 1]) * scale, i * step, (i + 1) * step), fill: fills[k], stroke: T.sep, 'stroke-width': 0.6 });
        if (!reduced()) { path.style.opacity = 0; path.style.transition = 'opacity 0.5s ease ' + (i * 0.04) + 's'; }
        svg.appendChild(path);
        if (!reduced()) requestAnimationFrame(function () { path.style.opacity = 1; });
      });
      var r = Math.max(Math.sqrt(Math.max(d[1], d[2], d[3])) * scale, 24) + 10, p = polar(cx, cy, r, (i + 0.5) * step);
      var t = el('text', { x: p[0].toFixed(1), y: (p[1] + 3).toFixed(1), fill: T.mut, 'font-size': 9.5, 'font-family': 'Inter, sans-serif', 'text-anchor': 'middle' }); t.textContent = d[0].slice(0, 3); svg.appendChild(t);
    });
    ['Disease', 'Wounds', 'Other causes'].forEach(function (name, i) {
      svg.appendChild(el('rect', { x: 290, y: 262 + i * 16, width: 11, height: 11, rx: 2, fill: fills[i] }));
      var t = el('text', { x: 306, y: 271 + i * 16, fill: T.mut, 'font-size': 11, 'font-family': 'Inter, sans-serif' }); t.textContent = name; svg.appendChild(t);
    });
  }

  function drawMinard() {
    var svg = grab('viz-minard'); if (!svg) return;
    clear(svg); var T = plateTokens(), D = DATA.classics.minard, tcol = T.dk ? '#8fb4ff' : '#3b6fb0';
    function X(v) { return 26 + (v - 24) / 13.7 * 336; }
    function Y(v) { return 30 + (56 - v) / 2 * 120; }
    function C(v) { return 218 + (-v) / 30 * 60; }
    function say(x, y, s, size, fill, anchor) { var t = el('text', { x: x, y: y, fill: fill || T.ink, 'font-size': size || 10.5, 'font-family': 'Inter, sans-serif', 'text-anchor': anchor || 'start' }); t.textContent = s; svg.appendChild(t); }
    var fills = { A: T.dk ? '#d9b38c' : '#c89a5b', R: T.dk ? '#7d8bab' : '#2b3450' };
    ['A', 'R'].forEach(function (dir) {
      [3, 2, 1].forEach(function (g) {
        var pts = D.troops.filter(function (d) { return d[4] === g && d[3] === dir; });
        for (var i = 0; i < pts.length - 1; i++) {
          var a = pts[i], b = pts[i + 1];
          svg.appendChild(el('line', { x1: X(a[0]).toFixed(1), y1: Y(a[1]).toFixed(1), x2: X(b[0]).toFixed(1), y2: Y(b[1]).toFixed(1), stroke: fills[dir], 'stroke-width': Math.max(1, a[2] / 340000 * 46).toFixed(1), 'stroke-linecap': 'round' }));
        }
      });
    });
    [['Smolensk', 32, 54.8, 0, 34], ['Moscow', 37.6, 55.8, 0, -16]].forEach(function (c) {
      svg.appendChild(el('circle', { cx: X(c[1]), cy: Y(c[2]), r: 3, fill: '#c0392b', stroke: T.dk ? '#0e1326' : '#fff', 'stroke-width': 1 }));
      say(X(c[1]) + c[3], Y(c[2]) + c[4], c[0], 11, T.ink, c[0] === 'Moscow' ? 'end' : 'middle');
    });
    say(20, 18, '4,22,000 set out in three columns', 11);
    say(20, 176, '10,000 came back', 11);
    // The cold on the way back, read from right to left. Minard used the Réaumur scale.
    [0, -10, -20, -30].forEach(function (v) {
      svg.appendChild(el('line', { x1: 26, x2: 362, y1: C(v), y2: C(v), stroke: T.grid, 'stroke-width': 1 }));
      say(396, C(v) + 3.5, (v < 0 ? '\u2212' : '') + Math.abs(v) + '°', 9.5, tcol, 'end');
    });
    svg.appendChild(el('path', { d: 'M' + D.temp.map(function (d) { return X(d[0]).toFixed(1) + ',' + C(d[1]).toFixed(1); }).join('L'), fill: 'none', stroke: tcol, 'stroke-width': 2 }));
    D.temp.forEach(function (d) { svg.appendChild(el('circle', { cx: X(d[0]).toFixed(1), cy: C(d[1]).toFixed(1), r: 2.4, fill: tcol })); });
    say(26, 304, 'Temperature on the way back, in degrees Réaumur', 10.5, tcol);
  }

  function drawSnow() {
    var svg = grab('viz-snow'); if (!svg) return;
    clear(svg); var T = plateTokens(), D = DATA.classics.snow, k = 18.6;
    function X(v) { return 42 + (v - 3.3) * k; }
    function Y(v) { return 312 - (v - 3) * k; }
    var clip = el('clipPath', { id: 'snow-clip' }); clip.appendChild(el('rect', { x: 42, y: 8, width: 316, height: 304 })); svg.appendChild(clip);
    var g = el('g', { 'clip-path': 'url(#snow-clip)' }); svg.appendChild(g);
    g.appendChild(el('path', { d: D.streets.map(function (s) { return 'M' + s.map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join('L'); }).join(''), fill: 'none', stroke: T.dk ? '#46527a' : '#c5ccda', 'stroke-width': 1 }));
    g.appendChild(el('path', { d: D.deaths.map(function (p) { var x = X(p[0]) - 1.3, y = Y(p[1]) - 1.3; return 'M' + x.toFixed(1) + ',' + y.toFixed(1) + 'h2.6v2.6h-2.6z'; }).join(''), fill: T.dk ? '#dfe5f2' : '#1a1f33' }));
    D.pumps.forEach(function (p) {
      var broad = p[0] === 'Broad St', c = T.dk ? '#ff7ba6' : '#c2255c';
      g.appendChild(el('circle', { cx: X(p[1]), cy: Y(p[2]), r: broad ? 6 : 4, fill: broad ? c : (T.dk ? '#0e1326' : '#fff'), stroke: broad ? (T.dk ? '#0e1326' : '#fff') : c, 'stroke-width': broad ? 1.5 : 2 }));
      if (!broad) return;
      var t = el('text', { x: X(p[1]) + 10, y: Y(p[2]) + 4, fill: c, 'font-size': 11.5, 'font-weight': 700, 'font-family': 'Inter, sans-serif', stroke: T.dk ? '#0e1326' : '#fff', 'stroke-width': 3.5, 'paint-order': 'stroke' }); t.textContent = 'Broad Street pump'; g.appendChild(t);
    });
  }

  function drawDuBois() {
    var svg = grab('viz-dubois'); if (!svg) return;
    clear(svg);
    var T = plateTokens(), cx = 214, cy = 160, b = 9, turn = 2 * Math.PI, rows = DATA.classics.dubois, k = 500 / rows[5][1];
    var fills = [T.dk ? '#d98aa0' : '#c98394', T.dk ? '#8fa3b5' : '#7f93a6', T.dk ? '#c99a70' : '#8a5a33', '#e8b22a', T.dk ? '#b9b2a2' : '#9c9484', T.dk ? '#e0565b' : '#c1272d'];
    rows.forEach(function (d, i) {
      // The length along the band is the value, and every band has the same scale.
      var len = 0, a = 0, r = 146 - i * b, x = cx, y = cy - r, path = 'M' + x + ',' + y;
      while (len < d[1] * k) { a += 0.03; r = 146 - i * b - 6.6 * b * a / turn; var nx = cx + r * Math.sin(a), ny = cy - r * Math.cos(a); len += Math.hypot(nx - x, ny - y); x = nx; y = ny; path += 'L' + x.toFixed(1) + ',' + y.toFixed(1); }
      svg.appendChild(el('path', { d: path, fill: 'none', stroke: fills[i], 'stroke-width': b - 1 }));
      var t = el('text', { x: cx - 6, y: cy - 146 + i * b + 3, fill: T.ink, 'font-size': 8.6, 'font-family': 'Inter, sans-serif', 'text-anchor': 'end' }); t.textContent = d[0] + '  $' + d[1].toLocaleString('en-US'); svg.appendChild(t);
    });
  }

  /* ============================================================
     THE GREATS: curated gallery of modern masterworks (links out)
     ============================================================ */
  var VIZ = [
    { theme:'poverty', tag:'Poverty & Inequality', title:'The Wealth & Health of Nations', who:'Hans Rosling · Gapminder', year:'2006', g:['#48bb78','#4facfe'], desc:'The animated bubble chart that made 200 years of global development legible in four minutes. Income vs. life expectancy, every country, every year.', url:'https://www.gapminder.org/tools/' },
    { theme:'poverty', tag:'Poverty & Inequality', title:'Dollar Street', who:'Anna Rosling Rönnlund · Gapminder', year:'2016', g:['#ed8936','#f6ad55'], desc:'Homes photographed across the world, sorted by income. It turns an abstract poverty line into toothbrushes, beds and front doors.', url:'https://www.gapminder.org/dollar-street' },
    { theme:'health', tag:'Public Health', title:'Global Child Mortality', who:'Max Roser · Our World in Data', year:'2013–', g:['#3182ce','#4facfe'], desc:'The single most important, and most hopeful, line in development: the share of children who die before age five, falling across two centuries.', url:'https://ourworldindata.org/child-mortality' },
    { theme:'race', tag:'Race & Equity', title:'The Data Portraits of Black America', who:'W. E. B. Du Bois', year:'1900', g:['#c1272d','#e8b22a'], desc:'The hand-drawn originals behind our recreation: radical, modernist infographics made to confront the 1900 Paris Exposition with the truth of Black life.', url:'https://www.loc.gov/pictures/collection/anedub/' },
    { theme:'justice', tag:'Justice & Rights', title:'U.S. Gun Deaths: Stolen Years', who:'Periscopic', year:'2013', g:['#e53e3e','#fc8181'], desc:'Each life arcs across the screen, then is cut short: the grey arc showing the years that person might have lived. Data as elegy.', url:'https://guns.periscopic.com/' },
    { theme:'migration', tag:'Migration', title:'The Refugee Project', who:'Hyperakt & Ekene Ijeoma', year:'2014', g:['#805ad5','#f093fb'], desc:'Every refugee movement since 1975, mapped and narrated year by year. Migration as a global, historical rhythm rather than a headline.', url:'https://www.therefugeeproject.org/' },
    { theme:'climate', tag:'Climate', title:'The Carbon Map', who:'Duncan Clark & Robin Houston · Kiln', year:'2013', g:['#38a169','#48bb78'], desc:'The world re-drawn by who emits carbon and who suffers for it: two morphing cartograms that hold the central injustice of climate change in one frame.', url:'https://www.carbonmap.org/' },
    { theme:'climate', tag:'Climate', title:'Warming Stripes', who:'Ed Hawkins', year:'2018', g:['#3182ce','#e53e3e'], desc:'No axes, no numbers: just a barcode of blue-to-red years. The most-shared climate graphic ever made, because anyone can read it instantly.', url:'https://showyourstripes.info/' },
    { theme:'health', tag:'Public Health', title:'How the Virus Got Out', who:'The New York Times', year:'2020', g:['#d53f8c','#f093fb'], desc:'A scrollytelling map of the early pandemic: how a local outbreak became a planet-wide event before borders ever closed.', url:'https://www.nytimes.com/interactive/2020/03/22/world/coronavirus-spread.html' },
    { theme:'gender', tag:'Gender', title:'Women’s Pockets, Quantified', who:'Jan Diehm & Amber Thomas · The Pudding', year:'2018', g:['#d53f8c','#f5a8ff'], desc:'They measured the pockets on 80 pairs of jeans. A small, witty, rigorous proof of a structural gender inequity hiding in plain sight.', url:'https://pudding.cool/2018/08/pockets/' },
    { theme:'education', tag:'Education', title:'Segregation Now', who:'ProPublica', year:'2014', g:['#d69e2e','#ed8936'], desc:'How American schools quietly re-segregated, told through one town and decades of enrolment data. Investigative journalism as data narrative.', url:'https://projects.propublica.org/segregation-now/' },
    { theme:'india', tag:'India & South Asia', title:'People’s Archive of Rural India', who:'PARI', year:'2014–', g:['#dd6b20','#f6ad55'], desc:'A living multimedia archive of rural India: maps, faces and livelihoods that national statistics flatten into a single average.', url:'https://ruralindiaonline.org/' },
    { theme:'india', tag:'India & South Asia', title:'IndiaSpend', who:'IndiaSpend', year:'2011–', g:['#3182ce','#667eea'], desc:'India’s pioneering data-journalism newsroom: health, gender, jobs and budgets charted from the public record, story after story.', url:'https://www.indiaspend.com/' },
    { theme:'climate', tag:'Climate', title:'2°C: Beyond the Limit', who:'The Washington Post', year:'2019', g:['#e53e3e','#ed8936'], desc:'A Pulitzer-winning series mapping the places already past 2°C of warming. Global abstraction made local and undeniable.', url:'https://www.washingtonpost.com/graphics/2019/national/climate-environment/climate-change-world/' },
    { theme:'poverty', tag:'Poverty & Inequality', title:'Information is Beautiful', who:'David McCandless', year:'2009–', g:['#667eea','#4facfe'], desc:'The studio that made data visualization mainstream: endlessly studied for how colour, scale and wit turn numbers into something you actually feel.', url:'https://informationisbeautiful.net/' },
    { theme:'india', tag:'India & South Asia', title:'Reuters Graphics', who:'Reuters', year:'ongoing', g:['#dd6b20','#e53e3e'], desc:'Award-winning visual investigations, often on South Asia: migrant labour, heat, elections. A reference standard for newsroom dataviz craft.', url:'https://www.reuters.com/graphics/' },
    { theme:'work', tag:'Work & Technology', title:'Which Jobs Are Most Exposed to AI', who:'The Washington Post · GovAI & Brookings', year:'2026', g:['#0EA5E9','#ed8936'], desc:'Every US occupation as a bubble: AI exposure across, adaptability up, sized by workforce. Search your own job to see whether AI threatens it, and whether you could pivot if it did. The quiet finding: many of the most exposed are also the best placed to move.', url:'https://www.washingtonpost.com/technology/interactive/2026/jobs-most-affected-ai-automation/' },
    { theme:'poverty', tag:'Poverty & Inequality', title:'American Wealth Inequality', who:'PerThirtySix', year:'2025', g:['#e11d48','#f59e0b'], desc:'Horizontal space encodes wealth, stick figures encode people, so the bottom 50% become a dense crowd holding almost nothing while the top 0.1% occupy a vast near-empty hall. The clearest single picture of who owns America, built from Federal Reserve data. The model for our own “Who owns India”.', url:'https://perthirtysix.com/tool/american-wealth-inequality' },
    { theme:'method', tag:'How Numbers Mislead', title:'A Compendium of Statistical Illusions', who:'unspurious', year:'2026–', g:['#475569','#f59e0b'], desc:'Simpson’s paradox, Berkson’s paradox, the base-rate fallacy: twenty-eight ways that arithmetic which is entirely correct walks a careful reader to the wrong conclusion. Nothing here is faked; the error hides in the silent step from number to interpretation. Each entry opens with a figure you can poke until the illusion happens in front of you, and its “Lie With This Chart” tool is the hands-on counterpart to our own note on honest axes.', url:'https://unspurious.com/' }
  ];

  function buildCards() {
    var host = document.getElementById('cards'); if (!host) return;
    VIZ.forEach(function(v) {
      var a = document.createElement('a');
      a.className = 'viz-card'; a.href = v.url; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('data-theme-cat', v.theme);
      var sw = document.createElement('div'); sw.className = 'swatch'; sw.style.background = 'linear-gradient(135deg, ' + v.g[0] + ', ' + v.g[1] + ')';
      var body = document.createElement('div'); body.className = 'vbody';
      var tag = document.createElement('span'); tag.className = 'theme-tag'; tag.textContent = v.tag;
      var h = document.createElement('h3'); h.textContent = v.title;
      var meta = document.createElement('div'); meta.className = 'meta'; meta.textContent = v.who + ' · ' + v.year;
      var p = document.createElement('p'); p.textContent = v.desc;
      var view = document.createElement('span'); view.className = 'view'; view.textContent = 'View the original →';
      body.appendChild(tag); body.appendChild(h); body.appendChild(meta); body.appendChild(p); body.appendChild(view);
      a.appendChild(sw); a.appendChild(body); host.appendChild(a);
    });
  }

  function wireFilters() {
    var chips = document.querySelectorAll('.filter-chip');
    chips.forEach(function(chip) {
      chip.addEventListener('click', function() {
        chips.forEach(function(c){ c.classList.remove('active'); });
        chip.classList.add('active');
        var f = chip.getAttribute('data-filter');
        document.querySelectorAll('.viz-card').forEach(function(card) {
          card.classList.toggle('hidden', !(f === 'all' || card.getAttribute('data-theme-cat') === f));
        });
      });
    });
  }

  /* ---------- reveal cards + hero dots ---------- */
  function reveal() {
    var cards = document.querySelectorAll('[data-card], [data-plate]');
    if (!('IntersectionObserver' in window)) { cards.forEach(function(c){ c.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    cards.forEach(function(c){ io.observe(c); });
  }
  function heroDots() {
    var host = document.getElementById('heroDots'); if (!host) return;
    for (var i = 0; i < 24; i++) {
      var s = document.createElement('span');
      var size = (Math.random() * 4 + 1.5).toFixed(1);
      s.style.width = size + 'px'; s.style.height = size + 'px';
      s.style.left = (Math.random() * 100).toFixed(1) + '%';
      s.style.top = (Math.random() * 100).toFixed(1) + '%';
      s.style.animationDelay = (Math.random() * 9).toFixed(1) + 's';
      s.style.opacity = (Math.random() * 0.6 + 0.2).toFixed(2);
      host.appendChild(s);
    }
  }

  function drawMasters(){ drawRose(); drawMinard(); drawSnow(); drawDuBois(); }

  var ORDER = ['c-bump','c-gapminder','c-monsoon','c-gender','c-wealth','c-caste','c-co2','c-energy','c-nfhs','c-upset-deprivation','c-upset-backwards','c-forest','c-decline','c-transition','c-migration','c-where','c-ghg','c-ghg3','c-rupee','c-waffle','c-stream','c-pyramid','c-states','c-poor-dots','c-seats','c-sir-states','c-sir-reasons','c-sir-women','c-sir-margins','c-sir-roll','c-tilegram','c-poverty','c-u5mr','c-flfp','c-pipeline','c-climate','c-le','c-solar','c-urban','c-gdp','c-literacy','c-womenparl'];
  var DETAILS = {
    'c-bump': { tag:'Population', title:'The new giants',
      takeaway:"India passed China to become the world's most populous country in 2023. Look further out and the order keeps shifting. By 2050 the UN projects Pakistan and Nigeria to sit just behind the United States, and by 2100 both pass it.",
      source:"UN World Population Prospects 2024: country population rankings for 1990, 2010, 2023 and the 2050 projection.",
      why:"A bump chart is built for ranks that change over time: each line is one country, and what you read is the crossings (who overtakes whom, and when) not the raw millions.",
      how:"Each country's global population rank is plotted at four dates and joined into a line; rank 1 is at the top. Ranks are from the UN's 2024 revision, with 2050 a projection.",
      look:"The India–China cross around 2023, and the climb of Pakistan and Nigeria toward the United States." },
    'c-gapminder': { tag:'Development', title:'The wealth and health of nations',
      takeaway:"Richer countries tend to live longer, but the link bends and breaks: India and Bangladesh reach lives nearly as long as far richer places, while Nigeria and Ethiopia sit low on both.",
      source:"World Bank Open Data, 2022: GDP per capita (PPP, current international $), life expectancy at birth, and total population, pulled from the World Bank API.",
      why:"A bubble chart carries four variables at once (wealth on a log x-axis, health on the y, population as size, region as colour) so a whole world of countries fits in one frame. It's the shape Hans Rosling made famous.",
      how:"Each bubble is a country in 2022, placed by GDP per person (log scale) and life expectancy, sized by population and coloured by region. Drawn in SVG from World Bank figures.",
      look:"How steeply life expectancy rises with the first few thousand dollars, then flattens, and how India sits well above its income on the health axis." },
    'c-monsoon': { tag:'Climate', title:'The shape of the monsoon',
      takeaway:"India's rain is not spread across the year: it arrives in a burst. About three-quarters of it falls in the four monsoon months, June to September.",
      source:"India Meteorological Department: long-period average (normal) monthly rainfall, all-India (mm). Figures approximate.",
      why:"Wrapping the twelve months around a circle makes the year's rhythm a shape you can see: a lopsided blob straining toward the monsoon months, not the flat line a row of bars would suggest.",
      how:"Each month sits at a clock position; the distance from the centre is that month's normal rainfall. The four monsoon months are marked; rings show 100, 200 and 300 mm.",
      look:"How the whole form bulges toward July and August, and how thin the dry winter months are." },
    'c-migration': { tag:'Migration', title:'Migration is a web',
      takeaway:"People move in every direction between world regions, not just South to North. The biggest single cross-region pull is into Northern America.",
      source:"UN DESA, International Migrant Stock 2020: between-region flows, regional aggregates (approximate, millions). Within-region migration (most of the total) is left out for clarity.",
      why:"A chord diagram is built for flows between a set of places: each region is an arc, each ribbon a flow, sized by how many people moved. It shows the whole web at once, in both directions.",
      how:"Region arcs sized by total cross-region movement, ribbons sized by each pair's flow. Drawn in SVG from the UN DESA regional matrix; figures are rounded aggregates.",
      look:"How thick each ribbon is, and that most regions both send and receive: migration runs both ways." },
    'c-ghg3': { tag:'Climate', title:'India’s emissions, in full',
      takeaway:"Trace each sector to its sub-sectors to the gas: power and industry are the CO₂ engine; livestock and rice make most of the methane; soils make the nitrous oxide.",
      source:"India's Fourth Biennial Update Report to the UNFCCC (BUR4, 2020), excl. land use. Sub-sector and gas split approximate (MtCO₂e).",
      why:"A three-stage Sankey follows emissions across two breakdowns at once (sector, then sub-sector, then gas) so you can see, say, that 'Energy' is really mostly 'Power', and that 'Power' is almost pure CO₂.",
      how:"Three columns of nodes sized by emissions; ribbons keep their thickness end to end, coloured by their origin sector. Built from India's BUR4 totals.",
      look:"Follow the grey Energy band: it fans into Power, Industry, Transport and Buildings, and almost all of it lands in CO₂." },
    'c-ghg': { tag:'Climate', title:'India’s greenhouse gases',
      takeaway:"Energy dominates India's emissions and is almost all CO₂; agriculture is the big source of methane and nitrous oxide.",
      source:"India's Fourth Biennial Update Report to the UNFCCC (BUR4, 2020), excluding land use. Sector-by-gas split approximate.",
      why:"A Sankey is built for tracing where something goes: here, emissions flowing from the sector that produces them to the gas they're made of. You see both breakdowns, and how they connect, in one picture.",
      how:"Left nodes are emitting sectors, right nodes are gases; each ribbon's thickness is that sector's emissions of that gas, in MtCO₂e. Drawn from India's BUR4 totals.",
      look:"How Energy pours almost entirely into CO₂, while Agriculture splits into methane and nitrous oxide." },
    'c-where': { tag:'Population & Income', title:'Where the world lives',
      takeaway:"Most of humanity is in Asia and in the lower- and upper-middle income bands; high income is a small slice, concentrated in a few regions.",
      source:"World Bank: population by region and by income classification, 2023 (cross-tab approximate; marginals from World Bank).",
      why:"A Sankey shows how one split maps onto another (here, region to income band) with band thickness as the number of people. It carries two breakdowns and their overlap in one picture.",
      how:"Left nodes are regions, right nodes income bands; each ribbon's thickness is that region-and-band's population. Region totals and income totals are from the World Bank; the cell split is estimated to fit them.",
      look:"How much of the world flows into 'lower-middle', and how thin the 'high income' band is." },
    'c-rupee': { tag:'Public Finance', title:'Where the rupee comes from, and where it goes',
      takeaway:"Nearly a quarter of every rupee the Union government spends is borrowed, and a fifth of what it spends goes straight back out as interest on past borrowing. Of the rest, the single largest share is not a scheme at all: it is the states' constitutional share of taxes.",
      source:"Union Budget 2025–26, 'Budget at a Glance': the government's own paise-in-the-rupee breakdown of receipts and expenditure. Figures are whole paise and each side sums to 100.",
      why:"A Sankey drawn through a single hub is the clearest way to read a budget: every source narrows into one rupee, then that rupee fans out into what it pays for. Two lists that would otherwise sit in separate tables become one continuous quantity, and the borrowing-to-interest loop is visible in a way a pie chart can never make it.",
      how:"Left nodes are receipts, right nodes are spending heads, each sized to its paise share; the centre bar is the whole rupee. Ribbon thickness is the paise figure, so both sides balance exactly at 100.",
      look:"Compare the red band on the left (borrowings, 24p) with the red band on the right (interest, 20p): most of what the government borrows this year services what it borrowed in years past." },
    'c-poor-dots': { tag:'Poverty', title:'Where India’s poor actually live',
      takeaway:"Bihar has India's highest poverty rate, but Uttar Pradesh has India's largest number of poor people: about 5.4 crore, more than the population of South Korea. Rates and counts point at different states, and they call for different policies.",
      source:"NITI Aayog National Multidimensional Poverty Index (2023 report, based on NFHS-5, 2019–21): state headcount ratios applied to projected 2021 state populations. Numbers are approximate; the dots total about 20.6 crore, close to the national MPI figure.",
      why:"A choropleth colours a whole state by a rate, which hides how many people that rate is about. A dot-density map does the opposite: it draws the count. Each dot is a fixed number of people scattered at random inside the state, so crowding, not colour, carries the quantity, and big numbers look big.",
      how:"One dot per 10 lakh (one million) multidimensionally poor people, placed at random inside each state's tile by a fixed seed so the pattern is the same every time it draws. Tiles are equal-sized, so how dark a tile looks is how many poor people live there.",
      look:"How nearly black Uttar Pradesh and Bihar are, and how empty Kerala, Tamil Nadu and the north-east look, then compare with the rate map, 'The geography of a gap', where the ranking is quite different." },
    'c-seats': { tag:'Democracy & Representation', title:'One person, one vote?',
      takeaway:"Lok Sabha seats were frozen at the 1971 census, so the states that grew fastest are now the least represented. A Rajasthan MP speaks for about 27.4 lakh people; a Kerala MP for 16.7 lakh. On these numbers a vote in Kerala carries roughly 1.6 times the weight of one in Rajasthan, and the gap has widened since 2011.",
      source:"Census of India 2011 (state populations) and the current allocation of Lok Sabha seats, frozen by the 42nd Amendment at the 1971 census and extended to 2026 by the 84th. Population per seat is computed from these two.",
      why:"A Dorling cartogram throws away the map's real shapes and draws each state as a circle sized by its people, nudged apart but kept roughly where it belongs. Land area stops competing with population for your attention, which is the whole point when the subject is how many people sit behind each seat.",
      how:"One circle per state, area proportional to its 2011 population, coloured by population per Lok Sabha seat. Circles start at their approximate geographic position and are pushed apart until none overlap, so the layout is readable without being a real map.",
      look:"That the darkest circles (Rajasthan, Bihar, Haryana, Uttar Pradesh, Madhya Pradesh) are mostly northern, and the palest (Kerala, Tamil Nadu, Andhra Pradesh) are mostly southern. That pattern is what the delimitation debate is about." },
    'c-sir-states': { tag:'Democracy & Representation', title:'Who was left off the draft rolls',
      takeaway:"Across the 31 states and union territories revised so far, 14.1 of every 100 names on the roll were left off the draft. In Delhi it was nearly one in three.",
      source:"Chief Electoral Officers' draft-roll figures for the Special Intensive Revision, 2025-26, compiled by the SIR analyses hub (offtheroll.in), data as of 10 October 2026. Maharashtra's figures are rounded, and the rest are exact. Dark bars are phase 3 states, lighter bars phase 2.",
      why:"A ranked bar chart answers the first question a reader has, which is where the rate was highest, and the dashed line shows how far each state sits from the overall rate.",
      how:"Names left off the draft roll per 100 electors on the roll before the revision, for the ten highest states. Every state is on offtheroll.in.",
      look:"How far the top of the list sits above the 14.1 line, and that the rates come from both phases of the revision." },
    'c-sir-reasons': { tag:'Democracy & Representation', title:'Why names came off',
      takeaway:"Of 13.4 crore names left off the draft rolls, 71.5% were entered as shifted, absent or other, 20.9% as dead and 7.6% as duplicates.",
      source:"Chief Electoral Officers' draft-roll figures, compiled by offtheroll.in, data as of 10 October 2026. A reason is what the booth-level officer wrote down, and nobody checked it. Shifted, absent and other are combined because most states reported them together.",
      why:"A ring shows parts of one whole, and here the parts are the reasons recorded against the same set of removals.",
      how:"Each segment is a reason's share of all names left off where the state reported a split by reason.",
      look:"How much of the ring is 'shifted, absent or other', the reason resting on the least evidence." },
    'c-sir-women': { tag:'Democracy & Representation', title:'More women than men came off the rolls',
      takeaway:"In six of the nine states that publish a split by sex, women were a larger share of the names removed than of the roll itself. In Bihar women were 55.5% of those removed and 47.9% of the roll.",
      source:"Chief Electoral Officers' figures by sex, compiled by offtheroll.in. Uttar Pradesh and Gujarat are rounded figures, and Bihar is counted from the deletion lists. Tamil Nadu (unverified) and Kerala (a proxy) are left out.",
      why:"A dumbbell sets two shares side by side for each state, so the gap between them is the thing you see.",
      how:"For each state, the red dot is women's share of the names removed at the draft and the grey dot is women's share of the roll before the revision.",
      look:"Which way each line points. Where the red dot sits to the right, women were over-represented among those removed." },
    'c-sir-margins': { tag:'Democracy & Representation', title:'Removals against winning margins',
      takeaway:"In 211 of Tamil Nadu's 234 seats and 174 of Bihar's 243, more names came off the roll than the winning margin at the next election. The removals were large enough to decide those seats. The figures cannot show whether they did.",
      source:"offtheroll.in, from the Election Commission's results and the Chief Electoral Officers' figures. Tamil Nadu and Bihar count names removed. West Bengal (139 of 294) and Kerala (38 of 140) count the fall in the roll before the election, a different measure, shown in grey.",
      why:"Four bars are enough for four states, and colour separates the two measures so they are not read as one.",
      how:"Each bar is the share of assembly seats in which the count exceeded the winner's margin.",
      look:"The difference between the dark bars and the grey ones. They measure different things and should not be compared directly." },
    'c-sir-roll': { tag:'Democracy & Representation', title:'Forty years of the electoral roll',
      takeaway:"In 1984-85 the roll held 109.5 electors for every 100 people of voting age. By 2024 it held 96.3. The roll ran ahead of the population until 1999 and has run behind it since 2004.",
      source:"Election Commission of India, Atlas 2024 (electors), and UN World Population Prospects 2024 (population of voting age, 21 and over for 1984-85, 18 and over after the 61st Amendment), compiled by offtheroll.in. The population counts residents who are not citizens, so a figure below 100 cannot be read as a count of missing voters.",
      why:"A line over four decades shows the turn from a roll larger than the adult population to one smaller than it.",
      how:"Electors in each Lok Sabha election per 100 people of voting age on 1 July of that year.",
      look:"Where the line crosses 100, between 1999 and 2004." },
    'c-tilegram': { tag:'Population', title:'India, one hexagon at a time',
      takeaway:"Give every crore of Indians one hexagon and the country's real weight appears: 121 hexagons, of which Uttar Pradesh alone claims 20, close to the 25 held by the five southern states together. The North, Central and East zones hold 74 of them, about three in every five.",
      source:"Census of India 2011: population by state, one hexagon per crore (10 million), rounded to the nearest crore. The rounding is why the grid comes to 121, India's 2011 population in crore.",
      why:"A hex cartogram gives every state one tile regardless of size; a tilegram gives each state as many tiles as it has people. So the map itself becomes the bar chart: you can count the population of a region by eye, in units, without reading a single axis. It is the form the NPR and FiveThirtyEight election maps made familiar.",
      how:"Each state is a block of hexagons, one per crore of population, laid out on a grid that keeps states roughly in their real positions and next to their real neighbours. Blocks are coloured by zone and the legend counts the hexes in each.",
      look:"The size of the Uttar Pradesh block against everything around it, and how much of the grid the North and East together take up." },
    'c-waffle': { tag:'Access', title:'If India were 100 people',
      takeaway:"Almost everyone has electricity, but far fewer have clean cooking fuel, the internet, or health cover.",
      source:"NFHS-6 (2023–24, provisional) for electricity and health cover; NFHS-5 (2019–21) for toilets and clean fuel, which NFHS-6 did not report; Global Findex 2025 (2024 data) for bank accounts; ITU via World Bank (IT.NET.USER.ZS, 2024) for internet use.",
      why:"A waffle turns a percentage into a hundred squares, so 'X in 100' is something you can count, not just read. A grid of them compares several access gaps at once.",
      how:"Each block is a 10×10 grid; coloured squares fill from the bottom up to the share who have that thing.",
      look:"How full each grid is: electricity nearly complete, health cover at three in five." },
    'c-stream': { tag:'Population', title:'The world’s shifting weight',
      takeaway:"Asia is still most populous, but Africa is the fastest-growing band: the world's centre of gravity is moving.",
      source:"World Bank: population by region (SP.POP.TOTL), 1960–2023, via the World Bank API.",
      why:"A stream graph stacks each region's population into a flowing band, so you see the total swelling and each region's changing share at once.",
      how:"Bands stacked around a centred baseline, sized by population each year, from the World Bank regional series.",
      look:"How the Africa band widens fastest while Europe and North America stay nearly flat." },
    'c-decline': { tag:'Child Survival', title:'The great decline',
      takeaway:"Across very different countries, under-five deaths fell sharply over thirty years: even Rwanda, after its 1994 spike.",
      source:"UN Inter-agency Group for Child Mortality Estimation / World Bank (SH.DYN.MORT), 1990–2022.",
      why:"Small multiples (the same little chart repeated for each country, on a shared scale) let you compare many trajectories at once without one busy, tangled chart. Tufte's preferred way to show 'the same thing, everywhere'.",
      how:"One mini line per country, all on the same 0–215 axis, pulled directly from the World Bank API. The 1990 and 2022 values are printed on each.",
      look:"Almost every line falls. Rwanda's rises first (the genocide) then drops fastest; Nigeria starts highest and falls least." },
    'c-states': { tag:'Caste & Equity', title:'The geography of a gap',
      takeaway:"Female literacy is highest in the south and the north-east, lowest across the northern 'BIMARU' belt: Kerala 92%, Rajasthan and Bihar barely half.",
      source:"Census of India 2011: female literacy rate by state.",
      why:"A hex cartogram gives every state the same-sized tile, so big-but-empty states don't shout and small states aren't lost: you read the pattern, not the area. It keeps rough geography without the distortion of a real map.",
      how:"One hexagon per state, placed on a grid that approximates India's layout, shaded by female literacy on a single green scale.",
      look:"The green south and north-east against the paler northern belt." },
    'c-pyramid': { tag:'Population', title:'From pyramid to barrel',
      takeaway:"In 1990 India was a young country with a wide base of children. By 2050 the bulge moves up: far fewer kids, many more older adults.",
      source:"UN World Population Prospects 2024, via PopulationPyramid.net: India by 5-year age band and sex, 1990 and 2050.",
      why:"A population pyramid shows age and sex at once. Overlaying two years (2050 filled, 1990 as a dashed outline) makes the shift in shape the story, not two charts you have to compare.",
      how:"Bars are each band's share of that year's population (so the two years are comparable despite different totals); men left, women right; the 1990 outline sits over the 2050 bars.",
      look:"The base narrows and the middle and top swell: a society growing older." },
    'c-transition': { tag:'Population', title:'Everyone walks the same road',
      takeaway:"Countries move from many children and short lives toward few children and long lives, the demographic transition, just at different times.",
      source:"World Bank: total fertility rate (SP.DYN.TFRT.IN) and life expectancy (SP.DYN.LE00.IN), 1960–2022.",
      why:"A connected scatterplot traces each country's path through two variables over time, so you see the shape of change, not just two separate trends. The convergence toward the top-left is the story.",
      how:"Each country is a line through its (fertility, life expectancy) points for 1960, 1980, 2000 and 2022, with the latest year marked.",
      look:"Every path heads up and to the left. Korea and China raced; Nigeria is still early on the same road." },
    'c-gender': { tag:'Gender', title:'The same gap, four ways',
      takeaway:"Women have caught up with men in college enrolment, and slightly passed them. In paid work and Parliament, they're still far behind.",
      source:"NSS 75th round, 2017–18 (literacy, age 7+), AISHE 2021–22 (college GER), PLFS 2023–24 (labour force), Lok Sabha 2024 (seats: 74 of 543).",
      why:"A dumbbell chart puts two values on one line so the gap between them is the first thing you read. Stacking four indicators lets you compare gaps at a glance, and spot the one place the gap reverses.",
      how:"Drawn in plain SVG: a faint connecting line per row, a dot for each sex, values at the ends. No charting library: just the figures and a little geometry.",
      look:"The length of each grey line is the gap. Look at college, where the women's dot sits to the right of the men's." },
    'c-wealth': { tag:'Wealth & Inequality', title:'Who owns India',
      takeaway:"The richest 1% of Indians own about 40% of the country's wealth: the most concentrated on record. The bottom half own roughly 6%. That same 1% also take 22.6% of all income.",
      source:"World Inequality Lab: Bharti, Chancel, Piketty & Somanchi, 'Income and Wealth Inequality in India, 1922–2023' (2024). Personal wealth shares, 2022–23.",
      why:"Two bars on one scale (the population split by size, total wealth split among the same groups) turn a statistic into a shape. Ribbons link each group across the two, so you watch the bottom half's wide band of people pinch to a sliver of wealth, and the top 1% do the opposite.",
      how:"The top bar divides the population into four groups; the bottom bar divides total personal wealth among the same four. Segment widths are the exact shares, and each ribbon connects one group across the two bars.",
      look:"How the Top 1% block barely registers in 'People' yet dominates 'Wealth', and how thin the bottom half's wealth band is." },
    'c-caste': { tag:'Caste & Equity', title:'Poverty is not caste-blind',
      takeaway:"A Scheduled Tribe household is about three times as likely to be poor as an 'Other' household.",
      source:"Pradhan, Kandapan & Pradhan (2022), PLOS ONE 17(7): e0271806, multidimensional poverty headcount by social group from NFHS-4 (2015–16). National line: NITI Aayog National MPI (24.85% in NFHS-4), which has since fallen to about 15% (NFHS-5).",
      why:"A bar chart is the honest choice for comparing a few categories: length is easy to judge. A single dark-to-light red scale reinforces the ranking without adding a second variable.",
      how:"Horizontal bars from zero, with a dashed line at the national average so each group reads as above or below it.",
      look:"How far each bar sits past the dashed national line. The drop from Scheduled Tribes to 'Others' is the point." },
    'c-co2': { tag:'Climate', title:'Whose carbon?',
      takeaway:"Most countries emit little, and India sits near the bottom. The average person in Qatar emits more than 20 times an Indian.",
      source:"EDGAR (European Commission / JRC), per-capita CO₂ emissions, 2023.",
      why:"A beeswarm shows every country as a dot on one axis, so you see the whole spread, the dense low-emitting cluster and the lonely outliers, instead of a single average.",
      how:"Each country is placed at its value, then nudged up just enough to avoid overlapping its neighbours. India is highlighted; a dashed line marks the world average.",
      look:"How crowded the left side is, and how far Qatar sits alone on the right." },
    'c-energy': { tag:'Energy', title:'How India keeps the lights on',
      takeaway:"About three-quarters of India's electricity still comes from coal; solar and wind together are about 10%.",
      source:"Ember / Central Electricity Authority: share of electricity generation, 2024 (Ember, Global Electricity Review 2025: clean sources 22%, wind and solar 10%). Split by source approximate.",
      why:"For a part-to-whole split, a ring works when one slice dominates and you mainly want the headline share: here, how much is still fossil. The centre carries that number.",
      how:"Each source is an arc sized to its share, with a legend listing the exact percentages.",
      look:"The size of the coal slice against everything else." },
    'c-nfhs': { tag:'Health & Nutrition', title:"Two decades of progress, and one row that won't move",
      takeaway:"Services improved a lot across four surveys. Women's anaemia did not: by NFHS-5 it was slightly worse, and NFHS-6 did not report it.",
      source:"National Family Health Survey rounds 3 (2005–06), 4 (2015–16), 5 (2019–21) and 6 (2023–24, provisional; IIPS, NFHS-6 India Fact Sheet, May 2026). NFHS-6 did not report anaemia.",
      why:"A heatmap is good for a small grid you want to scan in both directions. Every indicator is framed in the positive direction, so one green scale reads accurately: greener is always better.",
      how:"Each cell is coloured by its value on a single green scale, with the number printed in the cell so colour and figure agree.",
      look:"Most rows turn greener from left to right. The bottom row doesn't." },
    'c-upset-deprivation': { tag:'Poverty · Method', title:'Deprivation travels in packs',
      takeaway:"Only 21 of 707 districts clear all six thresholds. The single biggest group \u2014 129 districts \u2014 carries five at once: stunting, anaemia, child marriage, no clean cooking fuel and women under-schooled. The one it does not include is sanitation.",
      source:"NFHS-5 (2019-21) district fact sheets, IIPS/MoHFW. Thresholds: stunting \u226530% and women's anaemia \u226540% are the WHO 'very high' and 'severe public health problem' marks; the other three are stated on the chart.",
      why:"A Venn diagram cannot be drawn accurately for six sets, and six separate bars actively mislead: reading 63%, 90%, 50%, 8%, 75% and 46% invites you to picture six different sets of places. An UpSet plot answers the question those bars cannot \u2014 whether the same district carries several at once. That is what 'multidimensional' poverty means, and it is the only chart form that shows it directly.",
      how:"Every column is one exact combination. The dots below say which deprivations are in it, joined by a line; the bar above says how many districts have that combination and nothing else. The small bars on the left are how common each deprivation is on its own.",
      look:"The tall column five dots deep, and which row its line skips. Sanitation is the one dimension that broke away from the pack." },
    'c-upset-backwards': { tag:'Health & Nutrition', title:'What went backwards',
      takeaway:"Between the two rounds, sanitation went backwards in 20 districts and clean cooking fuel in 13. Women's anaemia went backwards in 354, and children's in 402 \u2014 and in 128 districts the two worsened together, the largest single pattern of reversal.",
      source:"NFHS-4 (2015-16) and NFHS-5 (2019-21) district fact sheets, IIPS/MoHFW. 575 districts have comparable values on all eight indicators.",
      why:"National averages can hide who moved and who did not. Counting the districts that went the wrong way, and then asking which reversals travelled together, separates a broad retreat from a handful of unlucky places \u2014 something a line of national averages cannot do.",
      how:"Same reading as the chart above: a column is one exact combination of indicators that worsened, the dots say which, and the bar says how many districts.",
      look:"How short the infrastructure rows are against the two anaemia rows. Things the state builds improved almost everywhere; things measured in people's blood did not." },
    'c-forest': { tag:'Climate · Evidence', title:'How hot, by 2100?',
      takeaway:"Only the lowest-emission paths stay near the 1.5°C and 2°C limits; the higher ones pass them comfortably.",
      source:"IPCC Sixth Assessment Report (AR6, WG1, 2021): best estimate and 'very likely' range by scenario.",
      why:"A forest plot shows a point estimate and its uncertainty range on the same row, so you compare both the central number and how sure we are. It's the standard way to show estimates with intervals.",
      how:"Each scenario is a row: a dot for the best estimate, a whisker for the very likely range, with the Paris 1.5°C and 2°C lines marked.",
      look:"Where each whisker sits relative to the two dashed Paris lines." },
    'c-poverty': { tag:'Poverty', title:'The great escape',
      takeaway:"The share of people in extreme poverty fell from about 38% to under 9% in one generation.",
      source:"World Bank Poverty & Inequality Platform, via Our World in Data ($2.15/day, 2017 PPP). Since June 2025 the World Bank's headline line is $3.00/day at 2021 PPP, which puts more people below it.",
      why:"A line over time is the clearest way to show a trend. The filled area under it gives the fall some weight without adding any new information.",
      how:"A smooth line through the data points, endpoints labelled, axis starting at zero so the drop isn't exaggerated.",
      look:"The steady fall, and the two endpoint numbers." },
    'c-u5mr': { tag:'Child Survival', title:'India’s children, 1990–2022',
      takeaway:"Under-five deaths fell from 127 to about 30 per 1,000. A child born today is about a quarter as likely to die before age five as one born in 1990.",
      source:"UN Inter-agency Group for Child Mortality Estimation / World Bank (SH.DYN.MORT).",
      why:"A line over time, the right tool for one number falling across decades. Eight survey years keep the real shape rather than just joining two ends.",
      how:"A smooth line with a marker at each survey year and the first and last values labelled.",
      look:"How steep the early-2000s fall is, and where it flattens." },
    'c-flfp': { tag:'Gender & Work', title:'Women re-enter the workforce',
      takeaway:"After years of decline, women's recorded participation has risen sharply: though much of it is unpaid family work.",
      source:"Periodic Labour Force Survey (PLFS), MoSPI; usual status, women aged 15+.",
      why:"A short line shows the recent turn upward clearly. We plot the official survey rounds rather than smoothing over the gaps between them.",
      how:"A line through four PLFS rounds, area filled, endpoints labelled.",
      look:"The direction, up, and the caveat in the caption about what kind of work it is." },
    'c-pipeline': { tag:'Education', title:'The leaky pipeline',
      takeaway:"The gender gap in enrolment is mostly closed, but only about 1 in 4 young women reaches higher education.",
      source:"UDISE+ 2021–22 (school) and AISHE 2021–22 (higher education); female gross enrolment ratio by level.",
      why:"A funnel shows a quantity shrinking through stages, enrolment falling from primary to higher education, so the drop-off itself is the picture.",
      how:"Centred bars, each narrower than the last, sized to the enrolment ratio at that level.",
      look:"How much narrower each band gets, especially after secondary." },
    'c-climate': { tag:'Climate', title:'India is heating up',
      takeaway:"2024 was India's warmest year since 1901. How big the number looks depends on the baseline you pick.",
      source:"India Meteorological Department gridded data (1901–2024), via Data for India.",
      why:"This one is closer to a single-number readout than a chart: the point is one figure and how the choice of baseline changes it. The colour band is a schematic of the trend, not per-year data.",
      how:"A coloured gradient with the headline anomaly, and the same year shown against three different baselines.",
      look:"How the same warming reads as +0.65, +0.78 or +0.98 depending on the comparison period." },
    'c-le': { tag:'Health', title:'Living longer',
      takeaway:"A child born in India in 1960 could expect to live to about 46. By 2019 that had reached nearly 71: a full human generation added in six decades.",
      source:"World Bank Open Data: life expectancy at birth, India (SP.DYN.LE00.IN), 1960–2019. The series stops at 2019 to keep the pandemic dip from distorting the trend.",
      why:"A line over time is the clearest way to read a long, steady climb. The filled area gives the gain some weight without adding any new information; the axis starts near the earliest value so the rise is neither exaggerated nor hidden.",
      how:"A smooth line through decadal values, ending in 2019, with each point plotted on a shared vertical scale.",
      look:"The steady, almost straight climb, and how much of it came before 2000." },
    'c-solar': { tag:'Energy', title:'The solar surge',
      takeaway:"India's installed solar capacity has grown more than thirty-fold in a decade: from under 3 GW in March 2014 to about 82 GW in March 2024.",
      source:"Ministry of New & Renewable Energy (MNRE): installed grid-connected solar capacity at the end of March, 2014–2024.",
      why:"A line makes an exponential-looking climb legible, and the area beneath it conveys the sheer scale of build-out. Gigawatts on a zero-based axis keep the steepness honest.",
      how:"Installed capacity in gigawatts plotted every two years and joined into a line, area filled beneath.",
      look:"How the curve steepens after 2018: the build-out is accelerating, not just continuing." },
    'c-urban': { tag:'Population', title:'India goes urban',
      takeaway:"In 1960 fewer than one in five Indians lived in a town or city. By 2023 it was more than one in three, and a majority-urban India is now in sight.",
      source:"World Bank: urban population as a share of total, India (SP.URB.TOTL.IN.ZS), 1960–2023.",
      why:"A share over time is best read as a line: the slope is the pace of urbanisation. A zero-based percentage axis keeps a slow-but-relentless shift from looking either flat or dramatic.",
      how:"Urban share of population plotted at intervals from 1960 to 2023 and joined into a filled line.",
      look:"The unbroken upward slope: India has never de-urbanised, only slowed or sped up." },
    'c-gdp': { tag:'Economy', title:'What India produces',
      takeaway:"Services make up over half of everything India produces, yet agriculture, under a fifth of output, still employs the largest share of workers. That gap is the heart of the jobs debate.",
      source:"MoSPI / National Accounts Statistics: gross value added by broad sector, 2023–24 (approximate shares).",
      why:"For a part-to-whole split with three pieces, a ring reads cleanly and the centre can carry the headline share. It answers one question, how the economy divides, without pretending to more precision than three round numbers.",
      how:"Each sector is an arc sized to its share of gross value added, with the services share called out in the centre.",
      look:"How large the services arc is next to agriculture, and remember that employment splits almost the opposite way." },
    'c-literacy': { tag:'Education', title:'Literacy, state by state',
      takeaway:"The national average hides a wide spread: Kerala is near-universal at 96%, while Bihar and Rajasthan sit around 70%, the same country, a generation apart in schooling.",
      source:"NSO, Household Social Consumption: Education in India, NSS 75th round (2017–18): literacy rate, persons aged 7 and above.",
      why:"A bar chart is the honest choice for comparing a handful of places, length is easy to judge, and a dashed line at the national average lets each state read as above or below it at a glance.",
      how:"Horizontal bars from zero, ordered high to low, with a dashed line marking the national average.",
      look:"The distance between the top and bottom bars, and which side of the national line each state falls on." },
    'c-womenparl': { tag:'Gender & Power', title:'Women in parliament',
      takeaway:"Women hold about 14% of seats in India's Lok Sabha: below the world average of 27%, and a fraction of Rwanda's 61%. The Women's Reservation Act, once in force, would lift it toward a third.",
      source:"Inter-Parliamentary Union (IPU): women in the lower or single house of parliament, 2024 (%).",
      why:"A beeswarm shows every country as a dot on one axis, so the whole spread is visible, the cluster of low shares and the lonely leaders, rather than a single average. India is highlighted against the pack.",
      how:"Each country is placed at its value and nudged to avoid overlap; India is coloured, with a dashed line at the world average.",
      look:"How far below the world-average line India sits, and how alone Rwanda is on the right." }
  };

  /* LV-TEXT:start written by scripts/build-longview.py */
  var TEXT = {"c-sir-states":{"title":"How far apart the drafts were","takeaway":"For every 100 names on the old roll, 14.1 were left off the drafts across 31 states and Union Territories. In Delhi it was 32.8.","source":"Off the Roll, ImpactMojo (offtheroll.in), CC BY 4.0, figures as of 22 December 2026, from Chief Electoral Officers’ draft and final roll figures.","how":"Each dot is one state or Union Territory, placed by how many of every 100 names on its old roll were left off its draft.","look":"Most dots sit between 6 and 18. Look for the one far to the right, and at the line that marks the figure for all 31 places together. The dots are places of very different sizes, so the average of the dots is not the figure for the country. A name left off was not always a mistake."},"c-sir-reasons":{"title":"Why names came off","takeaway":"Of 13.4 crore names left off the draft rolls, 71.5 per cent were entered as shifted, absent or other, 20.9 per cent as dead and 7.6 per cent as duplicates.","source":"Off the Roll, ImpactMojo (offtheroll.in), CC BY 4.0, figures as of 22 December 2026, from Chief Electoral Officers’ draft and final roll figures.","how":"The whole shape is the 13.4 crore names, divided by the reason written beside each.","look":"Look at how large the first part is: these are people recorded as having moved, being away or having another reason. A reason is what the booth-level officer wrote down, and nobody checked it. Shifted, absent and other are combined because most states reported them together."},"c-sir-women":{"title":"Women among the names left off","takeaway":"In eight of the 13 places with firm figures, women were a larger share of the names left off than of the roll. In Bihar they were 55.5 per cent of the names left off and 47.9 per cent of the roll.","source":"Off the Roll, ImpactMojo (offtheroll.in), CC BY 4.0, figures as of 22 December 2026, from Chief Electoral Officers’ draft and final roll figures.","how":"For each place two marks show women’s share of the roll and women’s share of the names left off it.","look":"Where the second mark is to the right of the first, women lost more names than their share. The places are in alphabetical order. Only 13 places have firm figures by sex. Tamil Nadu’s are unverified and Kerala’s are a stand-in, so both are left out. Uttar Pradesh and Gujarat are rounded."},"c-sir-margins":{"title":"Removals and winning margins","takeaway":"In 211 of Tamil Nadu’s 234 seats and 174 of Bihar’s 243, more names came off the roll than the winning margin at the next election.","source":"Off the Roll (offtheroll.in), from the Election Commission's results for the elections of 2025 (Bihar) and 2026 (the other three) and the Chief Electoral Officers' figures. Tamil Nadu and Bihar count names removed. West Bengal (139 of 294) and Kerala (38 of 140) count the fall in the roll before the election, a different measure, shown in grey.","how":"Each bar is a state’s Assembly seats, and the coloured part is the seats where more names came off than the winning margin.","look":"The grey bars use a different measure, the fall in the roll before the election, so read them apart from the coloured ones. The removals were large enough to decide those seats. The figures cannot show whether they did, because nobody knows how the people removed would have voted."},"c-seats":{"title":"The people behind one MP","takeaway":"The states’ shares of the Lok Sabha were fixed on the census of 1971, so the states that grew fastest have the most people behind each seat. By the census of 2011 a Rajasthan MP stood for 27.4 lakh people and a Kerala MP for 16.7 lakh.","source":"Census of India 2011 (state populations) and the current allocation of Lok Sabha seats, frozen by the 42nd Amendment at the 1971 census and extended to 2026 by the 84th. Population per seat is computed from these two.","how":"Each circle is a state, sized by the number of people behind one of its Lok Sabha seats.","look":"Compare Rajasthan with Kerala. The populations are from the census of 2011. Growth since then has been uneven, so today’s gaps are wider than these circles show."},"c-sir-roll":{"title":"Forty years of the electoral roll","takeaway":"In 1984-85 the roll held 109.5 electors for every 100 people of voting age. By 2024 it held 96.3.","source":"Election Commission of India, Atlas 2024 (electors), and UN World Population Prospects 2024 (population of voting age, 21 and over for 1984-85, 18 and over after the 61st Amendment), compiled by Off the Roll (offtheroll.in). The population counts residents who are not citizens, so a figure below 100 cannot be read as a count of missing voters.","how":"The line is the number of electors for every 100 people old enough to vote, from one general election to the next.","look":"Find the point where the line crosses 100, between the elections of 1999 and 2004. The population counts residents who are not citizens, so a figure below 100 cannot be read as a count of missing voters."},"c-bump":{"title":"The new giants","takeaway":"India passed China as the world’s most populous country in 2023. By 2050 the United Nations projects Pakistan and Nigeria just behind the United States.","source":"UN World Population Prospects 2024: country population rankings for 1990, 2010, 2023 and the 2050 projection.","how":"Rank 1 is at the top, and each line is a country from 1990 to the projection for 2050.","look":"Look for the crossing of India and China in 2023, and for Pakistan and Nigeria climbing toward the United States. A rank hides the distance between countries. The ranks for 2050 are projections, and small changes in birth rates would alter them."},"c-transition":{"title":"The same road at different times","takeaway":"Countries move from many children and short lives toward few children and long lives, at different times. India went from 5.9 births for each woman in 1960 to 2.0 in 2024, and life expectancy from 46 to 72.","source":"World Bank, World Development Indicators: fertility rate and life expectancy at birth, 1960, 1980, 2000 and 2024, updated 16 December 2026.","how":"Each line is a country, from 1960 on the right to 2024 on the left. It moves up as lives lengthen and left as families become smaller.","look":"Compare how far each country had moved by 1980. Five countries were chosen to show different speeds. The path describes what happened and does not say what caused it."},"c-stream":{"title":"The world’s shifting weight","takeaway":"South Asia, by the World Bank’s grouping, grew from 51 crore people in 1960 to 169 crore in 2025. Sub-Saharan Africa grew from 23 crore to 132 crore and is the fastest-growing band.","source":"World Bank, World Development Indicators: population by region, 1960 to 2025, updated 16 December 2026.","how":"The height of the whole stream is the world’s population, and each band is a region.","look":"Follow the bands of South Asia and Sub-Saharan Africa from left to right as they widen. Regions are the World Bank’s, which place Afghanistan and Pakistan with the Middle East and North Africa. A stream shows rises and falls well and exact sizes poorly."},"c-pyramid":{"title":"From pyramid to barrel","takeaway":"In 1990 the widest part of India’s population was its youngest children. By 2050 the widest part is projected to be people in middle age.","source":"UN World Population Prospects 2024, via PopulationPyramid.net: India by 5-year age band and sex, 1990 and 2050.","how":"Men are on the left and women on the right, with the youngest at the bottom. The outline is 1990 and the filled shape is the projection for 2050.","look":"Look at the base, and then at the ages above 60. The shape for 2050 is a projection that assumes a particular path for births and deaths."},"c-tilegram":{"title":"India, one hexagon at a time","takeaway":"If every crore of Indians in 2011 had one hexagon there would be 121 of them. Uttar Pradesh has 20, and the five southern states together have 25.","source":"Census of India 2011: population by state, one hexagon per crore (10 million), rounded to the nearest crore. The rounding is why the grid comes to 121, India's 2011 population in crore.","how":"One hexagon is one crore people, placed near the state it belongs to.","look":"Count the hexagons of Uttar Pradesh and set them beside the southern states. Each hexagon is rounded to a crore, so small states share one or vanish. The count is from the census of 2011."},"c-where":{"title":"Where the world lives","takeaway":"In 2025 most South Asians, 167 crore of them, lived in lower middle income countries. High income countries held 1.4 billion people, about one in six.","source":"World Bank, World Development Indicators: population by country, 2025, grouped by the Bank’s current regions and income levels, updated 16 December 2026.","how":"The left side divides the world’s people by region and the right side by the income of their country.","look":"Follow the band from South Asia across to the right. A country is placed by its average income, so a poor person in a richer country is counted in the richer band."},"c-migration":{"title":"Moving between regions","takeaway":"People move in every direction between world regions. The largest flow is from Latin America to Northern America, 2.7 crore people, followed by Asia to Europe and Asia to Northern America, about 2 crore each.","source":"United Nations Department of Economic and Social Affairs, International Migrant Stock 2024, Table 1 (CC BY 3.0 IGO).","how":"Each arc is a region, and each ribbon joins two regions. The width is the number of people living in one who came from the other.","look":"Compare the ribbons that reach Northern America with those that reach Europe. Only people living outside their own region are drawn. Within Asia alone another 7.4 crore people live in a country other than their own."},"c-urban":{"title":"India goes urban","takeaway":"In 1960 fewer than one in five Indians lived in a town or city. By 2025 it was 35.7 per cent, more than one in three.","source":"World Bank, World Development Indicators: urban population as a share of the total, India, updated 16 December 2026.","how":"The line is the share of India’s people who live in towns and cities.","look":"The line rises slowly and steadily, by about three percentage points in a decade. India counts a place as urban by its own rule, and many large villages with town-like work stay outside it. Figures after the census of 2011 are estimates."},"c-rupee":{"title":"Where the rupee comes from, and where it goes","takeaway":"In the Union Budget for 2026-27, 24 paise of every rupee is borrowed and 20 paise goes out as interest on past borrowing. The largest single share, 22 paise, is the states’ part of taxes.","source":"Ministry of Finance, Budget at a Glance 2026-27, February 2026, pages 2 and 3.","how":"The left side is where the government’s rupee comes from and the right side is where it goes. The width of each band is in paise.","look":"Compare the band for borrowing on the left with the band for interest on the right. The shares are the government’s own, rounded to whole paise. They are budget estimates, and actual spending can differ."},"c-gdp":{"title":"What India produces","takeaway":"Services were 49 per cent of India’s output in 2025, industry 25 per cent and farming 16.5 per cent. The rest is taxes on products less subsidies.","source":"World Bank, World Development Indicators: value added by agriculture, industry and services as a share of GDP, and employment in agriculture by sex (modelled ILO estimates), 2025, updated 16 December 2026.","how":"The whole ring is India’s output in 2025, divided by sector.","look":"Compare the part for farming with the share of people who work in it. Output does not show where people work. Farming is the main work of 60 per cent of employed women and 34 per cent of employed men, by the ILO’s modelled estimates."},"c-poverty":{"title":"Extreme poverty since 1981","takeaway":"The World Bank raised its line for extreme poverty from $2.15 to $3 a day in June 2025, using 2021 prices. By the new line 47 per cent of the world was in extreme poverty in 1981 and 10.5 per cent in 2023.","source":"World Bank, Poverty and Inequality Platform, world aggregate at $3.00 a day, 2021 PPP, read on 25 December 2026.","how":"The line is the share of the world’s people living on less than $3 a day, at 2021 prices.","look":"The line falls fastest between 1996 and 2013 and flattens after that. The line is one threshold for the whole world. Figures for early years rest on few surveys, and recent years include projections where no survey exists."},"c-gapminder":{"title":"The wealth and health of nations","takeaway":"Longer lives go with higher incomes, and the link is loose. In 2024 people in Bangladesh lived to 75 on average and people in South Africa, with a higher income, to 66.","source":"World Bank, World Development Indicators: GDP per person at purchasing power parity, life expectancy and population, 2024, updated 16 December 2026.","how":"Each bubble is a country in 2024, placed by income from left to right and by length of life from bottom to top. Its area is its population.","look":"Find the eight South Asian countries, which are named, and compare Bangladesh with Pakistan. Averages hide the distance between rich and poor inside each country. A country’s place on the chart does not show what caused it."},"c-wealth":{"title":"Who owns India","takeaway":"The richest 1 per cent of Indians own about 40 per cent of the country’s wealth, and the poorest half own about 6 per cent.","source":"World Inequality Lab: Bharti, Chancel, Piketty & Somanchi, 'Income and Wealth Inequality in India, 1922–2023' (2024). Personal wealth shares, 2022–23.","how":"The upper bar divides India’s people and the lower one divides what they own, on the same scale.","look":"Find the thin strip of people on the first bar and follow it to its share on the second. Wealth at the top is hard to measure and these shares combine surveys, tax records and lists of the very rich, so they are estimates."},"c-poor-dots":{"title":"Where India’s poor live","takeaway":"Bihar has India’s highest poverty rate, and Uttar Pradesh has the largest number of poor people, about 5.4 crore by the national multidimensional measure.","source":"NITI Aayog, National Multidimensional Poverty Index 2023 (state headcount ratios, 2019-21), multiplied by the National Commission on Population’s projected population for 1 October 2022.","how":"One dot stands for the same number of poor people in every state.","look":"Compare the crowd of dots in Uttar Pradesh with the one in Bihar. The dots are computed from a rate for 2019-21 and a population projected for October 2022, so they are close and not exact. A dot is placed in its state and says nothing about where inside the state people live."},"c-upset-deprivation":{"title":"Deprivations that come together","takeaway":"Only 21 of 707 districts clear all six thresholds. The largest group, 129 districts, carries five at once: stunting, anaemia, child marriage, no clean cooking fuel and few years of school for women.","source":"NFHS-5 (2019-21) district fact sheets, IIPS/MoHFW. Thresholds: stunting ≥30% and women's anaemia ≥40% are the WHO 'very high' and 'severe public health problem' marks; the other three are stated on the chart.","how":"Each column is one combination of deprivations, and the filled dots below it say which ones are in it. The bar is the number of districts.","look":"Start with the tallest bar and read down to its dots. A district average cannot show whether the same family carries all of these at once."},"c-nfhs":{"title":"Two decades of the family health survey","takeaway":"Between 2005 and 2024 most services in India improved a great deal. Women’s anaemia rose slightly by the round of 2019 to 2021.","source":"National Family Health Survey rounds 3 (2005–06), 4 (2015–16), 5 (2019–21) and 6 (2023–24, provisional; IIPS, NFHS-6 India Fact Sheet, May 2026). NFHS-6 did not report anaemia.","how":"Each row is one measure and each column is a round of the family health survey. A darker cell is a higher share.","look":"Most rows darken to the right. Find the one for women’s anaemia. The rounds ask some questions in different ways, and NFHS-6 did not report anaemia. A national share hides differences between states."},"c-u5mr":{"title":"India’s children, 1990 to 2024","takeaway":"Under-five deaths in India fell from 127 for every 1,000 births in 1990 to 26.6 in 2024.","source":"World Bank, World Development Indicators: under-five mortality rate, from the UN Inter-agency Group for Child Mortality Estimation, updated 16 December 2026.","how":"The line is the number of children, of every 1,000 born, who die before their fifth birthday.","look":"The line falls every year, and most of the fall came after 2000. These are modelled estimates that combine surveys and registration. A national average hides the gap between states and between rich and poor families."},"c-decline":{"title":"Eight countries, one direction","takeaway":"In all eight countries of South Asia under-five deaths have fallen by more than half since 1990. In Maldives they fell from 87 to 5 for every 1,000 births, and in Pakistan from 140 to 56.","source":"World Bank, World Development Indicators: under-five mortality rate, 1990, 2000, 2010 and 2024, updated 16 December 2026.","how":"Each line runs from 1990 to 2024 for one country.","look":"Look at where the lines for Pakistan and Maldives begin and where they end. The figures are estimates with margins that widen where few births are registered, as in Afghanistan and Pakistan."},"c-le":{"title":"Living longer","takeaway":"A child born in India in 1960 could expect to live to 46. By 2019 it was nearly 71. It fell to 67 in 2021, in the pandemic, and was 72 in 2024.","source":"World Bank, World Development Indicators: life expectancy at birth, India, updated 16 December 2026.","how":"The line is how long a child born that year would live if the death rates of that year lasted.","look":"Look for the drop of 2021 near the end of the line. Life expectancy is a summary of one year’s death rates and predicts nobody’s life. The fall in 2021 is the pandemic."},"c-upset-backwards":{"title":"What went backwards","takeaway":"Between the surveys of 2015-16 and 2019-21 women’s anaemia rose in 354 districts and children’s in 402. In 128 districts those two rose and nothing else worsened.","source":"NFHS-4 (2015-16) and NFHS-5 (2019-21) district fact sheets, IIPS/MoHFW. 575 districts have comparable values on all eight indicators.","how":"Each column is one combination of measures that worsened between two surveys, and the bar is the number of districts.","look":"Look for the column where women’s and children’s anaemia worsen together. Two survey rounds can differ by chance as well as by real change, and the chart counts any worsening however small."},"c-waffle":{"title":"If India were 100 people","takeaway":"Almost everyone in India has electricity. Far fewer have clean cooking fuel, the internet or health insurance.","source":"NFHS-6 (2023–24, provisional) for electricity and health cover; NFHS-5 (2019–21) for toilets and clean fuel, which NFHS-6 did not report; Global Findex 2025 (2024 data) for bank accounts; ITU via World Bank (IT.NET.USER.ZS, 2024) for internet use.","how":"Each grid is 100 people, and the filled squares are those who have the thing named.","look":"Compare the grid for electricity with the one for the internet. The six shares come from different surveys and years, so they cannot be combined into one person’s life."},"c-monsoon":{"title":"The shape of the monsoon","takeaway":"India’s rain arrives in a burst. By the average of 1991 to 2020, 78 per cent of it falls in the four months from June to September.","source":"Climatic Research Unit, CRU TS 4.09, through the World Bank Climate Change Knowledge Portal: average monthly rainfall, 1991 to 2020.","how":"The twelve months run around a clock, and the distance from the centre is the rain in that month.","look":"Look at how the shape bulges in July and August. A national average hides the difference between Meghalaya and western Rajasthan. The average of thirty years hides how much single years vary."},"c-climate":{"title":"India’s temperature, year by year","takeaway":"2024 was 0.97 degrees warmer in India than the average for 1961 to 1990. Eight of the ten warmest years in this record have come since 2006.","source":"Climatic Research Unit, CRU TS 4.09, through the World Bank Climate Change Knowledge Portal: annual mean temperature, 1901 to 2024.","how":"Each bar is a year, above or below the average for 1961 to 1990.","look":"After 1997 almost every bar is above the line. Stations were few before 1950. The warmest year depends on the data set: the India Meteorological Department’s own record names 2024."},"c-ghg3":{"title":"India’s emissions, in full","takeaway":"India emitted 296 crore tonnes of greenhouse gases in 2020, counted as carbon dioxide. Power and refining alone made 126 crore tonnes, and livestock made most of the methane.","source":"Government of India, Fourth Biennial Update Report to the UN climate convention, Tables 2.4 and 2.37, year 2020, excluding land use.","how":"Read from left to right: from the sector, to what is done in it, to the gas that comes out.","look":"Follow livestock and rice to the gas on the right. Land use and forests are left out, as in the report’s own total. Fuel used in farming is counted with buildings."},"c-ghg":{"title":"India’s greenhouse gases","takeaway":"Energy made 76 per cent of India’s emissions in 2020, almost all of it carbon dioxide. Farming made 14 per cent, mostly methane and nitrous oxide.","source":"Government of India, Fourth Biennial Update Report to the UN climate convention, Table 2.4, year 2020, excluding land use.","how":"The left side is the sector and the right side is the gas.","look":"Compare what leaves energy with what leaves farming. Methane and nitrous oxide are turned into carbon dioxide at the older rates the report uses, 21 and 310. Newer rates would make farming’s share larger."},"c-energy":{"title":"How India keeps the lights on","takeaway":"Coal made 71 per cent of India’s electricity in 2025. Solar and wind together made 14 per cent.","source":"Ember, processed by Our World in Data: share of electricity production by source, India, 2025 (CC BY 4.0).","how":"The whole is all the electricity India generated in 2025.","look":"Compare coal with solar and wind. This is electricity generated, and leaves out petrol, diesel, firewood and coal burned in factories."},"c-forest":{"title":"How hot by 2100","takeaway":"Only the paths with the lowest emissions keep warming near 1.5 or 2 degrees by the end of the century.","source":"IPCC Sixth Assessment Report (AR6, WG1, 2021): best estimate and 'very likely' range by scenario.","how":"Each line is a path the world could take. The dot is the best estimate of warming by the end of the century and the line is the very likely range.","look":"Compare the ranges with the marks at 1.5 and 2 degrees. The ranges depend on which path the world takes, and the report gives no probability for the paths themselves."},"c-co2":{"title":"Carbon dioxide for each person","takeaway":"The average person in Qatar emits more than twenty times as much carbon dioxide as the average person in India.","source":"EDGAR (European Commission / JRC), per-capita CO₂ emissions, 2023.","how":"Each dot is a country, placed by the carbon dioxide it emits for each person.","look":"Find India near the left and Qatar at the far right. The figures count emissions where fuel is burned, so goods made in China and bought elsewhere are counted in China. Methane and land use are left out."},"c-solar":{"title":"Solar power since 2014","takeaway":"India’s solar capacity grew from under 3 gigawatts in March 2014 to about 82 in March 2024.","source":"Ministry of New & Renewable Energy (MNRE): installed grid-connected solar capacity at the end of March, 2014–2024.","how":"The line is the solar capacity connected to the grid at the end of March.","look":"The height added in the last three years is larger than everything built before 2019. Capacity is the most the panels could produce at midday. Over a year they produce a fraction of that."},"c-caste":{"title":"Poverty by social group","takeaway":"In 2015-16 members of Scheduled Tribe households were about three times as likely to be poor as members of households in the “Other” group.","source":"Pradhan, Kandapan & Pradhan (2022), PLOS ONE 17(7): e0271806, multidimensional poverty headcount by social group from NFHS-4 (2015–16). National line: NITI Aayog National MPI (24.85% in NFHS-4), which has since fallen to about 15% (NFHS-5).","how":"Each bar is the share of a social group’s members who were poor by the multidimensional measure.","look":"Compare the first bar with the last, and both with the line for the country. The survey is from 2015-16, and poverty has fallen in every group since. Four broad groups hide wide differences among castes within them."},"c-gender":{"title":"Four gaps between women and men","takeaway":"Women in India have caught up with men in college enrolment. In paid work and in Parliament they are still far behind.","source":"NSS 75th round, 2017–18 (literacy, age 7+), AISHE 2021–22 (college GER), PLFS 2023–24 (labour force), Lok Sabha 2024 (seats: 74 of 543).","how":"Each row is one measure, with one dot for women and one for men.","look":"The dots almost meet in the row for college and are farthest apart in the row for Parliament. Four measures from four sources and years stand side by side, so compare the gap inside each row and leave the rows apart."},"c-flfp":{"title":"Women in the labour force","takeaway":"The share of Indian women in work or looking for it has risen since 2017-18, by the government’s labour force survey.","source":"Periodic Labour Force Survey (PLFS), MoSPI, annual reports for 2017-18 to 2023-24; usual status, women aged 15 and over.","how":"The line is the share of women aged 15 and over who are working or looking for work.","look":"Look at the turn after 2017-18. Much of the rise is in unpaid work on family farms and in family shops, which the survey counts as employment."},"c-pipeline":{"title":"Girls from school to college","takeaway":"Almost all girls enrol in primary school. About one young woman in four reaches higher education.","source":"UDISE+ 2021–22 (school) and AISHE 2021–22 (higher education); female gross enrolment ratio by level.","how":"Each step is a level of education, and its width is the enrolment rate of girls and women.","look":"Look at the last step. A gross rate counts pupils of any age, so it can pass 100. These are different children at each level in one year, and no single group was followed."},"c-states":{"title":"Women’s literacy across the states","takeaway":"In 2011, 92 per cent of women and girls in Kerala could read and write. In Rajasthan and Bihar it was barely half.","source":"Census of India 2011: female literacy rate by state.","how":"Each mark is a state’s female literacy rate in the census of 2011.","look":"Look at which regions are at the two ends. The census of 2011 is the latest with this figure for every state. Telangana is read with the undivided Andhra Pradesh of that year."},"c-literacy":{"title":"Literacy, state by state","takeaway":"In 2017-18 literacy was 96 per cent in Kerala and about 70 per cent in Bihar and Rajasthan.","source":"NSO, Household Social Consumption: Education in India, NSS 75th round (2017–18): literacy rate, persons aged 7 and above.","how":"Each bar is the share of people aged 7 and over who can read and write.","look":"Compare Kerala with Bihar and Rajasthan. Six states are shown of 36 states and Union Territories. Literacy here means being able to read and write a simple message."},"c-womenparl":{"title":"Women in parliament","takeaway":"Women held about 14 per cent of the Lok Sabha in 2024. The average for the world was 27 per cent, and Rwanda’s was 61.","source":"Inter-Parliamentary Union (IPU): women in the lower or single house of parliament, 2024 (%).","how":"Each bar is women’s share of the seats in the lower or only house of parliament in 2024.","look":"Find India, and compare it with the average for the world. A share of seats does not measure influence. Bangladesh’s figure included seats reserved for women and filled by parties."},"c-ethic":{"title":"One set of numbers, drawn twice","takeaway":"A chart can mislead without a single false number. Starting an axis above zero makes a small difference look large.","source":"World Bank, World Development Indicators, life expectancy at birth, India, 2017 to 2019, updated 16 December 2026.","how":"The two pictures draw the same three numbers, the length of life in India in 2017, 2018 and 2019. On the left the axis starts at 70 years and on the right it starts at zero.","look":"Read the numbers on both axes before you compare the heights. The three figures are rounded to one decimal place, and three years are too few to show a trend."}};
  /* LV-TEXT:end */
  for (var tk in TEXT) if (DETAILS[tk]) for (var tf in TEXT[tk]) DETAILS[tk][tf] = TEXT[tk][tf];
  return {
    RAW: RAW, renderAll: renderAll, drawInto: drawInto, inkOn: inkOn, DATA: DATA, drawMasters: drawMasters, buildCards: buildCards,
    wireFilters: wireFilters, heroDots: heroDots, reveal: reveal, VIZ: VIZ,
    ORDER: ORDER, DETAILS: DETAILS
  };
})();
