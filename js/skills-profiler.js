/* Skills Profiler: one question a screen, then a map of forty skills.
   Saved on the device only:
     im-skills-profiler          past rounds, [{t,total,d}], last 20 (format unchanged since the first version)
     im-skills-profiler-answers  latest answer to each question, {id:{ok,t}}
     im-skills-profiler-run      the round in progress, so a reader can carry on */
(function () {
  'use strict';
  var AREAS = window.SP_AREAS, d = document, $ = function (id) { return d.getElementById(id); };
  var stage = $('sp-stage');
  if (!AREAS || !stage) return;
  var K = { hist: 'im-skills-profiler', ans: 'im-skills-profiler-answers', run: 'im-skills-profiler-run' };
  var NEED = 3, LETTERS = ['1', '2', '3', '4'];
  var Q = {}, SKILLS = [], count = 0;
  AREAS.forEach(function (a) {
    a.skills.forEach(function (s, si) {
      var sk = { area: a, i: si, t: s.t, s: s.s, go: s.go, ids: [] };
      s.q.forEach(function (q, qi) { var id = a.id + '-' + si + '-' + qi; Q[id] = { id: id, sk: sk, q: q[0], o: q[1], a: q[2], x: q[3] }; sk.ids.push(id); count++; });
      SKILLS.push(sk);
    });
  });
  d.querySelectorAll('[data-sp-count]').forEach(function (e) { e.textContent = count; });

  function load(k, f) { try { var v = JSON.parse(localStorage.getItem(k)); return v || f; } catch (e) { return f; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function drop(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function today() { var n = new Date(); return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2); }

  var answers = load(K.ans, {}), run = null, screen = 'areas', pick = { areas: {}, per: 3 };
  var saved = load(K.run, null);
  if (saved && !(saved.order && saved.order.length && saved.order.every(function (id) { return Q[id]; }))) saved = null;

  /* ---- the state of each skill ---- */
  function mark(sk) {
    var n = 0, ok = 0;
    sk.ids.forEach(function (id) { if (answers[id]) { n++; if (answers[id].ok) ok++; } });
    return { n: n, ok: ok, k: n < NEED ? 'none' : ok / n >= 0.75 ? 'good' : ok / n >= 0.5 ? 'part' : 'gap' };
  }
  var WORD = { good: 'secure', part: 'partly there', gap: 'gap', none: 'not enough answers' };

  /* ---- the honeycomb: eight columns and five rows, two columns an area ---- */
  function hex(cx, cy, w) {
    var h = w * 1.1547, x = w / 2, p = [[0, -h / 2], [x, -h / 4], [x, h / 4], [0, h / 2], [-x, h / 4], [-x, -h / 4]];
    return p.map(function (q) { return [cx + q[0], cy + q[1]]; });
  }
  function comb(w, gap) {
    var h = w * 1.1547, out = [];
    for (var a = 0; a < 4; a++) for (var i = 0; i < 10; i++) {
      var r = Math.floor(i / 2), c = a * 2 + i % 2;
      var cx = w / 2 + c * w + (r % 2 ? w / 2 : 0), cy = h / 2 + r * h * 0.75;
      out.push({ sk: SKILLS[a * 10 + i], cx: cx, cy: cy, p: hex(cx, cy, w - gap) });
    }
    return out;
  }
  /* one area alone, for narrow screens: rows of three and two */
  function island(a, w, gap) {
    var h = w * 1.1547, out = [], i = 0;
    [3, 2, 3, 2].forEach(function (n, r) {
      for (var c = 0; c < n; c++) { var cx = w / 2 + c * w + (n === 2 ? w / 2 : 0), cy = h / 2 + r * h * 0.75; out.push({ sk: SKILLS[a * 10 + i], cx: cx, cy: cy, p: hex(cx, cy, w - gap) }); i++; }
    });
    return out;
  }
  function wrap(t) { var w = t.split(' '), l = [w[0]]; for (var i = 1; i < w.length; i++) { if ((l[l.length - 1] + ' ' + w[i]).length <= 11) l[l.length - 1] += ' ' + w[i]; else l.push(w[i]); } return l; }
  function cell(c, labels, now) {
    var m = mark(c.sk), s = '<g class="hx a-' + c.sk.area.id + ' s-' + m.k + (m.n && m.k === 'none' ? ' begun' : '') + (now === c.sk ? ' now' : '') + '"><polygon points="' + c.p.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>';
    if (labels) {
      var l = wrap(c.sk.s), y = c.cy - (l.length * 13 + 12) / 2 + 9;
      l.forEach(function (t, i) { s += '<text x="' + c.cx.toFixed(1) + '" y="' + (y + i * 13).toFixed(1) + '">' + esc(t) + '</text>'; });
      s += '<text class="n" x="' + c.cx.toFixed(1) + '" y="' + (y + l.length * 13 + 3).toFixed(1) + '">' + (m.n ? m.ok + ' of ' + m.n : 'no answers') + '</text>';
    }
    return s + '</g>';
  }
  function drawMini(now) {
    var el = $('sp-mini'); if (!el) return;
    el.innerHTML = '<svg viewBox="-1 -1 342 187" aria-hidden="true" focusable="false">' + comb(40, 4).map(function (c) { return cell(c, false, now); }).join('') + '</svg>';
  }
  function drawMap(el) {
    var w = 100, wide = '', x;
    AREAS.forEach(function (a, i) { x = i * 200 + 12; wide += '<text class="nm a-' + a.id + '" x="' + x + '" y="18">' + esc(a.short) + '</text>'; });
    wide = '<svg class="wide" viewBox="0 0 850 498" role="img" aria-label="Map of forty skills. The lists below give the same results in words.">' + wide + '<g transform="translate(0 32)">' + comb(w, 5).map(function (c) { return cell(c, true); }).join('') + '</g></svg>';
    var tall = AREAS.map(function (a, i) { return '<div><h3>' + esc(a.name) + '</h3><svg viewBox="0 0 300 376" aria-hidden="true" focusable="false">' + island(i, w, 5).map(function (c) { return cell(c, true); }).join('') + '</svg></div>'; }).join('');
    el.innerHTML = wide + '<div class="isles">' + tall + '</div>';
  }

  /* ---- a round ---- */
  function build(skills, per) {
    var rounds = [], n;
    for (n = 0; n < per; n++) rounds.push([]);
    skills.forEach(function (sk) {
      var ids = shuffle(sk.ids.slice()).sort(function (a, b) { var x = answers[a], y = answers[b]; return x && y ? (x.t < y.t ? -1 : x.t > y.t ? 1 : 0) : x ? 1 : y ? -1 : 0; });
      for (n = 0; n < per && n < ids.length; n++) rounds[n].push(ids[n]);
    });
    return { order: [].concat.apply([], rounds), opts: {}, given: {}, i: 0 };
  }
  function begin(skills, per) {
    run = build(skills, per);
    run.order.forEach(function (id) { run.opts[id] = shuffle([0, 1, 2, 3]); });
    keep(); go('q');
  }
  function keep() { save(K.run, run); }
  function area(id) { return AREAS.filter(function (a) { return a.id === id; })[0]; }

  function go(s) { screen = s; render(); }
  function render() {
    stage.className = 'sp-stage' + (screen === 'q' ? ' a-' + Q[run.order[run.i]].sk.area.id : '');
    $('sp-result').hidden = screen !== 'map';
    $('sp-panel').hidden = screen === 'map';
    if (screen === 'areas') areasScreen(); else if (screen === 'length') lengthScreen(); else if (screen === 'q') question(); else result();
    if (rendered) { var h = (screen === 'map' ? $('sp-result') : stage).querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } var box = (screen === 'map' ? $('sp-result') : $('sp-panel')).getBoundingClientRect(); if (box.top < 60 || box.top > (screen === 'q' ? 130 : innerHeight * 0.6)) scrollTo({ top: scrollY + box.top - 76 }); }
    rendered = true;
  }
  var rendered = false;

  function choices(list) {
    return '<div class="opts">' + list.map(function (o, i) { return '<button type="button" class="opt' + (o.on ? ' on' : '') + '" data-k="' + i + '"' + (o.on == null ? '' : ' aria-pressed="' + !!o.on + '"') + '><kbd aria-hidden="true">' + LETTERS[i] + '</kbd><span><b>' + esc(o.t) + '</b>' + (o.d ? '<small>' + esc(o.d) + '</small>' : '') + '</span></button>'; }).join('') + '</div>';
  }
  function areasScreen() {
    var any = AREAS.some(function (a) { return pick.areas[a.id]; }), done = Object.keys(answers).length;
    stage.innerHTML = (saved ? '<div class="resume"><p>You stopped at question ' + (saved.i + 1) + ' of ' + saved.order.length + '.</p><button type="button" class="next" data-do="resume">Carry on</button></div>' : '') +
      '<h2>Which areas does your work touch?</h2><p class="sub">Choose one or more. Each area holds ten skills.</p>' +
      choices(AREAS.map(function (a) { return { t: a.name, d: a.skills.slice(0, 4).map(function (s) { return s.s.toLowerCase().replace(/\bsql\b/, 'SQL').replace(/\bai\b/g, 'AI'); }).join(', ') + ' and six more', on: !!pick.areas[a.id] }; })) +
      '<div class="bar"><button type="button" class="next" data-do="areas"' + (any ? '' : ' disabled') + '>Next</button>' + (done ? '<button type="button" class="plain" data-do="map">See my map so far</button>' : '') + '<span class="hint">Press 1 to 4, then Enter</span></div>';
    drawMini();
  }
  function lengthScreen() {
    var n = AREAS.filter(function (a) { return pick.areas[a.id]; }).length;
    stage.innerHTML = '<h2>How long have you got?</h2><p class="sub">The map marks a skill once you have answered three questions on it. Answers add up from one sitting to the next.</p>' +
      choices([{ t: 'Three questions on each skill', d: n * 30 + ' questions, about ' + n * 15 + ' minutes. Fills the map.' }, { t: 'One question on each skill', d: n * 10 + ' questions, about ' + n * 5 + ' minutes. A first look, with the map still faint.' }]) +
      '<div class="bar"><button type="button" class="plain" data-do="back">Back</button><span class="hint">Press 1 or 2</span></div>';
    drawMini();
  }
  function question() {
    var id = run.order[run.i], q = Q[id], ord = run.opts[id], g = run.given[id], shown = g != null, n = run.order.length;
    stage.innerHTML = '<div class="line" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + run.i + '"><i style="transform:scaleX(' + run.i / n + ')"></i></div>' +
      '<p class="where">' + esc(q.sk.area.name) + ', ' + esc(q.sk.s.replace(/^(?!AI|SQL)./, function (c) { return c.toLowerCase(); })) + '<span>' + (run.i + 1) + ' of ' + n + '</span></p>' +
      '<h2>' + esc(q.q) + '</h2><div class="opts">' + ord.map(function (oi, k) {
        var c = shown ? (oi === q.a ? ' right' : oi === g ? ' wrong' : ' off') : '';
        return '<button type="button" class="opt' + c + '" data-k="' + k + '"' + (shown ? ' aria-disabled="true"' : '') + '><kbd aria-hidden="true">' + LETTERS[k] + '</kbd><span><b>' + esc(q.o[oi]) + '</b>' + (shown && oi === q.a ? '<small>Correct answer</small>' : shown && oi === g ? '<small>Your answer</small>' : '') + '</span></button>';
      }).join('') + '</div><div class="say" aria-live="polite">' + (shown ? '<p><b>' + (g === q.a ? 'Right.' : g < 0 ? 'Skipped.' : 'The answer is different.') + '</b> ' + esc(q.x) + '</p>' : '') + '</div>' +
      '<div class="bar"><button type="button" class="next" data-do="next">' + (shown ? (run.i === n - 1 ? 'See my map' : 'Next') : 'Skip') + '</button><button type="button" class="plain" data-do="back">Back</button><button type="button" class="plain" data-do="stop">Stop and save</button><span class="hint">' + (shown ? 'Enter for the next question' : 'Press 1 to 4. Backspace goes back') + '</span></div>';
    drawMini(q.sk);
  }
  function answer(k) {
    var id = run.order[run.i], q = Q[id];
    if (run.given[id] != null) return;
    var oi = run.opts[id][k];
    run.given[id] = oi; answers[id] = { ok: oi === q.a, t: today() };
    save(K.ans, answers); keep(); question();
    var b = stage.querySelector('.next'); if (b) b.focus({ preventScroll: true });
  }
  function next() {
    var id = run.order[run.i];
    if (run.given[id] == null) run.given[id] = -1;
    if (run.i < run.order.length - 1) { run.i++; keep(); render(); } else finish();
  }
  function finish() {
    var by = {}, c = 0, n = run.order.length;
    run.order.forEach(function (id) { var q = Q[id], a = q.sk.area.id, ok = run.given[id] === q.a; by[a] = by[a] || [0, 0]; by[a][1]++; if (ok) { by[a][0]++; c++; } });
    var row = { t: today(), total: c + '/' + n, d: {} };
    Object.keys(by).forEach(function (a) { row.d[a] = by[a][0] + '/' + by[a][1]; });
    var h = load(K.hist, []); if (!Array.isArray(h)) h = [];
    h.push(row); save(K.hist, h.slice(-20)); drop(K.run); saved = null; last = run; run = null; go('map');
  }
  var last = null;

  /* ---- the result ---- */
  function li(sk) { var m = mark(sk); return '<li class="a-' + sk.area.id + '"><b>' + esc(sk.t) + '</b><span>' + m.ok + ' of ' + m.n + ' right</span><a href="' + esc(sk.go[1]) + '">' + esc(sk.go[0]) + '</a></li>'; }
  function result() {
    var g = { good: [], part: [], gap: [], none: [] };
    SKILLS.forEach(function (s) { g[mark(s).k].push(s); });
    g.gap.sort(function (a, b) { return mark(a).ok / mark(a).n - mark(b).ok / mark(b).n; });
    var begun = g.none.filter(function (s) { return mark(s).n; }), marked = 40 - g.none.length, h = '';
    h += '<h2>Your skill map</h2><p class="sum">' + (marked ? marked + ' of 40 skills have three answers or more: ' + g.good.length + ' secure, ' + g.part.length + ' partly there and ' + g.gap.length + (g.gap.length === 1 ? ' gap.' : ' gaps.') : 'No skill has three answers yet, so the map cannot say where you stand. ' + (begun.length ? begun.length + (begun.length === 1 ? ' skill has' : ' skills have') + ' a first answer.' : '')) + '</p>';
    h += '<div class="map" id="sp-map"></div><ul class="key"><li class="k-good">Secure: three in four right, or better</li><li class="k-part">Partly there: half or more right</li><li class="k-gap">Gap: under half right</li><li class="k-none">Not enough answers: fewer than three</li></ul>';
    h += '<div class="bar"><button type="button" class="btn" data-do="png">Save the map as an image</button>' + (g.none.length ? '<button type="button" class="btn line2" data-do="fill">Answer more on ' + (begun.length || g.none.length) + ' unmarked skill' + ((begun.length || g.none.length) === 1 ? '' : 's') + '</button>' : '') + '<button type="button" class="btn line2" data-do="again">Start another round</button></div>';
    if (g.gap.length) h += '<h2>Close the gaps</h2><ul class="todo">' + g.gap.map(li).join('') + '</ul>';
    if (g.part.length) h += '<h2>Partly there</h2><ul class="todo">' + g.part.map(li).join('') + '</ul>';
    if (g.good.length) h += '<h2>Secure</h2><p class="plainlist">' + g.good.map(function (s) { return esc(s.t); }).join('; ') + '.</p>';
    if (g.none.length) h += '<h2>Not enough answers</h2><p class="plainlist">' + g.none.map(function (s) { var m = mark(s); return esc(s.t) + ' (' + m.n + ')'; }).join('; ') + '. The number in brackets is how many questions you have answered.</p>';
    if (last) h += '<details class="review"><summary>Read this round\u2019s answers again</summary><ol>' + last.order.map(function (id) { var q = Q[id], v = last.given[id]; return '<li><b>' + esc(q.q) + '</b><p>' + (v === q.a ? 'You were right: ' : v < 0 ? 'You skipped this. Answer: ' : 'You chose \u201c' + esc(q.o[v]) + '\u201d. Answer: ') + esc(q.o[q.a]) + '.</p><p>' + esc(q.x) + '</p></li>'; }).join('') + '</ol></details>';
    var hist = load(K.hist, []);
    if (Array.isArray(hist) && hist.length) h += '<h2>Earlier rounds</h2><div class="scroll" tabindex="0" role="region" aria-label="Earlier rounds"><table><thead><tr><th scope="col">Date</th>' + AREAS.map(function (a) { return '<th scope="col">' + esc(a.short) + '</th>'; }).join('') + '<th scope="col">All</th></tr></thead><tbody>' + hist.slice().reverse().map(function (r) { return '<tr><th scope="row">' + esc(r.t) + '</th>' + AREAS.map(function (a) { return '<td>' + esc(r.d && r.d[a.id] ? r.d[a.id].replace('/', ' of ') : '') + '</td>'; }).join('') + '<td>' + esc(String(r.total).replace('/', ' of ')) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<p class="wipe"><button type="button" class="plain" data-do="wipe">Delete everything saved here</button></p>';
    $('sp-result').innerHTML = h;
    drawMap($('sp-map'));
  }

  /* ---- the picture, drawn on a canvas so it carries the page's own type ---- */
  var INK = { mel: ['#1d4ed8', '#dbeafe', '#1e3a8a'], dt: ['#047857', '#d1fae5', '#064e3b'], pe: ['#92400e', '#fdebcf', '#78350f'], ai: ['#6d28d9', '#ede9fe', '#4c1d95'] };
  function png() {
    var c = d.createElement('canvas'), x = c.getContext('2d'), W = 1800, w = 194, ox = 75, oy = 262;
    c.width = W; c.height = 1330;
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height);
    x.fillStyle = '#0f172a'; x.font = '700 64px Amaranth, sans-serif'; x.fillText('My skill map', ox, 104);
    x.fillStyle = '#475569'; x.font = '400 28px Inter, sans-serif'; x.fillText('ImpactMojo Skills Profiler, ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), ox, 150);
    AREAS.forEach(function (a, i) { x.fillStyle = INK[a.id][0]; x.font = '700 32px Amaranth, sans-serif'; x.fillText(a.short, ox + i * 2 * w + 20, oy - 24); });
    comb(w, 9).forEach(function (h) {
      var m = mark(h.sk), k = INK[h.sk.area.id];
      x.beginPath(); h.p.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](ox + p[0], oy + p[1]); }); x.closePath();
      x.fillStyle = m.k === 'good' ? k[0] : m.k === 'part' ? k[1] : '#fff'; x.fill();
      x.setLineDash(m.k === 'none' ? [8, 8] : []); x.lineWidth = m.k === 'gap' ? 7 : 3; x.strokeStyle = m.k === 'none' ? '#7f8ea3' : k[0]; x.stroke(); x.setLineDash([]);
      x.fillStyle = m.k === 'good' ? '#fff' : m.k === 'none' ? '#475569' : k[2]; x.textAlign = 'center';
      var l = wrap(h.sk.s), y = oy + h.cy - (l.length * 27 + 26) / 2 + 20;
      x.font = '600 24px Inter, sans-serif'; l.forEach(function (t, i) { x.fillText(t, ox + h.cx, y + i * 27); });
      x.font = '400 20px Inter, sans-serif'; x.fillText(m.n ? m.ok + ' of ' + m.n : 'no answers', ox + h.cx, y + l.length * 27 + 4); x.textAlign = 'left';
    });
    var kx = ox, ky = 1240;
    [['Secure', '#334155', '#334155', 0], ['Partly there', '#e2e8f0', '#334155', 0], ['Gap', '#fff', '#334155', 7], ['Not enough answers', '#fff', '#7f8ea3', -1]].forEach(function (r) {
      x.fillStyle = r[1]; x.strokeStyle = r[2]; x.lineWidth = r[3] > 0 ? 6 : 3; x.setLineDash(r[3] < 0 ? [6, 6] : []); x.fillRect(kx, ky, 34, 34); x.strokeRect(kx, ky, 34, 34); x.setLineDash([]);
      x.fillStyle = '#334155'; x.font = '400 26px Inter, sans-serif'; x.fillText(r[0], kx + 48, ky + 27); kx += 48 + x.measureText(r[0]).width + 56;
    });
    c.toBlob(function (b) { var a = d.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'skill-map-' + today() + '.png'; d.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }, 'image/png');
  }

  /* ---- controls ---- */
  function act(what, b) {
    if (what === 'resume') { run = saved; go('q'); }
    else if (what === 'areas') { if (AREAS.some(function (a) { return pick.areas[a.id]; })) go('length'); }
    else if (what === 'map') go('map');
    else if (what === 'next') next();
    else if (what === 'stop') { saved = run; keep(); run = null; go('areas'); }
    else if (what === 'back') { if (screen === 'length') go('areas'); else if (run.i > 0) { run.i--; keep(); render(); } else { saved = run; run = null; go('areas'); } }
    else if (what === 'png') { if (d.fonts && d.fonts.load) Promise.all([d.fonts.load('700 64px Amaranth'), d.fonts.load('600 24px Inter'), d.fonts.load('400 24px Inter')]).then(png, png); else png(); }
    else if (what === 'fill') {
      var low = SKILLS.filter(function (s) { var m = mark(s); return m.n && m.n < NEED; }), per = 0;
      if (!low.length) low = SKILLS.filter(function (s) { return mark(s).n < NEED; });
      low.forEach(function (s) { per = Math.max(per, NEED - mark(s).n); });
      begin(low, per);
    }
    else if (what === 'again') go('areas');
    else if (what === 'wipe') {
      if (b.dataset.sure) { drop(K.ans); drop(K.hist); drop(K.run); answers = {}; saved = last = null; go('areas'); }
      else { b.dataset.sure = 1; b.textContent = 'Press again to delete your answers and earlier rounds'; }
    }
  }
  function press(k) {
    if (screen === 'areas' && AREAS[k]) { var id = AREAS[k].id; pick.areas[id] = !pick.areas[id]; areasScreen(); var o = stage.querySelectorAll('.opt')[k]; o.focus({ preventScroll: true }); }
    else if (screen === 'length' && k < 2) begin(SKILLS.filter(function (s) { return pick.areas[s.area.id]; }), k ? 1 : 3);
    else if (screen === 'q' && k < 4) answer(k);
  }
  $('sp').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k != null) press(+b.dataset.k); else if (b.dataset.do) act(b.dataset.do, b);
  });
  d.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || screen === 'map') return;
    var t = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable, box = $('sp-panel');
    if (typing) return;
    var r = box.getBoundingClientRect(); if (r.bottom < 80 || r.top > innerHeight - 80) return;
    if (/^[1-4]$/.test(e.key)) { e.preventDefault(); press(+e.key - 1); }
    else if (e.key === 'Backspace' && screen !== 'areas') { e.preventDefault(); act('back'); }
    else if (e.key === 'Enter') {
      if (/^(A|BUTTON|SUMMARY)$/.test(t.tagName) && !(screen === 'areas' && t.classList.contains('opt'))) return;
      if (screen === 'areas') { e.preventDefault(); act('areas'); }
      else if (screen === 'q' && run.given[run.order[run.i]] != null) { e.preventDefault(); act('next'); }
    }
  });
  render();
})();
