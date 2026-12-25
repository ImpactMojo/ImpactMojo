/* Theories of Development, index page. Every answer is in the HTML; this file
   shows one at a time and draws the two lines on the timeline. */
(function () {
  'use strict';
  var box = document.getElementById('cases'); if (!box) return;
  var cases = [].slice.call(box.querySelectorAll('.case'));
  var links = [].slice.call(document.querySelectorAll('.why a[data-id], .tl a[data-id]'));
  var tl = document.getElementById('tl'), svg = tl.querySelector('.arcs'), cur;
  function mid(id) {
    var b = tl.querySelector('a[data-id="' + id + '"] .br').getBoundingClientRect(), t = tl.getBoundingClientRect();
    return { l: b.left - t.left, r: b.right - t.left, y: b.top - t.top + b.height / 2 };
  }
  function lines() {
    var c = document.getElementById(cur), w = tl.clientWidth, h = tl.clientHeight, a = mid(cur);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.innerHTML = [['foe', c.dataset.foe], ['ally', c.dataset.ally]].map(function (p) {
      var b = mid(p[1]), x1 = Math.min(a.l + 4, a.r), x2 = Math.min(b.l + 4, b.r), out = Math.max(6, Math.min(x1, x2) - (p[0] === 'foe' ? 46 : 26));
      return '<path class="' + p[0] + '" pathLength="1" d="M' + x1 + ' ' + a.y + 'C' + out + ' ' + a.y + ' ' + out + ' ' + b.y + ' ' + x2 + ' ' + b.y + '"/>';
    }).join('');
  }
  function show(id, go) {
    if (!document.getElementById(id) || !cases.some(function (c) { return c.id === id; })) id = 'rostow-stages';
    cur = id;
    var c = document.getElementById(id);
    cases.forEach(function (x) { x.hidden = x !== c; });
    links.forEach(function (a) {
      if (a.dataset.id === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      a.classList.toggle('foe', a.dataset.id === c.dataset.foe); a.classList.toggle('ally', a.dataset.id === c.dataset.ally);
    });
    lines();
    if (go) {
      var r = box.getBoundingClientRect(), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
      if (go === 'far' || r.top > innerHeight * .55 || r.top < 0) scrollTo({ top: r.top + scrollY - 90, behavior: still ? 'auto' : 'smooth' });
      c.querySelector('h3').focus({ preventScroll: true });
    }
  }
  document.documentElement.classList.add('th-js');
  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); history.replaceState(null, '', '#' + a.dataset.id);
      /* On the timeline the reader stays with the lines; a second press opens the answer above. */
      if (tl.contains(a) && a.dataset.id !== cur) show(a.dataset.id); else show(a.dataset.id, tl.contains(a) ? 'far' : 'near');
    });
  });
  addEventListener('hashchange', function () { show(location.hash.slice(1), 'near'); });
  var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(lines, 80); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (cur) lines(); });
  show(location.hash.slice(1) || 'rostow-stages');
})();
