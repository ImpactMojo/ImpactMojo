(function () {
  var d = document, sel = d.getElementById('stsel'), figs = d.getElementById('figs'), ROWS = @@ROWS@@;
  function say(v, unit, dec) {
    var t = v.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return unit === '₹' ? '₹' + t : t + unit;
  }
  // Each row: label, unit, {state: value}, India, source, date, link, decimals.
  function draw() {
    var me = sel.value;
    [].forEach.call(figs.children, function (li, i) {
      var r = ROWS[i], V = r[2], names = Object.keys(V), all = names.map(function (k) { return V[k]; }), svg = li.querySelector('.strip');
      if (r[3] !== null) all.push(r[3]);
      var lo = Math.min.apply(0, all), hi = Math.max.apply(0, all), w = Math.round(svg.getBoundingClientRect().width) || 340;
      var at = function (v) { return (7 + (v - lo) / ((hi - lo) || 1) * (w - 14)).toFixed(1); };
      var out = li.querySelector('.fv'), has = me in V;
      out.textContent = has ? say(V[me], r[1], r[7]) : 'No figure';
      out.classList.toggle('none', !has);
      svg.setAttribute('viewBox', '0 0 ' + w + ' 26');
      svg.innerHTML = '<line class="ax" x1="0" x2="' + w + '" y1="13" y2="13"/>' + names.map(function (k) {
        return k === me ? '' : '<circle cx="' + at(V[k]) + '" cy="13" r="4"><title>' + k.replace(/&/g, '&amp;') + ' ' + say(V[k], r[1], r[7]) + '</title></circle>';
      }).join('') + (r[3] === null ? '' : '<line x1="' + at(r[3]) + '" x2="' + at(r[3]) + '" y1="2" y2="24"/>') +
        (has ? '<circle class="me" cx="' + at(V[me]) + '" cy="13" r="7"/>' : '');
    });
  }
  sel.addEventListener('change', draw);
  addEventListener('resize', draw);
  draw();
})();
