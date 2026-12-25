/* The chart forms the single-page data sites use beside Chart.js: a treemap, a
   map of places, a tile map of states, squares of a hundred, and paired dots.

   Each is drawn on the canvas it is given, so the page's PNG button works the
   same way for all of them, and each returns { canvas, destroy } like a chart.
   They need no library. scripts/sync-guest-chrome.py copies this file into the
   climatetrace, devindicators and sdgtracker repositories.

   IMForms.treemap(canvas, { items: [{ label, value, rest }], fmt, color })
   IMForms.places(canvas, { items: [{ label, value, lon, lat }], fmt, color })
   IMForms.tiles(canvas, { items: [{ code, label, value }], fmt, color, mark: { label, value } })
   IMForms.hundreds(canvas, { items: [{ label, value }], fmt, color })
   IMForms.pairs(canvas, { items: [{ label, from, to }], names: [from, to], min, max, color }) */
(function () {
  'use strict';

  var SANS = 'Inter, system-ui, sans-serif';

  /* ---------- colour ---------- */
  function rgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
  }
  function mix(a, b, t) {
    var x = rgb(a), y = rgb(b);
    return '#' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0'); }).join('');
  }
  function lum(hex) {
    var c = rgb(hex).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  /* The better of the page's two inks, or plain black or white where neither
     reaches 4.5:1. One of black and white always does. */
  function inkOn(fill, a, b) {
    var best = ratio(a, fill) >= ratio(b, fill) ? a : b;
    if (ratio(best, fill) >= 4.5) return best;
    return ratio('#000000', fill) >= ratio('#ffffff', fill) ? '#000000' : '#ffffff';
  }
  function tokens() {
    var s = getComputedStyle(document.documentElement);
    var v = function (n) { return s.getPropertyValue(n).trim(); };
    return { bg: v('--surface'), text: v('--text'), dim: v('--text-dim'), muted: v('--text-muted'), line: v('--border'), strong: v('--border-strong') };
  }

  /* ---------- the frame every form shares ---------- */
  /* draw(ctx, width, colours) sizes nothing itself. height(width) says how tall
     the form is, and the marks draw returns are what a pointer can land on:
     { hit(x, y) -> distance or Infinity, text: [title, value] } */
  function mount(canvas, height, draw) {
    var wrap = canvas.parentNode, marks = [], alive = true, tip = null, last = 0;
    wrap.classList.add('is-form');

    function paint() {
      if (!alive) return;
      var w = Math.floor(wrap.clientWidth);
      if (!w) return;
      last = w;
      var h = Math.ceil(height(w)), dpr = Math.max(window.devicePixelRatio || 1, 2);
      wrap.style.height = h + 'px';
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.textBaseline = 'alphabetic';
      hide();
      marks = draw(ctx, w, tokens(), h) || [];
    }
    function hide() { if (tip) tip.hidden = true; }
    function point(e) {
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, d = Infinity;
      marks.forEach(function (m) { var k = m.hit(x, y); if (k < d) { d = k; best = m; } });
      if (!best) return hide();
      if (!tip) { tip = document.createElement('div'); tip.className = 'form-tip'; tip.setAttribute('aria-hidden', 'true'); wrap.appendChild(tip); }
      tip.hidden = false;
      tip.textContent = '';
      var b = document.createElement('strong'); b.textContent = best.text[0];
      var s = document.createElement('span'); s.textContent = best.text[1];
      tip.appendChild(b); tip.appendChild(s);
      var tw = tip.offsetWidth, th = tip.offsetHeight;
      tip.style.left = Math.max(0, Math.min(wrap.clientWidth - tw, x - tw / 2)) + 'px';
      tip.style.top = (y - th - 14 < 0 ? y + 18 : y - th - 14) + 'px';
    }
    canvas.addEventListener('pointermove', point);
    canvas.addEventListener('pointerdown', point);
    canvas.addEventListener('pointerleave', hide);
    var ro = window.ResizeObserver ? new ResizeObserver(function () { if (Math.floor(wrap.clientWidth) !== last) paint(); }) : null;
    if (ro) ro.observe(wrap);
    paint();
    // Text measured in a fallback face would be drawn at the wrong width.
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('400 13px Inter'), document.fonts.load('600 13px Inter')]).then(paint, function () {});
    }
    return {
      canvas: canvas,
      destroy: function () { alive = false; if (ro) ro.disconnect(); if (tip) tip.remove(); wrap.style.height = ''; wrap.classList.remove('is-form'); }
    };
  }

  function font(ctx, size, weight) { ctx.font = (weight || 400) + ' ' + size + 'px ' + SANS; }
  function lines(ctx, text, width) {
    var out = [], cur = '';
    text.split(' ').forEach(function (w) {
      var t = cur ? cur + ' ' + w : w;
      if (cur && ctx.measureText(t).width > width) { out.push(cur); cur = w; } else cur = t;
    });
    out.push(cur);
    return out;
  }
  function cut(ctx, text, width) {
    if (ctx.measureText(text).width <= width) return text;
    while (text && ctx.measureText(text + '…').width > width) text = text.slice(0, -1);
    return text.trimEnd() + '…';
  }
  function box(x, y, w, h) { return function (px, py) { return px >= x && px <= x + w && py >= y && py <= y + h ? 0 : Infinity; }; }

  /* ---------- treemap: parts of one whole ---------- */
  function squarify(items, x, y, w, h) {
    var total = items.reduce(function (a, i) { return a + i.value; }, 0), scale = w * h / total, out = [], rest = items.slice();
    while (rest.length) {
      var side = Math.min(w, h), row = [], sum = 0, worst = Infinity;
      while (rest.length) {
        var a = rest[0].value * scale, s2 = sum + a;
        var all = row.concat([rest[0]]).map(function (i) { return i.value * scale; });
        var bad = Math.max.apply(null, all.map(function (v) { var r = side * side * v / (s2 * s2); return Math.max(r, 1 / r); }));
        if (bad > worst) break;
        worst = bad; sum = s2; row.push(rest.shift());
      }
      var thick = sum / side, at = 0;
      row.forEach(function (i) {
        var len = i.value * scale / thick;
        out.push(w >= h ? { item: i, x: x, y: y + at, w: thick, h: len } : { item: i, x: x + at, y: y, w: len, h: thick });
        at += len;
      });
      if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
    }
    return out;
  }
  function treemap(canvas, o) {
    var items = o.items.filter(function (i) { return i.value > 0; });
    var total = items.reduce(function (a, i) { return a + i.value; }, 0);
    var PAD = 9, ROW = 25, sizes = [15, 13, 12, 11];
    // Where each block goes and what its name can be set at. A block too small
    // for its own name takes a number, and the number is named under the chart.
    function plan(ctx, W) {
      var H = W < 420 ? 400 : Math.min(420, Math.max(340, W * 0.62)), n = 0;
      var blocks = squarify(items, 0, 0, W + 2, H + 2).map(function (r) {
        var b = { item: r.item, x: r.x, y: r.y, w: r.w - 2, h: r.h - 2 };
        sizes.some(function (size) {
          font(ctx, size, 600);
          var L = lines(ctx, r.item.label, b.w - PAD * 2);
          if (L.some(function (t) { return ctx.measureText(t).width > b.w - PAD * 2; }) || L.length * size * 1.25 + PAD * 2 > b.h) return false;
          b.size = size; b.lines = L;
          return true;
        });
        if (!b.lines) b.n = ++n;
        return b;
      });
      return { H: H, blocks: blocks, h: n ? H + 14 + n * ROW : H };
    }
    var probe = document.createElement('canvas').getContext('2d');
    return mount(canvas, function (w) { return plan(probe, w).h; }, function (ctx, W, c) {
      var p = plan(ctx, W), marks = [];
      p.blocks.forEach(function (b, i) {
        var fill = b.item.rest ? mix(c.bg, c.text, 0.07) : i === 0 ? o.color : mix(c.bg, o.color, 0.2);
        var ink = inkOn(fill, c.text, c.bg), value = o.fmt(b.item.value), pct = (b.item.value / total * 100).toFixed(1) + '%';
        marks.push({ hit: box(b.x, b.y, b.w, b.h), text: [b.item.label, value + ', ' + pct] });
        ctx.fillStyle = fill; ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = ink;
        if (b.n) {
          font(ctx, 12, 600); ctx.textAlign = 'center'; ctx.fillText(String(b.n), b.x + b.w / 2, b.y + b.h / 2 + 4); ctx.textAlign = 'left';
          var ky = p.H + 14 + (b.n - 1) * ROW;
          ctx.fillStyle = c.line; ctx.fillRect(0, ky, W, 1);
          ctx.fillStyle = c.text; ctx.fillText(String(b.n), 0, ky + 17);
          font(ctx, 13, 400); ctx.fillText(b.item.label, 24, ky + 17);
          ctx.fillStyle = c.dim; ctx.fillText(value, W - ctx.measureText(value).width, ky + 17);
          return;
        }
        var lh = b.size * 1.25, y = b.y + PAD + b.size + b.lines.length * lh;
        font(ctx, b.size, 600);
        b.lines.forEach(function (t, k) { ctx.fillText(t, b.x + PAD, b.y + PAD + b.size + k * lh - 1); });
        font(ctx, Math.max(11, b.size - 1), 400);
        if (y + 4 < b.y + b.h && ctx.measureText(value).width <= b.w - PAD * 2) {
          ctx.fillText(value, b.x + PAD, y);
          if (y + lh + 4 < b.y + b.h) ctx.fillText(pct, b.x + PAD, y + lh);
        }
      });
      return marks;
    });
  }

  /* ---------- places: circles on a map, with a numbered key ---------- */
  function places(canvas, o) {
    var M = window.IM_INDIA, items = o.items, max = Math.max.apply(null, items.map(function (i) { return i.value; }));
    var ROW = 25;
    function plan(w) {
      var side = w >= 620, mw = side ? Math.min(w * 0.54, 440) : Math.min(w, 420), mh = mw * M.h / M.w;
      var kh = items.length * ROW + 6;
      return { side: side, mw: mw, mh: mh, mx: side ? 0 : (w - mw) / 2, kx: side ? mw + 28 : 0, ky: side ? Math.max(0, (mh - kh) / 2) : mh + 14, h: side ? Math.max(mh, kh) : mh + 14 + kh };
    }
    return mount(canvas, function (w) { return plan(w).h + 2; }, function (ctx, W, c) {
      var p = plan(W), z = p.mw / M.w, marks = [];
      ctx.lineJoin = 'round';
      ctx.beginPath();
      M.rings.forEach(function (r) {
        for (var i = 0; i < r.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](p.mx + r[i] * z, r[i + 1] * z + 1);
        ctx.closePath();
      });
      ctx.fillStyle = mix(c.bg, c.text, 0.05); ctx.fill('evenodd');
      ctx.strokeStyle = mix(c.bg, c.text, 0.24); ctx.lineWidth = 0.75; ctx.stroke();

      var R = p.mw < 340 ? 13 : 17, dots = [];
      items.forEach(function (it, n) {
        if (!Number.isFinite(it.lon) || !Number.isFinite(it.lat)) return;
        dots.push({ n: n, it: it, x: p.mx + (it.lon * M.k - M.x0) * M.s * z, y: (M.y1 - it.lat) * M.s * z + 1, r: Math.max(4, R * Math.sqrt(it.value / max)) });
      });
      dots.forEach(function (d) {
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7);
        ctx.globalAlpha = 0.55; ctx.fillStyle = o.color; ctx.fill(); ctx.globalAlpha = 1;
        ctx.lineWidth = 1.5; ctx.strokeStyle = c.bg; ctx.stroke();
      });
      // Several plants can stand a few kilometres apart, so each number goes to
      // the nearest free spot around its circle and a line joins the two.
      var put = [];
      dots.forEach(function (d) {
        var spot = null;
        for (var far = d.r + 11; !spot && far < 150; far += 7) {
          for (var k = 0; k < 16 && !spot; k++) {
            var a = -Math.PI / 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
            var x = d.x + Math.cos(a) * far, y = d.y + Math.sin(a) * far;
            if (x < p.mx + 9 || x > p.mx + p.mw - 9 || y < 9 || y > p.mh - 9) continue;
            if (put.some(function (q) { return Math.hypot(q.x - x, q.y - y) < 19; })) continue;
            if (dots.some(function (q) { return Math.hypot(q.x - x, q.y - y) < q.r + 9; })) continue;
            spot = { x: x, y: y };
          }
        }
        spot = spot || { x: d.x, y: d.y };
        put.push(spot);
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(spot.x, spot.y); ctx.strokeStyle = c.text; ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ctx.arc(spot.x, spot.y, 8.5, 0, 7); ctx.fillStyle = c.bg; ctx.fill();
        font(ctx, 12, 600); ctx.fillStyle = c.text; ctx.textAlign = 'center';
        ctx.fillText(String(d.n + 1), spot.x, spot.y + 4); ctx.textAlign = 'left';
        var text = [d.it.label, o.fmt(d.it.value)];
        marks.push({ hit: function (x, y) { var e = Math.min(Math.hypot(x - d.x, y - d.y) / 2, Math.hypot(x - spot.x, y - spot.y)); return e <= 12 ? e : Infinity; }, text: text });
      });

      // The key.
      var kw = W - p.kx;
      items.forEach(function (it, n) {
        var y = p.ky + n * ROW;
        ctx.fillStyle = c.line; ctx.fillRect(p.kx, y, kw, 1);
        font(ctx, 13, 600); ctx.fillStyle = c.text; ctx.fillText(String(n + 1), p.kx, y + 17);
        var v = o.fmt(it.value); font(ctx, 13, 400); ctx.fillStyle = c.dim;
        var vw = ctx.measureText(v).width; ctx.fillText(v, p.kx + kw - vw, y + 17);
        ctx.fillStyle = c.text; ctx.fillText(cut(ctx, it.label, kw - vw - 24 - 14), p.kx + 24, y + 17);
        marks.push({ hit: box(p.kx, y, kw, ROW), text: [it.label, o.fmt(it.value)] });
      });
      return marks;
    });
  }

  /* ---------- tiles: one square for each state ---------- */
  var AT = { JK: [2, 0], LA: [3, 0], CH: [1, 1], PB: [2, 1], HP: [3, 1], DL: [1, 2], HR: [2, 2], UK: [3, 2], AR: [7, 2], RJ: [1, 3], UP: [2, 3], BR: [3, 3], SK: [4, 3], AS: [6, 3], NL: [7, 3], GJ: [0, 4], MP: [2, 4], JH: [3, 4], WB: [4, 4], ML: [5, 4], TR: [6, 4], MN: [7, 4], DD: [0, 5], DN: [1, 5], MH: [2, 5], CG: [3, 5], OD: [4, 5], MZ: [6, 5], GA: [1, 6], KA: [2, 6], TG: [3, 6], AP: [4, 6], LD: [0, 7], KL: [2, 7], TN: [3, 7], PY: [4, 7], AN: [6, 7] };
  function tiles(canvas, o) {
    var vals = o.items.filter(function (i) { return Number.isFinite(i.value); }).map(function (i) { return i.value; });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    var size = function (w) { return Math.min(w, 620) / 8; };
    return mount(canvas, function (w) { return size(w) * 8 + 62; }, function (ctx, W, c) {
      var s = size(W), left = (W - s * 8) / 2, marks = [];
      var shade = function (v) { return mix(c.bg, o.color, 0.07 + 0.5 * (v - lo) / (hi - lo)); };
      ctx.textAlign = 'center';
      o.items.forEach(function (it) {
        var p = AT[it.code], x = left + p[0] * s, y = p[1] * s, none = !Number.isFinite(it.value), w = s - 2;
        var fill = none ? c.bg : shade(it.value);
        ctx.fillStyle = fill; ctx.fillRect(x, y, w, w);
        if (none) { ctx.strokeStyle = c.strong; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, w - 1); }
        ctx.fillStyle = none ? c.muted : inkOn(fill, c.text, c.bg);
        font(ctx, s < 50 ? 12 : 15, 600); ctx.fillText(it.code, x + w / 2, y + w / 2 - (s < 50 ? 1 : 3));
        font(ctx, s < 50 ? 11 : 13, 400); ctx.fillText(none ? 'none' : o.fmt(it.value), x + w / 2, y + w / 2 + (s < 50 ? 13 : 16));
        marks.push({ hit: box(x, y, s, s), text: [it.label, none ? 'No figure' : o.fmt(it.value)] });
      });
      // The scale, with the marked value on it.
      var gw = Math.min(W, 320), gx = (W - gw) / 2, gy = s * 8 + 26, g = ctx.createLinearGradient(gx, 0, gx + gw, 0);
      g.addColorStop(0, shade(lo)); g.addColorStop(1, shade(hi));
      ctx.fillStyle = g; ctx.fillRect(gx, gy, gw, 10);
      font(ctx, 12, 400); ctx.fillStyle = c.dim;
      ctx.textAlign = 'left'; ctx.fillText(o.fmt(lo), gx, gy + 26);
      ctx.textAlign = 'right'; ctx.fillText(o.fmt(hi), gx + gw, gy + 26);
      if (o.mark) {
        var mx = gx + gw * (o.mark.value - lo) / (hi - lo);
        ctx.fillStyle = c.text; ctx.fillRect(mx - 1, gy - 5, 2, 20);
        font(ctx, 12, 600); ctx.textAlign = 'center'; ctx.fillText(o.mark.label + ' ' + o.fmt(o.mark.value), mx, gy - 9);
      }
      ctx.textAlign = 'left';
      return marks;
    });
  }

  /* ---------- hundreds: a percentage as squares out of a hundred ---------- */
  function hundreds(canvas, o) {
    var n = o.items.length, gap = 24;
    var cols = function (w) { return w >= 640 ? n : 2; };
    var side = function (w) { var k = cols(w); return Math.min(150, (w - gap * (k - 1)) / k); };
    return mount(canvas, function (w) { return Math.ceil(n / cols(w)) * (side(w) + 58) - 6; }, function (ctx, W, c) {
      var k = cols(W), S = side(W), step = (W + gap) / k, cell = S / 10;
      return o.items.map(function (it, i) {
        var x = (i % k) * step, y = Math.floor(i / k) * (S + 58);
        font(ctx, 20, 600); ctx.fillStyle = c.text; ctx.fillText(o.fmt(it.value), x, y + 18);
        font(ctx, 13, 400); ctx.fillStyle = c.dim; ctx.fillText(it.label, x, y + 36);
        for (var q = 0; q < 100; q++) {
          var cx = x + (q % 10) * cell, cy = y + 46 + Math.floor(q / 10) * cell, part = Math.max(0, Math.min(1, it.value - q)), e = cell - 2;
          ctx.fillStyle = mix(c.bg, c.text, 0.12); ctx.fillRect(cx, cy, e, e);
          if (part) { ctx.fillStyle = o.color; ctx.fillRect(cx, cy, e * part, e); }
        }
        return { hit: box(x, y, S, S + 48), text: [it.label, o.fmt(it.value)] };
      });
    });
  }

  /* ---------- pairs: two values for each item, joined ---------- */
  function pairs(canvas, o) {
    var ROW = 30, TOP = 34;
    return mount(canvas, function () { return TOP + o.items.length * ROW + 26; }, function (ctx, W, c, H) {
      font(ctx, 13, 400);
      var lw = Math.min(W * 0.46, Math.max.apply(null, o.items.map(function (i) { return ctx.measureText(i.label).width; })) + 16);
      var x0 = lw + 8, x1 = W - 34, bottom = TOP + o.items.length * ROW;
      var X = function (v) { return x0 + (x1 - x0) * (v - o.min) / (o.max - o.min); };
      ctx.textAlign = 'center';
      for (var t = o.min; t <= o.max; t += 10) {
        ctx.fillStyle = mix(c.bg, c.text, 0.11); ctx.fillRect(Math.round(X(t)), TOP, 1, bottom - TOP);
        if (W >= 480 || (t - o.min) % 20 === 0) { font(ctx, 12, 400); ctx.fillStyle = c.muted; ctx.fillText(String(t), X(t), bottom + 18); }
      }
      ctx.textAlign = 'left';
      // The key, in the same marks.
      var kx = 6;
      o.names.forEach(function (name, i) {
        dot(kx, 11, i === 1); font(ctx, 13, 400); ctx.fillStyle = c.dim; ctx.fillText(name, kx + 12, 15.5); kx += ctx.measureText(name).width + 38;
      });
      function dot(x, y, now) {
        ctx.beginPath(); ctx.arc(x, y, now ? 5.5 : 4.5, 0, 7);
        ctx.fillStyle = now ? o.color : c.bg; ctx.fill();
        if (!now) { ctx.strokeStyle = c.muted; ctx.lineWidth = 1.75; ctx.stroke(); }
      }
      return o.items.map(function (it, i) {
        var y = TOP + i * ROW + ROW / 2, a = X(it.from), b = X(it.to);
        font(ctx, 13, 400); ctx.fillStyle = c.text; ctx.fillText(cut(ctx, it.label, lw - 8), 0, y + 4.5);
        ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(b, y); ctx.strokeStyle = mix(c.bg, o.color, 0.55); ctx.lineWidth = 2; ctx.stroke();
        if (it.from !== it.to) dot(a, y, false);
        dot(b, y, true);
        font(ctx, 13, 600); ctx.fillStyle = c.text; ctx.fillText(String(it.to), Math.max(a, b) + 11, y + 4.5);
        return { hit: box(0, y - ROW / 2, W, ROW), text: [it.label, o.names[1] + ': ' + it.to + '. ' + o.names[0] + ': ' + it.from] };
      });
    });
  }

  window.IMForms = { treemap: treemap, places: places, tiles: tiles, hundreds: hundreds, pairs: pairs };
})();
