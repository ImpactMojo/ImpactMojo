// The figures inside blog posts. Content comes from the post each one sits in.
import { themes as th, page, title, note, div, svg, T, L, P, C, R, ink, range, steps, tiles, versus, ring, arrow, block } from './kit.mjs';
const F = (t, ...b) => page(t, b.join(''));

export const figures = {
  'adaptive-management-toc/figure-1': () => F(th.leaf, title('The cycle an adaptive programme runs'),
    div('display:flex;justify-content:center', ring(th.leaf, [['Act'], ['Observe'], ['Reflect'], ['Adapt']], 'then act|again'))),

  'quasi-experimental-designs/figure-2': () => {
    const fg = '#fff', a = '#06D6A0', b = '#FFD166', X = m => 40 + m * 25, Y = v => 560 - v * 8.2;
    const jig = [1, -1.6, .6, 1.8, -1.2, .4, -1.8, 1.4, -.4, 1.1, -1, .7];
    const pre = m => 14 + m * .7, post = m => pre(12) + 9 + (m - 12) * 1.9;
    let s = R(X(12), 20, X(24) - X(12), 560, '#0F4C7A') + L(`M${X(0)} 580H${X(24)}`, fg, 5) + L(`M${X(12)} 20V580`, fg, 5, 'stroke-dasharray="2 14"');
    s += L(`M${X(0)} ${Y(pre(0))}L${X(12)} ${Y(pre(12))}`, b, 9) + L(`M${X(12)} ${Y(pre(12))}L${X(24)} ${Y(pre(24))}`, b, 7, 'stroke-dasharray="4 18"') + L(`M${X(12)} ${Y(post(12))}L${X(24)} ${Y(post(24))}`, a, 9);
    s += range(12, i => C(X(i + .5), Y(pre(i + .5) + jig[i]), 9, b) + C(X(i + 12.5), Y(post(i + 12.5) + jig[11 - i]), 9, a));
    s += T(X(12) - 16, 58, 30, 'policy starts', { f: fg, a: 'end' }) + T(X(0) + 4, 624, 30, '12 months before', { f: fg }) + T(X(24), 624, 30, '12 months after', { f: fg, a: 'end' });
    s += T(X(12) + 20, 110, 30, 'what happened', { f: a, w: 800 }) + T(X(24), 505, 30, 'earlier trend', { f: b, a: 'end', w: 800 });
    return F(th.sea, title('Did the line jump, or bend?'), svg(640, 640, s),
      div('display:grid;gap:14px;margin-top:14px', block(a, 'A jump on the start date', 'is a change in level.', { size: 32 }) + block(b, 'A steeper line afterwards', 'is a change in slope.', { size: 32 })), note('Invented monthly data, to show the method.'));
  },

  'writing-a-tor-for-research/figure-2': () => {
    const k = [['₹2 lakh', 'Rapid', '6 weeks, 1 person', 'literature review, secondary data, expert interviews, one site visit, a brief', 'a survey at scale, several districts, a comparison group', 'scoping, an internal decision memo'],
      ['₹10 lakh', 'Standard', '4 months, 2 to 3 people', 'household survey, interviews, focus groups, process evaluation', 'several states in depth, an RCT, long tracking', 'baseline and endline, a report for a funder'],
      ['₹40 lakh', 'Flagship', '9 to 12 months, 5 to 7 people', 'quasi-experimental design, survey, interviews, a longitudinal study', 'a full RCT at scale, a five-year cohort, a national sample', 'policy evidence, a case to a major funder']];
    return F(th.cream, title('What each budget buys'), k.map(([a, n, w, y, z, u], i) => {
      const c = ['#E9C46A', '#F4A261', '#1F7A70'][i];
      return div(`background:#fff;border-radius:22px;overflow:hidden;margin-bottom:22px`, div(`background:${c};color:${ink(c)};padding:18px 28px;display:flex;justify-content:space-between;align-items:center`, `<b style="font-size:54px;white-space:nowrap">${a}</b><p style="text-align:right"><b>${n}</b><br>${w}</p>`)
        + div('padding:18px 28px 22px;display:grid;gap:8px', `<p><b>Can do:</b> ${y}</p><p><b>Cannot do:</b> ${z}</p><p><b>Good for:</b> ${u}</p>`));
    }).join(''), note('Our own estimates for India in 2026.'));
  },

  'what-the-evidence-says-about-cash-transfers/figure-2': () => {
    const S = ['Eligibility', 'Enrolment', 'Authentication', 'Payment', 'Use'], pc = '#2E294E', w = '#1F5FA8';
    let s = R(40, 0, 130, 980, pc, 30) + R(62, 0, 86, 980, w);
    S.forEach((n, i) => { const y = 70 + i * 195; s += R(22, y - 34, 166, 68, pc, 14) + T(105, y + 13, 38, i + 1, { f: '#fff', a: 'middle', w: 800 }) + T(224, y + 14, 42, n, { f: pc, w: 800 }); });
    const leak = (y, t1, t2) => L(`M170 ${y}C205 ${y} 212 ${y + 14} 214 ${y + 40}`, w, 20) + [66, 100].map((d, i) => P(`M214 ${y + d - 14}c12 18 14 22 14 28a14 14 0 0 1-28 0c0-6 2-10 14-28z`, w)).join('') + T(252, y + 62, 30, t1, { f: '#B3172E', w: 800 }) + T(252, y + 100, 30, t2, { f: '#B3172E', w: 800 });
    s += leak(505, 'Eligible people who cannot', 'authenticate are shut out') + leak(700, 'Money leaks away before', 'it reaches anyone');
    return F(th.sun, title('Where a transfer gets lost'), svg(640, 980, s));
  },
};
