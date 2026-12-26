(function () {
  var d = document, I = function (i) { return d.getElementById(i); }, $ = function (s) { return [].slice.call(d.querySelectorAll(s)); };
  var TRACKS = @@TRACKS@@, kind = '', topic = '', track = '', q = I('hq');
  var rows = $('#hl li[data-k]').map(function (l) {
    return { li: l, box: l.querySelector('input'), a: l.querySelector('div a'),
      text: (l.querySelector('div').textContent + ' ' + l.dataset.t + ' ' + TRACKS[l.dataset.tr] + ' ' + decodeURIComponent(l.querySelector('div a').pathname).replace(/[_/]/g, ' ')).toLowerCase() };
  });
  function press(sel, on) { $(sel).forEach(function (b) { b.setAttribute('aria-pressed', on(b)); }); }
  function list() {
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean), n = 0, live = {};
    rows.forEach(function (r) {
      var s = r.li.dataset, ok = (!kind || s.k === kind) && (!topic || s.t === topic) && (!track || s.tr === track) &&
        words.every(function (w) { return r.text.indexOf(w) > -1; });
      r.li.hidden = !ok;
      if (ok) { n++; live[s.t] = 1; }
    });
    $('#hl .hs').forEach(function (h) { h.hidden = !live[h.dataset.ht] || !!topic; });
    I('hcnt').textContent = (n ? n + (n === 1 ? ' sheet' : ' sheets') : 'Nothing found. Try a shorter word.') + (track ? ' in ' + TRACKS[track] : '');
    I('hall').hidden = !(kind || topic || track || words.length);
    press('[data-hk]', function (b) { return b.dataset.hk === kind; });
    press('[data-hs]', function (b) { return b.dataset.hs === topic; });
  }
  $('[data-hk]').forEach(function (b) { b.onclick = function () { kind = kind === b.dataset.hk ? '' : b.dataset.hk; list(); }; });
  $('[data-hs]').forEach(function (b) { b.onclick = function () { topic = b.dataset.hs; list(); }; });
  q.oninput = list;
  I('hall').onclick = function () { kind = topic = track = q.value = ''; if (location.hash) history.replaceState(null, '', location.pathname + location.search); list(); q.focus(); };
  // Other pages link to a learning track, as in handouts.html#policy-economics.
  function fromHash(e) {
    var h = decodeURIComponent(location.hash.slice(1));
    if (!TRACKS[h]) return;
    track = h; kind = topic = q.value = ''; list();
    I('hcnt').scrollIntoView({ block: 'center' });
  }
  addEventListener('hashchange', fromHash);

  function chosen() { return rows.filter(function (r) { return r.box.checked; }); }
  function tray() {
    var n = chosen().length;
    I('tray').hidden = !n; I('trl').textContent = '';
    I('trn').textContent = n + (n === 1 ? ' sheet chosen' : ' sheets chosen');
  }
  I('hl').addEventListener('change', tray);
  I('trx').onclick = function () { rows.forEach(function (r) { r.box.checked = false; }); tray(); };
  I('trp').onclick = function () {
    var shut = chosen().filter(function (r) { var w = window.open(r.a.href, '_blank'); if (w) w.opener = null; return !w; });
    var box = I('trl'); box.textContent = '';
    if (!shut.length) return;
    // Most browsers let a page open one tab for one click, so the rest are listed as links.
    box.appendChild(d.createTextNode('Your browser held these back. Open them one at a time: '));
    shut.forEach(function (r, i) {
      var a = d.createElement('a');
      a.href = r.a.href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = r.a.textContent;
      if (i) box.appendChild(d.createTextNode(', '));
      box.appendChild(a);
    });
  };
  tray(); list(); fromHash();
})();
