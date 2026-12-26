/* Builds the contents list beside a post from its own headings, on screens wide enough to hold it. */
(function () {
  var d = document, art = d.querySelector('.article-container > article'), body = art && art.querySelector('.article-content');
  if (!body) return;
  var hs = [].slice.call(body.querySelectorAll('h2, h3.pitfall-title')), used = {};
  if (hs.length < 3) return;
  var nav = d.createElement('nav'), ol = d.createElement('ol'), h = d.createElement('h2');
  nav.className = 'bp-toc'; nav.setAttribute('aria-labelledby', 'bp-toc-h');
  h.id = 'bp-toc-h'; h.textContent = 'In this post'; nav.appendChild(h); nav.appendChild(ol);
  var links = hs.map(function (el) {
    if (!el.id) {
      var s = el.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';
      while (used[s] || d.getElementById(s)) s += '-2';
      used[s] = 1; el.id = s;
    }
    var li = d.createElement('li'), a = d.createElement('a');
    a.href = '#' + el.id; a.textContent = el.textContent.trim();
    li.appendChild(a); ol.appendChild(li);
    return a;
  });
  body.parentNode.insertBefore(nav, body);
  function mark() {
    var at = 0;
    hs.forEach(function (el, i) { if (el.getBoundingClientRect().top < 140) at = i; });
    links.forEach(function (a, i) { if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  var t; addEventListener('scroll', function () { if (!t) t = requestAnimationFrame(function () { t = 0; mark(); }); }, { passive: true });
  mark();
})();
