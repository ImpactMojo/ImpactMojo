/* The Teach page: one learning system at a time, and the request form.
   Netlify Forms sends the notification and /api/form-submit keeps the row. */
(function () {
  var pick = document.getElementById('pick'), all = [].slice.call(document.querySelectorAll('#systems .sys'));
  function show(i) {
    all.forEach(function (s, k) { s.hidden = k !== i; });
    [].forEach.call(pick.children, function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
  }
  if (pick) {
    pick.hidden = false;
    show(0);
    pick.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) show(Number(b.dataset.i));
    });
  }
  var f = document.getElementById('instructorKitForm');
  if (!f) return;
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    window.imxSubmitBothFromElement(f).then(function () {
      var ok = document.getElementById('instructorKitSuccess');
      f.hidden = true;
      ok.hidden = false;
      ok.scrollIntoView({ block: 'center' });
    }).catch(function () {
      alert('Something went wrong. Please try again, or email hello@impactmojo.in directly.');
    });
  });
})();
