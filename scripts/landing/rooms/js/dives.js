(function () {
  var d = document, chips = d.querySelectorAll('[data-dt]'), all = [].slice.call(d.querySelectorAll('.dv'));
  chips.forEach(function (b) {
    b.onclick = function () {
      var t = b.dataset.dt, n = 0;
      chips.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      function fits(x) { return !t || (t === '@region' ? !!x.dataset.r : x.dataset.t === t); }
      all.forEach(function (x) { x.hidden = !fits(x); if (!x.hidden) n++; });
      d.getElementById('dcount').textContent = !t ? '' : n + (n === 1 ? ' review' : ' reviews') +
        (fits(d.getElementById('latest')) ? ', and the latest review above is on this subject too' : '');
    };
  });
})();
