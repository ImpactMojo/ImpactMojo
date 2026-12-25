// One cover for each 101 Course Notes PDF, drawn from the course itself: every
// section is a shape and every slide in it is one line. slides/<slug>.json is
// { sections: [names], counts: [slides in each] }.
import { strand, rings, curve, T } from './kit.mjs';
const GROUNDS = ['sky', 'yellow', 'lilac', 'mint', 'green', 'pink', 'peach', 'stone'];
const wrap = (s, n) => { const o = ['']; s.split(' ').forEach((w) => { if ((o.at(-1) + ' ' + w).trim().length > n) o.push(w); else o[o.length - 1] = (o.at(-1) + ' ' + w).trim(); }); return o; };
const top = (a) => a.indexOf(Math.max(...a));
const forms = [
  // Threads: one bundle leaves the margin and parts into the sections.
  (s, n) => (c, d) => { const g = 344 / (s.length - 1), hot = top(n); let at = 0; const all = n.reduce((a, b) => a + b, 0);
    return s.map((name, i) => { const y = 338 + i * g, y0 = 516 + ((at + n[i] / 2) / all - .5) * 150; at += n[i]; const l = wrap(name, 40).slice(0, 2);
      return strand([[0, y0, n[i] / all * 75], [120, y0, n[i] / all * 75], [300, y, Math.min(g * .36, n[i] * .95)]], i === hot ? d : c, { n: n[i], w: i === hot ? 1.5 : 1 }) +
        T(314, y + (l.length > 1 ? -2 : 4.5), l.join('\n'), i === hot ? d : c, { a: 'start', z: 12.5 }); }).join(''); },
  // Arches: a doorway for each section, with one arch inside another for each slide.
  (s, n) => (c, d) => { const cols = 4, rows = Math.ceil(s.length / cols), hot = top(n), h = 370 / rows, m = Math.max(...n);
    return n.map((k, i) => { const r = Math.floor(i / cols), inRow = r === rows - 1 ? s.length - r * cols : cols, x = 300 + (i % cols - (inRow - 1) / 2) * 128, y = 332 + h * (r + 1) - 24, step = 50 / m; let o = '';
      for (let j = 0; j < k; j++) { const R = +(6 + (j + 1) * step - step / 2).toFixed(1), up = y - 38; o += curve(`M${x - R} ${y}V${up}A${R} ${R} 0 0 1 ${x + R} ${up}V${y}`, i === hot ? d : c, i === hot ? 1.8 : 1.3); }
      return o + T(x, y + 17, String(i + 1), i === hot ? d : c, { z: 13 }); }).join(''); },
  // Rosettes: a ring for each slide.
  (s, n) => (c, d) => { const cols = 4, rows = Math.ceil(s.length / cols), hot = top(n), h = 366 / rows, m = Math.max(...n);
    return n.map((k, i) => { const r = Math.floor(i / cols), inRow = r === rows - 1 ? s.length - r * cols : cols, x = 300 + (i % cols - (inRow - 1) / 2) * 130, y = 336 + h * (r + .5);
      return rings(x, y, 14 + 42 * k / m, i === hot ? d : c, { r0: 12, n: k - 1, wob: .045, seed: i + 3, w: i === hot ? 1.9 : 1.3 }) + T(x, y + 5, String(i + 1), i === hot ? d : c, { z: 13 }); }).join(''); },
  // Rays: every slide once round the circle, in order.
  (s, n) => (c, d) => { const hot = top(n), all = n.reduce((a, b) => a + b, 0), step = 360 / (all + s.length * 1.6); let a = -90, o = '';
    n.forEach((k, i) => { const from = a; for (let j = 0; j < k; j++, a += step) { const t = a * Math.PI / 180, R = 116 + 38 * Math.sin((j + .5) / k * Math.PI);
        o += curve(`M${(300 + 58 * Math.cos(t)).toFixed(1)} ${(518 + 58 * Math.sin(t)).toFixed(1)}L${(300 + R * Math.cos(t)).toFixed(1)} ${(518 + R * Math.sin(t)).toFixed(1)}`, i === hot ? d : c, i === hot ? 2.6 : 1.9); }
      const t = (from + a - step) / 2 * Math.PI / 180; o += T(+(300 + 171 * Math.cos(t)).toFixed(1), +(518 + 171 * Math.sin(t) + 5).toFixed(1), String(i + 1), i === hot ? d : c, { z: 14 }); a += step * 1.6; });
    return o + rings(300, 518, 44, c, { r0: 8, n: 8, wob: .03, seed: s.length }); },
];
const words = { 0: 'Each bundle is a section and each thread is one of its slides.', 1: 'Each doorway is a section and each arch is one of its slides.', 2: 'Each rosette is a section and each ring is one of its slides.', 3: 'Each group of rays is a section and each ray is one of its slides.' };
export default (rows) => rows.map(({ slug, title, sections, counts }, i) => { const f = (i + Math.floor(i / 8)) % 4;
  return ['101-' + slug, '101 series', title, `Course notes: ${counts.reduce((a, b) => a + b, 0)} slides in ${sections.length} sections, with a note for every slide.`, GROUNDS[i % 8], forms[f](sections, counts), words[f]]; });
