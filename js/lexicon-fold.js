/* On a phone, a glossary shows each term with the first lines of its
 * definition, and opens the rest at a tap. Wider screens and pages without
 * scripts show every entry in full. */
(function () {
  'use strict';
  var phone = window.matchMedia('(max-width: 760px)');
  var css = '@media (max-width:760px){' +
    '.lxf-shut .lxf-def{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}' +
    '.lxf-shut .lxf-rest{display:none!important}' +
    '.lxf-btn,.lxf-all{font:600 .85rem/1.3 Inter,system-ui,sans-serif;color:var(--text-primary,inherit);background:transparent;border:0;padding:.45rem 0;min-height:32px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}' +
    '.lxf-btn{display:block;align-self:flex-start;text-align:left}.term-card .term-header{flex-wrap:wrap;gap:.35rem .75rem}.term-card .term-name{overflow-wrap:normal;word-break:normal;hyphens:none}.lxf-all{display:block;margin:0 0 .6rem}' +
    '}@media (min-width:761px){.lxf-btn,.lxf-all{display:none}}' +
    '@media print{.lxf-btn,.lxf-all{display:none}.lxf-shut .lxf-def{display:block}.lxf-shut .lxf-rest{display:block!important}}';
  var allOpen = false, allBtn = null;

  function set(card, open) {
    var btn = card.querySelector('.lxf-btn');
    card.classList.toggle('lxf-shut', !open);
    btn.setAttribute('aria-expanded', String(open));
    btn.firstChild.nodeValue = open ? 'Show less' : 'Read more';
  }

  function prepare(card) {
    if (card.querySelector('.lxf-btn')) return;
    var def = card.querySelector('.term-definition');
    if (!def) return;
    def.classList.add('lxf-def');
    /* Everything after the definition, up to the edge of the card. */
    for (var n = def; n && n !== card; n = n.parentElement) {
      for (var s = n.nextElementSibling; s; s = s.nextElementSibling) s.classList.add('lxf-rest');
    }
    var name = card.querySelector('.term-name,.term-title,h2,h3,h4');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lxf-btn';
    btn.appendChild(document.createTextNode('Read more'));
    if (name) {
      var sr = document.createElement('span');
      sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
      sr.textContent = ': ' + name.textContent.trim();
      btn.appendChild(sr);
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      set(card, card.classList.contains('lxf-shut'));
    });
    def.parentElement.appendChild(btn);
    set(card, allOpen);
  }

  function run() {
    var cards = document.querySelectorAll('.term-card');
    if (!cards.length) return;
    Array.prototype.forEach.call(cards, prepare);
    if (!allBtn && document.querySelector('.lxf-btn')) {
      allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'lxf-all';
      allBtn.textContent = 'Open every entry';
      allBtn.addEventListener('click', function () {
        allOpen = !allOpen;
        allBtn.textContent = allOpen ? 'Close every entry' : 'Open every entry';
        Array.prototype.forEach.call(document.querySelectorAll('.term-card'), function (c) {
          if (c.querySelector('.lxf-btn')) set(c, allOpen);
        });
      });
      var grid = cards[0].parentElement;
      grid.parentElement.insertBefore(allBtn, grid);
    }
  }

  function start() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    run();
    var queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; run(); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  var began = false;
  function maybe() { if (phone.matches && !began) { began = true; start(); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybe); else maybe();
  if (phone.addEventListener) phone.addEventListener('change', maybe);
}());
