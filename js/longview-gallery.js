/* The Long View: seven subjects, a list of the charts in each, and one stage with
   the chart that was chosen, its reading steps, table and download. Drawing is in
   longview-charts.js (the older charts) and longview-rooms.js (the newer ones);
   the words are in the page. Every chart has its own address (#id). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var NS = 'http://www.w3.org/2000/svg', src = $('#lv-catalogue');
  if (!src || !window.LV || !window.LVR) return;
  var CAT = JSON.parse(src.textContent), IDS = $$('.pic').map(function (a) { return a.id; }), SA = LVR.SA;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ICON = {
    play: '<path d="m5 3 16 9-16 9z"/>',
    pause: '<path d="M20.2 3h-4.4a.8.8 0 0 0-.8.8v16.4a.8.8 0 0 0 .8.8h4.4a.8.8 0 0 0 .8-.8V3.8a.8.8 0 0 0-.8-.8ZM8.2 3H3.8a.8.8 0 0 0-.8.8v16.4a.8.8 0 0 0 .8.8h4.4a.8.8 0 0 0 .8-.8V3.8a.8.8 0 0 0-.8-.8Z"/>'
  };
  document.documentElement.classList.add('lv-js');

  /* ---- one tooltip for every mark ---- */
  var tip = document.createElement('div'); tip.className = 'lv-tip'; tip.hidden = true; tip.setAttribute('role', 'status');
  function showTip(e) {
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (!t || !t.getAttribute('data-tip')) { tip.hidden = true; return; }
    var home = t.closest('dialog') || document.body; if (tip.parentNode !== home) home.appendChild(tip);
    tip.textContent = t.getAttribute('data-tip'); tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, e.clientX - w / 2)), y = e.clientY - h - 16; if (y < 8) y = e.clientY + 20;
    tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  }
  ['pointermove', 'pointerdown'].forEach(function (n) { document.addEventListener(n, showTip, { passive: true }); });
  document.addEventListener('scroll', function () { tip.hidden = true; }, { passive: true, capture: true });

  /* ---- the opening chart ---- */
  function hero() {
    var root = $('#lives'); if (!root) return;
    var box = $('.lives-plot', root), svg = document.createElementNS(NS, 'svg'), slider = $('#lives-year'), out = $('#lives-out'), btn = $('#lives-play');
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', root.dataset.label); box.appendChild(svg);
    LVR.load('hero-lives').then(function (d) {
      var y0 = d.years[0], y1 = d.years[1], t = y1, playing = false, before = 0, W, H, dots = [], names = [], g, big, sa = d.countries.filter(function (c) { return SA[c.c]; }), all = d.countries.slice().sort(function (a, b) { return (!!SA[a.c]) - (!!SA[b.c]) || b.p[64] - a.p[64]; });
      function mk(tag, at, txt, to) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; (to || svg).appendChild(e); return e; }
      function val(a, y) { var i = y - y0, f = Math.floor(i), r = i - f; return r && a[f + 1] != null ? a[f] + (a[f + 1] - a[f]) * r : a[f]; }
      var X, Y, k;
      function lay() {
        W = box.clientWidth; H = box.clientHeight; if (!W) return;
        var s = W < 600, L = s ? 30 : 46, R = s ? 12 : 26, T = 12, B = s ? 40 : 46;
        X = function (f) { return L + (f - 0.6) / (8.4 - 0.6) * (W - L - R); }; Y = function (l) { return H - B - (Math.max(l, 28) - 28) / (87 - 28) * (H - T - B); }; k = Math.min(W * 0.052, H * 0.1) / Math.sqrt(1451);
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.textContent = ''; dots = []; names = [];
        big = mk('text', { x: W - R, y: T + (s ? 62 : Math.min(190, H * 0.36)), 'text-anchor': 'end', 'class': 'lives-big', 'font-size': s ? 78 : Math.min(230, H * 0.46) }, t);
        [30, 40, 50, 60, 70, 80].forEach(function (l) { mk('path', { d: 'M' + L + ',' + Y(l) + 'H' + (W - R), 'class': 'lives-grid' }); mk('text', { x: L - 8, y: Y(l) + 4, 'text-anchor': 'end', 'class': 'lives-tick' }, l); });
        [1, 2, 3, 4, 5, 6, 7, 8].forEach(function (f) { mk('text', { x: X(f), y: H - B + 20, 'text-anchor': 'middle', 'class': 'lives-tick' }, f); });
        mk('text', { x: L, y: H - 5, 'class': 'lives-tick' }, s ? 'Births for each woman' : 'Births for each woman, on average'); mk('text', { x: L + 6, y: T + 10, 'class': 'lives-tick' }, s ? 'Years of life at birth' : 'Length of life at birth, in years');
        g = mk('g', {});
        all.forEach(function (c) { dots.push([c, mk('circle', { 'class': SA[c.c] ? 'sa' : 'el' }, null, g)]); });
        sa.forEach(function (c) { names.push([c, mk('text', { 'class': 'lives-name' }, SA[c.c])]); });
        put();
      }
      function put() {
        if (!W) return;
        var yr = Math.floor(t + 1e-6), lab = [];
        dots.forEach(function (q) { var c = q[0], x = X(val(c.f, t)), y = Y(val(c.l, t)), p = val(c.p, t); q[1].setAttribute('cx', x.toFixed(1)); q[1].setAttribute('cy', y.toFixed(1)); q[1].setAttribute('r', Math.max(3, Math.sqrt(p) * k).toFixed(1)); });
        names.forEach(function (q) { var c = q[0]; lab.push({ e: q[1], x: X(val(c.f, t)), y: Y(val(c.l, t)), r: Math.max(3, Math.sqrt(val(c.p, t)) * k), c: c.c }); });
        /* Names sit to the right of their circles and are pushed apart when they would touch. */
        lab.sort(function (a, b) { return a.y - b.y; });
        lab.forEach(function (a, i) { a.lx = a.x + a.r + 5; a.ly = a.y + 4; a.w = SA[a.c].length * 7.6; if (a.lx + a.w > W - 6) { a.lx = a.x - a.r - 5 - a.w; } for (var j = 0; j < i; j++) { var b = lab[j]; if (a.lx < b.lx + b.w && b.lx < a.lx + a.w && a.ly < b.ly + 16) a.ly = b.ly + 16; } a.e.setAttribute('x', a.lx.toFixed(1)); a.e.setAttribute('y', a.ly.toFixed(1)); });
        if (big.textContent !== String(yr)) big.textContent = yr;
        slider.value = yr; slider.setAttribute('aria-valuetext', yr); out.textContent = yr;
        dots.forEach(function (q) { q[1].setAttribute('data-tip', q[0].n + ', ' + yr + ': ' + val(q[0].f, yr).toFixed(1) + ' births for each woman, ' + val(q[0].l, yr).toFixed(0) + ' years of life'); });
      }
      function face() { btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (playing ? ICON.pause : ICON.play) + '</svg><span>' + (playing ? 'Pause' : 'Play') + '</span>'; }
      function step(now) {
        if (!playing) return;
        if (before) t += Math.min(80, now - before) / 1000 * 4.6; before = now;
        if (t >= y1) { t = y1; playing = false; face(); }
        put(); if (playing) requestAnimationFrame(step);
      }
      function play(on) { playing = on; before = 0; if (on && t >= y1) t = y0; face(); if (on) requestAnimationFrame(step); }
      btn.onclick = function () { play(!playing); };
      slider.oninput = function () { play(false); t = +slider.value; put(); };
      face(); lay(); root.classList.add('ready');
      new ResizeObserver(lay).observe(box);
      var fresh = true;
      startLives = function () { lay(); if (fresh && !calm.matches) { fresh = false; t = y0; put(); setTimeout(function () { if (!playing && t === y0 && now === OPEN) play(true); }, 700); } };
      if (now === OPEN) startLives();
      /* Off the screen it waits. */
      new IntersectionObserver(function (e) { if (!e[0].isIntersecting && playing) play(false); }).observe(root);
    }).catch(function () { root.classList.add('failed'); });
  }

  /* The older charts are plain drawings and take the theme's ink again when it changes. */
  function old(host, id) {
    var svg = document.createElementNS(NS, 'svg'), c = CAT[id]; svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', c.title + '. ' + $('#' + id + ' .tell').textContent);
    host.textContent = ''; host.appendChild(svg); LV.drawInto(id, svg); svg.removeAttribute('width'); svg.removeAttribute('height'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    return svg;
  }
  new MutationObserver(function () { setTimeout(function () { if (live && live.svg) LV.inkOn(live.svg); }, 60); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });

  /* ---- tables for the older charts, from the figures each one was given ---- */
  var HEAD = { label: 'Name', n: 'Name', name: 'Name', x: 'Year', y: 'Value', v: 'Value', f: 'Women', m: 'Men', est: 'Best estimate', lo: 'Low', hi: 'High', pct: 'Per cent', pop: 'Share of people', wealth: 'Share of wealth', size: 'People, crore', code: 'State', rate: 'Per cent poor' };
  var OWN = { 'c-sir-women': { f: 'Women’s share of the names left off', m: 'Women’s share of the roll' }, 'c-seats': { v: 'Lakh people for each seat' }, 'c-poor-dots': { v: 'Crore poor people' } };
  function flat(id) {
    var a = LV.RAW[id]; if (!a) return null; var own = OWN[id] || {}, h = function (k) { return own[k] || HEAD[k] || k; }, row = function (list) {
      var ks = Object.keys(list[0]).filter(function (k) { return k !== 'color' && k !== 'hl' && k !== 'highlight' && k !== 'key' && k !== 'col' && k !== 'row' && typeof list[0][k] !== 'object' && !(k === 'label' && 'n' in list[0]) && !(id === 'c-seats' && (k === 'x' || k === 'y')) && !(k === 'code' && 'n' in list[0]); });
      return { head: ks.map(h), rows: list.map(function (o) { return ks.map(function (k) { return o[k] == null ? '' : o[k]; }); }) };
    }, grid = function (L, R, M) { return { head: [''].concat(R), rows: L.map(function (l, i) { return [l].concat(M[i].map(function (v) { return v == null ? 'not reported' : v; })); }) }; };
    if (Array.isArray(a)) return Array.isArray(a[0]) ? { head: ['Year', 'Value'], rows: a } : row(a);
    if (a.values && a.cols) return grid(a.rows, a.cols, a.values);
    if (a.values && a.labels) return { head: ['Month', 'Value'], rows: a.labels.map(function (l, i) { return [l, a.values[i]]; }) };
    if (a.matrix) return grid(a.names, a.names, a.matrix);
    if (a.flows) return grid(a.left, a.right, a.flows);
    if (a.subs) return grid(a.subs.map(function (q) { return q.name; }), a.gases.names, a.subs.map(function (q) { return q.g; }));
    if (a.sources) return { head: ['Side', 'Name', 'Paise'], rows: a.sources.map(function (q) { return ['Comes from', q.name, q.v]; }).concat(a.uses.map(function (q) { return ['Goes to', q.name, q.v]; })) };
    if (a.ages) return { head: ['Age', a.a.name + ' men', a.a.name + ' women', a.b.name + ' men', a.b.name + ' women'], rows: a.ages.map(function (g, i) { return [g, a.a.m[i], a.a.f[i], a.b.m[i], a.b.f[i]]; }) };
    if (a.sets) return { head: ['Combination', 'Districts'], rows: (a.shown || []).map(function (c) { return [(c.k || c.keys || c.sets || []).map(function (q) { var s = a.sets.filter(function (z) { return z.key === q; })[0]; return s ? s.label : q; }).join(', ') || 'None of them', c.n]; }) };
    if (a.series) {
      if (a.years) return { head: ['Name'].concat(a.years), rows: a.series.map(function (q) { return [q.name].concat(q.ranks || q.vals); }) };
      var r = []; a.series.forEach(function (q) { q.pts.forEach(function (p) { r.push([q.name].concat(p)); }); }); return { head: ['Name', a.xLabel || 'Year', a.yLabel || 'Value'], rows: r };
    }
    if (a.zones && a.cells) { var z = {}; a.cells.forEach(function (c) { var k = c.zone || c.z; z[k] = (z[k] || 0) + 1; }); return { head: ['Zone', 'Crore people'], rows: a.zones.map(function (q) { return [q.name, z[q.id] || a.cells.filter(function (c) { return c.indexOf && c.indexOf(q.id) > -1; }).length]; }) }; }
    var l = a.groups || a.items || a.nodes || a.cells || a.points || a.dots || a.data; return l && l.length ? row(l) : null;
  }
  function csv(t) { return [t.head].concat(t.rows).map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n'); }
  function fmt(c) { return typeof c === 'number' && Math.abs(c) >= 10000 ? (c < 0 ? '\u2212' : '') + c.toLocaleString('en-IN').replace('-', '') : c == null ? '' : String(c); }

  /* ---- the subjects, the list and the stage ---- */
  var OPEN = 'lives', box = $('#lv-view'), lives = $('#lives'), rail = $('#lv-rail'), pick = $('#lv-pick'), cover = $('#lv-cover'), more = $('.v-more'), now = null, at = 0, live = null, room = 'people', land = '', startLives = null;
  var stage = $('.v-stage', box), stepBox = $('.v-step', box), count = $('.v-count', box), prev = $('.v-prev', box), next = $('.v-next', box);
  function table() { return LVR.has(now) ? live && live.table() : flat(now); }
  function step(i, quiet) {
    var c = CAT[now]; at = Math.max(0, Math.min(c.steps.length - 1, i));
    stepBox.textContent = c.steps[at].t; if (!quiet) { stepBox.classList.remove('in'); void stepBox.offsetWidth; stepBox.classList.add('in'); }
    count.textContent = 'Step ' + (at + 1) + ' of ' + c.steps.length; prev.disabled = at === 0; next.disabled = at === c.steps.length - 1;
    if (live && live.set) { var t = {}, base = LVR.init(now), k; for (k in base) t[k] = base[k]; for (k in c.steps[at].set) t[k] = c.steps[at].set[k]; live.set(t); }
  }
  function fillTable() {
    var d = $('.v-table', box), t = d.open && table(), host = $('.v-rows', box); if (!t) return;
    var el = document.createElement('table'), cap = el.createCaption(), hr = el.createTHead().insertRow(), b = el.createTBody(); cap.textContent = CAT[now].title;
    t.head.forEach(function (h) { var th = document.createElement('th'); th.scope = 'col'; th.textContent = h; hr.appendChild(th); });
    t.rows.forEach(function (r) { var tr = b.insertRow(); r.forEach(function (c, i) { var td; if (i) td = tr.insertCell(); else { td = document.createElement('th'); td.scope = 'row'; tr.appendChild(td); } td.textContent = fmt(c); }); });
    host.textContent = ''; host.appendChild(el);
  }
  function covers(id) { return !land || id === OPEN || CAT[id].countries.indexOf(land) > -1; }
  function list(r) { return $$('[data-room="' + r + '"] [data-open]', rail).map(function (a) { return a.dataset.open; }).filter(covers); }
  function name(id) { return $('[data-open="' + id + '"]', rail).textContent; }
  function mark() {
    $$('.subjects a').forEach(function (a) { var n = list(a.dataset.room).length; if (a.dataset.room === room) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); $('small', a).textContent = n + (n === 1 ? ' chart' : ' charts'); a.classList.toggle('none', !n); });
    $$('[data-room]', rail).forEach(function (d) { d.hidden = d.dataset.room !== room; });
    $$('[data-open]', rail).forEach(function (a) { a.parentNode.hidden = !covers(a.dataset.open); if (a.dataset.open === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    pick.textContent = ''; list(room).forEach(function (id) { var o = document.createElement('option'); o.value = id; o.textContent = name(id); o.selected = id === now; pick.appendChild(o); });
    /* The next chart after the last in a subject is the first in the following one. */
    var all = [].concat.apply([], $$('.subjects a').map(function (a) { return list(a.dataset.room); })), i = all.indexOf(now);
    [['.v-before', all[i - 1]], ['.v-after', all[i + 1]]].forEach(function (q) { var b = $(q[0], more); b.hidden = !q[1]; if (q[1]) { $('span', b).textContent = name(q[1]); b.onclick = function () { go(q[1], true); }; } });
    more.hidden = false;
  }
  function roomOf(id) { return id === OPEN ? 'people' : CAT[id].room; }
  function open(id) {
    if (live && live.destroy) live.destroy(); live = null; now = id; room = roomOf(id); tip.hidden = true;
    box.hidden = id === OPEN; lives.hidden = id !== OPEN;
    if (id === OPEN) { stage.textContent = ''; if (startLives) startLives(); mark(); return; }
    var c = CAT[id], words = $('#' + id + ' .tell').textContent;
    $('.v-title', box).textContent = c.title; $('.v-say', box).textContent = words;
    $('.v-cannot', box).textContent = c.cannot; $('.v-source', box).textContent = c.source;
    var ul = $('.v-links', box), seen = {}; ul.textContent = ''; c.links.forEach(function (l) { if (!/^(https:\/\/|\/)/.test(l.u || '') || seen[l.u]) return; seen[l.u] = 1; var li = document.createElement('li'), a = document.createElement('a'); a.href = encodeURI(decodeURI(l.u)); a.target = '_blank'; a.rel = 'noopener'; a.textContent = l.t; li.appendChild(a); ul.appendChild(li); });
    $('.v-table', box).open = false; $('.v-rows', box).textContent = '';
    var fs = $('.v-files', box); fs.textContent = ''; c.files.forEach(function (f) { var a = document.createElement('a'); a.href = '/data/longview/' + encodeURIComponent(f) + '.json'; a.download = ''; a.textContent = f + '.json'; fs.appendChild(a); });
    stage.className = 'v-stage' + (LVR.has(id) ? ' k-live' : ' k-old');
    if (LVR.has(id)) { stage.removeAttribute('tabindex'); live = LVR.mount(stage, id, { big: true, label: c.title + '. ' + words, height: function (h) { if (innerWidth < 900) return Math.min(h, 520); var left = innerHeight - 330; $$('.lvr-bar,.lvr-key', stage).forEach(function (e) { if (e.offsetHeight) left -= e.offsetHeight + 10; }); return Math.max(Math.min(h, 340), Math.min(left, h * 1.6)); } }); }
    else { live = { svg: old(stage, id) }; stage.setAttribute('tabindex', '0'); }
    var data = LVR.has(id) || !!flat(id); $('.v-data', box).hidden = $('.v-table', box).hidden = !data;
    step(0, true); $('.v-swipe', box).hidden = stage.scrollWidth <= stage.clientWidth + 2;
    mark();
  }
  /* A chosen chart gets its own address, and the stage comes into view if it is off it. */
  function go(id, look) {
    if (id !== now) { open(id); history.pushState(null, '', '#' + id); }
    if (look) { var h = $('h2', id === OPEN ? lives : box), y = h.getBoundingClientRect().top; if (y < 60 || y > innerHeight * .6) window.scrollBy({ top: y - 84, behavior: calm.matches ? 'auto' : 'smooth' }); if (id !== OPEN) h.focus({ preventScroll: true }); }
  }
  prev.onclick = function () { step(at - 1); if (prev.disabled) next.focus(); }; next.onclick = function () { step(at + 1); if (next.disabled) prev.focus(); };
  $('.v-table', box).addEventListener('toggle', fillTable);
  $('.v-csv', box).onclick = function () {
    var t = table(); if (!t) return; var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv(t) + '\r\n"Source: ' + CAT[now].source.replace(/"/g, '""') + '"\r\n'], { type: 'text/csv;charset=utf-8' })); a.download = now + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  };
  box.addEventListener('keydown', function (e) {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target === stage && stage.scrollWidth > stage.clientWidth) return;
    if (e.key === 'ArrowRight') { step(at + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { step(at - 1); e.preventDefault(); }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('#lv-rail [data-open], .subjects a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); if (a.dataset.open) go(a.dataset.open, true); else { var l = list(a.dataset.room); if (l.length) go(l[0], true); }
  });
  pick.onchange = function () { go(pick.value); };
  Object.keys(SA).reduce(function (o, k) { return o.concat([[k, SA[k] + ' (' + (1 + Object.keys(CAT).filter(function (i) { return CAT[i].countries.indexOf(k) > -1; }).length) + ')']]); }, [['', 'All countries']]).forEach(function (q) { var o = document.createElement('option'); o.value = q[0]; o.textContent = q[1]; cover.appendChild(o); });
  cover.onchange = function () { land = cover.value; if (!covers(now)) { var l = list(room); go(l.length ? l[0] : OPEN); } else mark(); };
  cover.parentNode.hidden = pick.parentNode.hidden = false;
  function fromHash() {
    var h = decodeURIComponent(location.hash.slice(1)), r = /^room-(\w+)$/.exec(h), id = CAT[h] || h === OPEN ? h : r && list(r[1])[0] || (h === 'frameworks' ? 'f-toc' : '');
    if (id && !covers(id)) { land = cover.value = ''; }
    if ((id || OPEN) !== now) open(id || OPEN);
    if (id) setTimeout(function () { var y = $('h2', id === OPEN ? lives : box).getBoundingClientRect().top; if (y < 60 || y > innerHeight * .5) window.scrollBy(0, y - 84); }, 80);
  }
  window.addEventListener('popstate', fromHash); window.addEventListener('hashchange', fromHash);
  hero(); fromHash();
})();
