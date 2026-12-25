(function () {
  var d = document, I = function (i) { return d.getElementById(i); }, $ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var TAGS = @@TAGS@@, LIST = @@LIST@@, NEAR = @@NEAR@@, TYPES = @@TYPES@@;
  var STATUS = { live: 'Active', beta: 'Beta', 'coming-soon': 'Coming soon' };
  var items = [], byId = {}, picked = [], kind = '', limit = 25;
  var G = d.querySelector('.graph'), q = I('dq'), cat = I('dcat'), type = I('dtype'), sort = I('dsort'), free = I('dfree');

  /* spotlight:begin */
  /* Three live entries. Up to two come from the entries added in the last
     RECENT_DAYS, newest first, rotating when there are more than two; the
     rest from everything older, rotating one step a day. The day is the
     Indian calendar day, so every visitor sees the same three. An entry with
     no `added` date is older by definition: dates are recorded only from the
     point they could be proven. */
  var RECENT_DAYS = 45;
  function istDay(ms) { return Math.floor((ms + 19800000) / 86400000); }
  function pickSpotlight(all, nowMs) {
      var today = istDay(nowMs);
      var live = all.filter(function(i) { return i.status === 'live' && i.url; });
      var fresh = live.filter(function(i) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(i.added || '')) return false;
          var age = today - istDay(Date.parse(i.added + 'T00:00:00Z'));
          return age >= 0 && age <= RECENT_DAYS;
      }).sort(function(a, b) { return a.added < b.added ? 1 : a.added > b.added ? -1 : (a.id < b.id ? -1 : 1); });
      var rest = live.filter(function(i) { return fresh.indexOf(i) < 0; })
          .sort(function(a, b) { return a.id < b.id ? -1 : 1; });
      var out = [];
      var nFresh = Math.min(2, fresh.length);
      for (var k = 0; k < nFresh; k++) {
          out.push({ item: fresh[(today * 2 + k) % fresh.length], fresh: true });
      }
      var seen = {};
      out.forEach(function(o) { seen[o.item.id] = true; });
      var step = 0;
      while (out.length < 3 && step < live.length) {
          var pool = rest.length ? rest : fresh;
          var cand = pool[(today * 3 + step) % pool.length];
          step++;
          if (!seen[cand.id]) { seen[cand.id] = true; out.push({ item: cand, fresh: false }); }
      }
      return out;
  }
  /* spotlight:end */

  function press(sel, on) { $(sel).forEach(function (b) { b.setAttribute('aria-pressed', !!on(b)); }); }
  function tagButton(t) { return '<button type="button" class="tag" data-h="' + t + '" aria-pressed="' + (picked.indexOf(t) > -1) + '">#' + t + '</button>'; }
  function row(x) {
    return '<li><a class="t" href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.name) + '</a><p class="d">' + esc(x.about) + '</p><div class="m"><span>' + esc(x.source || '') + '</span>' +
      (x.free ? '' : '<span class="paid">Paid</span>') + x.hash.slice(0, 5).map(tagButton).join('') +
      '<button type="button" class="tag more" data-id="' + esc(x.id) + '" aria-label="Details of ' + esc(x.name) + '">Details</button></div></li>';
  }
  function found() {
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    var out = items.filter(function (x) {
      return (!kind || x.kind === kind) && (!cat.value || x.cat === cat.value) && (!type.value || x.type === type.value) && (!free.checked || x.free) &&
        picked.every(function (p) { return x.hash.indexOf(p) > -1; }) && words.every(function (w) { return x.text.indexOf(w) > -1; });
    });
    if (sort.value === 'az') out.sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
    if (sort.value === 'new') out = out.map(function (x, i) { return [x, i]; }).sort(function (a, b) {
      var m = a[0].added || '', n = b[0].added || ''; return m < n ? 1 : m > n ? -1 : a[1] - b[1];
    }).map(function (p) { return p[0]; });
    return out;
  }
  function draw() {
    var R = found(), narrowed = kind || cat.value || type.value || free.checked || picked.length || q.value.trim();
    I('dcnt').textContent = !narrowed ? R.length + ' entries' + (sort.value ? '' : ', South Asia first') : R.length ? R.length + (R.length === 1 ? ' entry' : ' entries')
      : 'Nothing matches all of that. Take one hashtag off, or try a shorter word.';
    I('dclear').hidden = !(narrowed || sort.value);
    I('ents').innerHTML = R.slice(0, limit).map(row).join('');
    I('dmore').hidden = R.length <= limit;
    map();
  }
  function map() {
    var near = {};
    press('.nd,#vtags .tag', function (n) { return picked.indexOf(n.dataset.h) > -1; });
    G.classList.toggle('on', picked.length > 0);
    picked.forEach(function (p) { near[p] = 1; });
    $('line', G).forEach(function (l) {
      var on = picked.indexOf(l.dataset.a) > -1 || picked.indexOf(l.dataset.b) > -1;
      l.classList.toggle('near', on);
      if (on) near[l.dataset.a] = near[l.dataset.b] = 1;
    });
    $('.nd', G).forEach(function (n) { n.classList.toggle('near', !!near[n.dataset.h]); });
    $('.nl', G).forEach(function (n) { n.classList.toggle('near', !!near[n.dataset.n]); });
    var box = I('picked'), last = picked[picked.length - 1];
    box.hidden = !picked.length;
    if (!last) return;
    var more = NEAR[last].filter(function (t) { return picked.indexOf(t) < 0; }).slice(0, 7);
    box.innerHTML = '<p><b>Showing</b>' + picked.map(function (p) {
      return '<button type="button" class="tag" aria-pressed="true" data-h="' + p + '" aria-label="Remove ' + p + '">#' + p + ' ×</button>'; }).join('') + '</p>' +
      (more.length && picked.length < 3 ? '<p>Goes with ' + more.map(tagButton).join('') + '</p>' : '');
  }
  function pick(t) {
    var i = picked.indexOf(t);
    if (i > -1) picked.splice(i, 1); else { picked.push(t); if (picked.length > 3) picked.shift(); }
    limit = 25; draw();
  }
  function view(v) {
    press('[data-vw]', function (b) { return b.dataset.vw === v; });
    I('vmap').hidden = v !== 'map'; I('vtags').hidden = v !== 'tags'; I('vtags').open = true;
  }
  function again() { limit = 25; draw(); }

  // ---- one entry, opened by its Details button or by dataverse.html#<its id>
  var box = I('dd');
  function details(x) {
    I('ddk').textContent = TYPES[x.type] + ', ' + x.catName;
    I('ddt').textContent = x.name; I('ddd').textContent = x.about;
    I('ddl').innerHTML = [['Source', x.source], ['Price', x.free ? 'Free' : 'Paid'], ['Status', STATUS[x.status] || STATUS.live], ['Tags', (x.tags || []).join(', ')]]
      .filter(function (r) { return r[1]; }).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('');
    I('ddv').href = x.url || '#'; I('ddv').hidden = !x.url || x.url === '#' || x.status === 'coming-soon';
    if (!box.open) box.showModal();
  }
  function fromHash() { var x = byId[decodeURIComponent(location.hash.slice(1))]; if (x) details(x); }
  I('ddx').onclick = function () { box.close(); };
  box.onclick = function (e) { if (e.target === box) box.close(); };
  box.addEventListener('close', function () { if (location.hash) history.replaceState(null, '', location.pathname + location.search); });

  function spotlight() {
    var picks = pickSpotlight(items, Date.now());
    if (!picks.length) return;
    I('spotlightGrid').innerHTML = picks.map(function (p) {
      var x = p.item;
      return '<li><button type="button" class="tryit" data-id="' + esc(x.id) + '"><b>' + esc(x.name) + '</b><span>' + esc(x.about) + '</span><small>' + (p.fresh ? 'New. ' : '') + esc(TYPES[x.type] + ', ' + x.catName) + '</small></button></li>';
    }).join('');
    I('spotlight').hidden = false;
  }
  function options(sel, list) { list.forEach(function (o) { sel.add(new Option(o[1] + ' (' + o[2] + ')', o[0])); }); }

  d.querySelector('main').addEventListener('click', function (e) {
    var t = e.target.closest('[data-h]'); if (t) return items.length && pick(t.dataset.h);
    t = e.target.closest('[data-id]'); if (t) return byId[t.dataset.id] && details(byId[t.dataset.id]);
    t = e.target.closest('[data-kd]'); if (t) { kind = t.dataset.kd; press('[data-kd]', function (b) { return b === t; }); return again(); }
    t = e.target.closest('[data-vw]'); if (t) view(t.dataset.vw);
  });
  $('.nd').forEach(function (n) { n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(n.dataset.h); } }); });
  // A narrow screen has no room for the map, so it offers the hashtags folded up.
  var narrow = matchMedia('(max-width:699px)');
  function fit() { if (narrow.matches) { view('tags'); I('vtags').open = false; } else view('map'); d.querySelector('.viewsw').hidden = narrow.matches; }
  narrow.addEventListener('change', fit); fit();

  fetch('/data/dataverse.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (data) {
    var all = {}, types = {}, cats = [];
    data.categories.forEach(function (c) {
      cats.push([c.id, c.name, c.items.length]);
      c.items.forEach(function (x) { x.cat = c.id; x.catName = c.name; all[x.id] = x; types[x.type] = (types[x.type] || 0) + 1; });
    });
    items = LIST.filter(function (l) { return all[l[0]]; }).map(function (l) {
      var x = byId[l[0]] = all[l[0]];
      x.kind = l[1]; x.hash = l[2].map(function (i) { return TAGS[i]; });
      x.about = x.description.replace(/\s*\u2014\s*/g, ', ');
      x.text = [x.name, x.description, x.source, x.hash.join(' '), (x.tags || []).join(' '), (x.tags || []).join(' ').replace(/-/g, ' ')].join(' ').toLowerCase();
      return x;
    });
    options(cat, cats.sort(function (a, b) { return a[1] < b[1] ? -1 : 1; }));
    options(type, Object.keys(types).sort(function (a, b) { return types[b] - types[a] || (a < b ? -1 : 1); }).map(function (t) { return [t, TYPES[t] || t, types[t]]; }));
    q.oninput = again; [cat, type, sort, free].forEach(function (s) { s.onchange = again; });
    I('dmore').onclick = function () { limit += 25; draw(); };
    I('dclear').onclick = function () {
      q.value = cat.value = type.value = sort.value = kind = ''; free.checked = false; picked = [];
      press('[data-kd]', function (b) { return !b.dataset.kd; }); again(); q.focus();
    };
    draw(); spotlight(); fromHash(); addEventListener('hashchange', fromHash);
  }).catch(function () {
    I('dcnt').textContent = 'The full list did not load, so these are the first ' + $('#ents li').length + '. Reload the page to search all of them.';
    I('dmore').hidden = true;
  });
})();

(function () {
        var form = document.getElementById('bfForm'); if (!form) return;
        var q = document.getElementById('bfQ'), st = document.getElementById('bfStatus'), list = document.getElementById('bfList'), more = document.getElementById('bfMore');
        var LABEL = { public: 'Free to read online', borrowable: 'Borrow online', printdisabled: 'Print-disabled readers only', no_ebook: 'No digital copy listed' };
        var busy = null;
        function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
        function say(msg) { st.textContent = msg; st.hidden = !msg; }
        function render(docs, term) {
            var out = [];
            docs.forEach(function (d) {
                if (!d || typeof d.key !== 'string' || d.key.indexOf('/works/') !== 0 || !/^\/works\/OL\d+W$/.test(d.key)) return;
                var acc = LABEL[d.ebook_access] ? d.ebook_access : 'no_ebook';
                var by = (d.author_name || []).slice(0, 3).join(', ');
                var meta = [by, d.first_publish_year ? 'first published ' + d.first_publish_year : ''].filter(Boolean).join(', ');
                var read = '';
                var ia = (d.ia && d.ia[0] && /^[A-Za-z0-9._-]+$/.test(d.ia[0])) ? d.ia[0] : '';
                if (ia && (acc === 'public' || acc === 'borrowable')) {
                    read = '<p class="bf-read"><a href="https://archive.org/details/' + encodeURIComponent(ia) + '" target="_blank" rel="noopener noreferrer">' + (acc === 'public' ? 'Read it on the Internet Archive' : 'Borrow it on the Internet Archive') + '</a></p>';
                }
                out.push('<li><a href="https://openlibrary.org' + d.key + '" target="_blank" rel="noopener noreferrer"><b>' + esc(d.title || 'Untitled') + '</b>' + (meta ? '<span>' + esc(meta) + '</span>' : '') + '<small>' + LABEL[acc] + '</small></a>' + read + '</li>');
            });
            list.innerHTML = out.join('');
            list.hidden = !out.length;
            say(out.length ? 'Showing ' + out.length + ' of the closest matches for "' + term + '".' : 'No books found for "' + term + '". Try fewer words, or the author alone.');
        }
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var term = q.value.trim();
            if (term.length < 2) { say('Type at least two characters.'); list.hidden = true; return; }
            more.hidden = false;
            document.getElementById('bfIa').href = 'https://archive.org/search?query=' + encodeURIComponent(term);
            document.getElementById('bfPg').href = 'https://www.gutenberg.org/ebooks/search/?query=' + encodeURIComponent(term);
            if (busy) busy.abort();
            var ctl = new AbortController(); busy = ctl;
            var timer = setTimeout(function () { ctl.abort(); }, 10000);
            say('Searching Open Library'); list.hidden = true;
            fetch('https://openlibrary.org/search.json?limit=10&fields=key,title,author_name,first_publish_year,ebook_access,ia&q=' + encodeURIComponent(term), { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
                .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); })
                .then(function (j) { render(Array.isArray(j.docs) ? j.docs : [], term); })
                .catch(function () { list.hidden = true; say('Open Library did not answer. Try again, or search it directly: https://openlibrary.org/search?q=' + encodeURIComponent(term)); })
                .then(function () { clearTimeout(timer); if (busy === ctl) busy = null; });
        });
    })();
