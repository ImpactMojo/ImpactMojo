/* The poster wall: choose a problem or a series, and open a poster at full size. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var wall = $('#wall'), one = $('#one'), flat = $('ul', one), box = $('#full'), nav = $('.ask-nav');
  if (!wall || !box || !box.showModal) return;
  var groups = all('section', wall), every = $('.all', nav), now = $('#now');
  var homes = all('.wall>li', wall).map(function (li) { return { li: li, ul: li.parentNode }; });
  var at = null, from = null;

  function home() { homes.forEach(function (h) { h.ul.appendChild(h.li); }); }
  function mark(link) {
    all('a', nav).forEach(function (a) { if (a === link) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    every.hidden = !link;
  }
  function say(n) { now.textContent = n + ' posters shown'; }
  function showAll() { home(); one.hidden = true; wall.hidden = false; groups.forEach(function (g) { g.hidden = false; }); mark(null); say(homes.length); }
  function showGroup(link) {
    home(); one.hidden = true; wall.hidden = false;
    var id = link.getAttribute('href').slice(1);
    groups.forEach(function (g) { g.hidden = g.id !== id; });
    mark(link); say(all('.wall>li', document.getElementById(id)).length);
  }
  function showSeries(s, link) {
    home();
    homes.map(function (h) { return h.li; }).filter(function (li) { return li.id.indexOf('p' + s + '-') === 0; })
      .sort(function (a, b) { return a.id.split('-')[1] - b.id.split('-')[1]; })
      .forEach(function (li) { flat.appendChild(li); });
    $('h2', one).textContent = $('b', link).textContent;
    $('.note', one).textContent = $('p', link.parentNode).textContent;
    wall.hidden = true; one.hidden = false;
    mark(null); every.hidden = false; say(flat.children.length);
  }
  nav.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    if (a === every || a.hasAttribute('aria-current')) { showAll(); if (a === every) $('a', nav).focus(); } else showGroup(a);
  });
  $('.ser').addEventListener('click', function (e) {
    var a = e.target.closest('a[data-s]');
    if (!a) return;
    e.preventDefault(); showSeries(a.dataset.s, a);
    $('h2', one).focus({ preventScroll: true }); one.scrollIntoView();
  });

  function shown() { return homes.length ? all('.wall>li').filter(function (li) { return li.offsetParent; }) : []; }
  function put(li) {
    at = li;
    var list = shown(), i = list.indexOf(li), a = $('a', li), h = li.closest('section').querySelector('h2').textContent;
    var img = $('.f-img img'), t = $('b', a).textContent;
    img.src = a.getAttribute('href'); img.alt = 'Poster: ' + t;
    size(false);
    $('#f-h').textContent = t;
    $('.f-blurb').textContent = $('p', li).textContent;
    $('.f-pos').textContent = (i + 1) + ' of ' + list.length + '. ' + h;
    var more = $('.f-more'); more.textContent = '';
    all('ul,.so', li).forEach(function (x) { var c = x.cloneNode(true); c.hidden = false; more.appendChild(c); });
    var d = $('.f-dl'); d.href = a.getAttribute('href'); d.setAttribute('download', li.dataset.dl);
    $('.f-pic').scrollTop = 0; $('.f-txt').scrollTop = 0; box.scrollTop = 0;
    var next = list[i + 1]; if (next) new Image().src = $('a', next).getAttribute('href');
    history.replaceState(null, '', '#s' + li.id.slice(1));
  }
  function open(li) { from = $('a', li); if (!box.open) box.showModal(); put(li); $('.f-next').focus({ preventScroll: true }); }
  function step(n) { var l = shown(); put(l[(l.indexOf(at) + n + l.length) % l.length]); }
  function size(on) { var b = $('.f-img'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Fit the poster to the screen' : 'Enlarge the poster'); }
  document.getElementById('main-content').addEventListener('click', function (e) {
    var a = e.target.closest('.wall a');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault(); open(a.parentNode);
  });
  $('.f-next').onclick = function () { step(1); };
  $('.f-back').onclick = function () { step(-1); };
  $('.f-shut').onclick = function () { box.close(); };
  $('.f-img').onclick = function () { size(this.getAttribute('aria-pressed') !== 'true'); };
  box.addEventListener('keydown', function (e) {
    if ($('.f-img').getAttribute('aria-pressed') === 'true') return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  box.addEventListener('close', function () {
    history.replaceState(null, '', location.pathname + location.search);
    var a = at ? $('a', at) : from;
    if (a) a.focus({ preventScroll: at && $('a', at) === from });
  });

  /* Older links: #s3 is a series, #s3-4 and #4 (in the first series) a poster. */
  var m = /^#(?:s?(\d+)-)?(\d+)$/.exec(location.hash), s = /^#s(\d+)$/.exec(location.hash);
  if (s && $('.ser a[data-s="' + s[1] + '"]')) showSeries(s[1], $('.ser a[data-s="' + s[1] + '"]'));
  else if (m) { var li = document.getElementById('p' + (m[1] || 1) + '-' + m[2]); if (li) open(li); }
})();
