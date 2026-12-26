/* About page: one section at a time, the country figures, the issue board and the forms. */
(function () {
  /* The address says which section shows: about.html#community, or any id inside one. */
  var panels = [].slice.call(document.querySelectorAll('.ab-panel')), nav = document.querySelector('.ab-nav'), title = document.title, first = true;
  if (!panels.length || !nav) return;
  document.documentElement.classList.add('ab-one');
  function show() {
    var id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id), p = (el && el.closest('.ab-panel')) || panels[0];
    panels.forEach(function (x) { x.classList.toggle('on', x === p); });
    [].forEach.call(nav.children, function (a) {
      var on = a.hash === '#' + p.id;
      if (on) { a.setAttribute('aria-current', 'page'); nav.scrollLeft = a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2; } else a.removeAttribute('aria-current');
      if (on) document.title = p === panels[0] ? title : a.textContent + ' | ImpactMojo';
    });
    if (el && el !== p) el.scrollIntoView();
    else if (!first || id) window.scrollTo(0, 0);
    if (!first && (!el || el === p)) p.focus({ preventScroll: true });
    if (p.id === 'known-issues') board();
    first = false;
  }

  /* The board reads the public issue list, so it is never behind what we are working on. */
  var API = 'https://api.github.com/repos/ImpactMojo/ImpactMojo/issues', DAY = 864e5, started = false, cards = [], area = '';
  var AREAS = [['courses', 'Courses'], ['reading', 'Reading'], ['data', 'Data'], ['tools', 'Tools and games'], ['access', 'Phones and access'], ['site', 'Accounts and site']];
  var WORDS = [
    ['access', /phone|contrast|dark mode|light (mode|theme)|screen reader|keyboard|accessib|unreadable|sideways|font/i],
    ['site', /e-?mail|account|profile|order|refund|sign-?in|grievance|sync|sitemap|codeql|supabase|migration|workflow|link check|netlify/i],
    ['tools', /studio|simulation|game|converter|advisory|vaniscribe|crossword|cookbook|challenge|builder|code studio/i],
    ['reading', /companion|reading|blog|deep dive|timeline|handout|law guide|digest|docket|field radio|field notes/i],
    ['data', /explorer|dataverse|nfhs|udise|cpcb|census|long view|data centre|by the numbers|chart|figure/i],
    ['courses', /course|deck|lexicon|module|101|certificate|notes|quiz/i]];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function kind(t) { for (var i = 0; i < WORDS.length; i++) if (WORDS[i][1].test(t)) return WORDS[i][0]; return 'site'; }
  function day(d) { return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function card(c) {
    var h = esc(c.title);
    return '<article class="kb-card"><h4>' + (c.url ? '<a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + h + '</a>' : h) + '</h4>' +
      (c.detail ? '<details><summary>What changed</summary><p>' + esc(c.detail) + '</p></details>' : '') +
      '<div class="kb-foot"><span class="kb-tag k-' + c.kind + '">' + AREAS.filter(function (a) { return a[0] === c.kind; })[0][1] + '</span><span>' + (c.fixed ? 'Fixed ' : 'Reported ') + day(c.when) + '</span></div></article>';
  }
  var EMPTY = { 'new': 'Nothing is waiting. If something looks wrong to you, please tell us.', doing: 'Nothing is being worked on just now.', done: 'Nothing has been fixed in the last 30 days.', old: 'Nothing here.' };
  function draw() {
    [].forEach.call(document.querySelectorAll('.kb-col'), function (col) {
      var mine = cards.filter(function (c) { return c.col === col.dataset.col && (!area || c.kind === area); }), n = +col.dataset.n || 4;
      col.querySelector('h3 span').textContent = mine.length;
      col.querySelector('.kb-list').innerHTML = mine.length ? mine.slice(0, n).map(card).join('') + (mine.length > n ? '<button type="button" class="kb-more">Show ' + Math.min(12, mine.length - n) + ' more</button>' : '') : '<p class="kb-none">' + EMPTY[col.dataset.col] + '</p>';
    });
  }
  function board() {
    if (started) return; started = true;
    var said = document.querySelector('.kb-said'), chips = document.querySelector('.kb-chips'), kb = document.querySelector('.kb');
    chips.innerHTML = '<button type="button" data-a="" aria-pressed="true">Everything</button>' + AREAS.map(function (a) { return '<button type="button" data-a="' + a[0] + '" aria-pressed="false">' + a[1] + '</button>'; }).join('');
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; area = b.dataset.a;
      [].forEach.call(chips.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      [].forEach.call(document.querySelectorAll('.kb-col'), function (c) { delete c.dataset.n; }); draw();
    });
    kb.addEventListener('click', function (e) {
      if (!e.target.closest('.kb-more')) return;
      var col = e.target.closest('.kb-col'), n = +col.dataset.n || 4; col.dataset.n = n + 12; draw();
      var next = col.querySelectorAll('.kb-card')[n], a = next && next.querySelector('a,summary'); if (a) a.focus();
    });
    var get = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }, now = Date.now(), since = new Date(now - 90 * DAY).toISOString();
    Promise.allSettled([get(API + '?state=open&labels=bug&per_page=100'), get(API + '?state=closed&labels=bug&per_page=100&sort=updated&direction=desc&since=' + since),
      get(API + '?state=closed&labels=bug&per_page=100&page=2&sort=updated&direction=desc&since=' + since), get('/data/fix-history.json')]).then(function (r) {
      var seen = {};
      r.slice(0, 3).forEach(function (x, i) {
        (x.value || []).forEach(function (t) {
          if (t.pull_request || seen[t.number]) return; seen[t.number] = 1;
          var when = new Date(i ? t.closed_at : t.created_at), busy = (t.assignees || []).length || (t.labels || []).some(function (l) { return /progress/i.test(l.name); });
          cards.push({ title: t.title, url: t.html_url, fixed: !!i, when: when, kind: kind(t.title), col: i ? (now - when < 30 * DAY ? 'done' : 'old') : (busy ? 'doing' : 'new') });
        });
      });
      ((r[3].value || {}).entries || []).forEach(function (h) {
        var when = new Date(h.fixed_on + 'T00:00:00'); if (seen[h.issue]) return;
        cards.push({ title: h.title, detail: (h.detail || '').replace(/^[,;:\s]+/, '').replace(/\s*\(#\d+\)/g, '').replace(/^./, function (c) { return c.toUpperCase(); }), url: h.issue ? 'https://github.com/ImpactMojo/ImpactMojo/issues/' + h.issue : '', fixed: true, when: when, kind: kind(h.title), col: now - when < 30 * DAY ? 'done' : 'old' });
      });
      cards.sort(function (a, b) { return b.when - a.when; });
      /* Never show an empty column as good news when the list could not be read. */
      if (r[0].status === 'rejected' || r[1].status === 'rejected') {
        EMPTY['new'] = EMPTY.doing = EMPTY.done = 'We could not load this list just now.';
        said.innerHTML = 'Part of the board did not load. You can see the full list <a href="https://github.com/ImpactMojo/ImpactMojo/issues?q=label%3Abug" target="_blank" rel="noopener">on GitHub</a>.';
      }
      draw();
    });
  }
  addEventListener('hashchange', show);
  nav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.hash === location.hash) { e.preventDefault(); window.scrollTo(0, 0); } });

  show();
})();
(function () {
  var map = document.querySelector('.ab-map'), form = document.getElementById('contactForm');
  if (map) {
    document.querySelector('.ab-tool').classList.add('on');
    map.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      [].forEach.call(map.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      [].forEach.call(document.querySelectorAll('.ab-fig'), function (f) { f.toggleAttribute('data-off', f.id !== 'fig-' + b.dataset.c); });
    });
  }
  if (!form) return;
  /* Other pages link here with ?topic=, so the reader does not have to say where they came from. */
  var q = new URLSearchParams(location.search), t = (q.get('topic') || '').replace(/([a-z])([A-Z])/g, '$1 $2').slice(0, 60), p = (q.get('pack') || '').slice(0, 80);
  if (t) form.message.value = 'About ' + t + (p ? ', ' + p : '') + ':\n\n';
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var b = form.querySelector('[type=submit]'), out = document.getElementById('contactSaid');
    b.disabled = true; out.textContent = 'Sending';
    window.imxSubmitBothFromElement(form).then(function () {
      form.reset(); out.textContent = 'Thank you. Your message has reached us.';
    }, function () { out.textContent = 'That did not go through. Please send it by email instead.'; }).then(function () { b.disabled = false; });
  });
})();

(function () {
  /* Forms that send without leaving the page. */
  [].forEach.call(document.querySelectorAll('form[data-send]'), function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = f.querySelector('[type=submit]'), out = f.querySelector('.ab-sent'); b.disabled = true; out.textContent = 'Sending';
      window.imxSubmitBothFromElement(f).then(function () { f.reset(); out.textContent = f.dataset.thanks; }, function () { out.textContent = 'That did not go through. Please write to hello@impactmojo.in instead.'; }).then(function () { b.disabled = false; });
    });
  });
  var copy = document.getElementById('s-copy'), upi = document.getElementById('supportUpiId'), cs = document.getElementById('s-copy-status');
  if (copy) copy.addEventListener('click', function () {
    var no = function () { cs.textContent = 'Please select the ID and copy it.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(upi.textContent.trim()).then(function () { cs.textContent = 'Copied'; }, no); else no();
  });
})();
