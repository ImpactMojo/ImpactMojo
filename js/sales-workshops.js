/* Team workshops: topic buttons write into the form, the study sheet fills in
   as the three days scroll past, and the form is sent without leaving the page. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('wsForm'), topic = $('wf-workshop-topic'), type = $('wf-workshop-type');
  var buttons = [].slice.call(document.querySelectorAll('[data-topic]'));

  function mark() {
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-topic') === topic.value)); });
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      topic.value = b.getAttribute('data-topic');
      mark();
      $('book').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
      $('wf-contact-name').focus({ preventScroll: true });
      if (b.classList.contains('txt')) $('wsMore').open = true;
    });
  });
  topic.addEventListener('input', mark);
  document.querySelectorAll('[data-type]').forEach(function (a) {
    a.addEventListener('click', function () { type.value = a.getAttribute('data-type'); $('wsMore').open = true; });
  });

  /* On a wide screen the sheet stays beside the days, so it can show how much
     is written by the end of each one. Without this it is shown finished. */
  var days = [].slice.call(document.querySelectorAll('.day')), rows = [].slice.call(document.querySelectorAll('.sheet .r'));
  var note = $('sheetNote'), full = note.textContent, wide = matchMedia('(min-width:1000px)'), shown = 0;
  function fill() {
    var n = 3;
    if (wide.matches) {
      var box = days[0].parentNode.getBoundingClientRect(), line = innerHeight * 0.55;
      if (box.top < innerHeight && box.top > -box.height) {
        n = 1;
        days.forEach(function (d, i) { if (d.getBoundingClientRect().top < line) n = i + 1; });
      }
    }
    if (n === shown) return;
    shown = n;
    rows.forEach(function (r) {
      var blank = Number(r.getAttribute('data-from')) > n;
      r.classList.toggle('blank', blank);
    });
    note.textContent = n === 3 ? full : n === 1 ? 'At the end of the first day' : 'At the end of the second day';
  }
  var due = false;
  function soon() { if (!due) { due = true; requestAnimationFrame(function () { due = false; fill(); }); } }
  addEventListener('scroll', soon, { passive: true });
  addEventListener('resize', soon);
  soon();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('wsSubmit');
    btn.disabled = true; btn.textContent = 'Sending…';
    $('wsError').hidden = true;
    window.imxSubmitBothFromElement(form).then(function () {
      form.hidden = true;
      $('wsSuccess').hidden = false;
    }).catch(function () {
      $('wsError').hidden = false;
      btn.disabled = false; btn.textContent = 'Send request';
    });
  });
})();
