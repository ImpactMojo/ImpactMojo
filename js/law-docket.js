/* The Development Law Docket (law-guides/development-law-docket.html). Draws the
   chart of years and the list from data/judgments.json. The topics and the
   periods are written into the page by scripts/landing/build_law.py. */
(function () {
  var DATA = [], TOPIC = null, PERIOD = null, STEP = 20, LIMIT = STEP;
  var $ = function (id) { return document.getElementById(id); };
  var SEL = ['status', 'court', 'theme', 'proceeding', 'layer', 'scope'];
  var STATUS = { 'good-law': 'Still good law', 'codified': 'Now in statute', 'modified': 'Later modified', 'partly-overruled': 'Partly overruled', 'overruled': 'Overruled', 'under-reference': 'Before a larger bench' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function words(s) { s = s.replace(/-/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); }
  function stands(j) { return j.status === 'good-law' || j.status === 'codified'; }
  function decided(j) { var st = j.source_title || '', i = st.lastIndexOf(' on '); return i > 0 ? st.slice(i + 4).replace(',', '') : String(j.year); }
  function has(j, list) { return (j.themes || []).some(function (t) { return list.indexOf(t) >= 0; }); }
  /* The first sentence. "v.", "Rs." and initials do not end one. */
  function first(s) {
    var re = /[.?!]\s+(?=[A-Z“"'(])/g, m;
    while ((m = re.exec(s))) {
      var w = s.slice(0, m.index).split(/\s/).pop();
      if (!/^(v|vs|Rs|No|Nos|Dr|Mr|Ms|J|Art|Sec|s|ss|Ltd|Co|St|etc|[A-Z]|([A-Z]\.)+[A-Z])$/.test(w)) return s.slice(0, m.index + 1);
    }
    return s;
  }
  function row(j) {
    var c = stands(j) ? '' : ' ch', s = esc(STATUS[j.status] || words(j.status));
    return '<details class="case" id="' + esc(j.id) + '"><summary><span class="y">' + j.year + '</span><span class="c"><b>' + esc(j.case) + '</b><small>' + esc(j.court) + ', ' + esc(decided(j)) + '</small><span>' + esc(first(j.what_changed)) + '</span></span><span class="s' + c + '">' + s + '</span></summary>'
      + '<div class="in"><div><h4>What changed</h4><p>' + esc(j.what_changed) + '</p></div><div><h4>What the court held</h4><p>' + esc(j.holding) + '</p></div>'
      + (j.status_note ? '<div class="nt' + c + '"><h4>' + (stands(j) && j.status === 'good-law' ? 'Since then' : s) + '</h4><p>' + esc(j.status_note) + '</p></div>' : '')
      + '<div><a class="btn" href="' + esc(j.source_url) + '" rel="noopener noreferrer" target="_blank">Read the judgment</a></div></div></details>';
  }
  function match() {
    var q = $('q').value.toLowerCase().trim().split(/\s+/).filter(Boolean), v = {};
    SEL.forEach(function (id) { v[id] = $(id).value; });
    return DATA.filter(function (j) {
      if (TOPIC && !has(j, TOPIC.dataset.k.split(' '))) return false;
      if (PERIOD && (j.year < +PERIOD.dataset.a || j.year > +PERIOD.dataset.b)) return false;
      if (v.theme && (j.themes || []).indexOf(v.theme) < 0) return false;
      if (v.status && j.status !== v.status) return false;
      if (v.court && j.court !== v.court) return false;
      if (v.proceeding && j.proceeding !== v.proceeding) return false;
      if (v.layer && j.layer !== v.layer) return false;
      if (v.scope && !j.landmark) return false;
      return q.every(function (w) { return j._t.indexOf(w) >= 0; });
    });
  }
  function filtered() { return TOPIC || PERIOD || $('q').value.trim() || SEL.some(function (id) { return $(id).value; }); }
  function press(box, on) { $(box).querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === on)); }); }
  function render() {
    var out = match(), show = {};
    $('list').innerHTML = out.slice(0, LIMIT).map(row).join('');
    $('list').hidden = !out.length; $('empty').hidden = !!out.length;
    $('more').hidden = out.length <= LIMIT;
    $('more').textContent = 'Show ' + Math.min(STEP, out.length - LIMIT) + ' more';
    $('count').textContent = filtered() ? out.length + ' of ' + DATA.length + ' judgments' : DATA.length + ' judgments';
    $('clear').hidden = !filtered();
    press('topics', TOPIC); press('periods', PERIOD);
    out.forEach(function (j) { show[j.id] = 1; });
    $('yearChart').querySelectorAll('rect').forEach(function (r) { r.classList.toggle('off', !show[r.dataset.id]); });
  }
  function reset() { LIMIT = STEP; render(); }
  function clearAll() { TOPIC = PERIOD = null; $('q').value = ''; SEL.forEach(function (id) { $(id).value = ''; }); reset(); }
  function sort() { var k = $('order').value === 'old' ? 1 : -1; DATA.sort(function (a, b) { return k * (a._d - b._d); }); }
  /* Site search, the guides and this page's own links name a judgment as #id. */
  function open(id) {
    var i = DATA.findIndex(function (j) { return j.id === id; }); if (i < 0) return;
    if (!$(id)) { clearAll(); LIMIT = Math.max(STEP, i + 1); render(); }
    var el = $(id); el.open = true; el.scrollIntoView(); el.querySelector('summary').focus({ preventScroll: true });
  }
  function openHash() { var id = decodeURIComponent(location.hash.slice(1)); if (id) open(id); }
  function fill(sel, vals, label) { vals.forEach(function (v) { var o = document.createElement('option'); o.value = v; o.textContent = label(v); $(sel).appendChild(o); }); }
  function chart() {
    var ys = DATA.map(function (j) { return j.year; }), lo = Math.floor(Math.min.apply(null, ys) / 10) * 10, hi = Math.max.apply(null, ys);
    var narrow = innerWidth < 640, W = narrow ? 360 : 1160, u = narrow ? 8 : 13, by = {}, mx = 0;
    DATA.slice().sort(function (a, b) { return stands(b) - stands(a) || a._d - b._d; }).forEach(function (j) { (by[j.year] = by[j.year] || []).push(j); mx = Math.max(mx, by[j.year].length); });
    var w = W / (hi - lo + 1), H = mx * u + 6, s = '';
    for (var y = lo; y <= hi; y++) {
      var x = (y - lo) * w;
      (by[y] || []).forEach(function (j, k) { s += '<rect data-id="' + esc(j.id) + '"' + (stands(j) ? '' : ' class="ch"') + ' rx="2" x="' + (x + w * .1).toFixed(1) + '" y="' + (H - (k + 1) * u) + '" width="' + (w * .8).toFixed(1) + '" height="' + (u - 2) + '"><title>' + esc(j.case) + ', ' + j.year + '</title></rect>'; });
      if (y % (narrow ? 20 : 10) === 0) s += '<text x="' + (x + w * .1).toFixed(1) + '" y="' + (H + 17) + '">' + y + '</text>';
    }
    var ch = DATA.filter(function (j) { return !stands(j); }).length;
    $('yearChart').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + (H + 22) + '" role="img" aria-label="' + DATA.length + ' judgments from ' + Math.min.apply(null, ys) + ' to ' + hi + '. ' + ch + ' were later changed or overruled."><path d="M0 ' + (H + 1) + 'H' + W + '" style="stroke:var(--hair)"/>' + s + '</svg>';
  }
  fetch('/data/judgments.json').then(function (r) { return r.json(); }).then(function (d) {
    DATA = (d.judgments || []).map(function (j) {
      j._t = (j.case + ' ' + j.court + ' ' + j.year + ' ' + j.holding + ' ' + j.what_changed + ' ' + (j.themes || []).join(' ')).toLowerCase();
      j._d = Date.parse(decided(j)) || Date.UTC(j.year, 0, 1); return j;
    });
    sort();
    var uniq = function (f) { var o = {}; DATA.forEach(function (j) { [].concat(f(j)).forEach(function (v) { if (v) o[v] = 1; }); }); return Object.keys(o).sort(); };
    fill('theme', uniq(function (j) { return j.themes || []; }), words);
    fill('status', uniq(function (j) { return j.status; }), function (v) { return STATUS[v] || words(v); });
    fill('court', uniq(function (j) { return j.court; }), String);
    $('topics').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { TOPIC = TOPIC === b ? null : b; reset(); } });
    $('periods').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { PERIOD = PERIOD === b ? null : b; reset(); if (PERIOD) $('all').scrollIntoView(); } });
    $('yearChart').addEventListener('click', function (e) { var r = e.target.closest('rect'); if (r) open(r.dataset.id); });
    $('q').addEventListener('input', reset);
    SEL.forEach(function (id) { $(id).addEventListener('change', reset); });
    $('order').addEventListener('change', function () { sort(); reset(); });
    $('clear').addEventListener('click', function () { clearAll(); $('q').focus(); });
    $('more').addEventListener('click', function () { var n = LIMIT; LIMIT += STEP; render(); var s = $('list').querySelectorAll('summary')[n]; if (s) s.focus(); });
    addEventListener('hashchange', openHash);
    chart(); render(); openHash();
    document.querySelector('main').addEventListener('click', function (e) { var a = e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) openHash(); });
  }).catch(function () { $('empty').hidden = false; $('empty').textContent = 'The list did not load. Try reloading the page.'; });
})();
