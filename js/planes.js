/* The homepage's paper planes and their dashed trails, on every other page that
   carries them. The drawing is the one in index.html (.h-planes); change both
   together. The script looks for clear space beside the page's title and draws
   the pair there, smaller where there is less room, one plane where there is
   little, and none where there is none. It never crosses a word, a picture or a
   control. Further down, where a page leaves a wide gap beside its text, it adds
   a smaller pair with a short note that points somewhere useful (NOTES below),
   at most two to a page and never within a screen and a half of each other. Like the homepage, it draws nothing below 1100px or in print. */
(function () {
  'use strict';
  if (window.imPlanes) return;
  // The section pages draw the same planes from css/landing.css, and pages with
  // the plain hero from css/plain-hero.css.
  var OWN = document.querySelector('body.lp main.page .hero, .ph, link[href*="/css/fundamentals.css"], .lib-grp');
  window.imPlanes = true;
  var PAIR = '<path d="M30 360C130 330 220 220 300 96" stroke="VA" stroke-dasharray="5 8"/><path d="M342 68 300 96l12 4 6 16 24-48z" stroke="#0EA5E9" stroke-linejoin="round"/>' +
    '<path d="M150 300C200 290 240 270 268 250" stroke="VB" stroke-dasharray="5 8"/><path d="M292 232 268 250l7 2 4 10 13-28z" stroke="#10B981" stroke-linejoin="round"/>';
  var ONE = '<path d="M10 130C40 110 70 80 92 46" stroke="VA" stroke-dasharray="5 8"/><path d="M118 24 92 46l8 3 4 11 14-36z" stroke="#0EA5E9" stroke-linejoin="round"/>';
  // view box (trimmed to the drawing), then the widths to try, widest first
  var SHAPES = [['24 60 326 308', PAIR, 326 / 308, [326, 280, 240, 200, 170]], ['4 18 120 118', ONE, 120 / 118, [120, 96]]];
  var svg = null, timer = 0;

  // brightness from 0 to 255, or -1 when the colour is see-through or unknown
  function bright(c) {
    var m = (c || '').match(/[\d.]+/g);
    return !m || m.length < 3 || m.length > 3 && +m[3] < 0.6 ? -1 : 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2];
  }
  // How bright the ground under the drawing is: the last box that holds it, else the page, else the opposite of the title.
  function ground(at, a, h) {
    var g = bright(getComputedStyle(document.body).backgroundColor);
    if (g < 0) g = bright(getComputedStyle(document.documentElement).backgroundColor);
    at.boxes.forEach(function (b) { if (b[0] <= a.x && b[2] >= a.x + a.w && b[1] <= a.y && b[3] >= a.y + a.h) { var q = bright(b[4]); g = q >= 0 ? q : b[4] ? g : -2; } });
    if (g < 0) { var ink = bright(getComputedStyle(h).color); if (ink < 0) { var p = h.parentElement.querySelector('p'); ink = p ? bright(getComputedStyle(p).color) : 0; } g = ink > 150 ? g < -1 ? 100 : 20 : 255; }
    return g;
  }
  function title() {
    var all = document.querySelectorAll('h1');
    for (var i = 0; i < all.length; i++) if (all[i].getClientRects().length && all[i].getBoundingClientRect().width > 60) return all[i];
    return null;
  }
  // What is on the page near the title: things to keep clear of, and boxes to stay inside or outside of.
  function look(limit) {
    var solid = [], boxes = [], sy = window.scrollY, range = document.createRange();
    (function walk(el) {
      for (var n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) {
          if (!/\S/.test(n.data)) continue;
          range.selectNodeContents(n);
          var q = range.getClientRects();
          for (var i = 0; i < q.length; i++) solid.push([q[i].left - 22, q[i].top + sy - 12, q[i].right + 22, q[i].bottom + sy + 12]);
        } else if (n.nodeType === 1 && n !== svg && !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(n.tagName)) {
          var s = getComputedStyle(n);
          if (s.display === 'none' || s.visibility === 'hidden' || s.pointerEvents === 'none' && s.position === 'fixed') continue;
          var r = n.getBoundingClientRect();
          if (s.position === 'fixed') continue;
          if (s.position === 'sticky' && r.height && r.width < window.innerWidth * 0.6) { var tr = n.parentElement.getBoundingClientRect(); solid.push([r.left - 16, tr.top + sy, r.right + 16, tr.bottom + sy]); }
          if (r.height && r.top + sy > limit) continue;
          if (/^(svg|IMG|CANVAS|VIDEO|IFRAME|INPUT|SELECT|TEXTAREA|BUTTON|HR)$/.test(n.tagName)) {
            if (r.width * r.height > 16 && s.pointerEvents !== 'none') solid.push([r.left - 16, r.top + sy - 12, r.right + 16, r.bottom + sy + 12]);
            if (n.tagName !== 'BUTTON') continue;
          } else if (r.width && r.height && s.display !== 'inline' && (parseFloat(s.borderTopWidth) + parseFloat(s.borderBottomWidth) + parseFloat(s.borderRightWidth) > 0 ||
            s.backgroundImage !== 'none' || s.boxShadow !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor))) {
            boxes.push([r.left, r.top + sy, r.right, r.bottom + sy, s.backgroundImage === 'none' ? s.backgroundColor : '']);
          }
          walk(n);
        }
      }
    })(document.body);
    return { solid: solid, boxes: boxes };
  }
  function clear(at, x, y, X, Y) {
    var i, b;
    for (i = 0; i < at.solid.length; i++) { b = at.solid[i]; if (b[0] < X && b[2] > x && b[1] < Y && b[3] > y) return false; }
    for (i = 0; i < at.boxes.length; i++) {
      b = at.boxes[i];
      if (b[0] < X && b[2] > x && b[1] < Y && b[3] > y && !(b[0] <= x - 10 && b[2] >= X + 10 && b[1] <= y - 8 && b[3] >= Y + 8) && !(b[0] <= 0 && b[2] >= X && b[1] <= y && b[3] >= Y)) return false;
    }
    return true;
  }
  function place(h) {
    var r = h.getBoundingClientRect(), top = r.top + window.scrollY, W = document.documentElement.clientWidth;
    var at = look(top + 760), edges = [W - 28];
    at.boxes.forEach(function (b) { if (b[2] < W - 28 && b[1] < top + 60 && b[3] > top && b[2] - b[0] > 500) edges.push(b[2] - 24); });
    // the right edge of the column the title sits in
    for (var p = h.parentElement; p && p !== document.body; p = p.parentElement) { var q = p.getBoundingClientRect(); if (q.width > 700 && q.right < W - 28) { edges.push(q.right); break; } }
    edges.sort(function (a, b) { return a - b; });
    for (var k = 0; k < SHAPES.length; k++) {
      for (var j = 0; j < SHAPES[k][3].length; j++) {
        var w = SHAPES[k][3][j], t = w / SHAPES[k][2];
        for (var y = Math.max(56, top - 90); y <= top + (k ? 260 : 150); y += 10)
          for (var e = 0; e < edges.length; e++)
            if (edges[e] - w > r.left + 200 && clear(at, edges[e] - w, y, edges[e], y + t)) return { s: SHAPES[k], x: edges[e] - w, y: y, w: w, h: t, at: at };
      }
    }
    return null;
  }
  // The notes. Each list is for the pages whose address starts with its key; a
  // note that points at the page itself is passed over.
  var NOTES = [
    ['/booksummaries/', ['Finished this one? <a href="/BookSummaries/">The Reading Room</a> has the rest.', 'Met a word you do not know? <a href="/impactlex/">Look it up in ImpactLex</a>.']],
    ['/deepdives', ['Short of time? <a href="/blog.html">The blog</a> has ten-minute reads.', 'Met a word you do not know? <a href="/impactlex/">Look it up in ImpactLex</a>.']],
    ['/blog', ['Want to go further? <a href="/DeepDives/">Deep Dives</a> collect the readings.', 'Rather practise? <a href="/Labs/">Open a Studio</a>.']],
    ['/handouts', ['Teaching this? <a href="/teach.html">See what else is ready to use</a>.', 'Want the longer version? <a href="/101-courses/">The 101 series</a> has slides.']],
    ['/courses', ['In a hurry? <a href="/101-courses/">The 101 series</a> is shorter.', 'Met a word you do not know? <a href="/impactlex/">Look it up in ImpactLex</a>.']],
    ['/101-courses', ['Ready for more? <a href="/courses/">The flagship courses</a> go deeper.', 'Rather play? <a href="/game-library.html">Try a game</a>.']],
    ['/law-guides', ['Need the text of the Act? <a href="/products.html#bare-acts">Annotated laws</a> are on sale.', 'Following a case? <a href="/law-guides/development-law-docket.html">See the docket</a>.']],
    ['/products', ['Not sure yet? <a href="/courses/">The courses behind these notes are free</a>.', 'Buying for a team? <a href="/contact.html">Write to us</a>.']],
    ['', ['Not sure where to start? <a href="/courses/">Look through the courses</a>.', 'Looking for a number? <a href="/explorers.html">Open the data explorers</a>.']]
  ];
  var notes = [];
  function here(href) { return href.replace(/#.*/, '').replace(/index\.html$/, '').toLowerCase() === location.pathname.replace(/index\.html$/, '').toLowerCase(); }
  function annotate(first) {
    notes.forEach(function (n) { n.remove(); }); notes = [];
    if (window.innerWidth < 1100 || document.getElementsByTagName('*').length > 9000 || document.querySelector('main form[data-netlify], .bnote')) return;
    var path = location.pathname.toLowerCase();
    // nothing beside a policy, a payment or a sign-in
    if (/polic|terms|refund|disclaimer|grievance|data-protection|premium|upgrade|login|signup|password|account|certificate|offline|status|issues|404/.test(path)) return;
    var say = NOTES.filter(function (n) { return path.indexOf(n[0]) === 0; })[0][1]
      .filter(function (s) { return !here(s.match(/href="([^"]+)"/)[1]); });
    var foot = document.querySelector('footer, .im-footer, .site-footer'), sy = window.scrollY;
    var end = foot ? foot.getBoundingClientRect().top + sy : document.documentElement.scrollHeight, W = document.documentElement.clientWidth;
    var h = title(), y = Math.max(h ? h.getBoundingClientRect().bottom + sy + 420 : 640, first ? first.y + first.h + 360 : 0);
    if (!say.length || end - y < 500) return;
    var all = look(Infinity), main = 0, w = 220, t = 236;
    all.solid.forEach(function (b) { if (b[1] > y && b[3] < end) main = Math.max(main, Math.min(b[2] - 22, W - 28)); });
    var rights = [main, W - 28].filter(function (r, i, a) { return a.indexOf(r) === i; });
    for (; y + t < end - 120 && say.length; y += 24) {
      var near = { solid: all.solid.filter(function (b) { return b[3] > y - 40 && b[1] < y + t + 40; }), boxes: all.boxes.filter(function (b) { return b[3] > y - 40 && b[1] < y + t + 40; }) };
      // there has to be text beside the gap, or the note would sit in the middle of nothing
      if (!near.solid.some(function (b) { return b[1] < y + t * 0.4 && b[3] > y + 20; }) || !near.solid.some(function (b) { return b[1] < y + t && b[3] > y + t * 0.7; })) continue;
      for (var i = 0; i < rights.length; i++) {
        var a = { x: rights[i] - w, y: y, w: w, h: t };
        if (a.x < W * 0.5 || !clear(near, a.x - 16, y - 16, rights[i], y + t + 16)) continue;
        var g = h ? ground(near, a, h) : 255;
        if (g > 50 && g <= 200) continue;
        note(a, say.shift(), g > 200); y += Math.max(1300, window.innerHeight * 1.5); break;
      }
    }
  }
  function note(a, words, light) {
    var el = document.createElement('aside'), b = offset(), ink = PAIR.replace('VA', light ? '#7DD3FC' : '#0369A1').replace('VB', light ? '#C7D2FE' : '#4F46E5');
    el.className = 'im-note'; el.setAttribute('aria-label', 'Where to go next');
    el.style.cssText = 'left:' + (a.x - b.left) + 'px;top:' + (a.y - window.scrollY - b.top) + 'px;width:' + a.w + 'px;color:' + (light ? '#0F172A' : '#F1F5F9');
    el.innerHTML = '<svg viewBox="24 60 326 308" width="158" height="149" fill="none" stroke-width="2.4" aria-hidden="true" focusable="false">' + ink + '</svg><p>' + words + '</p>';
    el.querySelector('a').style.color = light ? '#075985' : '#7DD3FC';
    document.body.appendChild(el); notes.push(el);
  }
  function offset() { return getComputedStyle(document.body).position !== 'static' ? document.body.getBoundingClientRect() : { left: 0, top: -window.scrollY }; }
  function draw() {
    if (svg) { svg.remove(); svg = null; }
    notes.forEach(function (n) { n.style.display = 'none'; });
    annotate(window.innerWidth < 1100 || OWN ? null : pair());
  }
  function pair() {
    var h = title(), a = h && place(h);
    if (!a) return null;
    var g = ground(a.at, a, h), ink = a.s[1];
    // light ground, dark ground (both as on the homepage), and a coloured band, where only white reads
    ink = g > 170 ? ink.replace('VA', '#7DD3FC').replace('VB', '#C7D2FE') : g < 50 ? ink.replace('VA', '#0369A1').replace('VB', '#4F46E5') : ink.replace(/VA|VB/g, 'rgba(255,255,255,.55)').replace(/#0EA5E9|#10B981/g, '#fff');
    var base = document.body, b = offset();
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', a.s[0]);
    svg.setAttribute('class', 'im-planes');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.style.cssText = 'position:absolute;display:block;margin:0;z-index:0;pointer-events:none;left:' + (a.x - b.left) + 'px;top:' + (a.y - window.scrollY - b.top) + 'px;width:' + a.w + 'px;height:' + a.h + 'px';
    svg.innerHTML = ink;
    base.appendChild(svg);
    return a;
  }
  function soon() { clearTimeout(timer); timer = setTimeout(draw, 180); }
  function start() {
    var css = document.createElement('style');
    css.textContent = '.im-note{position:absolute;z-index:1;margin:0;padding:0;background:none;border:0}.im-note svg{display:block;margin:0 0 8px}' +
      ".im-note p{margin:0;font:400 1.08rem/1.45 Amaranth,Inter,sans-serif;color:inherit;text-align:left;text-wrap:balance}.im-note a{text-decoration:underline;text-underline-offset:3px}" +
      '@media print{.im-planes,.im-note{display:none!important}}';
    document.head.appendChild(css);
    draw();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
    addEventListener('resize', soon);
    if (window.ResizeObserver) new ResizeObserver(soon).observe(document.body);
    new MutationObserver(soon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
