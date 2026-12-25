/* Games/index.html: one season of Commons Crisis, then a suggestion. The four
   families follow the rules in Games/commons-crisis-game.html at the middle of
   the range each rule draws from; build_games_studios.py stops if those change. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, N = function (n) { return n.toLocaleString('en-IN'); };

  function season(sea, you, last) {
    var p = sea / 1000, c = {
      you: you, priya: Math.round(Math.max(5, sea * .1 / 5 * .85)), raj: Math.round(80 * (p < .3 ? .6 : 1)),
      ananya: Math.round(45 * (p < .4 ? .7 : 1)), karthik: last ? Math.round(Math.max(5, last)) : 30
    }, sum = 0, k;
    for (k in c) sum += c[k];
    if (sum > sea) { var f = sea / sum; sum = 0; for (k in c) { c[k] = Math.round(c[k] * f); sum += c[k]; } }
    var left = Math.max(0, sea - sum);
    return { c: c, sum: sum, left: left, sea: Math.min(1000, Math.round(left * 1.1)), mean: sum / 5 };
  }
  function show(r, round, end) { var c = r.c; GameArt.set({ level: r.sea / 1000, round: round, you: c.you, priya: c.priya, raj: c.raj, ananya: c.ananya, karthik: c.karthik, end: end || '' }); }

  var takes = document.querySelector('.takes'), later = $('later'), told = $('told'), took = 0;
  takes.hidden = false;
  takes.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    [].forEach.call(takes.children, function (x) { x.setAttribute('aria-pressed', x === b); });
    took = +b.dataset.n;
    var r = season(1000, took), c = r.c; show(r, 2);
    told.textContent = (took ? 'You take ' + took : 'You take none') + '. Priya takes ' + c.priya + ', Raj ' + c.raj + ', Ananya ' + c.ananya + ' and Karthik ' + c.karthik + '. Together that is ' + N(r.sum) + '. The ' + N(r.left) + ' left in the water grow to ' + N(r.sea) + ' by the next season.';
    later.hidden = false;
  });
  later.addEventListener('click', function () {
    var r = { sea: 1000 }, n = 0, was;
    while (n < 12 && r.sea > 9) { n++; was = r; r = season(r.sea, took, r.mean); }
    if (r.sea < 10) { r.sea = 0; r.c = was.c || r.c; }
    show(r, n + 1, r.sea < 300 ? 'gone' : r.sea > 700 ? 'thrive' : 'endure');
    told.textContent = (took ? 'You take ' + took + ' every season' : 'You take none in any season') + ' and the others carry on as they began. ' +
      (r.sea > 0 ? N(r.sea) + ' fish are left after season twelve.' : 'The sea is all but empty after season ' + n + '.') + ' In the full game the village meets twice to talk about it.';
    later.hidden = true;
  });

  // ---------- the suggestion ----------
  var rows = [].slice.call(document.querySelectorAll('.all-of li')), wish = $('wish'), fit = [], at = 0;
  wish.hidden = false; $('another').hidden = false;
  function put(li) {
    var w = $('ww').value, d = li.dataset, a = li.firstChild, href = a.getAttribute('href');
    $('oneImg').src = '/assets/images/landing/games/' + d.k + '.webp';
    $('oneName').textContent = a.lastChild.textContent; $('oneQ').textContent = a.firstChild.textContent;
    $('oneTip').textContent = w === '1' ? 'You play against the computer, so nobody is waiting for you. Write down what you expect before the first round.' : li.getAttribute('data-' + w);
    $('oneLen').textContent = d.r + ', about ' + d.t + ' minutes. Free, without an account.';
    $('oneGo').href = $('oneView').href = href;
  }
  function find() {
    var t = $('wt').value, s = $('ws').value;
    fit = rows.filter(function (li) { var ok = (!t || li.dataset.t === t) && (!s || li.dataset.s.split(' ').indexOf(s) > -1); li.hidden = !ok; return ok; });
    [].forEach.call(document.querySelectorAll('.all-of section'), function (x) { x.hidden = !x.querySelector('li:not([hidden])'); });
    $('fits').textContent = fit.length ? (fit.length === rows.length ? '' : fit.length + ' of the ' + rows.length + (fit.length === 1 ? ' fits.' : ' fit.')) : 'None fits all of that. Try any amount of time.';
    $('one').hidden = !fit.length; $('another').hidden = fit.length < 2; at = 0; if (fit.length) put(fit[0]);
  }
  wish.addEventListener('change', find);
  wish.addEventListener('submit', function (ev) { ev.preventDefault(); });
  $('another').addEventListener('click', function () { at = (at + 1) % fit.length; put(fit[at]); });
  find();
})();
