/* Visualization Cookbook: choose a recipe, rename its file and columns, copy it. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var list = $('ckList'), code = $('ckCode'), book = $('ckBook'), ing = $('ckIng');
  if (!list || !code) return;
  var rows = [].slice.call(list.children), R = [], by = {}, cur = null, q = '', c = '', names = {};
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
  var link = function (li) { return li.querySelector('a'); };
  var idOf = function (li) { return link(li).getAttribute('href').slice(1); };
  var PRE = 'import numpy as np\nimport pandas as pd\nimport seaborn as sns\nimport matplotlib.pyplot as plt\n';
  var STY = $('ckStyle').textContent.trim();

  /* A name can be changed only where the code quotes it whole, with no other text in the quotes. */
  function parts(r) {
    var out = [], file = /'([\w\/-]+\.csv)'/.exec(r.code);
    if (file) out.push({ k: file[1], label: 'File' });
    r.columns.forEach(function (n) {
      if (r.code.indexOf("'" + n + "'") > -1) out.push({ k: n, label: n.replace(/_/g, ' ') });
    });
    return out;
  }
  var clean = function (v) { return v.replace(/[\\'\n]/g, '').trim(); };

  var TOK = /('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(#[^\n]*)|\b(import|as|from|for|in|if|else|def|return|lambda|not|and|or|True|False|None)\b|\b(\d+(?:\.\d+)?)\b/g;
  function paint(html) {
    var src = html ? PRE + '\n' + cur.code : cur.code, out = '', at = 0, m; TOK.lastIndex = 0;
    while ((m = TOK.exec(src))) {
      out += html ? esc(src.slice(at, m.index)) : src.slice(at, m.index); at = TOK.lastIndex;
      if (m[1]) {
        var inner = m[1].slice(1, -1), v = names[inner];
        if (v && v !== inner) out += html ? '<span class="s">\'<mark>' + esc(v) + '</mark>\'</span>' : "'" + v + "'";
        else out += html ? '<span class="s">' + esc(m[1]) + '</span>' : m[1];
      } else out += html ? '<span class="' + (m[2] ? 'c' : m[3] ? 'w' : 'n') + '">' + esc(m[0]) + '</span>' : m[0];
    }
    return out + (html ? esc(src.slice(at)) : src.slice(at));
  }

  function show(id, move) {
    var r = by[id]; if (!r) return;
    cur = r; names = {};
    var li = rows.filter(function (x) { return idOf(x) === id; })[0];
    rows.forEach(function (x) { if (x === li) link(x).setAttribute('aria-current', 'true'); else link(x).removeAttribute('aria-current'); });
    $('ckKind').textContent = li.dataset.kind + ', ' + li.querySelector('small').textContent;
    $('ckName').textContent = r.title;
    var im = $('ckImg'); im.src = '/assets/images/cookbook/' + r.id + '.webp'; im.width = r.size[0]; im.height = r.size[1]; im.alt = r.shows;
    $('ckShows').textContent = r.shows; $('ckTip').textContent = r.tip;
    ing.innerHTML = parts(r).map(function (p) {
      return '<label>' + esc(p.label) + '<input type="text" spellcheck="false" autocapitalize="off" autocomplete="off" data-k="' + esc(p.k) + '" value="' + esc(p.k) + '"></label>';
    }).join('');
    code.innerHTML = paint(true);
    var top = li.offsetTop - list.offsetTop;
    if (!li.hidden && (top < list.scrollTop || top + li.offsetHeight > list.scrollTop + list.clientHeight)) list.scrollTop = top - 60;
    if (move) {
      if (book.getBoundingClientRect().top < 0 || book.getBoundingClientRect().top > innerHeight * .5) $('ckName').scrollIntoView({ block: 'center' });
      $('ckName').focus({ preventScroll: true });
    }
  }
  function go(id, move) { if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id); show(id, move); }

  ing.addEventListener('input', function (e) {
    var k = e.target.dataset.k, v = clean(e.target.value);
    names[k] = v; e.target.classList.toggle('on', !!v && v !== k);
    code.innerHTML = paint(true);
  });

  function filter() {
    var words = $('ckSearch').value.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
    rows.forEach(function (li) {
      var t = link(li).textContent.toLowerCase() + ' ' + li.dataset.k;
      var ok = (!q || li.dataset.q === q) && (!c || li.dataset.c === c) && words.every(function (w) { return t.indexOf(w) > -1; });
      li.hidden = !ok; if (ok) n++;
    });
    $('ckCount').textContent = n ? n + (n === 1 ? ' recipe' : ' recipes') : 'No recipe matches. Try a shorter word, such as wage or school.';
    list.scrollTop = 0;
    return rows.filter(function (li) { return !li.hidden; });
  }
  function press(v) { [].forEach.call(document.querySelectorAll('.cb-q button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }

  document.querySelector('.cb-q').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    q = b.dataset.v; c = ''; $('ckSearch').value = ''; press(q);
    var v = filter(); if (v.length && v.every(function (li) { return idOf(li) !== cur.id; })) go(idOf(v[0]));
  });
  $('ckSearch').addEventListener('input', filter);
  document.querySelector('.cb-guide').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    q = ''; c = b.dataset.c; $('ckSearch').value = ''; press('');
    var v = filter(); go(idOf(v[0]));
    document.querySelector('.cb').scrollIntoView(); link(v[0]).focus({ preventScroll: true });
  });
  list.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); go(a.getAttribute('href').slice(1), true);
  });
  function turn(d) {
    var v = rows.filter(function (li) { return !li.hidden; }); if (!v.length) v = rows;
    var i = v.findIndex(function (li) { return idOf(li) === cur.id; });
    go(idOf(v[i < 0 ? 0 : (i + d + v.length) % v.length]), true);
  }
  $('ckPrev').addEventListener('click', function () { turn(-1); });
  $('ckNext').addEventListener('click', function () { turn(1); });

  $('ckCopy').addEventListener('click', function () {
    var b = this, t = paint(false);
    t = PRE + ($('ckSty').checked ? '\n' + STY + '\n' : '') + '\n' + t;
    var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy the recipe'; }, 1800); };
    var old = function () {
      var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select();
      var ok = document.execCommand('copy'); a.remove(); if (ok) done(); else b.textContent = 'Select the code and copy it';
    };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, old); else old();
  });

  fetch('/data/viz-cookbook.json').then(function (r) { return r.json(); }).then(function (d) {
    R = d; R.forEach(function (r) { by[r.id] = r; });
    var h = decodeURIComponent(location.hash.slice(1));
    show(by[h] ? h : idOf(rows.filter(function (li) { return link(li).hasAttribute('aria-current'); })[0]), !!by[h]);
    addEventListener('hashchange', function () { var x = decodeURIComponent(location.hash.slice(1)); if (by[x]) show(x, true); });
  });
})();
