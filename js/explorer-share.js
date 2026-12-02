/* Explorer share: a "Download chart image" button for the data explorers.

   The explorers draw their charts as inline SVG (svg.chart-svg). This adds one
   button under the page's hero that saves the largest chart currently on screen
   as a PNG: the page's finding (or its title) on top, the chart, then the source
   line and the page address underneath. Nothing is sent anywhere; the image is
   drawn in the browser.

   The button appears only once a chart exists on the page, so a page without
   one gets no dead button. It reads the finding from .finding, the source from
   .srcbadge and the colours from the page, so light and dark both work. */
(function () {
  'use strict';
  var BTN_ID = 'ex-share-btn';

  var css = '.ex-share{margin:14px 0 0}' +
    '.ex-share[hidden]{display:none}' +
    '.ex-share button{padding:8px 14px;min-height:40px;border:1px solid var(--bd,#cbd5e1);border-radius:10px;background:var(--panel,#fff);color:var(--ink,#0f172a);font-family:inherit;font-weight:600;font-size:.85rem;line-height:1.2;cursor:pointer}' +
    '.ex-share button:hover{border-color:var(--ink,#0f172a)}' +
    '.ex-share button:focus-visible{outline:3px solid var(--acc,#0369a1);outline-offset:2px}';
  try {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
  } catch (e) {}

  function visibleCharts() {
    var all = document.querySelectorAll('svg.chart-svg'), out = [];
    for (var i = 0; i < all.length; i++) {
      var r = all[i].getBoundingClientRect();
      if (r.width > 40 && r.height > 40 && all[i].offsetParent !== null) out.push({ el: all[i], area: r.width * r.height });
    }
    out.sort(function (a, b) { return b.area - a.area; });
    return out.length ? out[0].el : null;
  }

  function wrap(g, text, maxW) {
    var words = String(text).split(/\s+/), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(t).width > maxW && line) { lines.push(line); line = words[i]; } else line = t;
    }
    if (line) lines.push(line);
    return lines;
  }

  function save() {
    var svg = visibleCharts();
    if (!svg) return;
    var vb = svg.viewBox && svg.viewBox.baseVal;
    var rect = svg.getBoundingClientRect();
    var vw = vb && vb.width ? vb.width : rect.width, vh = vb && vb.height ? vb.height : rect.height;
    /* labels can sit outside the viewBox on the page (overflow shows); widen the frame to hold them */
    var ox = vb && vb.width ? vb.x : 0, oy = vb && vb.height ? vb.y : 0, bx0 = ox, by0 = oy, bx1 = ox + vw, by1 = oy + vh;
    try {
      var bb = svg.getBBox();
      if (bb.width && bb.height) {
        bx0 = Math.min(bx0, bb.x - 6); by0 = Math.min(by0, bb.y - 6);
        bx1 = Math.max(bx1, bb.x + bb.width + 6); by1 = Math.max(by1, bb.y + bb.height + 6);
      }
    } catch (e) {}
    var fw = bx1 - bx0, fh = by1 - by0;
    var W = 1200, chartH = Math.round(W * fh / fw), uu = vw / rect.width;

    var clone = svg.cloneNode(true), src = svg.querySelectorAll('*'), dst = clone.querySelectorAll('*');
    var props = ['fill', 'stroke', 'opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline'];
    for (var i = 0; i < src.length; i++) {
      var cs = getComputedStyle(src[i]);
      for (var j = 0; j < props.length; j++) {
        var v = cs.getPropertyValue(props[j]);
        if (v) dst[i].style.setProperty(props[j], v);
      }
      /* strokes are drawn at a screen width; the image is scaled, so convert */
      var sw = parseFloat(cs.getPropertyValue('stroke-width'));
      if (!isNaN(sw)) dst[i].style.setProperty('stroke-width', String(sw * uu));
    }
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', W);
    clone.setAttribute('height', chartH);
    clone.setAttribute('viewBox', bx0 + ' ' + by0 + ' ' + fw + ' ' + fh);
    clone.setAttribute('preserveAspectRatio', 'xMinYMin meet');
    clone.style.overflow = 'visible';

    var bodyCs = getComputedStyle(document.body), bg = bodyCs.backgroundColor, ink = bodyCs.color;
    if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') bg = '#ffffff';
    var fin = document.querySelector('.finding'), h1 = document.querySelector('h1');
    var title = (fin ? fin.textContent : (h1 ? h1.textContent : document.title)).replace(/\s+/g, ' ').trim();
    var badge = document.querySelector('.srcbadge');
    var source = badge ? badge.textContent.replace(/\s+/g, ' ').trim() : '';
    var path = location.pathname.replace(/\.html$/, '').replace(/^\//, '');
    var credit = 'ImpactMojo, impactmojo.in/' + path;

    var img = new Image();
    img.onload = function () {
      var m = document.createElement('canvas').getContext('2d');
      m.font = '700 38px Inter, system-ui, sans-serif';
      var tl = wrap(m, title, W - 80);
      m.font = '400 19px Inter, system-ui, sans-serif';
      var sl = source ? wrap(m, source, W - 80) : [];
      var headH = 40 + tl.length * 48 + 24, footH = 24 + (sl.length + 1) * 28 + 20;
      var c = document.createElement('canvas');
      c.width = W; c.height = headH + chartH + footH;
      var g = c.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = ink; g.textBaseline = 'alphabetic';
      g.font = '700 38px Inter, system-ui, sans-serif';
      for (var k = 0; k < tl.length; k++) g.fillText(tl[k], 40, 40 + 38 + k * 48);
      g.drawImage(img, 0, headH, W, chartH);
      g.font = '400 19px Inter, system-ui, sans-serif';
      var y = headH + chartH + 24 + 20;
      for (var s = 0; s < sl.length; s++) { g.fillText(sl[s], 40, y); y += 28; }
      g.fillText(credit, 40, y);
      c.toBlob(function (b) {
        if (!b) return;
        var a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = (path.replace(/[^a-z0-9-]+/gi, '-') || 'explorer') + '-chart.png';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
  }

  function ensureButton() {
    if (document.getElementById(BTN_ID)) return true;
    if (!document.querySelector('svg.chart-svg')) return false;
    var anchor = document.querySelector('.finding-src') || document.querySelector('.hstats') || document.querySelector('.lede, .ph-lede');
    if (!anchor || !anchor.parentNode) return false;
    var box = document.createElement('div');
    box.className = 'ex-share';
    box.innerHTML = '<button type="button" id="' + BTN_ID + '">Download chart image</button>';
    var after = anchor.classList && anchor.classList.contains('hstats') ? anchor : anchor;
    after.parentNode.insertBefore(box, after.nextSibling);
    box.firstChild.addEventListener('click', save);
    /* charts are redrawn when a view changes: show the button only while one is on screen */
    var pending = null;
    new MutationObserver(function () {
      if (pending) return;
      pending = setTimeout(function () { pending = null; box.hidden = !visibleCharts(); }, 200);
    }).observe(document.body, { childList: true, subtree: true });
    return true;
  }

  function start() {
    if (ensureButton()) return;
    var n = 0, t = setInterval(function () {
      if (ensureButton() || ++n > 40) clearInterval(t);
    }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
