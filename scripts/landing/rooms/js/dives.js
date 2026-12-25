(function () {
  // A link to /DeepDives/#caste-lists opens that question. Opening one keeps its address.
  var d = document, all = d.querySelectorAll('.dq');
  function fromHash() {
    var x = d.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!x || !x.classList.contains('dq')) return;
    x.open = true;
    x.scrollIntoView();
  }
  all.forEach(function (x) {
    x.querySelector('summary').addEventListener('click', function () {
      if (x.open) return;
      history.replaceState(null, '', '#' + x.id);
      all.forEach(function (o) {
        if (o === x || !o.open) return;
        // Closing a panel above the one just chosen must not move it under the pointer.
        var top = x.getBoundingClientRect().top;
        o.open = false;
        scrollBy({ top: x.getBoundingClientRect().top - top, behavior: 'instant' });
      });
    });
  });
  addEventListener('hashchange', fromHash);
  fromHash();
})();
