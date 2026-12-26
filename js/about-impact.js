/* About page, Impact section: what learners say changed at work, and the form to add to it.
   The sign-in library loads only when this section opens. */
(function () {
  var panel = document.getElementById('impact'); if (!panel) return;
  var KINDS = { program_improved: 'A programme improved', policy_change: 'A policy or practice changed', funding_secured: 'Funding was secured', people_reached: 'More people were reached', other: 'Something else' };
  /* The entries saved on 24 June 2026, the day the table was made, came from our own accounts and are not learners' stories. */
  var FROM = '2026-06-25';
  var list = document.getElementById('im-list'), gate = document.getElementById('im-gate'), form = document.getElementById('im-form'), mine = document.getElementById('im-mine');
  var sb, user, started;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function day(d) { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function row(o, own) {
    var bits = [KINDS[o.outcome_type] || KINDS.other, o.location, o.people_reached ? Number(o.people_reached).toLocaleString('en-IN') + ' people' : '', o.course_id, day(o.occurred_on || o.created_at)];
    if (own) bits.push(o.is_public ? 'Shown to everyone' : 'Only you can see this');
    return '<li><h4>' + esc(o.title) + '</h4><p>' + esc(o.description) + '</p><p class="im-by">' + bits.filter(Boolean).map(esc).join(' &middot; ') + '</p>' +
      (own ? '<button type="button" data-del="' + esc(o.id) + '">Delete</button>' : '') + '</li>';
  }
  var COLS = 'id,title,course_id,outcome_type,description,people_reached,location,occurred_on,is_public,created_at';
  function shared() {
    sb.from('impact_outcomes').select(COLS).eq('is_public', true).gte('created_at', FROM).order('created_at', { ascending: false }).limit(50).then(function (r) {
      if (r.error) throw r.error;
      list.innerHTML = r.data.length ? '<ul class="im-rows">' + r.data.map(function (o) { return row(o); }).join('') + '</ul>' : '<p class="ab-p">Nobody has shared a story here yet. Yours could be the first.</p>';
    }).then(null, function () { list.innerHTML = '<p class="ab-p">We could not load the stories just now. Please try again later.</p>'; });
  }
  function own() {
    if (!user) return;
    sb.from('impact_outcomes').select(COLS).eq('user_id', user.id).order('created_at', { ascending: false }).then(function (r) {
      if (r.error) throw r.error;
      mine.hidden = !r.data.length; mine.querySelector('ul').innerHTML = r.data.map(function (o) { return row(o, true); }).join('');
    }).then(null, function () { mine.hidden = true; });
  }
  function signed(u) { user = u; gate.hidden = !!u; form.hidden = !u; if (u) own(); else mine.hidden = true; }
  function lib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise(function (yes, no) { var s = document.createElement('script'); s.src = '/js/vendor/supabase-js-2.114.0.js'; s.onload = yes; s.onerror = no; document.head.appendChild(s); });
  }
  function start() {
    if (started || !panel.classList.contains('on')) return; started = true;
    lib().then(function () {
      var c = window.ImpactMojoConfig;
      sb = window.supabaseClient || window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'impactmojo-auth' } });
      shared();
      return sb.auth.getSession().then(function (r) { signed(r.data && r.data.session ? r.data.session.user : null); });
    }).then(null, function () { list.innerHTML = '<p class="ab-p">We could not load the stories just now. Please try again later.</p>'; });
  }
  /* Come back here after signing in. */
  gate.addEventListener('click', function (e) { if (e.target.closest('a')) try { sessionStorage.setItem('authRedirect', '/about.html#impact'); } catch (x) { /* the reader lands on the account page */ } });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (!user) return;
    var b = form.querySelector('[type=submit]'), out = form.querySelector('.ab-sent'), v = function (n) { return form.elements[n].value.trim() || null; };
    b.disabled = true; out.textContent = 'Saving';
    var row = { user_id: user.id, title: v('title'), outcome_type: v('kind') || 'other', description: v('what'), course_id: v('course'), people_reached: v('people') === null ? null : parseInt(v('people'), 10), location: v('place'), occurred_on: v('date'), is_public: form.elements['public'].checked };
    sb.from('impact_outcomes').insert(row).then(function (r) {
      if (r.error) throw r.error;
      form.reset(); out.textContent = 'Thank you. Your story is saved.'; shared(); own();
    }).then(null, function () { out.textContent = 'That did not save. Please try again, or write to hello@impactmojo.in.'; }).then(function () { b.disabled = false; });
  });
  mine.addEventListener('click', function (e) {
    var b = e.target.closest('[data-del]'); if (!b || !confirm('Delete this story? This cannot be undone.')) return;
    b.disabled = true;
    sb.from('impact_outcomes').delete().eq('id', b.dataset.del).then(function (r) { if (r.error) throw r.error; own(); shared(); }).then(null, function () { b.disabled = false; alert('That did not delete. Please try again.'); });
  });
  new MutationObserver(start).observe(panel, { attributes: true, attributeFilter: ['class'] });
  start();
})();
