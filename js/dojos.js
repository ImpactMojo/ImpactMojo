// /dojos.html: cuts the tray and the person's own list into jigsaw pieces that
// fit their neighbours, keeps the list in this browser (localStorage
// 'im-dojo-list') and in the address (#list=S01-01.S05-07), and fills the form.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var tray = $('tray'), own = $('own'), mine = $('mine');
  if (!tray || !own) return;
  var items = [].slice.call(tray.children), tabs = [].slice.call(document.querySelectorAll('.dj-tabs button'));
  var PRICE = 1500, MIN = 90, say = $('say'), hint = say.textContent, bar = $('bar'), skills = $('skills'), typed = false;
  var by = {}; items.forEach(function (li) { var b = li.firstElementChild; by[b.dataset.c] = { c: b.dataset.c, s: b.classList[1], name: b.textContent, does: b.dataset.do, b: b }; });
  var phone = matchMedia('(max-width: 639px)'), show = phone.matches ? 's01' : 'all', list = [];

  // One side of a piece, from (x,y) along (dx,dy). k is 1 for a knob, -1 for a hole, 0 for flat.
  function side(x, y, dx, dy, k) {
    if (!k) return 'L' + (x + dx) + ' ' + (y + dy);
    var L = Math.hypot(dx, dy), nx = dy / L * k * 82, ny = -dx / L * k * 82;
    var p = function (t, n) { return (x + dx * t + nx * n).toFixed(1) + ' ' + (y + dy * t + ny * n).toFixed(1); };
    return 'L' + p(.38, 0) + 'C' + p(.41, 0) + ' ' + p(.44, .03) + ' ' + p(.42, .07) + 'C' + p(.34, .18) + ' ' + p(.66, .18) + ' ' + p(.58, .07) + 'C' + p(.56, .03) + ' ' + p(.59, 0) + ' ' + p(.62, 0) + 'L' + p(1, 0);
  }
  function cut(i, n, cols) {
    var r = Math.floor(i / cols), c = i % cols, v = function (r, c) { return (r * 5 + c * 3 + r * c) % 2 ? 1 : -1; }, h = function (r, c) { return (r * 3 + c * 7 + (c >> 1)) % 2 ? 1 : -1; };
    var t = r ? -h(r - 1, c) : 0, b = i + cols < n ? h(r, c) : 0, l = c ? -v(r, c - 1) : 0, g = c < cols - 1 && i + 1 < n ? v(r, c) : 0;
    // The name keeps clear of a notch cut into the left or right edge.
    var L = l < 0 ? 16 : 6, R = g < 0 ? 16 : 6;
    return { left: L, wide: 100 - L - R, svg: '<svg viewBox="-16 -16 132 112" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0' + side(0, 0, 100, 0, t) + side(100, 0, 0, 80, g) + side(100, 80, -100, 0, b) + side(0, 80, 0, -80, l) + 'Z"/></svg>' };
  }
  function put(b, p) {
    var o = b.querySelector('svg'), s = b.querySelector('span'); if (o) o.remove(); b.insertAdjacentHTML('afterbegin', p.svg);
    if (s) { s.style.marginLeft = p.left + '%'; s.style.width = p.wide + '%'; }
  }
  // A word is never broken: where one is wider than its piece, that piece takes smaller type.
  function fit(spans) {
    spans.forEach(function (s) { s.style.fontSize = ''; });
    spans.map(function (s) { return [s, s.clientWidth, s.scrollWidth, parseFloat(getComputedStyle(s).fontSize)]; }).forEach(function (m) {
      if (m[2] > m[1]) m[0].style.fontSize = Math.max(10.5, Math.floor(m[3] * m[1] / m[2] * 10) / 10 - .2) + 'px';
    });
  }
  function drawTray() {
    var w = tray.clientWidth, vis = items.filter(function (li) { var on = show === 'all' || li.firstElementChild.classList.contains(show); li.hidden = !on; return on; });
    var cols = Math.max(2, Math.min(8, Math.floor(w / 132)));
    if (show !== 'all' && cols > 4) cols = Math.min(cols, Math.ceil(vis.length / Math.ceil(vis.length / cols)));
    tray.style.setProperty('--cols', show === 'all' || w < 640 ? cols : Math.max(cols, 5)); if (show !== 'all' && w >= 640) cols = Math.max(cols, 5);
    vis.forEach(function (li, i) { put(li.firstElementChild, cut(i, vis.length, cols)); });
    fit(vis.map(function (li) { return li.querySelector('span'); }));
  }
  function rs(n) { return '\u20b9' + n.toLocaleString('en-IN'); }
  function hours(n) { var m = n * MIN; return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); }
  function draw(last) {
    var cols = 2, n = Math.max(6, Math.ceil(list.length / cols) * cols);
    own.style.setProperty('--cols', cols); own.replaceChildren();
    for (var i = 0; i < n; i++) {
      var li = document.createElement('li'), x = by[list[i]], b = document.createElement(x ? 'button' : 'div');
      if (x) { b.type = 'button'; b.className = 'pc ' + x.s + (x.c === last ? ' in' : ''); b.dataset.c = x.c; b.setAttribute('aria-label', 'Remove ' + x.name); var s = document.createElement('span'); s.textContent = x.name; b.appendChild(s); }
      else { b.className = 'pc em'; li.setAttribute('aria-hidden', 'true'); }
      put(b, cut(i, n, cols)); li.appendChild(b); own.appendChild(li);
    }
    fit([].slice.call(own.querySelectorAll('span')));
    Object.keys(by).forEach(function (c) { by[c].b.setAttribute('aria-pressed', list.indexOf(c) >= 0); });
    $('none').hidden = list.length > 0; $('t-n').textContent = list.length; $('t-h').textContent = hours(list.length); $('t-r').textContent = rs(list.length * PRICE);
    $('list').replaceChildren.apply($('list'), list.map(function (c) { var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); li.className = by[c].s; b.textContent = by[c].name; s.textContent = by[c].does; li.append(b, s); return li; }));
    if (!typed) skills.value = list.map(function (c) { return by[c].name; }).join(', ');
    bar.hidden = !list.length; bar.textContent = list.length + (list.length === 1 ? ' session, ' : ' sessions, ') + rs(list.length * PRICE) + '. See your list';
    try { localStorage.setItem('im-dojo-list', list.join('.')); } catch (e) {}
  }
  function flip(c) { var i = list.indexOf(c); if (i < 0) list.push(c); else list.splice(i, 1); draw(i < 0 ? c : ''); }
  function tell(b) { say.textContent = ''; var t = document.createElement('b'); t.textContent = by[b.dataset.c].name + '. '; say.append(t, by[b.dataset.c].does); }
  function pick(s) { show = s; tabs.forEach(function (t) { t.setAttribute('aria-pressed', t.dataset.s === s); }); drawTray(); }

  tray.addEventListener('click', function (e) { var b = e.target.closest('.pc'); if (b) { flip(b.dataset.c); tell(b); } });
  ['mouseover', 'focusin'].forEach(function (t) { tray.addEventListener(t, function (e) { var b = e.target.closest('.pc'); if (b) tell(b); }); });
  tray.addEventListener('mouseleave', function () { say.textContent = hint; });
  own.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { flip(b.dataset.c); (own.querySelector('button') || $('clear')).focus(); } });
  tabs.forEach(function (t) { t.addEventListener('click', function () { pick(t.dataset.s); }); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-set],[data-show]'); if (!b) return;
    if (b.dataset.set) { list = b.dataset.set.split(' '); typed = false; draw(list[3]); }
    else { pick(b.dataset.show); $('board').scrollIntoView({ block: 'start' }); }
  });
  skills.addEventListener('input', function () { typed = true; });
  $('clear').addEventListener('click', function () { list = []; typed = false; draw(); });
  $('print').addEventListener('click', function () { print(); });
  $('copy').addEventListener('click', function () {
    var b = this, u = location.origin + location.pathname + '#list=' + list.join('.'), done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy a link to this list'; }, 1800); };
    if (!list.length) return done('Pick a piece first');
    if (!navigator.clipboard) { history.replaceState(null, '', u); return done('The link is in the address bar'); }
    navigator.clipboard.writeText(u).then(function () { done('Copied'); }, function () { history.replaceState(null, '', u); done('The link is in the address bar'); });
  });

  var f = $('fermi'), pop = 1450000000, near = function (x) { var p = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
  function fermi() { var n = near(Math.pow(10, +f.value)); $('f-n').textContent = n.toLocaleString('en-IN'); f.setAttribute('aria-valuetext', 'one in ' + n); $('f-t').textContent = near(pop / n).toLocaleString('en-IN'); return pop / n; }
  f.addEventListener('input', fermi); fermi();
  $('f-go').addEventListener('click', function () {
    var g = fermi(), v = +$('f-out').dataset.v, x = Math.max(g / v, v / g), o = $('f-out');
    var how = x < 1.35 ? 'You were very close.' : 'You were ' + (g > v ? 'too high' : 'too low') + ' by a factor of ' + (x < 10 ? x.toFixed(1) : Math.round(x)) + (x <= 3 ? ', which is good for a guess from memory.' : x <= 10 ? '. Within ten times is a pass on a first try.' : '. One more step in the breakdown would have caught it.');
    o.innerHTML = '<p class="big">' + v.toLocaleString('en-IN') + '</p><p>That is about one person in ' + near(pop / v).toLocaleString('en-IN') + '. ' + how + '</p><p><small>Prison Statistics India 2024, Table 1.2, National Crime Records Bureau. See it by state in the <a href="/justice.html">justice explorer</a>.</small></p>';
  });

  var m = /list=([S0-9.\-]+)/.exec(location.hash), saved = '';
  try { saved = localStorage.getItem('im-dojo-list') || ''; } catch (e) {}
  list = (m ? m[1] : saved).split('.').filter(function (c, i, a) { return by[c] && a.indexOf(c) === i; });
  pick(show); draw();
  if (m) mine.scrollIntoView({ block: 'center' });
  var w0 = tray.clientWidth; addEventListener('resize', function () { if (tray.clientWidth !== w0) { w0 = tray.clientWidth; drawTray(); } });
})();
