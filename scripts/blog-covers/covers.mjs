// Covers for blog posts, drawn as SVG from the numbers each post reports.
// Render with: node scripts/blog-covers/render.mjs [slug ...]
// Size 1200 x 660. A card shows it about 360px wide, so nothing smaller than 34px carries meaning.
const W = 1200, H = 660;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const setSeed = n => { seed = n; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const T = (x, y, s, t, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${o.w || 800}" fill="${o.f || '#fff'}" text-anchor="${o.a || 'start'}" letter-spacing="${o.ls ?? (s > 90 ? -s * 0.035 : 0)}"${o.x || ''}>${t}</text>`;
const R = (x, y, w, h, f, r = 0, x2 = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${x2}/>`;
const C = (x, y, r, f, x2 = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${x2}/>`;
const P = (d, f = 'none', x2 = '') => `<path d="${d}" fill="${f}" ${x2}/>`;
const L = (d, c, w, x2 = '') => P(d, 'none', `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x2}`);
const G = (tx, s, rot = '') => `<g transform="translate(${tx}) ${rot}">${s}</g>`;
const flower = (x, y, r, a, b) => G(`${x} ${y}`, range(8, i => `<ellipse rx="${r * .3}" ry="${r * .55}" cy="${-r * .55}" fill="${a}" transform="rotate(${i * 45})"/>`) + C(0, 0, r * .34, b));

export const covers = {
  'impactmojo-2026-year-in-review': {
    alt: 'Eight garlanded columns showing how far each part of the library grew in 2026: games 12 to 135, Dataverse 215 to 347, reading companions 0 to 194 and others',
    draw() {
      seed = 3;
      const k = [['courses', 40, 84, '#FFB703'], ['games', 12, 135, '#FB6F92'], ['Studios', 10, 38, '#4CC9F0'], ['Dataverse', 215, 347, '#80ED99'], ['companions', 0, 194, '#FF9F1C'], ['explorers', 0, 25, '#C77DFF']];
      const base = 575, sc = 1.22, bw = 132, gap = 28, x0 = 134;
      let s = R(0, 0, W, H, '#1B1145');
      s += range(70, () => C(rnd() * W, rnd() * 420, 1.5 + rnd() * 2.5, '#fff', `opacity="${.25 + rnd() * .5}"`));
      k.forEach(([n, a, b, c], i) => {
        const x = x0 + i * (bw + gap), h = b * sc, ha = a * sc;
        s += R(x, base - h, bw, h, c, 10);
        if (a) s += R(x, base - ha, bw, ha, '#000', 0, 'opacity=".28"');
        s += range(Math.max(0, Math.floor((h - ha - 12) / 30)), j => C(x + bw / 2, base - ha - 22 - j * 30, 6, '#1B1145', 'opacity=".35"') + C(x + 28, base - ha - 22 - j * 30, 4, '#1B1145', 'opacity=".25"') + C(x + bw - 28, base - ha - 22 - j * 30, 4, '#1B1145', 'opacity=".25"'));
        s += flower(x + bw / 2, base - h - 2, 34, c, '#1B1145');
        s += T(x + bw / 2, base - h - 46, 50, b, { a: 'middle' });
        s += T(x + bw / 2, base + 42, 27, n, { a: 'middle', w: 600, f: '#E4DCFF' });
      });
      s += R(100, base, 1000, 5, '#E4DCFF', 2);
      s += T(134, 200, 178, '2026', { f: '#fff' });
      return s;
    }
  },
  'comter-caste-tribe-dataset-india': {
    alt: 'A scatter of thousands of small marks on the left resolving into 413 ordered circles on the right: 59,688 names become 413 groups',
    draw() {
      seed = 11;
      const pal = ['#E63946', '#F4A261', '#2A9D8F', '#E9C46A', '#264653', '#D62878'];
      let s = R(0, 0, W, H, '#FFF1DC');
      s += range(2600, () => { const u = rnd(), x = 30 + u * 560 * (0.35 + 0.65 * rnd()) * 1.15, y = 20 + rnd() * 620; return C(x, y, 1.6 + rnd() * 3.4, pal[Math.floor(rnd() * 6)], `opacity="${(.35 + rnd() * .6).toFixed(2)}"`); });
      // exactly 413 groups, 21 per row
      const cols = 21; s += range(413, i => { const c = i % cols, r = Math.floor(i / cols); return C(668 + c * 24.5, 44 + r * 29.6, 9.4, pal[Math.floor((c + r * 1.7) / 4) % 6]); });
      s += R(40, 235, 470, 190, '#fff', 18, 'opacity=".95"') + T(66, 330, 104, '59,688', { f: '#7A1022' }) + T(70, 392, 48, 'names', { f: '#264653', w: 700 });
      s += R(740, 235, 370, 190, '#fff', 18, 'opacity=".95"') + T(772, 330, 104, '413', { f: '#0F5F57' }) + T(774, 392, 48, 'groups', { f: '#264653', w: 700 });
      s += L('M548 330H700M664 292L702 330L664 368', '#264653', 14);
      return s;
    }
  },
  'sustainable-development-index-south-asia': {
    alt: 'Circles sized by the tonnes of material each person uses in a year: Norway 37.2, Bhutan 24.7, Nepal 8.3, India 5.2, Bangladesh 4.4, Sri Lanka 3.9, Pakistan 3.8',
    draw() {
      const d = [['Norway', 37.2, 905, 345, '#E76F51'], ['Bhutan', 24.7, 470, 285, '#F4A261'], ['Nepal', 8.3, 165, 200, '#E9C46A'], ['India', 5.2, 120, 420, '#FFFFFF'], ['Bangladesh', 4.4, 300, 545, '#95D5B2'], ['Sri Lanka', 3.9, 490, 575, '#74C69D'], ['Pakistan', 3.8, 647, 560, '#B7E4C7']];
      const k = 41;
      let s = R(0, 0, W, H, '#0B3B2E');
      s += range(9, i => L(`M-20 ${90 + i * 78}C300 ${20 + i * 78} 700 ${170 + i * 78} 1220 ${70 + i * 78}`, '#1B5E49', 3));
      d.forEach(([n, v, x, y, c]) => {
        const r = Math.sqrt(v) * k;
        s += C(x, y, r, c);
        for (let j = 1; j < r / 26; j++) s += `<circle cx="${x}" cy="${y}" r="${r - j * 26}" fill="none" stroke="#0B3B2E" stroke-opacity=".13" stroke-width="5"/>`;
        const big = r > 140;
        s += T(x, y + (big ? 26 : 10), big ? 104 : 46, v, { a: 'middle', f: '#0B2A20' });
        s += T(x, y + (big ? 78 : 42), big ? 44 : (n.length > 8 ? 25 : 28), n, { a: 'middle', f: '#0B2A20', w: 700 });
      });
      return s;
    }
  },
  'two-free-textbooks-statistics-research': {
    alt: 'Two open textbooks beside a cup of coffee whose steam rises as a bell curve',
    draw() {
      let s = R(0, 0, W, H, '#F6C445');
      s += range(14, i => R(i * 92 - 20, 0, 46, H, '#F9D26B'));
      s += R(0, 545, W, 115, '#8C3B1B') + R(0, 545, W, 12, '#A94A24');
      const book = (x, y, c, c2, r, inner) => G(`${x} ${y}`, P('M-235 -20Q-120 -70 0 -20Q120 -70 235 -20V205Q120 155 0 205Q-120 155 -235 205Z', c) + P('M-218 -38Q-115 -84 0 -36V186Q-115 138 -218 184Z', '#FFFDF6') + P('M218 -38Q115 -84 0 -36V186Q115 138 218 184Z', '#FFF6E2') + L('M0 -36V186', c2, 4) + inner, `rotate(${r})`);
      // book 1: re-randomisation histogram; the shaded tail is the 351 of 184,756 splits
      const bars = [6, 14, 30, 58, 92, 118, 92, 58, 30, 14, 6];
      s += book(300, 335, '#1D3557', '#D9CDB4', -4, bars.map((h, i) => R(-198 + i * 16.5, 142 - h - i * .5, 13, h, i === 10 ? '#E63946' : '#457B9D', 2)).join('') + range(6, i => R(30, -18 + i * 27, i % 3 === 2 ? 100 : 160, 9, '#C9BFA8', 4)));
      s += book(815, 345, '#9B2226', '#D9CDB4', 4, range(6, i => R(-190, -18 + i * 27, i % 3 === 1 ? 110 : 158, 9, '#C9BFA8', 4)) + `<circle cx="104" cy="42" r="52" fill="#BEE3F8" stroke="#1D3557" stroke-width="14"/>` + L('M142 82L186 128', '#1D3557', 20) + T(104, 64, 64, '?', { a: 'middle', f: '#9B2226' }));
      // coffee
      s += P('M470 440H670V500Q670 585 570 585Q470 585 470 500Z', '#fff') + `<ellipse cx="570" cy="440" rx="100" ry="24" fill="#fff"/><ellipse cx="570" cy="441" rx="84" ry="17" fill="#5B2A12"/>` + `<path d="M668 462Q730 456 722 505Q712 548 656 536" fill="none" stroke="#fff" stroke-width="18"/>` + `<ellipse cx="570" cy="592" rx="150" ry="16" fill="#E9D8C0"/>`;
      s += L('M430 395C505 395 515 130 570 130C625 130 635 395 710 395', '#fff', 18) + L('M470 372C525 360 530 210 570 210C610 210 615 360 670 372', '#fff', 9, 'opacity=".75"');
      return s;
    }
  },
  'india-human-development-2026': {
    alt: 'India\'s Human Development Index as a rising ridge line, from 0.436 in 1990 to 0.700 in 2025, over the ridges of its neighbours',
    draw() {
      // points read from the figure in the post: years 1990, 2000, 2010, 2020, 2025; y = HDI
      const f = p => p.map(([yr, v]) => [(yr - 1990) / 35 * 1200, 610 - (v - .3) / .5 * 520]);
      const sm = q => q.map((p, i) => i ? `C${(q[i - 1][0] + p[0]) / 2} ${q[i - 1][1]} ${(q[i - 1][0] + p[0]) / 2} ${p[1]} ${p[0]} ${p[1]}` : `M${p[0]} ${p[1]}`).join('');
      const hd = y => .55 + (174.5 - y) * .15 / 92.7;
      const S = [['#5A189A', [118.3, 83.7, 52.1, 31.1, 33]], ['#7B2CBF', [266, 225.2, 177.6, 143, 123.2]], ['#9D4EDD', [269.7, 244.4, 207.9, 182, 168.4]], ['#3C096C', [342.7, 298.8, 226.5, 204.8, 204.2]]];
      const yrs = [1990, 2000, 2010, 2020, 2025];
      let s = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9E5E"/><stop offset="1" stop-color="#FFE3B3"/></linearGradient></defs>` + R(0, 0, W, H, 'url(#sky)') + C(250, 185, 105, '#FFF4D6');
      S.forEach(([c, ys]) => { s += P(sm(f(yrs.map((y, i) => [y, hd(ys[i])]))) + 'V660H0Z', c, 'opacity=".82"'); });
      const ind = f([[1990, hd(245)], [2000, hd(202.4)], [2010, hd(150.4)], [2020, hd(111.5)], [2025, hd(81.8)]]);
      s += L(sm(ind), '#fff', 26) + L(sm(ind), '#E4572E', 15) + ind.slice(0, 4).map(p => C(Math.max(24, p[0]), p[1], 17, '#fff') + C(Math.max(24, p[0]), p[1], 9, '#E4572E')).join('');
      s += T(1160, 610, 210, '0.700', { a: 'end' }) + T(56, 610, 84, '0.436', { f: '#fff' }) + T(56, 526, 36, '1990', { w: 700, f: '#FFE3B3' }) + T(1156, 434, 36, '2025', { w: 700, f: '#FFE3B3', a: 'end' });
      return s;
    }
  },
  'the-kilometre-rule': {
    alt: 'A kilometre stone reading 1 km beside a road carrying a scooter, a bus and a cyclist',
    draw() {
      const wheel = (x, y, r) => C(x, y, r, '#1F2933') + C(x, y, r * .52, '#DCE3E8') + C(x, y, r * .16, '#1F2933');
      let s = R(0, 0, W, H, '#7CC6D9') + C(1010, 125, 72, '#FFE08A');
      s += P('M0 330Q160 215 330 300Q520 180 720 290Q930 200 1200 310V480H0Z', '#4C9F70') + P('M0 390Q260 310 560 375Q880 300 1200 390V500H0Z', '#2F7D57');
      s += R(0, 455, W, 205, '#3A3F47') + R(0, 455, W, 10, '#E8DCC0') + range(9, i => R(20 + i * 145, 552, 86, 12, '#F7F3E8', 3));
      // bus
      s += R(745, 215, 400, 250, '#D7263D', 26) + R(745, 372, 400, 26, '#FFD23F') + range(4, i => R(772 + i * 82, 246, 66, 78, '#D6F0F7', 8)) + R(1104, 246, 41, 112, '#D6F0F7', 8) + wheel(840, 468, 42) + wheel(1055, 468, 42);
      // scooter with rider
      s += G('545 545', wheel(-92, 38, 36) + wheel(104, 38, 36) + P('M-138 14Q-134 -56 -62 -58H-6Q14 -56 20 -10H62L92 -108L112 -102L88 24H-50Q-54 -14 -92 -14Q-122 -12 -138 14Z', '#FF8C42') + R(-70, -76, 84, 20, '#1F2933', 9) + L('M84 -104L120 -128', '#1F2933', 12) + P('M-52 -76Q-62 -190 -18 -196Q22 -196 30 -150L86 -122L80 -100L14 -122L18 -78L52 -58L46 6H16L16 -34L-30 -52Z', '#5B2A86') + C(4, -226, 34, '#8D5524') + P('M-36 -224A40 40 0 0 1 44 -226L52 -216H-34Z', '#FFD23F') + C(120, -92, 10, '#FFF3B0'));
      // kilometre stone
      s += P('M70 600V330Q70 205 195 205Q320 205 320 330V600Z', '#fff') + P('M70 352V330Q70 205 195 205Q320 205 320 330V352Z', '#FFC300') + P('M70 600V330Q70 205 195 205Q320 205 320 330V600Z', 'none', 'stroke="#1F2933" stroke-width="7"') + T(195, 508, 170, '1', { a: 'middle', f: '#1F2933' }) + T(195, 574, 58, 'km', { a: 'middle', f: '#1F2933' }) + T(195, 316, 0, '', {});
      return s;
    }
  },
  'six-new-research-methods-courses': {
    alt: 'Six coloured tiles, one for each course: a forest plot, a pen, a time series, a path diagram, a spreadsheet and coded interview text',
    draw() {
      const c = ['#FFB703', '#FB8500', '#219EBC', '#8338EC', '#06A77D', '#D62839'], k = '#0F1B2D';
      const g = [
        L('M-10 -95V95', k, 6, 'stroke-dasharray="4 16"') + [[-70, -5, 50], [-38, 30, 80], [-8, -45, 24], [28, 5, 60]].map(([y, x, w]) => L(`M${x - w} ${y}H${x + w}`, k, 8) + R(x - 13, y - 13, 26, 26, k)).join('') + P('M-24 78L20 54L64 78L20 102Z', '#fff'),
        P('M-95 95L-78 28L52 -102L98 -56L-32 74Z', '#fff') + P('M-95 95L-78 28L-32 74Z', k) + P('M26 -76L72 -30L98 -56L52 -102Z', k) + L('M-20 100H105', k, 9),
        L('M-150 60L-120 20L-92 48L-62 -28L-34 8L-4 -62L26 -20', '#fff', 13) + L('M26 -20L60 -84L92 -48L140 -100', '#fff', 13, 'stroke-dasharray="2 22"') + L('M-155 98H150', k, 8),
        [[-105, -62], [-105, 62]].map(([x, y]) => L(`M${x} ${y}L95 0`, '#fff', 10)).join('') + L('M-105 -62V62', '#fff', 10) + `<ellipse cx="-105" cy="-62" rx="54" ry="38" fill="${k}"/><ellipse cx="-105" cy="62" rx="54" ry="38" fill="${k}"/><rect x="50" y="-44" width="100" height="88" rx="8" fill="#fff"/>`,
        range(4, r => range(5, q => R(-135 + q * 55, -86 + r * 45, 49, 39, r === 0 || q === 0 ? k : ((r * 3 + q * 2) % 5 < 2 ? '#fff' : '#B9F2DE'), 5))),
        range(5, r => R(-140, -86 + r * 40, [250, 200, 270, 180, 230][r], 17, '#F9B4BA', 8)) + R(-52, -90, 116, 26, '#FFE14D', 8) + R(-140, -10, 150, 26, '#7CF5D2', 8) + R(-40, 70, 96, 26, '#FFE14D', 8)
      ];
      return R(0, 0, W, H, k) + c.map((f, i) => { const x = i % 3 * 394 + 18, y = (i > 2) * 318 + 18; return R(x, y, 376, 306, f, 22) + G(`${x + 188} ${y + 153}`, g[i]); }).join('');
    }
  },
  'a-workshop-should-be-a-text-file': {
    alt: 'One plain text file with a quiz marked in it, opening out into a facilitator and a room of participants',
    draw() {
      let s = R(0, 0, W, H, '#FF6B4A') + P('M560 330L1200 -60V720Z', '#FFD9A0', 'opacity=".38"');
      s += G('300 330', R(-215, -275, 430, 550, '#7A1F0E', 14, 'opacity=".35" transform="translate(14 16)"') + P('M-215 -275H140L215 -200V275H-215Z', '#1C1C28') + P('M140 -275L215 -200H140Z', '#4B4B63')
        + `<g font-family="JetBrains Mono, monospace" style="font-variant-ligatures:none">` + T(-180, -175, 46, '# Step one', { f: '#FFD166' }) + range(3, i => R(-180, -138 + i * 32, [330, 280, 190][i], 12, '#5D5D7A', 6)) + T(-180, 25, 46, '#[quiz]', { f: '#5CE1E6' }) + T(-180, 100, 42, '- [ ] all', { f: '#B8B8D0' }) + T(-180, 163, 42, '- [x] some', { f: '#7CFFB2' }) + T(-180, 226, 42, '- [ ] none', { f: '#B8B8D0' }) + '</g>', 'rotate(-4)');
      // the room: a facilitator and 30 participants, the limit the kits were written to
      const pal = ['#1C1C28', '#7A1F0E', '#0E6E73', '#FFF4E0', '#5B2A86'], skin = ['#8D5524', '#C68642', '#6B3E1D', '#A9672F'];
      const person = (x, y, k, c, h) => G(`${x} ${y}`, P(`M${-34 * k} ${64 * k}Q${-34 * k} ${8 * k} 0 ${8 * k}Q${34 * k} ${8 * k} ${34 * k} ${64 * k}Z`, c) + C(0, -14 * k, 21 * k, h));
      s += R(735, 70, 360, 190, '#FFF4E0', 14) + range(3, i => R(765, 102 + i * 36, [250, 190, 220][i], 14, '#FF6B4A', 7)) + L('M765 222L792 240L835 204', '#0E6E73', 13);
      s += person(655, 225, 1.65, '#1C1C28', '#8D5524') + L('M690 262L742 205', '#1C1C28', 20);
      for (let r = 0; r < 3; r++) for (let q = 0; q < 10; q++) s += person(606 + q * 58 + (r % 2) * 18, 402 + r * 88, 1, pal[(q * 3 + r) % 5], skin[(q + r * 2) % 4]);
      return s;
    }
  },
  'gender-on-impactmojo-a-roundup': {
    alt: 'Two dials of unpaid work per person per day: women 366 minutes, men 62 minutes',
    draw() {
      const arc = (cx, cy, r, min, c, w) => { const a = min / 720 * 2 * Math.PI, x = cx + r * Math.sin(a), y = cy - r * Math.cos(a); return `<path d="M${cx} ${cy - r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x} ${y}" fill="none" stroke="${c}" stroke-width="${w}"/>`; };
      const dial = (cx, min, c, lab, bg) => C(cx, 318, 262, bg) + range(60, i => { const a = i * 6 * Math.PI / 180, m = i % 5 === 0, r1 = 250, r2 = m ? 230 : 240; return L(`M${cx + r1 * Math.sin(a)} ${318 - r1 * Math.cos(a)}L${cx + r2 * Math.sin(a)} ${318 - r2 * Math.cos(a)}`, '#fff', m ? 6 : 3, 'opacity=".7"'); }) + `<circle cx="${cx}" cy="318" r="186" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="66"/>` + arc(cx, 318, 186, min, c, 66) + T(cx, 344, 122, min, { a: 'middle' }) + T(cx, 392, 38, 'minutes', { a: 'middle', w: 600 }) + T(cx, 640, 52, lab, { a: 'middle' });
      let s = R(0, 0, W, H, '#8E1652') + range(7, r => range(13, q => flower(q * 100 + (r % 2) * 50, r * 105 + 10, 26, '#A3215F', '#8E1652')));
      return s + dial(312, 366, '#FFC93C', 'Women', '#5E0B38') + dial(888, 62, '#5CE1E6', 'Men', '#5E0B38');
    }
  },
  'designing-an-impact-evaluation': {
    alt: 'Eight numbered steps climbing left to right, with step six, the counterfactual, carried back to the start',
    draw() {
      const c = ['#2EC4B6', '#2BB3B1', '#28A2AC', '#2591A7', '#2280A2', '#FF9F1C', '#1F6F9D', '#1C5E98'];
      let s = R(0, 0, W, H, '#FFF7E8') + C(1010, 150, 120, '#FFE0A3');
      for (let i = 0; i < 8; i++) { const x = 40 + i * 140, h = 112 + i * 47; s += R(x, H - h, 141, h, i === 5 ? '#F3D9AE' : c[i]) + R(x, H - h, 141, 14, i === 5 ? '#E8C27E' : '#fff', 0, i === 5 ? '' : 'opacity=".35"') + T(x + 70, H - 34, 78, i + 1, { a: 'middle', f: i === 5 ? '#C48A2C' : '#fff' }); }
      s += L('M812 250C700 40 330 20 138 330', '#D1495B', 14, 'stroke-dasharray="1 30"') + L('M118 268L132 344L200 306', '#D1495B', 14);
      s += G('112 440', R(-64, -64, 128, 128, '#D1495B', 18) + T(0, 33, 98, '6', { a: 'middle' }), 'rotate(-7)');
      const pers = (x, y, col) => C(x, y - 66, 23, '#7A4419') + P(`M${x - 33} ${y}Q${x - 33} ${y - 42} ${x} ${y - 42}Q${x + 33} ${y - 42} ${x + 33} ${y}Z`, col);
      s += range(3, i => pers(385 + i * 74 - (0), 205, '#2280A2')) + range(3, i => pers(385 + i * 74, 325, '#fff')).replace(/fill="#fff"/g, 'fill="#fff" stroke="#2280A2" stroke-width="5" stroke-dasharray="9 8"').replace(/fill="#7A4419"/g, 'fill="#E9D3BC"');
      return s;
    }
  },
  'animal-welfare-and-the-fifty-rupee-fine': {
    alt: 'A fifty-rupee coin from 1960 beside the tiny coin it is worth now, 3.79 rupees, and a watching bull',
    draw() {
      const coin = (x, y, r, t, fs) => C(x, y, r, '#B8860B') + C(x, y - r * .03, r * .96, '#FFCB3D') + `<circle cx="${x}" cy="${y - r * .03}" r="${r * .8}" fill="none" stroke="#B8860B" stroke-width="${r * .035}" stroke-dasharray="${r * .03} ${r * .075}" stroke-linecap="round"/>` + (t ? T(x, y + fs * .32, fs, t, { a: 'middle', f: '#5C3D00' }) : '');
      let s = R(0, 0, W, H, '#E8593C') + P('M0 545Q300 505 620 540T1200 530V660H0Z', '#7E2413');
      // bull, block-print style
      const dot = '#FFE9C7';
      s += G('735 330', P('M-215 225V60Q-250 20 -240 -45Q-205 -92 -130 -88Q-85 -160 -20 -150Q35 -140 50 -92Q105 -112 150 -150L170 -185Q205 -205 240 -185L305 -128Q330 -100 306 -78L262 -72Q230 -66 214 -28Q205 40 172 62V225H126V92Q30 118 -110 92L-128 120V225H-172V120L-186 100V225Z', '#24120C')
        + L('M178 -178Q140 -262 208 -300', '#FFF4DC', 17) + L('M232 -186Q300 -240 268 -312', '#FFF4DC', 17) + P('M160 -168Q112 -186 104 -152Q124 -128 160 -140Z', '#24120C')
        + C(246, -138, 11, dot) + C(246, -138, 5, '#24120C') + C(300, -100, 5, dot)
        + L('M-240 -40Q-290 20 -276 120', '#24120C', 12) + P('M-290 110H-262L-268 170H-288Z', '#24120C')
        + range(5, i => range(11, j => C(-185 + j * 33 + (i % 2) * 16, -58 + i * 30, 4.6, dot))) + range(9, i => C(120 + i * 9, -70 + i * 15 - 62, 7, i % 2 ? '#FFCB3D' : '#5CE1E6')));
      s += coin(235, 330, 205, '₹50', 156);
      s += coin(1110, 515, 205 * Math.sqrt(3.79 / 50), '', 0) + T(1164, 634, 60, '₹3.79', { a: 'end' });
      return s;
    }
  },
  'p-values-and-confidence-intervals': {
    alt: 'Washing hands above a scale in percentage points, with an interval running from 0.3 to 7.9 around an estimate of 4.1',
    draw() {
      const X = v => 130 + v * 104;
      let s = R(0, 0, W, H, '#0E4D92') + range(28, i => { seed = 40 + i * 977; rnd(); const r = 14 + rnd() * 46; return `<circle cx="${rnd() * W}" cy="${rnd() * 360}" r="${r}" fill="#fff" fill-opacity=".10" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>`; });
      // tap and drops
      s += P('M470 0H560V70Q560 96 586 96H660Q700 96 700 140V172H640V160Q640 150 628 150H560Q470 150 470 70Z', '#DDE7F0') + R(655, 190, 22, 70, '#8FD3FF', 11);
      // hands
      s += P('M340 300Q420 250 520 262L655 268Q690 272 684 296Q676 314 640 312L560 312L690 322Q722 328 714 350Q704 366 676 362L540 348Q600 372 560 388Q470 396 340 372Z', '#A9672F') + P('M1000 300Q920 262 830 276L716 290Q690 298 698 318Q706 332 740 328L800 326L700 350Q672 360 684 380Q698 394 726 386L840 364Q790 400 836 404Q920 398 1000 372Z', '#7B4520') + R(250, 285, 100, 105, '#FF6F59', 12) + R(990, 285, 100, 105, '#FFD23F', 12);
      s += [[560, 262, 26], [604, 250, 20], [642, 262, 28], [690, 268, 24], [735, 276, 20], [770, 270, 15]].map(([x, y, r]) => C(x, y, r, '#fff', 'opacity=".93"')).join('');
      // curve and interval on one scale, 0 to 9 points
      s += R(0, 452, W, 208, '#08325F');
      s += L(`M${X(0)} 590H${X(9)}`, '#8FB8E0', 6) + range(10, i => L(`M${X(i)} 590V602`, '#8FB8E0', 5));
      s += L(`M${X(0)} 478V590`, '#fff', 6, 'stroke-dasharray="3 14"') + T(X(0), 646, 42, '0', { a: 'middle' });
      s += R(X(.3), 520, X(7.9) - X(.3), 36, '#FFD23F', 18) + C(X(4.1), 538, 34, '#FF6F59', 'stroke="#fff" stroke-width="7"');
      s += T(X(.3) + 24, 508, 46, '0.3', {}) + T(X(7.9), 508, 46, '7.9', { a: 'end' }) + T(X(4.1), 646, 46, '4.1 points', { a: 'middle' });
      return s;
    }
  },
  'the-law-that-moved': {
    alt: 'A court building with 109 judgment files stacked before it, 15 of them pulled out of line because they were overruled or modified',
    draw() {
      seed = 21;
      let s = R(0, 0, W, H, '#F3E9D2') + C(600, 250, 235, '#F9C74F', 'opacity=".55"');
      s += `<path d="M430 170A170 150 0 0 1 770 170Z" fill="#8D2B1D"/>` + R(592, -4, 16, 40, '#8D2B1D', 6) + R(400, 166, 400, 24, '#5E1A10') + P('M285 235L600 172L915 235Z', '#C8553D') + R(285, 235, 630, 24, '#5E1A10') + range(8, i => R(312 + i * 78, 259, 34, 118, '#C8553D') + R(306 + i * 78, 259, 46, 10, '#8D2B1D')) + R(265, 377, 670, 16, '#5E1A10') + R(245, 393, 710, 12, '#8D2B1D');
      // 109 files; 15 out of line
      const out = new Set([4, 11, 17, 25, 33, 38, 47, 52, 60, 66, 74, 81, 89, 97, 104]);
      const cols = 28;
      for (let i = 0; i < 109; i++) { const q = i % cols, r = Math.floor(i / cols), x = 34 + q * 40.6, y = 432 + r * 56, o = out.has(i);
        s += G(`${x + 16} ${y + 22 - (o ? 9 : 0)}`, R(-15, -22, 30, 44, o ? '#D62839' : '#22577A', 4) + R(-9, -13, 18, 4, '#fff', 2) + R(-9, -4, 18, 4, '#fff', 2) + R(-9, 5, 11, 4, '#fff', 2), `rotate(${o ? (i % 2 ? 24 : -22) : 0}) scale(${o ? 1.22 : 1})`); }
      s += T(44, 150, 160, '15', { f: '#D62839' }) + T(48, 212, 52, 'of 109', { f: '#22577A' });
      return s;
    }
  },
  'find-the-other-column': {
    alt: 'Two tall columns of women drawn to scale, 62.6 per cent of Scheduled Tribe women and 31.0 per cent of women in the Others group in the labour force, beside two thin slivers for unemployment',
    draw() {
      const k = 8.1, base = 590;
      const fig = (x, y, c, op = 1) => G(`${x} ${y}`, `<g opacity="${op}">` + C(0, -30, 8, c) + P('M-14 0Q-13 -20 0 -20Q13 -20 14 0L9 0L17 0Z', c) + '</g>');
      // each figure is one woman in a hundred; ten to a row
      const crowd = (x, n, c) => range(100, i => { const q = i % 10, r = Math.floor(i / 10); return fig(x + q * 38, base - r * 52, i < n ? c : '#24476B'); });
      let s = R(0, 0, W, H, '#0D2A47');
      s += crowd(66, 63, '#FFB703') + crowd(518, 31, '#5CE1E6');
      s += T(48, 640, 40, '62.6%', { f: '#FFB703' }) + T(500, 640, 40, '31.0%', { f: '#5CE1E6' });
      s += R(935, 0, 265, H, '#F25C54') + T(1067, 150, 62, '1.7%', { a: 'middle' }) + T(1067, 480, 62, '4.7%', { a: 'middle' });
      s += range(2, i => G(`${1050 + i * 38} 262`, `<g transform="scale(1.35)">` + C(0, -30, 8, '#FFB703', i ? 'opacity=".7"' : '') + P('M-14 0Q-13 -20 0 -20Q13 -20 14 0Z', '#FFB703', i ? 'opacity=".7"' : '') + '</g>'));
      s += range(5, i => G(`${987 + i * 40} 592`, `<g transform="scale(1.35)">` + C(0, -30, 8, '#fff', i > 3 ? 'opacity=".7"' : '') + P('M-14 0Q-13 -20 0 -20Q13 -20 14 0Z', '#fff', i > 3 ? 'opacity=".7"' : '') + '</g>'));
      return s;
    }
  },
  'notes-and-new-courses': {
    alt: 'Eighteen printed course notebooks fanned out behind an open one with handwritten margin notes',
    draw() {
      const pal = ['#EF476F', '#F78C6B', '#FFD166', '#06D6A0', '#118AB2', '#9B5DE5'];
      let s = R(0, 0, W, H, '#123B3A') + range(12, i => range(7, j => C(i * 105 + (j % 2) * 52, j * 105, 5, '#1F5654')));
      s += range(18, i => G('600 760', R(-95, -690, 190, 270, pal[i % 6], 10) + R(-70, -655, 140, 16, '#fff', 8, 'opacity=".9"') + R(-70, -627, 90, 12, '#fff', 6, 'opacity=".6"') + R(-95, -690, 16, 270, '#000', 0, 'opacity=".18"'), `rotate(${-64 + i * (128 / 17)})`));
      s += G('600 455', P('M-330 -120Q-165 -165 0 -115Q165 -165 330 -120V170Q165 120 0 170Q-165 120 -330 170Z', '#0B2524') + P('M-316 -134Q-160 -178 0 -128V156Q-160 106 -316 152Z', '#FFFDF5') + P('M316 -134Q160 -178 0 -128V156Q160 106 316 152Z', '#FFF8E7')
        + range(6, i => R(-285, -112 + i * 38, i % 3 === 2 ? 130 : 205, 13, '#C9C2AE', 6)) + L('M-72 -80Q-48 -96 -30 -78M-72 -44Q-50 -58 -26 -44M-70 40Q-44 24 -28 42', '#EF476F', 7) + R(-285, -36, 150, 13, '#FFD166', 6)
        + C(95, -40, 40, '#118AB2') + C(215, -40, 40, '#06D6A0') + C(155, 55, 40, '#EF476F') + L('M135 -40H173M195 -4L178 20M114 -4L132 20', '#0B2524', 8));
      s += G('965 505', P('M-150 60L110 -70L128 -36L-132 94Z', '#FFD166') + P('M-150 60L-132 94L-184 98Z', '#F4D9B0') + P('M110 -70L128 -36L150 -47L132 -81Z', '#EF476F'));
      return s;
    }
  },
  'learning-by-doing': {
    alt: 'Two potted plants: the one marked reading has grown one unit, the one marked doing has grown six',
    draw() {
      const u = 64, base = 470;
      const pot = (x, c, c2) => P(`M${x - 95} ${base}H${x + 95}L${x + 70} 612H${x - 70}Z`, c) + R(x - 108, base - 14, 216, 36, c2, 8);
      const leaf = (x, y, d, c) => P(`M${x} ${y}Q${x + d * 40} ${y - 62} ${x + d * 112} ${y - 40}Q${x + d * 78} ${y + 16} ${x} ${y}Z`, c) + L(`M${x} ${y}Q${x + d * 50} ${y - 30} ${x + d * 88} ${y - 32}`, '#fff', 4, 'opacity=".45"');
      let s = R(0, 0, W, H, '#BFE8D9') + C(1040, 130, 86, '#FFE08A') + R(0, 600, W, 60, '#5B3A29');
      s += pot(300, '#C8553D', '#E07A5F') + pot(840, '#2B59C3', '#4C7BE8');
      s += L(`M300 ${base - 10}V${base - u}`, '#2D6A4F', 14) + leaf(300, base - 30, 1, '#52B788') + leaf(300, base - 30, -1, '#40916C');
      s += L(`M840 ${base - 10}V${base - 6 * u + 20}`, '#2D6A4F', 18);
      for (let i = 0; i < 5; i++) s += leaf(840, base - 40 - i * u, i % 2 ? 1 : -1, i % 2 ? '#52B788' : '#40916C');
      s += flower(840, base - 6 * u + 10, 62, '#FF6B6B', '#FFD23F');
      for (let i = 0; i <= 6; i++) s += R(560, base - 16 - i * u, i % 6 ? 26 : 42, 6, '#1B4332', 3);
      s += R(560, base - 16 - 6 * u, 6, 6 * u + 6, '#1B4332', 3);
      s += T(300, 574, 40, 'Reading', { a: 'middle' }) + T(840, 574, 40, 'Doing', { a: 'middle' });
      return s;
    }
  },
  'whats-new-early-october-2026': {
    alt: 'One hundred kites in an evening sky, twenty of them new and flying brighter at the front',
    draw() {
      seed = 77;
      const pal = ['#FFD23F', '#FF4D6D', '#5CE1E6', '#B8F35A', '#FF9F1C'];
      let s = `<defs><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B3A8C"/><stop offset=".65" stop-color="#7A4BC0"/><stop offset="1" stop-color="#FF8A5B"/></linearGradient></defs>` + R(0, 0, W, H, 'url(#d)');
      const kite = (x, y, k, c, r, tail, op) => G(`${x} ${y}`, `<g opacity="${op}" transform="scale(${k})">` + (tail ? L('M0 34Q-14 60 4 84Q18 104 0 128', c, 3.5) : '') + P('M0 -34L30 0L0 34L-30 0Z', c) + P('M0 -34L0 34L30 0Z', '#000', 'opacity=".16"') + P('M-9 32L9 32L0 20Z', '#fff') + L('M-27 0Q0 -22 27 0', '#fff', 2.5) + '</g>', `rotate(${r})`);
      // 80 courses already there
      const pts = []; for (let i = 0; i < 80; i++) { const q = i % 16, r = Math.floor(i / 16); pts.push([36 + q * 75 + rnd() * 34, 40 + r * 92 + rnd() * 46]); }
      s += pts.map(([x, y]) => kite(x, y, .5, '#D9CBFF', -30 + rnd() * 60, 0, .75)).join('');
      // 20 new ones
      const np = []; for (let i = 0; i < 20; i++) { const q = i % 7, r = Math.floor(i / 7); np.push([95 + q * 168 + (r % 2) * 70 + rnd() * 24, 92 + r * 165 + rnd() * 34]); }
      s += np.map(([x, y], i) => L(`M${x} ${y + 30}Q${(x + 600) / 2 + 40} ${y + 260} ${560 + i * 4} 640`, '#fff', 1.6, 'opacity=".35"')).join('') + np.map(([x, y], i) => kite(x, y, 1.5, pal[i % 5], -24 + rnd() * 48, 1, 1)).join('');
      s += P('M0 660V600H90V560H190V610H300V575H380V545H460V600H545V585H660V612H760V552H850V590H960V565H1060V605H1200V660Z', '#23123F') + range(24, i => R(24 + i * 49, 622, 13, 17, '#FFD23F', 2, `opacity="${i % 3 ? .85 : .25}"`));
      return s;
    }
  },
};

export { W, H, T, R, C, P, L, G, flower, range, rnd, setSeed };
export const svg = slug => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="'Bricolage Grotesque', sans-serif">${covers[slug].draw()}</svg>`;
