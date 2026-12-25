/* Webinars page. The ten standing clinics are in the page. A dated, paid series
   goes in SERIES: while one of its dates is ahead, the first of them replaces
   the block at the top and its fee is shown beside the form. Dates are read in
   India time, and a session stays up until the end of its day. */
(function () {
  'use strict';
  var SERIES = [
    { id: 'toc-clinic', date: '2026-09-05', fee: 499, minutes: 45 },
    { id: 'indicators', date: '2026-09-12', fee: 499, minutes: 45 },
    { id: 'dataviz', date: '2026-09-19', fee: 699, minutes: 45 },
    { id: 'ai-mel', date: '2026-09-26', fee: 499, minutes: 45 },
    { id: 'gender-data', date: '2026-10-03', fee: 499, minutes: 45 },
    { id: 'sampling', date: '2026-10-10', fee: 699, minutes: 45 }
  ];
  var $ = function (id) { return document.getElementById(id); };
  var today = new Date(Date.now() + 330 * 6e4).toISOString().slice(0, 10);
  var ahead = SERIES.filter(function (s) { return s.date >= today; })
    .sort(function (a, b) { return a.date < b.date ? -1 : 1; });

  var form = $('regForm'), pick = $('regEvent'), pay = $('regPay');
  function dated(id) { return ahead.filter(function (s) { return s.id === id; })[0]; }
  function option(id) { return pick.querySelector('option[data-id="' + id + '"]'); }
  function day(d) {
    return new Date(d + 'T12:00:00Z').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  }
  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  function sync() {
    var o = pick.options[pick.selectedIndex], id = o ? o.getAttribute('data-id') || '' : '', s = dated(id);
    $('regEventId').value = id;
    pay.hidden = !s;
    pay.textContent = s ? 'This session is on ' + day(s.date) + ' and the fee is ₹' + s.fee + '. Pay by UPI to impactmojo@ibl, then send this form so we can match your payment to a seat and email you the joining link.' : '';
  }
  function choose(id) { var o = option(id); if (o) { pick.value = o.value; sync(); } }
  pick.addEventListener('change', sync);

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-clinic]');
    if (a) choose(a.getAttribute('data-clinic'));
  });

  if (ahead.length) {
    var s = ahead[0], box = $('nextBox'), o = option(s.id);
    box.textContent = '';
    var h = el('h2', o.textContent); h.id = 'next-h';
    var go = el('p', '', 'go'), a = el('a', 'Book a seat', 'btn white');
    a.href = '#seat'; a.setAttribute('data-clinic', s.id); go.appendChild(a);
    box.append(el('p', 'Next session: ' + day(s.date), 'when'), h,
      el('p', s.minutes + ' minutes, online. The fee is ₹' + s.fee + ', paid by UPI. There is no recording.'), go);
    ahead.forEach(function (x) {
      var b = document.querySelector('#' + x.id + ' .free');
      if (b) b.textContent = day(x.date) + ', ₹' + x.fee;
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('regSubmit');
    sync();
    btn.disabled = true; btn.textContent = 'Sending…';
    $('regError').hidden = true;
    /* Netlify sends the notice and /api/form-submit keeps the row. */
    window.imxSubmitBothFromElement(form).then(function () {
      form.hidden = true;
      $('regSuccess').hidden = false;
    }).catch(function () {
      $('regError').hidden = false;
      btn.disabled = false; btn.textContent = 'Request my seat';
    });
  });
  sync();
})();
