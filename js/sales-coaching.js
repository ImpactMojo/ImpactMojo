/* Coaching: open the plan for the situation the reader picks, and show members
   on the Professional and Team plans that their bookings come first. */
(function () {
  'use strict';
  var box = document.getElementById('sit'), items = [].slice.call(box.querySelectorAll('.it'));
  items.forEach(function (it, i) { it.style.setProperty('--r', i + 1); });
  box.classList.add('js-on');
  function open(it) {
    items.forEach(function (x) {
      var on = x === it;
      x.classList.toggle('on', on);
      x.querySelector('button').setAttribute('aria-expanded', String(on));
    });
  }
  items.forEach(function (it) {
    it.querySelector('button').addEventListener('click', function () {
      /* On a phone the plan opens under its button, so a second tap closes it. */
      open(it.classList.contains('on') && !matchMedia('(min-width:960px)').matches ? null : it);
    });
  });

  if (window.ImpactMojoAuth) {
    window.ImpactMojoAuth.init().then(function () {
      var p = window.ImpactMojoAuth.getProfile();
      if (p && ['professional', 'organization'].indexOf(p.subscription_tier) > -1) {
        document.getElementById('priorityBadge').classList.add('visible');
        document.getElementById('tierName').textContent = window.ImpactMojoAuth.getTierDisplayName();
      }
    }).catch(function () { /* signed out: the page reads the same without it */ });
  }
})();
