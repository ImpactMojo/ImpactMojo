(function () {
  var d = document, I = function (i) { return d.getElementById(i); };
  var BOOKS = @@BOOKS@@, ART = '/assets/images/landing/rooms/books/';
  var spines = [].slice.call(d.querySelectorAll('.sp')), box = I('bd'), cur = 0;

  function open(n) {
    var b = BOOKS[cur = +n], im = new Image(200, 290);
    im.className = 'cov'; im.alt = ''; im.src = ART + b[4];
    I('bdc').textContent = ''; I('bdc').appendChild(im);
    I('bdt').textContent = b[0]; I('bda').textContent = b[1]; I('bdd').textContent = b[2];
    I('bdi').textContent = b[3].length ? 'Ideas inside: ' + b[3].join(', ') + '.' : '';
    I('bdl').href = spines.filter(function (s) { return +s.dataset.b === cur; })[0].getAttribute('href');
    if (!box.open) box.showModal();
  }
  // A spine is a link to its companion. A plain click opens the book here first;
  // a modified click, and a browser with no dialog, follow the link.
  d.querySelector('main').addEventListener('click', function (e) {
    var a = e.target.closest('[data-b]');
    if (!a || !box.showModal || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault(); open(a.dataset.b);
  });
  I('bdx').onclick = function () { box.close(); };
  box.onclick = function (e) { if (e.target === box) box.close(); };
  function onShelf() { var s = spines.filter(function (x) { return x.offsetParent || !x.closest('[hidden]'); }); return s.length ? s : spines; }
  I('bdn').onclick = function () {
    var s = onShelf(), i = s.findIndex(function (x) { return +x.dataset.b === cur; });
    open(s[(i + 1) % s.length].dataset.b);
  };
  I('bany').onclick = function () { var s = onShelf(); open(s[Math.floor(Math.random() * s.length)].dataset.b); };

  var q = I('bq'), pick = I('bs');
  var hay = BOOKS.map(function (b) { return (b[0] + ' ' + b[1] + ' ' + b[2] + ' ' + b[3].join(' ')).toLowerCase(); });
  function find() {
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
    d.querySelectorAll('.shelf').forEach(function (s) {
      var here = !pick.value || s.dataset.c === pick.value, c = 0, name = s.querySelector('h3').firstChild.textContent.toLowerCase();
      s.querySelectorAll('li').forEach(function (l) {
        var t = hay[l.firstElementChild.dataset.b] + ' ' + name;
        l.hidden = !here || !words.every(function (w) { return t.indexOf(w) > -1; });
        if (!l.hidden) c++;
      });
      s.hidden = !c; n += c;
    });
    var on = words.length || pick.value;
    I('bclr').hidden = !on;
    I('bcnt').textContent = on ? (n ? n + (n === 1 ? ' book' : ' books') : 'No book matches. Try the author’s surname.') : '';
  }
  q.oninput = find; pick.onchange = find;
  I('bclr').onclick = function () { q.value = ''; pick.value = ''; find(); q.focus(); };
  if (q.value || pick.value) find();
})();
