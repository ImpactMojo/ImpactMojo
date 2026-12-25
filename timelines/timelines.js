(function () {
  'use strict';
  var root = document.querySelector('.tlp'), main = document.getElementById('tl-main'),
      box = document.getElementById('tl-scroll'), panel = document.getElementById('tl-panel'),
      range = document.getElementById('tl-range'), win = document.getElementById('tl-win');
  if (!root || !box || !panel) return;
  root.classList.add('js');
  var wide = matchMedia('(min-width:900px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  var years = [].slice.call(document.querySelectorAll('.tl-y'));
  var links = [].slice.call(document.querySelectorAll('.tl-c a'));
  var data = null, shown = null, opener = null;
  function lane(a) { return +a.closest('.tl-c').className.match(/\bc(\d)/)[1]; }
  function year(a) { return +a.closest('.tl-y').dataset.y; }
  function live() { return links.filter(function (a) { return !root.classList.contains('no' + lane(a)); }); }

  // the strip: 1776 and 1867 stand before a break, then 1930 to 2026 to scale
  function pos(y) { return y < 1800 ? 18 : y < 1930 ? 50 : 90 + (y - 1930) / 96 * 1100; }
  function atPos(x) { return x < 34 ? 1776 : x < 70 ? 1867 : 1930 + (x - 90) / 1100 * 96; }
  function shownYears() {
    var vis = years.filter(function (y) { return !y.classList.contains('lone'); });
    if (!wide.matches) {
      var inview = vis.filter(function (y) { var r = y.getBoundingClientRect(); return r.bottom > 90 && r.top < innerHeight; });
      return inview.length ? [inview[0], inview[inview.length - 1]] : null;
    }
    var b = box.getBoundingClientRect(), l = b.left + document.querySelector('.tl-lab:not([hidden])').offsetWidth;
    var on = vis.filter(function (y) { var r = y.getBoundingClientRect(); return r.right > l + 40 && r.left < b.right - 60; });
    return on.length ? [on[0], on[on.length - 1]] : null;
  }
  var tick = 0;
  function mark() {
    tick = 0;
    var s = shownYears();
    if (!s) { win.style.display = 'none'; return; }
    var a = pos(+s[0].dataset.y) - 9, z = pos(+s[1].dataset.y) + 9;
    win.style.display = ''; win.style.left = a / 12.08 + '%'; win.style.width = (z - a) / 12.08 + '%';
    range.setAttribute('aria-valuetext', s[0].dataset.y + ' to ' + s[1].dataset.y);
    if (document.activeElement !== range) range.value = Math.round((a + 9 + z - 9) / 2);
  }
  function soon() { if (!tick) tick = requestAnimationFrame(mark); }
  function go(y, centre) {
    var best = years.filter(function (e) { return !e.classList.contains('lone'); }).reduce(function (p, e) {
      return Math.abs(e.dataset.y - y) < Math.abs(p.dataset.y - y) ? e : p; });
    if (wide.matches) {
      var lab = document.querySelector('.tl-lab').offsetWidth, room = box.clientWidth - lab;
      box.scrollLeft += best.getBoundingClientRect().left - box.getBoundingClientRect().left - lab - (centre ? room / 2 - best.offsetWidth / 2 : 14);
    } else best.scrollIntoView({ block: 'start' });
  }
  range.addEventListener('input', function () { go(atPos(+range.value), true); soon(); });
  box.addEventListener('scroll', soon, { passive: true });
  addEventListener('scroll', soon, { passive: true });
  addEventListener('resize', soon);

  // lanes
  document.querySelectorAll('.tl-pick button').forEach(function (b, i) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      if (!on && document.querySelectorAll('.tl-pick [aria-pressed=true]').length === 1) return;
      b.setAttribute('aria-pressed', on);
      root.classList.toggle('no' + i, !on);
      document.querySelectorAll('.tl-strip rect.c' + i).forEach(function (r) { r.classList.toggle('off', !on); });
      var ok = live();
      years.forEach(function (y) { y.classList.toggle('lone', !ok.some(function (a) { return y.contains(a); })); });
      rove(ok.indexOf(current) > -1 ? current : ok[0]); soon();
    });
  });

  // one tab stop for the events, arrows to move
  var current = null;
  function rove(a) { links.forEach(function (l) { l.tabIndex = -1; }); if (a) { a.tabIndex = 0; current = a; } }
  function reveal(a) {
    if (wide.matches) {
      var r = a.getBoundingClientRect(), b = box.getBoundingClientRect(), l = b.left + document.querySelector('.tl-lab').offsetWidth + 20;
      if (r.left < l) box.scrollLeft -= l - r.left; else if (r.right > b.right - 20) box.scrollLeft += r.right - b.right + 20;
    } else a.scrollIntoView({ block: shown ? 'start' : 'nearest' });
  }
  function near(a, d) {
    var ok = live(), k = lane(a), y = year(a);
    for (var n = k + d; n >= 0 && n < 6; n += d) {
      var row = ok.filter(function (l) { return lane(l) === n; });
      if (row.length) return row.reduce(function (p, l) { return Math.abs(year(l) - y) < Math.abs(year(p) - y) ? l : p; });
    }
  }
  function beside(a, d) {
    var row = live().filter(function (l) { return lane(l) === lane(a); });
    return row[row.indexOf(a) + d];
  }
  box.addEventListener('focusin', function (e) { var a = e.target.closest('.tl-c a'); if (a) rove(a); });
  box.addEventListener('keydown', function (e) {
    var a = e.target.closest('.tl-c a'); if (!a) return;
    var ok = live(), t = { ArrowRight: function () { return beside(a, 1); }, ArrowLeft: function () { return beside(a, -1); },
      ArrowDown: function () { return near(a, 1); }, ArrowUp: function () { return near(a, -1); },
      Home: function () { return ok[0]; }, End: function () { return ok[ok.length - 1]; } }[e.key];
    if (!t) return;
    e.preventDefault(); var n = t(); if (n) { n.focus({ preventScroll: true }); reveal(n); if (shown) open(n, true); }
  });

  // reading an event
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function btn(text, label, f) { var b = el('button', '', text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); if (f) b.addEventListener('click', f); else b.disabled = true; return b; }
  function draw(a, keep) {
    var ev = data.events.find(function (x) { return x.id === a.dataset.id && a.getAttribute('href').indexOf(x.lane) > 0; });
    if (!ev) { location.href = a.href; return; }
    var ln = data.lanes.find(function (l) { return l.slug === ev.lane; }), k = lane(a);
    links.forEach(function (l) { l.removeAttribute('aria-current'); });
    a.setAttribute('aria-current', 'true'); shown = a; rove(a);
    panel.className = 'tl-panel c' + k; panel.textContent = '';
    var top = el('div', 'top'), yr = el('div', 'yr', ev.label); yr.appendChild(el('span', '', ln.lane));
    var step = el('div', 'step'), p = beside(a, -1), n = beside(a, 1);
    step.appendChild(btn('\u2190', 'Earlier event in this timeline', p && function () { open(p); }));
    step.appendChild(btn('\u2192', 'Later event in this timeline', n && function () { open(n); }));
    var x = btn('\u00d7', 'Close', shut); x.className = 'shut'; step.appendChild(x);
    top.appendChild(yr); top.appendChild(step); panel.appendChild(top);
    var h = el('h2', '', ev.title); h.id = 'tl-h'; h.tabIndex = -1; panel.appendChild(h);
    panel.appendChild(el('div', 'who', ev.who)); panel.appendChild(el('p', '', ev.argued)); panel.appendChild(el('p', '', ev.mattered));
    if (ev.source) { var s = el('p', 'src', 'Source: '), l = el('a', '', ev.source.title); l.href = ev.source.url; l.rel = 'noopener'; s.appendChild(l); panel.appendChild(s); }
    var f = el('a', 'full', 'Read it in ' + ln.title); f.href = a.getAttribute('href'); panel.appendChild(f);
    var same = live().filter(function (l) { return year(l) === ev.year && l !== a; });
    if (same.length) {
      panel.appendChild(el('h3', '', 'Also in ' + ev.year)); var u = el('ul', 'same');
      same.forEach(function (l) { var li = el('li', 'c' + lane(l)); li.appendChild(btn(l.lastChild.textContent, '', function () { open(l); })); u.appendChild(li); });
      panel.appendChild(u);
    }
    panel.hidden = false; main.classList.add('open'); panel.scrollTop = 0; reveal(a); soon();
    if (!keep) h.focus({ preventScroll: true });
  }
  function open(a, keep) {
    if (data) { draw(a, keep); return; }
    fetch('/data/timelines.json').then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { data = d; draw(a, keep); }).catch(function () { location.href = a.href; });
  }
  function shut() {
    panel.hidden = true; main.classList.remove('open'); soon();
    if (shown) { shown.removeAttribute('aria-current'); shown.focus({ preventScroll: true }); reveal(shown); shown = null; }
  }
  box.addEventListener('click', function (e) {
    var a = e.target.closest('.tl-c a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); open(a);
  });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && shown) shut(); });

  rove(links.find(function (a) { return year(a) === 1990; }) || links[0]);
  if (wide.matches) go(1990);
  mark();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (wide.matches && !shown) go(1990); mark(); });
})();
