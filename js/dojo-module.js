/* The free dojo modules. Each page carries its own content as JSON in #dm-data;
   this file draws whichever parts the page has. Without a script the text,
   the cases and the sources still read. */
(function () {
  var el = document.getElementById('dm-data'); if (!el) return;
  var D = JSON.parse(el.textContent), $ = function (i) { return document.getElementById(i); };
  function press(box, b) { [].forEach.call(box.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b); }); }
  function dots(rows) {
    return rows.map(function (r) {
      var s = '', n = Math.round(r[1]);
      for (var i = 0; i < 100; i++) s += '<i' + (i < n ? ' class="on"' : '') + '></i>';
      return '<section style="padding:0"><p>' + r[0] + ': ' + r[1] + '</p><div>' + s + '</div></section>';
    }).join('');
  }
  if (D.guess) $('guess').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; press(this, b);
    $('gout').innerHTML = '<p><strong>' + D.guess.say[b.dataset.g] + '</strong> ' + D.guess.then + '</p>';
  });
  if (D.dots) $('dots').innerHTML = dots(D.dots);
  if (D.chain) {
    var chain = function (p) {
      $('chain').innerHTML = D.chain[p].map(function (x) {
        return '<li class="' + (x[0] ? '' : 'weak') + '"><h4>' + x[1] + '</h4><span class="st">' + (x[0] ? 'Held' : 'Broke') + '</span><p>' + x[2] + '</p></li>';
      }).join('');
    };
    chain($('seg').querySelector('[aria-pressed=true]').dataset.p);
    $('seg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { press(this, b); chain(b.dataset.p); } });
  }
  if (D.slices) {
    var slice = function (p) {
      var s = D.slices[p];
      $('slice').innerHTML = dots([['Fewest caesareans', s.low], ['Most caesareans', s.high]]);
      $('slice').setAttribute('aria-label', 'Children stunted out of 100: ' + s.low + ' where caesareans are fewest, ' + s.high + ' where they are most');
      $('slicesay').textContent = s.say;
    };
    slice('all');
    $('sseg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { press(this, b); slice(b.dataset.p); } });
  }
  if (D.camp) {
    var camp = function () {
      var n = +$('kids').value, fixed = D.camp.day / n, all = fixed + D.camp.child;
      $('kn').textContent = n;
      $('per').textContent = '\u20B9' + Math.round(all).toLocaleString('en-IN');
      $('coins').innerHTML = '<i style="flex:' + fixed + '"></i><i style="flex:' + D.camp.child + '"></i>';
      $('campsay').textContent = '\u20B9' + Math.round(fixed).toLocaleString('en-IN') + ' of it pays for the day, and \u20B9' + D.camp.child + ' is spent on the child.';
    };
    camp(); $('kids').addEventListener('input', camp);
  }
  if (D.sums) D.sums.forEach(function (q, i) {
    $('n' + i).addEventListener('change', function () {
      var v = +this.value.replace(/[^\d.]/g, ''); if (!v) return;
      var ok = Math.abs(v - q.a) <= q.a * 0.01;
      $('ns' + i).innerHTML = '<b class="' + (ok ? 'g' : 'b') + '">' + (ok ? 'Yes. ' : 'Not quite. ') + '</b>' + q.how;
    });
  });
  if (D.spot) {
    var found = {};
    $('spot').innerHTML = D.spot.map(function (x, i) { return '<button type="button" data-i="' + i + '" aria-pressed="false">' + x[0] + '</button><p class="say" id="sp' + i + '" role="status" hidden></p>'; }).join('');
    $('spot').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var x = D.spot[b.dataset.i], p = $('sp' + b.dataset.i);
      b.setAttribute('aria-pressed', 'true'); p.hidden = false;
      p.innerHTML = '<b class="' + (x[1] ? 'g' : 'b') + '">' + (x[1] ? 'You found one. ' : 'This one is right. ') + '</b>' + x[2];
      if (x[1]) found[b.dataset.i] = 1;
      var all = D.spot.filter(function (y) { return y[1]; }).length, n = Object.keys(found).length;
      $('spotn').textContent = n < all ? 'Found ' + n + ' of ' + all + '.' : 'You found all ' + all + '. ' + D.spotdone;
    });
  }
  if (D.quiz) {
    var L = D.quiz.labels;
    $('quiz').innerHTML = D.quiz.items.map(function (q, i) {
      return '<fieldset class="q"><legend>' + (i + 1) + '. ' + q[0] + '</legend><div class="r">' + Object.keys(L).map(function (k) {
        return '<label><input type="radio" name="q' + i + '" value="' + k + '">' + L[k] + '</label>';
      }).join('') + '</div><p class="say" id="s' + i + '" role="status"></p></fieldset>';
    }).join('');
    $('quiz').addEventListener('change', function (e) {
      var i = +e.target.name.slice(1), q = D.quiz.items[i], ok = e.target.value === q[1];
      $('s' + i).innerHTML = '<b class="' + (ok ? 'g' : 'b') + '">' + (ok ? 'We agree. ' : 'We chose \u201c' + L[q[1]] + '\u201d. ') + '</b>' + q[2];
    });
  }
  if (D.ten) {
    $('ten').innerHTML = Array.from({ length: 10 }, function (_, i) {
      return '<div><b>' + (i + 1) + '</b><input type="text" aria-label="Question ' + (i + 1) + ' and the answer you expect" placeholder="' + (D.ten[i] || '') + '"><select aria-label="Result ' + (i + 1) + '"><option value="">Not tried</option><option value="1">Right</option><option value="0">Wrong</option></select></div>';
    }).join('');
    $('ten').addEventListener('change', function () {
      var v = [].map.call(this.querySelectorAll('select'), function (s) { return s.value; }).filter(Boolean), r = v.filter(function (x) { return x === '1'; }).length;
      $('tensay').textContent = v.length < 10 ? 'Tried ' + v.length + ' of 10, and ' + r + ' came back right.' : r + ' of 10 came back right. ' + (r === 10 ? 'Ten out of ten still allows for about three mistakes in ten in the long run, so keep checking a sample.' : r >= 8 ? 'Read the wrong ones together. If they share a cause, change the instruction and run all ten again.' : 'Stop here and change the job or the instruction before you use it on real work.');
    });
  }
  if ($('show')) $('show').addEventListener('click', function () {
    if ($('rec').value.trim().length < 20) { $('left').textContent = 'Write your own first. A rough line is enough.'; $('rec').focus(); return; }
    $('left').textContent = ''; $('model').hidden = false; $('model').scrollIntoView({ block: 'nearest' });
  });
})();
