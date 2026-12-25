(function () {
  var root = document.documentElement, run = document.getElementById('run'), deck = document.getElementById('deck');
  var slides = [].slice.call(run.children), dots = [].slice.call(document.querySelectorAll('.trail a'));
  var plane = document.getElementById('plane'), where = document.getElementById('where');
  var prev = document.getElementById('prev'), next = document.getElementById('next'), full = document.getElementById('full');
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), at = -1;
  root.classList.add('js');

  function fly() {
    var d = dots[at];
    if (d) plane.style.transform = 'translateX(' + (d.offsetLeft + d.offsetWidth / 2 - 14) + 'px)';
  }
  function set(i) {
    if (i === at) return;
    at = i;
    slides.forEach(function (s, k) { if (k === i) s.classList.add('on'); });
    dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    where.textContent = slides[i].getAttribute('aria-label');
    prev.disabled = i === 0;
    next.disabled = i === slides.length - 1;
    fly();
  }
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides[i].scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start', inline: 'start' });
    history.replaceState(null, '', '#' + slides[i].id);
  }
  /* The slide in view is the one at the middle of the window. */
  var watch = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) set(slides.indexOf(e.target)); });
  }, { rootMargin: '-49% -49% -49% -49%' });
  slides.forEach(function (s) { watch.observe(s); });

  prev.onclick = function () { go(at - 1); };
  next.onclick = function () { go(at + 1); };
  dots.forEach(function (d, k) { d.addEventListener('click', function (e) { e.preventDefault(); go(k); }); });
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest && e.target.closest('input,select,textarea,[contenteditable],header,[role="dialog"]')) return;
    var row = getComputedStyle(run).display === 'flex', k = e.key, to;
    if (k === 'ArrowRight' || (row && k === 'PageDown')) to = at + 1;
    else if (k === 'ArrowLeft' || (row && k === 'PageUp')) to = at - 1;
    else if (row && k === 'Home') to = 0;
    else if (row && k === 'End') to = slides.length - 1;
    else return;
    e.preventDefault();
    go(to);
  });
  if (deck.requestFullscreen) {
    full.hidden = false;
    full.onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else deck.requestFullscreen(); };
    document.addEventListener('fullscreenchange', function () {
      full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen';
    });
  }
  /* A resize changes the width of a slide, so put the same one back in view. */
  var wait;
  addEventListener('resize', function () {
    var keep = at;
    clearTimeout(wait);
    wait = setTimeout(function () { if (keep >= 0) slides[keep].scrollIntoView({ block: 'nearest', inline: 'start' }); fly(); }, 120);
  });
  set(0);
}());
