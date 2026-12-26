// Lays the notes of /field-notes/ out on the facing pages of a notebook. Every
// note is already in the page as an <article>; without this script they are one
// long ruled page. Kept notes stay in this browser (localStorage 'im-notes-kept').
(function () {
  'use strict';
  var book = document.getElementById('book'), all = document.getElementById('all');
  if (!book || !all) return;
  var notes = [].slice.call(all.querySelectorAll('.n'));
  var $ = function (id) { return document.getElementById(id); };
  var q = $('fnq'), where = $('where'), prev = $('prev'), next = $('next'), turn = document.querySelector('.turn');
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  var still = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 1000px)');
  var LINE = 32, tab = 'all', pages = [[]], at = 0, busy = false;
  var kept = [];
  try { kept = JSON.parse(localStorage.getItem('im-notes-kept') || '[]'); } catch (e) {}
  var texts = new Map(notes.map(function (n) { return [n, n.querySelector('.tx').textContent]; }));
  var hay = new Map(notes.map(function (n) {
    var c = n.cloneNode(true); c.querySelector('.ac').remove(); return [n, c.textContent.replace(/\s+/g, ' ').toLowerCase()];
  }));
  all.remove();
  var spread = document.createElement('div'); spread.className = 'spread';
  var rings = document.createElement('div'); rings.className = 'rings'; rings.setAttribute('aria-hidden', 'true'); rings.innerHTML = new Array(13).join('<i></i>');
  book.append(spread, rings);
  turn.hidden = false;

  function chosen() {
    var w = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return notes.filter(function (n) {
      if (tab === 'kept' ? kept.indexOf(n.id) < 0 : tab !== 'all' && n.dataset.t !== tab) return false;
      return w.every(function (x) { return hay.get(n).indexOf(x) >= 0; });
    });
  }
  function mark(n) {
    var tx = n.querySelector('.tx'), t = texts.get(n), w = q.value.trim();
    tx.textContent = t;
    if (w.length < 3) return;
    var i = t.toLowerCase().indexOf(w.toLowerCase());
    if (i < 0) return;
    var m = document.createElement('mark'); m.textContent = t.slice(i, i + w.length);
    tx.replaceChildren(t.slice(0, i), m, t.slice(i + w.length));
  }
  function sheet(list, num) {
    var p = document.createElement('div'); p.className = 'pg';
    list.forEach(function (n) { p.appendChild(n); });
    if (num) { var s = document.createElement('span'); s.className = 'pn'; s.setAttribute('aria-hidden', 'true'); s.textContent = num; p.appendChild(s); }
    return p;
  }
  // Fill pages by measured height; each note takes a whole number of rules.
  function layout() {
    var list = chosen(), cap = wide.matches ? 736 - 64 : Infinity, per = wide.matches ? 99 : 3;
    spread.replaceChildren(sheet([]), sheet([]));
    pages = []; var cur = [], used = 0, probe = spread.children[1];
    if (!wide.matches) spread.lastChild.remove(), probe = spread.firstChild;
    list.forEach(mark);
    list.forEach(function (n) { n.style.marginBottom = ''; probe.appendChild(n); });
    var hs = list.map(function (n) { return n.offsetHeight; });
    list.forEach(function (n, i) {
      var h = Math.ceil((hs[i] + 20) / LINE) * LINE;
      n.style.marginBottom = (h - hs[i]) + 'px';
      if (cur.length && (used + hs[i] > cap || cur.length >= per)) { pages.push(cur); cur = []; used = 0; }
      cur.push(n); used += h;
    });
    if (cur.length || !pages.length) pages.push(cur);
    return list;
  }
  function step() { return wide.matches ? 2 : 1; }
  function draw() {
    var a = at, out = [];
    for (var i = 0; i < step(); i++) out.push(sheet(pages[a + i] || [], pages[a + i] && pages[a + i].length ? a + i + 1 : ''));
    if (!pages[0].length) {
      var p = document.createElement('p'); p.className = 'none';
      p.textContent = tab === 'kept' && !kept.length ? 'Nothing kept yet. Press Keep under a note and it will be waiting here when you come back.' : 'No note uses those words. Try a place, or a shorter word.';
      out[0].prepend(p);
    }
    spread.replaceChildren.apply(spread, out);
    var last = Math.min(a + step(), pages.length);
    where.textContent = (last > a + 1 ? 'Pages ' + (a + 1) + ' and ' + last : 'Page ' + (a + 1)) + ' of ' + pages.length;
    prev.disabled = a <= 0; next.disabled = a + step() >= pages.length;
  }
  function go(to) {
    to = Math.max(0, Math.min(to, pages.length - 1)); if (step() === 2) to -= to % 2;
    if (to === at || busy) return;
    var fwd = to > at;
    if (still.matches || !wide.matches) { at = to; draw(); if (!wide.matches) book.scrollIntoView({ block: 'start' }); return; }
    busy = true;
    var old = [].map.call(spread.children, function (p) { return p.cloneNode(true); });
    at = to; draw();
    var now = spread.children, leaf = document.createElement('div'); leaf.className = 'leaf ' + (fwd ? 'f' : 'b'); leaf.setAttribute('aria-hidden', 'true'); leaf.inert = true;
    var front = fwd ? old[1] : old[0], back = (fwd ? now[0] : now[1]).cloneNode(true), under = fwd ? old[0] : old[1];
    [front, back, under].forEach(function (p) { p.querySelectorAll('[id]').forEach(function (e) { e.removeAttribute('id'); }); });
    // The page that stays put until the leaf lands on it.
    var hold = document.createElement('div'); hold.className = 'leaf ' + (fwd ? 'b' : 'f'); hold.style.zIndex = 3; hold.style.transition = 'none'; hold.setAttribute('aria-hidden', 'true'); hold.inert = true; hold.appendChild(under);
    back.classList.add('back'); leaf.append(front, back); spread.append(hold, leaf);
    side(front, !fwd); side(back, fwd); side(under, fwd);
    leaf.getBoundingClientRect(); leaf.classList.add('go');
    var end = function () { if (!busy) return; busy = false; leaf.remove(); hold.remove(); };
    leaf.addEventListener('transitionend', end); setTimeout(end, 750);
  }
  function side(p, left) { p.classList.add(left ? 'L' : 'R'); }
  function redo(keep) {
    var first = keep && pages[at] && pages[at][0];
    layout(); at = 0;
    if (first) pages.forEach(function (p, i) { if (p.indexOf(first) >= 0) at = i - (step() === 2 ? i % 2 : 0); });
    draw();
  }
  function setTab(t) { tab = t; tabs.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tab === t); }); redo(); }
  function open(id) {
    var n = notes.filter(function (x) { return x.id === id; })[0]; if (!n) return;
    if (!pages.some(function (p) { return p.indexOf(n) >= 0; })) { q.value = ''; setTab('all'); }
    pages.forEach(function (p, i) { if (p.indexOf(n) >= 0) at = i - (step() === 2 ? i % 2 : 0); });
    draw(); n.scrollIntoView({ block: 'center' });
  }
  function count() {
    tabs[tabs.length - 1].querySelector('i').textContent = kept.length;
    notes.forEach(function (n) { var b = n.querySelector('[data-do=keep]'), on = kept.indexOf(n.id) >= 0; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Kept' : 'Keep'; });
  }
  function say(b, t, s) { b.textContent = s; setTimeout(function () { b.textContent = t; }, 1600); }
  function clip(b, text, name) {
    if (!navigator.clipboard) return say(b, name, 'Not copied');
    navigator.clipboard.writeText(text).then(function () { say(b, name, 'Copied'); }, function () { say(b, name, 'Not copied'); });
  }
  spread.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var n = b.closest('.n'), link = 'https://www.impactmojo.in/field-notes/#' + n.id;
    if (b.dataset.tag) { q.value = b.dataset.tag; tab = 'all'; setTab('all'); return; }
    if (b.dataset.do === 'keep') {
      var i = kept.indexOf(n.id); if (i < 0) kept.push(n.id); else kept.splice(i, 1);
      try { localStorage.setItem('im-notes-kept', JSON.stringify(kept)); } catch (x) {}
      count(); if (tab === 'kept') redo(true);
    } else if (b.dataset.do === 'link') clip(b, link, 'Link');
    else {
      var s = n.querySelector('.src');
      clip(b, texts.get(n) + '\n\n' + (s ? s.textContent + ' ' + s.querySelector('a').href + '\n' : '') + 'ImpactMojo Field Notes, note ' + n.id.slice(5) + ': ' + link, 'Copy');
    }
  });
  tabs.forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.tab); }); });
  prev.addEventListener('click', function () { go(at - step()); });
  next.addEventListener('click', function () { go(at + step()); });
  $('fnany').addEventListener('click', function () { if (pages.length > step()) { var t = at; while (t - t % step() === at) t = Math.floor(Math.random() * pages.length); go(t); } book.scrollIntoView({ block: 'nearest' }); });
  var wait; q.addEventListener('input', function () { clearTimeout(wait); wait = setTimeout(function () { redo(); }, 140); });
  document.addEventListener('keydown', function (e) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') go(at + step()); else if (e.key === 'ArrowLeft') go(at - step());
  });
  var x0 = null; spread.addEventListener('touchstart', function (e) { x0 = e.touches[0]; }, { passive: true });
  spread.addEventListener('touchend', function (e) { if (!x0) return; var d = e.changedTouches[0].clientX - x0.clientX, v = e.changedTouches[0].clientY - x0.clientY; x0 = null; if (Math.abs(d) > 60 && Math.abs(v) < 50) go(at + (d < 0 ? step() : -step())); }, { passive: true });
  var w0 = innerWidth; addEventListener('resize', function () { if (innerWidth !== w0) { w0 = innerWidth; clearTimeout(wait); wait = setTimeout(function () { redo(true); }, 160); } });
  function start() { count(); redo(); if (/^#note-\d+$/.test(location.hash)) open(location.hash.slice(1)); }
  addEventListener('hashchange', function () { if (/^#note-\d+$/.test(location.hash)) open(location.hash.slice(1)); });
  start();
  if (document.fonts && document.fonts.ready) Promise.all([document.fonts.load('400 19px Kalam'), document.fonts.load('400 16px "Special Elite"')]).then(function () { redo(true); if (location.hash) open(location.hash.slice(1)); });
})();
