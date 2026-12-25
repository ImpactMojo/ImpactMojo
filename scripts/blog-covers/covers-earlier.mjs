// Covers for the 32 posts that had a grey labelled diagram on the blog page until 25 December 2026.
// Same canvas, type and flat colour as covers.mjs. Each picture draws one idea or figure from its post.
// A post whose example is invented gets no number on its cover.
import { covers, W, H, T, R, C, P, L, G, flower, range, rnd, setSeed } from './covers.mjs';
import { letters } from './letters.mjs';

const skin = ['#8D5524', '#C68642', '#6B3E1D', '#A9672F'];
// head and shoulders, standing on (x, y)
const bust = (x, y, k, c, h) => G(`${x} ${y}`, P(`M${-34 * k} 0Q${-34 * k} ${-56 * k} 0 ${-56 * k}Q${34 * k} ${-56 * k} ${34 * k} 0Z`, c) + C(0, -78 * k, 21 * k, h));
// walking figure, feet on (x, y); d is the direction
const walker = (x, y, k, c, h, d = 1, extra = '') => G(`${x} ${y}`, `<g transform="scale(${k * d} ${k})">` + L('M-4 -92L-34 -4M4 -92L30 -6', '#22223B', 17) + P('M-32 -86Q-36 -178 0 -180Q36 -178 32 -86Z', c) + L('M18 -160L50 -112', h, 13) + C(4, -208, 25, h) + P('M-22 -212Q-20 -238 6 -237Q28 -235 29 -216Q8 -226 -22 -212Z', '#1B1B1B') + extra + '</g>');
const cloud = (x, y, k, c, o = 1) => G(`${x} ${y}`, `<g transform="scale(${k})" opacity="${o}">` + C(-60, 0, 40, c) + C(0, -22, 56, c) + C(62, 0, 42, c) + R(-62, -2, 126, 42, c, 20) + '</g>');

Object.assign(covers, {
  'dividing-good-by-money': {
    alt: 'A division sign made of a red heart above a bar and a rupee coin below it',
    draw() {
      let s = R(0, 0, W, H, '#0B7A75') + range(9, i => range(16, j => T(20 + j * 80 + (i % 2) * 40, 60 + i * 78, 44, '÷', { f: '#0E8A84' })));
      s += P('M600 268C470 190 452 118 484 68C516 22 580 34 600 86C620 34 684 22 716 68C748 118 730 190 600 268Z', '#FF4D6D') + P('M506 82C516 60 540 54 558 64', 'none', 'stroke="#FFC2CD" stroke-width="13" stroke-linecap="round"');
      s += R(250, 306, 700, 62, '#FFF3D6', 31);
      s += C(600, 512, 122, '#C98A00') + C(600, 506, 116, '#FFC933') + `<circle cx="600" cy="506" r="94" fill="none" stroke="#C98A00" stroke-width="7" stroke-dasharray="3 15" stroke-linecap="round"/>` + T(600, 553, 138, '₹', { a: 'middle', f: '#6B4600', ls: 0 });
      return s;
    }
  },
  'counterfactual-habit': {
    alt: 'A road that forks: a person walks one branch while their dotted outline walks the other',
    draw() {
      let s = R(0, 0, W, H, '#3D1E6D') + C(600, 150, 88, '#FFD166') + range(46, i => { if (!i) setSeed(9); return C(rnd() * W, rnd() * 250, 1.5 + rnd() * 2.5, '#fff', 'opacity=".6"'); });
      s += P('M0 330Q300 250 620 310T1200 280V660H0Z', '#5A2E9B') + P('M0 420Q320 350 640 400T1200 380V660H0Z', '#7442BE');
      s += L('M600 700V590C600 500 420 480 180 380', '#FFE8C2', 96) + L('M600 700V590C600 500 780 480 1020 380', '#A98BDA', 96);
      s += L('M600 650V590C600 500 420 480 230 400', '#F0B45A', 8, 'stroke-dasharray="26 26"') + L('M612 588C632 504 790 474 970 400', '#fff', 8, 'stroke-dasharray="2 24"');
      s += walker(330, 452, 1.42, '#FF6B6B', '#8D5524', -1);
      s += G('872 452', '<g transform="scale(1.42)" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="1 12" stroke-linecap="round"><path d="M-4 -92L-34 -4M4 -92L30 -6"/><path d="M-32 -86Q-36 -178 0 -180Q36 -178 32 -86Z"/><path d="M22 -160L52 -112"/><circle cx="4" cy="-208" r="25"/></g>');
      return s;
    }
  },
  'what-the-evidence-says-about-cash-transfers': {
    alt: 'Two baskets of food drawn to scale: 158 dollars of household spending a month before a cash transfer in Kenya and 193 dollars nine months after it began',
    draw() {
      let s = R(0, 0, W, H, '#FFC145') + range(10, i => P(`M${i * 130 - 40} 0H${i * 130 + 25}V128Q${i * 130 - 7} 168 ${i * 130 - 40} 128Z`, '#E4572E') + P(`M${i * 130 + 25} 0H${i * 130 + 90}V128Q${i * 130 + 57} 168 ${i * 130 + 25} 128Z`, '#FFF3D6')) + R(0, 560, W, 100, '#A23B12');
      const veg = (x, y, r, i) => [C(x, y, r, '#D62839') + L(`M${x} ${y - r}l5 -12`, '#2D6A4F', 7), C(x, y, r, '#6A2C91') + P(`M${x - 16} ${y - r + 4}Q${x} ${y - r - 16} ${x + 16} ${y - r + 4}Z`, '#2D6A4F'), C(x, y, r, '#F4F1DE') + C(x - 6, y - 6, r * .5, '#fff'), C(x, y, r, '#FB8500'), C(x, y, r, '#52B788') + C(x - 6, y - 8, r * .35, '#95D5B2')][i % 5];
      // basket areas are in the ratio 158 to 193
      const basket = (x, k, n, lab, pile) => G(`${x} 578`, `<g transform="scale(${k})">` + pile.map(([a, b, r], i) => veg(a, b, r, i + n)).join('') + P('M-190 -200H190L150 0H-150Z', '#8B5E34') + range(4, r => range(9, q => R(-172 + q * 39 + (r % 2) * 14, -186 + r * 46, 30, 32, '#A87444', 5))) + R(-204, -216, 408, 34, '#6F4518', 14) + '</g>') + R(x - 128 * k, 578 - 150 * k, 256 * k, 100 * k, '#FFF3D6', 14) + T(x, 578 - 72 * k, 84 * k, lab, { a: 'middle', f: '#3B1F0B', ls: -2 });
      const p1 = [[-130, -230, 42], [-50, -240, 46], [36, -236, 44], [122, -230, 42], [-88, -292, 38], [-4, -300, 40], [78, -292, 38]];
      s += basket(310, .9, 0, '$158', p1) + basket(850, .9 * Math.sqrt(193 / 158), 2, '$193', p1.concat([[-46, -350, 34], [40, -350, 34]]));
      return s;
    }
  },
  'writing-a-tor-for-research': {
    alt: 'A leaning stack of 200 pages beside a slim report of 30 pages, both drawn to the same scale',
    draw() {
      let s = R(0, 0, W, H, '#1F6FEB') + C(330, 300, 250, '#3A84F5') + R(0, 585, W, 75, '#0B2E6B');
      // one sheet is 2.3 units thick
      const stack = (x, n, sway) => range(n, i => { const y = 585 - (i + 1) * 2.3; return R(x - 170 + Math.sin(i / 17) * sway + (i / n) * sway, y, 340, 2.3, i % 4 === 0 ? '#C9D3E3' : i % 9 === 0 ? '#FFD166' : '#fff'); });
      s += stack(330, 200, 13) + stack(850, 30, 0);
      s += R(680, 500, 340, 16, '#FF6B4A', 4);
      s += T(330, 108, 118, '200', { a: 'middle' }) + T(850, 440, 118, '30', { a: 'middle', f: '#FFD166' }) + T(850, 640, 48, 'pages', { a: 'middle', w: 700 }) + T(330, 640, 48, 'pages', { a: 'middle', w: 700 });
      s += walker(1090, 588, 1.15, '#FF6B4A', '#6B3E1D', -1);
      return s;
    }
  },
  'knowing-what-you-want': {
    alt: 'Seven doorways one inside another, each a different colour, opening on a rising sun',
    draw() {
      const c = ['#2B2D74', '#5B3AA8', '#A03CA8', '#E0457B', '#FF7A59', '#FFB347', '#FFE27A'];
      let s = R(0, 0, W, H, '#1B1C52');
      // seven doors for the seven questions in the post
      c.forEach((f, i) => { const w = 960 - i * 122, h = 640 - i * 72, x = 600 - w / 2; s += P(`M${x} ${H}V${H - h + w / 2 * .42}Q${x} ${H - h} 600 ${H - h}Q${x + w} ${H - h} ${x + w} ${H - h + w / 2 * .42}V${H}Z`, f); });
      s += C(600, 560, 58, '#fff') + range(9, i => { const a = Math.PI + i * Math.PI / 8; return L(`M${600 + 70 * Math.cos(a)} ${560 + 70 * Math.sin(a)}L${600 + 88 * Math.cos(a)} ${560 + 88 * Math.sin(a)}`, '#fff', 7); }) + R(486, 600, 228, 60, '#FF9F45');
      s += walker(600, 652, .62, '#1B1C52', '#6B3E1D');
      return s;
    }
  },
  'making-accessible-websites': {
    alt: 'A cloud of 393 red dots thinning to 77, 21, 14, one and then none, each group drawn dot for dot',
    draw() {
      const n = [393, 77, 21, 14, 1, 0], xs = [212, 500, 688, 838, 965, 1095], ga = 2.39996;
      let s = R(0, 0, W, H, '#FFF4E3') + P('M0 470Q600 430 1200 500V660H0Z', '#17C3B2');
      n.forEach((k, j) => { s += range(k, i => { const r = 9.1 * Math.sqrt(i + .5), a = i * ga; return C(xs[j] + r * Math.cos(a), 262 + r * Math.sin(a), 7.2, ['#E63946', '#F25F5C', '#C9184A'][i % 3]); }); s += T(xs[j], 590, [104, 84, 70, 70, 70, 104][j], k, { a: 'middle', f: j === 5 ? '#FFF4E3' : '#063B36', ls: -2 }); });
      s += C(1095, 262, 70, '#17C3B2') + L('M1062 264L1086 290L1130 236', '#fff', 17);
      return s;
    }
  },
  'meal-demystified': {
    alt: 'A steel thali with rice in the middle and four bowls marked M, E, A and L',
    draw() {
      let s = R(0, 0, W, H, '#D1345B') + range(7, r => range(13, q => G(`${q * 100 + (r % 2) * 50} ${r * 110}`, P('M0 -22L22 0L0 22L-22 0Z', '#DE4A6E'))));
      s += `<ellipse cx="600" cy="352" rx="492" ry="292" fill="#7C1531" opacity=".5"/><ellipse cx="600" cy="332" rx="492" ry="292" fill="#C3CDD6"/><ellipse cx="600" cy="328" rx="470" ry="274" fill="#E9EEF2"/><ellipse cx="600" cy="332" rx="430" ry="244" fill="#D5DDE4"/>`;
      const bowl = (x, y, c, t, d) => C(x, y + 8, 98, '#8E9BA8') + C(x, y, 98, '#F6F9FB') + C(x, y, 82, c) + d + T(x, y + 34, 100, t, { a: 'middle', ls: 0 });
      s += bowl(330, 250, '#E9A800', 'M', '') + bowl(512, 166, '#2A9D4A', 'E', '') + bowl(702, 166, '#C1440E', 'A', '') + bowl(878, 250, '#7B2CBF', 'L', '');
      s += `<ellipse cx="560" cy="428" rx="170" ry="92" fill="#fff"/>` + range(90, i => { if (!i) setSeed(5); const a = rnd() * 6.28, r = Math.sqrt(rnd()); return `<ellipse cx="${560 + 158 * r * Math.cos(a)}" cy="${424 + 80 * r * Math.sin(a)}" rx="8" ry="3" fill="#E8E2D2" transform="rotate(${rnd() * 180} ${560 + 158 * r * Math.cos(a)} ${424 + 80 * r * Math.sin(a)})"/>`; });
      s += C(790, 440, 74, '#E8B873') + C(790, 440, 66, '#F4CF93') + [[768, 420], [806, 432], [782, 462], [816, 466], [762, 450]].map(([x, y]) => C(x, y, 8, '#B97A33')).join('') + P('M395 400Q380 368 408 352Q440 372 420 404Z', '#3A9D23') + P('M392 420Q356 414 352 384Q392 382 402 410Z', '#57B83A');
      return s;
    }
  },
  'theory-of-change-pitfalls': {
    alt: 'A straight road with five numbered holes in it and a traveller about to reach the first',
    draw() {
      let s = R(0, 0, W, H, '#FF9E3D') + C(980, 130, 80, '#FFE8A3') + P('M0 290Q200 180 420 270Q640 170 860 262Q1040 190 1200 260V400H0Z', '#F07B1D') + P('M0 320H1200V660H0Z', '#7A3412') + R(0, 320, W, 34, '#3F8F4F');
      s += R(0, 354, W, 12, '#2F6E3B');
      for (let i = 0; i < 5; i++) { const x = 300 + i * 190, d = 215 + (i % 2) * 36; s += P(`M${x - 66} 316H${x + 66}L${x + 44} ${316 + d}Q${x} ${340 + d} ${x - 44} ${316 + d}Z`, '#2B1006') + P(`M${x - 66} 316H${x - 50}L${x - 32} ${316 + d}L${x - 44} ${316 + d}Z`, '#531F0A') + T(x, 316 + d - 34, 108, i + 1, { a: 'middle', f: '#FFD166' }); }
      s += range(40, i => { if (!i) setSeed(14); const x = rnd() * W, y = 400 + rnd() * 240; return Math.min(...[0, 1, 2, 3, 4].map(k => Math.abs(x - 300 - k * 190))) > 78 ? C(x, y, 5 + rnd() * 8, '#91481F') : ''; });
      s += walker(150, 322, 1.0, '#1D4E89', '#8D5524') + L('M196 214V322', '#FFF3D6', 7) + P('M196 212H262L246 234L262 256H196Z', '#fff');
      return s;
    }
  },
  'why-impactmojo-exists': {
    alt: 'A large open padlock with a price tag of zero rupees and flowers growing through its shackle',
    draw() {
      let s = R(0, 0, W, H, '#00A676') + range(6, i => C(1010, 120, 90 + i * 95, '#fff', 'opacity=".05"'));
      s += `<path d="M448 330V210A132 132 0 0 1 712 210V236" fill="none" stroke="#DDE7EA" stroke-width="54" stroke-linecap="round" transform="rotate(-20 448 330)"/>`;
      s += R(356, 310, 430, 330, '#C98A00', 36) + R(356, 300, 430, 326, '#FFC933', 36) + R(380, 322, 382, 18, '#FFE08A', 9);
      s += T(571, 545, 220, '₹0', { a: 'middle', f: '#5C3D00' });
      const st = (x, y, h, r, a, b) => L(`M${x} ${y}Q${x + 14} ${y - h / 2} ${x} ${y - h}`, '#0B4F3A', 9) + P(`M${x + 6} ${y - h * .4}Q${x + 44} ${y - h * .62} ${x + 52} ${y - h * .3}Q${x + 26} ${y - h * .24} ${x + 6} ${y - h * .4}Z`, '#0B4F3A') + flower(x, y - h, r, a, b);
      s += st(150, 660, 300, 60, '#FF5D73', '#FFE08A') + st(262, 660, 170, 44, '#fff', '#FF9F1C') + st(60, 660, 170, 42, '#FFD166', '#C1121F') + st(900, 660, 230, 52, '#FFD166', '#C1121F') + st(1030, 660, 370, 66, '#fff', '#FF5D73') + st(1140, 660, 200, 48, '#FF5D73', '#FFE08A') + st(560, 306, 96, 40, '#FF5D73', '#FFE08A');
      return s;
    }
  },
  'sample-size-matters': {
    alt: 'A hundred houses at night with eighty of their windows lit, for a study with 80 per cent power',
    draw() {
      setSeed(31);
      const dark = new Set(); while (dark.size < 20) dark.add(Math.floor(rnd() * 100));
      const roof = ['#E4572E', '#F3A712', '#2EC4B6', '#A8C686', '#E56399'];
      let s = R(0, 0, W, H, '#0A1F44') + C(1110, 70, 44, '#FFF3C4') + C(1130, 58, 40, '#0A1F44');
      for (let i = 0; i < 100; i++) { const q = i % 20, r = Math.floor(i / 20), x = 14 + q * 59, y = 150 + r * 104, o = !dark.has(i);
        s += R(x + 4, y + 34, 46, 46, o ? '#24427A' : '#142C57') + P(`M${x - 2} ${y + 38}L${x + 27} ${y + 6}L${x + 56} ${y + 38}Z`, o ? roof[(q * 2 + r) % 5] : '#1C3767') + R(x + 16, y + 46, 22, 24, o ? '#FFD84D' : '#0A1F44', 2) + (o ? L(`M${x + 27} ${y + 46}v24`, '#C98A00', 2) : ''); }
      s += T(24, 112, 112, '80%', { f: '#FFD84D' });
      return s;
    }
  },
  'from-learner-to-leader': {
    alt: 'One lit lamp whose flame lights two more, and those light the rows behind them',
    draw() {
      const lamp = (x, y, k) => G(`${x} ${y}`, `<g transform="scale(${k})">` + C(0, -62, 92, '#FFB703', 'opacity=".13"') + C(0, -58, 58, '#FFB703', 'opacity=".2"') + P('M0 -112Q36 -62 18 -36Q0 -20 -18 -36Q-36 -62 0 -112Z', '#FF8800') + P('M0 -84Q18 -56 9 -40Q0 -32 -9 -40Q-18 -56 0 -84Z', '#FFF1A8') + P('M-78 -34Q0 -10 78 -34Q70 26 0 28Q-70 26 -78 -34Z', '#C8553D') + P('M-78 -34Q0 -56 78 -34Q0 -10 -78 -34Z', '#7A2716') + range(5, i => C(-40 + i * 20, 4 + (2 - Math.abs(i - 2)) * 4, 4.5, '#FFD166')) + '</g>');
      let s = R(0, 0, W, H, '#4A0D45') + P('M600 640L1330 60V-20H-130V60Z', '#6A1B62', 'opacity=".55"');
      const rows = [[1, 580, 1.55, 0], [2, 420, 1.12, 330], [4, 295, .82, 250], [8, 200, .58, 142], [16, 128, .4, 74]];
      [...rows].reverse().forEach(([n, y, k, g]) => { s += range(n, i => lamp(600 + (i - (n - 1) / 2) * g, y, k)); });
      return s;
    }
  },
  'whats-coming-in-2026': {
    alt: 'A road through hills with thirteen milestone flags: ten green for finished, two amber for in progress and one white still ahead',
    draw() {
      let s = R(0, 0, W, H, '#8FD3F4') + C(190, 118, 70, '#FFE27A') + cloud(520, 100, .9, '#fff');
      s += P('M0 280Q240 130 520 240Q760 110 1200 230V660H0Z', '#6BBF8A') + P('M0 380Q360 250 720 350Q980 270 1200 340V660H0Z', '#46A36C') + P('M0 520Q400 430 1200 500V660H0Z', '#2F8455');
      const pts = [[50, 616], [180, 600], [312, 584], [444, 566], [578, 546], [712, 518], [836, 474], [872, 400], [752, 372], [634, 350], [566, 290], [662, 252], [764, 222]];
      const d = 'M-40 640C300 600 980 580 910 440C870 360 500 400 540 312C566 262 700 264 800 214';
      s += L(d, '#4B4E57', 60) + L(d, '#FFF3D6', 5, 'stroke-dasharray="22 22"');
      const col = i => i < 10 ? '#0B6E4F' : i < 12 ? '#FFB703' : '#fff';
      [...pts.keys()].reverse().forEach(i => { const [x, y] = pts[i], k = .56 + (y - 220) / 400 * .8; s += G(`${x} ${y - 26 * k}`, `<g transform="scale(${k})">` + R(-4, -128, 9, 132, '#3A2A1A', 3) + P('M5 -128H92L72 -99L92 -70H5Z', col(i)) + (i < 10 ? L('M24 -100L38 -86L62 -114', '#fff', 9) : '') + '</g>'); });
      return s + T(1165, 128, 150, '2026', { a: 'end', f: '#0B3B2E' });
    }
  },
  'history-of-mel': {
    alt: 'Four bands of earth, oldest at the bottom: M in the 1960s, E joins in the 1980s, A in the 2000s and L in the 2010s',
    draw() {
      const b = [['#F2C14E', '2010s', 'MEAL'], ['#F78154', '2000s', 'MEA'], ['#B4436C', '1980s', 'ME'], ['#5F0F40', '1960s', 'M']];
      let s = R(0, 0, W, H, '#CDEBF0');
      b.forEach(([c, d, t], i) => { const y = 52 + i * 152; s += P(`M0 ${y + 14}Q300 ${y - 22} 600 ${y + 8}T1200 ${y}V660H0Z`, c);
        const ink = i < 2 ? '#3A0A28' : '#FFE8D1'; s += T(56, y + 116, 62, d, { f: ink, w: 700 });
        [...t].forEach((ch, k) => { const x = 420 + k * 178, nw = k === t.length - 1; s += (nw ? R(x - 66, y + 26, 132, 114, i < 2 ? '#3A0A28' : '#FFE8D1', 16) : '') + T(x, y + 121, 112, ch, { a: 'middle', ls: 0, f: nw ? c : ink, x: nw ? '' : ' opacity=".55"' }); }); });
      return s;
    }
  },
  'indicators-that-matter': {
    alt: 'A dressing-table mirror ringed with bulbs reflecting the number 500, beside a clipboard that holds only a question mark',
    draw() {
      let s = R(0, 0, W, H, '#F72585') + range(12, i => R(i * 104, 0, 52, H, '#FB4699'));
      s += R(0, 560, W, 100, '#5B0E3A') + R(180, 40, 610, 530, '#FFD166', 60) + R(236, 96, 498, 418, '#BDE9F7', 34) + P('M236 330L470 96H590L236 450Z', '#fff', 'opacity=".45"');
      const bulb = (x, y) => C(x, y, 27, '#FFF7D6', 'opacity=".55"') + C(x, y, 19, '#fff');
      s += range(6, i => bulb(235 + i * 100, 68)) + range(5, i => bulb(208, 146 + i * 92) + bulb(762, 146 + i * 92));
      s += T(486, 372, 236, '500', { a: 'middle', f: '#5B0E3A' }) + R(420, 560, 130, 26, '#C98A00', 8);
      s += G('985 370', R(-125, -180, 250, 340, '#7A3E12', 18) + R(-104, -150, 208, 290, '#FFFDF5', 8) + R(-48, -204, 96, 50, '#C3CDD6', 12) + T(0, 82, 240, '?', { a: 'middle', f: '#F72585', ls: 0 }), 'rotate(7)');
      s += P('M850 660Q838 570 880 520Q900 498 930 508L1010 530Q1028 540 1016 556Q1004 566 980 560L1000 590V660Z', '#8D5524');
      return s;
    }
  },
  'data-quality-field': {
    alt: 'An interviewer with a clipboard under a red umbrella, walking a flooded village path in heavy rain',
    draw() {
      setSeed(8);
      let s = R(0, 0, W, H, '#456990') + cloud(200, 90, 1.9, '#33506F') + cloud(620, 60, 2.2, '#2C4763') + cloud(1040, 100, 1.9, '#33506F');
      s += P('M0 400Q240 320 500 390T1200 360V660H0Z', '#2F6B4F') + G('190 440', R(-110, -110, 220, 120, '#C98A5B') + P('M-150 -100L0 -210L150 -100Z', '#8B5A2B') + R(-28, -70, 56, 80, '#5B3416')) + G('1050 420', R(-84, -84, 168, 96, '#D9A066') + P('M-116 -76L0 -164L116 -76Z', '#6F4518') + R(-22, -54, 44, 66, '#4A2A10'));
      s += P('M0 480Q300 440 620 476T1200 456V660H0Z', '#7FB7BE') + [[260, 560, 130], [640, 610, 210], [980, 560, 120], [610, 600, 120]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .15}" fill="none" stroke="#D3F3EE" stroke-width="6"/>`).join('');
      s += range(95, () => { const x = rnd() * 1260, y = rnd() * 560; return L(`M${x} ${y}l-12 40`, '#D3F3EE', 4, 'opacity=".55"'); });
      s += walker(610, 612, 1.62, '#FFD23F', '#6B3E1D', 1, G('62 -120', R(-20, -30, 44, 60, '#fff', 4) + R(-12, -18, 28, 5, '#456990') + R(-12, -6, 28, 5, '#456990') + R(-12, 6, 18, 5, '#456990'), 'rotate(10)'));
      s += L('M560 340V92', '#22223B', 11) + P('M330 190Q350 44 575 32Q800 44 820 190Q780 160 738 190Q696 160 656 190Q616 160 575 190Q534 160 494 190Q454 160 412 190Q370 160 330 190Z', '#EF233C') + P('M494 190Q510 80 575 32Q640 80 656 190Q616 160 575 190Q534 160 494 190Z', '#FF6B7D') + C(575, 28, 9, '#22223B');
      return s;
    }
  },
  'participatory-mel': {
    alt: 'Villagers sitting in a ring around a map of their village laid out on the ground, seen from above',
    draw() {
      const c = ['#E4572E', '#17BEBB', '#FFC914', '#76B041', '#D81E5B', '#3D5A80', '#F4F1DE'];
      let s = R(0, 0, W, H, '#C8793F') + range(120, i => { if (!i) setSeed(17); return C(rnd() * W, rnd() * H, 2 + rnd() * 5, '#B56630'); });
      s += `<ellipse cx="600" cy="330" rx="360" ry="196" fill="#E9B872"/>`;
      s += L('M262 380C390 300 470 420 600 350S800 250 940 290', '#2A9DF4', 26) + L('M420 190L500 300L560 470', '#FFF7E3', 12, 'stroke-dasharray="1 20"') + L('M500 300L790 420', '#FFF7E3', 12, 'stroke-dasharray="1 20"');
      const hut = (x, y, f) => R(x - 22, y - 14, 44, 34, '#fff', 3) + P(`M${x - 32} ${y - 12}L${x} ${y - 46}L${x + 32} ${y - 12}Z`, f), tree = (x, y) => C(x, y, 22, '#2D6A4F') + C(x - 6, y - 6, 9, '#52B788');
      s += hut(410, 268, '#C1121F') + hut(560, 236, '#C1121F') + hut(640, 262, '#C1121F') + hut(700, 440, '#C1121F') + hut(840, 372, '#3D348B') + tree(338, 318) + tree(470, 438) + tree(760, 232) + tree(812, 250) + tree(620, 440) + C(640, 180, 20, '#2A9DF4') + `<circle cx="640" cy="180" r="24" fill="none" stroke="#fff" stroke-width="7"/>`;
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832 + .1, x = 600 + 478 * Math.cos(a), y = 330 + 272 * Math.sin(a), deg = Math.atan2(330 - y, 600 - x) * 180 / Math.PI + 90;
        s += G(`${x} ${y}`, `<ellipse cx="0" cy="0" rx="54" ry="34" fill="${c[i % 7]}"/>` + L('M-40 -8L-26 -48M40 -8L26 -48', skin[i % 4], 14) + C(0, -6, 25, '#1B1B1B') + (i % 3 ? P('M-25 -6A25 25 0 0 0 25 -6Q0 26 -25 -6Z', c[(i + 3) % 7]) : ''), `rotate(${deg})`); }
      return s;
    }
  },
  'toc-for-complex-programmes': {
    alt: 'A kolam in which one unbroken line loops around a grid of dots, with a short straight arrow beneath it',
    draw() {
      let s = R(0, 0, W, H, '#A4161A') + range(60, i => { if (!i) setSeed(23); return C(rnd() * W, rnd() * H, 3 + rnd() * 12, '#AE2226'); });
      // a mirror-curve kolam: one line round 7 by 4 dots, closed because 7 and 4 share no factor
      const u = 134, tri = (t, n) => { const m = t % (2 * n); return m < n ? m : 2 * n - m; };
      const pt = k => { const x = tri(k / 2, 7), y = tri(k / 2 + .5, 4), o = v => v === 0 ? -.1 : 0; return [131 + (x + o(x) + (x === 7 ? .1 : 0)) * u, 36 + (y + o(y) + (y === 4 ? .1 : 0)) * u]; };
      let d = 'M' + pt(0).join(' ');
      for (let k = 0; k < 112; k++) { const [a, b, c, e] = [k + 111, k, k + 1, k + 2].map(pt); d += `C${(b[0] + (c[0] - a[0]) / 5).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 5).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 5).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 5).toFixed(1)} ${c.join(' ')}`; }
      s += L(d, '#7A0C10', 20, 'transform="translate(0 6)"') + L(d, '#FFF3E0', 12);
      s += range(4, r => range(7, q => C(131 + (q + .5) * u, 36 + (r + .5) * u, 13, ['#FFD166', '#FF9F1C', '#80ED99', '#4CC9F0'][(q + r) % 4])));
      return s + L('M430 622H770M742 598L772 622L742 646', '#FFD166', 13);
    }
  },
  'assumption-testing': {
    alt: 'A rope bridge over a gorge with one cracked plank and two missing, and a traveller testing the next board with a stick',
    draw() {
      let s = R(0, 0, W, H, '#FFD9B8') + C(600, 170, 105, '#FF8C61') + P('M160 660L330 300L470 420L600 280L760 430L890 290L1050 660Z', '#F4A98A');
      s += P('M0 330H270L238 450L280 560L240 660H0Z', '#3D405B') + P('M1200 330H930L966 460L924 560L960 660H1200Z', '#3D405B') + P('M0 330H270L262 360H0Z', '#5FA777') + P('M1200 330H930L938 360H1200Z', '#5FA777') + P('M262 610H940L960 660H240Z', '#4EA8DE');
      const y = x => 338 + 78 * (1 - ((x - 600) / 336) ** 2);
      s += L(`M250 226Q600 380 950 226`, '#7A4B22', 9) + range(13, i => { const x = 285 + i * 52.5, t = (x - 250) / 700, ty = 226 + 154 * 2 * t * (1 - t); return L(`M${x} ${ty}V${y(x)}`, '#7A4B22', 4); }) + R(240, 210, 18, 128, '#5B3416', 5) + R(942, 210, 18, 128, '#5B3416', 5);
      s += range(17, i => { const x = 282 + i * 39.8; if (i === 9 || i === 13) return ''; const crack = i === 8; return G(`${x} ${y(x)}`, R(-17, -8, 34, 20, crack ? '#E63946' : i % 2 ? '#C98A4B' : '#B5793C', 4) + (crack ? L('M-4 -8L4 0L-3 5L5 12', '#fff', 4) : ''), `rotate(${(600 - x) / 25})`); });
      s += G('642 560', R(-17, -8, 34, 18, '#C98A4B', 4), 'rotate(38)') + G('800 525', R(-17, -8, 34, 18, '#B5793C', 4), 'rotate(-24)');
      s += walker(500, 410, .98, '#1D7874', '#6B3E1D') + L('M546 300L596 408', '#22223B', 8);
      return s;
    }
  },
  'toc-vs-logframe': {
    alt: 'A page split in two: a winding river on a map on the left, a ruled grid of four by four on the right',
    draw() {
      const c = ['#FF5D73', '#FFD166', '#17C3B2', '#fff'];
      let s = R(0, 0, 600, H, '#F6E7C1') + R(600, 0, 600, H, '#26418F');
      s += [[120, 130, 90], [445, 540, 88], [500, 130, 60]].map(([x, y, r]) => [1, .7, .4].map(k => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.4 * k}" ry="${r * k}" fill="none" stroke="#D9B66B" stroke-width="7"/>`).join('')).join('');
      s += L('M60 620C240 600 60 430 240 390S420 420 420 290S250 190 390 60', '#2A9DF4', 40) + L('M330 -20C340 40 380 40 390 60', '#2A9DF4', 40);
      s += L('M60 520C130 470 90 330 210 290C330 250 290 130 500 260', '#E4572E', 12, 'stroke-dasharray="1 25"') + C(60, 520, 24, '#E4572E') + C(60, 520, 9, '#fff') + P('M500 262Q452 200 500 162Q548 200 500 262Z', '#E4572E') + C(500, 204, 16, '#fff');
      s += range(16, i => { const q = i % 4, r = Math.floor(i / 4); return R(652 + q * 127, 82 + r * 127, 115, 115, r === 0 || q === 0 ? c[(q + r) % 4] : '#4A66B8', 10) + (r && q ? R(672 + q * 127, 112 + r * 127, 74, 12, '#A9BBEE', 6) + R(672 + q * 127, 138 + r * 127, 48, 12, '#A9BBEE', 6) : ''); });
      return s;
    }
  },
  'adaptive-management-toc': {
    alt: 'A sailing boat that has changed course three times to pass between islands on its way to a lighthouse',
    draw() {
      let s = R(0, 0, W, H, '#0096C7') + range(11, i => L(`M-20 ${40 + i * 62}q50 -20 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0`, '#0AA5D6', 7));
      const isle = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.35}" ry="${r}" fill="#48CAE4"/><ellipse cx="${x}" cy="${y}" rx="${r * 1.12}" ry="${r * .8}" fill="#FFE5A8"/><ellipse cx="${x}" cy="${y - 6}" rx="${r * .84}" ry="${r * .56}" fill="#40916C"/>` + range(3, i => C(x - r * .4 + i * r * .4, y - 14 - (i % 2) * 12, r * .22, '#2D6A4F'));
      s += isle(300, 270, 105) + isle(560, 520, 118) + isle(795, 215, 100) + isle(985, 540, 84);
      const w = [[70, 590], [330, 470], [500, 250], [740, 420]];
      s += L('M70 590L330 470L500 250L740 420L880 350', '#fff', 11, 'stroke-dasharray="1 26"') + w.map(([x, y], i) => C(x, y, 22, i ? '#FFB703' : '#fff') + C(x, y, 9, '#023E8A')).join('');
      s += G('900 340', '<g transform="scale(1.25)">' + P('M-74 22H74Q58 66 34 66H-34Q-58 66 -74 22Z', '#D62828') + R(-4, -118, 8, 142, '#5B3416') + P('M8 -114Q84 -50 72 12H8Z', '#fff') + P('M-10 -96Q-66 -40 -56 12H-10Z', '#FFD166') + '</g>');
      s += `<ellipse cx="1110" cy="190" rx="84" ry="40" fill="#FFE5A8"/><ellipse cx="1110" cy="182" rx="66" ry="28" fill="#40916C"/>` + P('M1082 180L1092 60H1128L1138 180Z', '#fff') + P('M1086.6 124H1133.400L1135.700 152H1084.300Z', '#D62828') + P('M1091 72H1129L1131 96H1089Z', '#D62828') + R(1088, 34, 44, 28, '#FFD166', 4) + P('M1082 34L1110 8L1138 34Z', '#D62828') + P('M1086 42L930 6V96Z', '#FFF3B0', 'opacity=".55"');
      return s;
    }
  },
  'mixed-methods-evaluation': {
    alt: 'Two strands of thread, one of numbers and one of speech, woven into a single cloth',
    draw() {
      const a = '#FFB703', b = '#0F4C5C';
      let s = R(0, 0, W, H, '#E36414');
      // the cloth: over one, under one
      const n = 9, u = 58, x0 = 420, y0 = 78;
      for (let i = 0; i < n; i++) s += R(-20, y0 + i * u + 7, x0 + 40, u - 14, a) + R(x0 + i * u + 7, y0 + n * u - 20, u - 14, 120, b) + R(x0 + i * u + 7, -20, u - 14, 110, b);
      for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { const over = (q + r) % 2, x = x0 + q * u, y = y0 + r * u; s += R(x, y, u, u, '#9A3F08') + (over ? R(x + 7, y, u - 14, u, b) + R(x, y + 7, u, u - 14, a) + R(x, y + 7, u, 8, '#FFD166') : R(x, y + 7, u, u - 14, a) + R(x + 7, y, u - 14, u, b) + R(x + 7, y, 8, u, '#2C7A8C')); }
      s += range(n, r => range(5, q => T(46 + q * 80, y0 + r * u + 43, 40, (r * 7 + q * 3 + 2) % 10, { a: 'middle', f: '#7A3300' })));
      s += G('1070 180', R(-100, -84, 200, 136, '#fff', 30) + P('M-52 44L-74 98L-4 50Z', '#fff') + R(-66, -48, 132, 17, b, 8) + R(-66, -16, 96, 17, '#2C7A8C', 8)) + G('1070 420', R(-100, -84, 200, 136, '#FFE8C2', 30) + P('M52 44L74 98L4 50Z', '#FFE8C2') + R(-66, -48, 104, 17, b, 8) + R(-66, -16, 132, 17, '#2C7A8C', 8));
      return s;
    }
  },
  'quasi-experimental-designs': {
    alt: 'Hillside trees that rise steadily and then jump by the height of a cliff at a single marked line',
    draw() {
      let s = R(0, 0, W, H, '#7FD8D4') + C(210, 130, 76, '#FFF3B0') + cloud(470, 120, .9, '#fff') + cloud(880, 70, .7, '#fff');
      s += P('M0 560L610 440V660H0Z', '#5B8C2A') + P('M610 260L1200 140V660H610Z', '#3E7C17') + P('M610 260H650L638 340L656 430L636 520L650 660H610Z', '#8A5A2B') + P('M0 560L610 440V458L0 578Z', '#7DB83A') + P('M610 260L1200 140V160L610 280Z', '#7DB83A');
      const tree = (x, y, k, c) => G(`${x} ${y}`, `<g transform="scale(${k})">` + R(-6, -30, 12, 34, '#5B3416') + P('M0 -128L40 -26H-40Z', c) + P('M0 -128L40 -26H0Z', '#000', 'opacity=".13"') + '</g>');
      s += range(11, i => { const x = 40 + i * 52; return tree(x, 562 - x * .1967, .86, i % 2 ? '#1B5E3A' : '#237A4B'); }) + range(10, i => { const x = 690 + i * 54; return tree(x, 384 - x * .2034 + 12, .86, i % 2 ? '#C1121F' : '#E5383B'); });
      s += L('M610 40V640', '#fff', 10, 'stroke-dasharray="4 24"') + L('M560 446V274M536 302L560 272L584 302M536 418L560 448L584 418', '#FFD166', 13);
      return s;
    }
  },
  'ethical-research-south-asia': {
    alt: 'A large violet thumbprint pressed on a consent form, over the line where a signature would go',
    draw() {
      let s = R(0, 0, W, H, '#F4A300') + range(8, i => L(`M${-100 + i * 190} 700L${160 + i * 190} -40`, '#F7B52F', 46));
      s += G('600 340', R(-400, -370, 800, 900, '#8A5200', 10, 'opacity=".3" transform="translate(14 14)"') + R(-400, -370, 800, 900, '#FFFDF6', 10) + range(5, i => R(-335, -270 + i * 52, [300, 250, 290, 210, 270][i], 18, '#D8D2C2', 9)) + R(-335, 208, 300, 7, '#6B6457') + L('M-330 178L-296 204M-296 178L-330 204', '#6B6457', 8), 'rotate(-4)');
      // ridges
      const ridge = (k, o) => `<path d="M${-150 * k} ${190 * k}C${-190 * k} ${-60 * k} ${-130 * k} ${-215 * k} 0 ${-215 * k}C${130 * k} ${-215 * k} ${190 * k} ${-60 * k} ${150 * k} ${190 * k}" fill="none" stroke="#4B1C9E" stroke-width="15" stroke-linecap="round" stroke-dasharray="${o}"/>`;
      s += G('800 356', '<g transform="scale(1.12)">' + `<path d="M-158 200C-205 -60 -140 -238 0 -238C140 -238 205 -60 158 200Q0 262 -158 200Z" fill="#CDBBF2" opacity=".55"/>` + [[1.02, '300 24 180 20'], [.87, '120 22 400 20'], [.72, '260 20 90 22'], [.57, '400 18'], [.42, '90 18 200 16'], [.27, '300 10'], [.12, '100 6']].map(([k, o]) => ridge(k, o)).join('') + '</g>', 'rotate(9)');
      return s;
    }
  },
  'data-driven-decisions': {
    alt: 'A railway line dividing at a set of points, with a train taking the branch and a signal lamp showing green',
    draw() {
      let s = R(0, 0, W, H, '#2D936C') + range(70, i => { if (!i) setSeed(41); return C(rnd() * W, rnd() * H, 4 + rnd() * 9, '#38A67C'); });
      const track = (f, a, b, c) => { let o = '', l = '', r = ''; for (let i = 0; i <= 60; i++) { const t = a + (b - a) * i / 60, [x, y] = f(t), [x2, y2] = f(t + .004), d = Math.atan2(y2 - y, x2 - x), nx = -Math.sin(d), ny = Math.cos(d); if (i % 2 === 0) o += L(`M${x + nx * 58} ${y + ny * 58}L${x - nx * 58} ${y - ny * 58}`, '#5B3416', 17); l += `${i ? 'L' : 'M'}${x + nx * 34} ${y + ny * 34}`; r += `${i ? 'L' : 'M'}${x - nx * 34} ${y - ny * 34}`; } return o + L(l, c, 11) + L(r, c, 11); };
      const main = t => [t * 1300 - 50, 470], br = t => { const u = Math.max(0, t - .28) / .72; return [t * 1300 - 50, 470 - 330 * (u * u * (3 - 2 * u))]; };
      s += track(main, 0, 1, '#A9B8B3') + track(br, 0, 1, '#F1F5F4');
      const car = (t, c, eng) => { const [x, y] = br(t), [x2, y2] = br(t + .004); return G(`${x} ${y}`, R(-88, -50, 176, 100, '#123B2D', 16, 'opacity=".35" transform="translate(6 12)"') + R(-88, -50, 176, 100, c, 16) + (eng ? R(20, -36, 44, 72, '#BDE9F7', 8) + C(84, -26, 9, '#FFF3B0') + C(84, 26, 9, '#FFF3B0') : range(3, i => R(-66 + i * 48, -30, 34, 60, '#fff', 6, 'opacity=".55"'))), `rotate(${Math.atan2(y2 - y, x2 - x) * 180 / Math.PI})`); };
      s += car(.695, '#E63946', 1) + car(.545, '#FFB703') + car(.392, '#FFB703');
      s += R(292, 90, 16, 300, '#22223B') + R(250, 60, 100, 196, '#22223B', 26) + C(300, 112, 31, '#5E2A35') + C(300, 202, 56, '#80ED99', 'opacity=".3"') + C(300, 202, 33, '#80ED99');
      return s;
    }
  },
  'community-feedback-loops': {
    alt: 'A tin-can telephone: a woman speaks into one can and a person with a notebook listens at the other',
    draw() {
      let s = R(0, 0, W, H, '#5F4BB6') + R(600, 0, 600, H, '#26C6DA') + range(5, i => C(600, 300, 90 + i * 62, '#fff', 'opacity=".07"'));
      const head = (x, d, c, h, hair, sari) => G(`${x} 660`, `<g transform="scale(${d} 1)">` + P('M-180 0Q-176 -200 -10 -210Q150 -200 160 0Z', c) + (sari ? P('M-110 0Q-60 -190 60 -205L112 -176Q0 -120 -20 0Z', '#FFD166') : '') + R(-46, -270, 80, 90, h, 30) + C(-4, -330, 98, h) + hair + '</g>');
      s += head(190, 1, '#E4572E', '#8D5524', P('M-104 -312Q-116 -440 -4 -440Q86 -440 92 -352Q30 -400 -30 -386Q-60 -340 -68 -262Q-100 -270 -104 -312Z', '#1B1B1B') + C(-116, -300, 40, '#1B1B1B') + C(66, -372, 8, '#E4572E') + C(62, -330, 8, '#1B1B1B'), 1);
      s += head(1010, -1, '#1D3557', '#A9672F', P('M-102 -330Q-110 -440 -4 -440Q92 -440 94 -356Q30 -392 -50 -380Q-74 -350 -76 -300Q-98 -300 -102 -330Z', '#1B1B1B') + `<circle cx="58" cy="-334" r="26" fill="none" stroke="#1B1B1B" stroke-width="8"/>` + L('M32 -336H-60', '#1B1B1B', 8), 0);
      const can = (x, y, r) => G(`${x} ${y}`, R(-52, -42, 104, 84, '#DDE5EA', 6) + R(-52, -22, 104, 44, '#FF5D73') + R(-56, -46, 14, 92, '#AEBBC4', 5) + R(42, -46, 14, 92, '#AEBBC4', 5), `rotate(${r})`);
      s += L('M390 372Q600 392 822 336', '#fff', 7) + can(338, 372, 4) + can(872, 326, -8) + range(5, i => C(440 + i * 78, [379, 383, 381, 373, 360][i], 13, ['#FFD166', '#FF5D73', '#80ED99', '#fff', '#FFB703'][i]));
      s += L('M250 610Q330 540 336 424', '#8D5524', 34) + L('M930 600Q880 480 874 380', '#A9672F', 34);
      return s;
    }
  },
  'building-mel-culture': {
    alt: 'A blue pot that was broken and has been mended, the joins filled with gold',
    draw() {
      let s = R(0, 0, W, H, '#F08A5D') + C(600, 320, 285, '#F9C784') + R(0, 560, W, 100, '#6A2C70') + `<ellipse cx="600" cy="588" rx="230" ry="22" fill="#4A1C50"/>`;
      const pot = 'M508 118H692Q704 118 704 132Q704 146 690 148L676 196Q836 246 836 392Q836 520 690 582H510Q364 520 364 392Q364 246 524 196L510 148Q496 146 496 132Q496 118 508 118Z';
      s += `<clipPath id="pot"><path d="${pot}"/></clipPath><g clip-path="url(#pot)">` + R(360, 100, 480, 490, '#1B4DB1') + P('M360 100H480V600H360Z', '#fff', 'opacity=".1"') + R(360, 268, 480, 16, '#fff') + R(360, 470, 480, 16, '#fff') + range(9, i => flower(384 + i * 54, 378, 30, '#fff', '#5CE1E6'));
      const g = 'M360 330L450 350L520 300L600 360L560 450L620 520L600 600M520 300L545 220L500 150M600 360L700 330L760 250L840 260M700 330L730 430L840 470M560 450L450 480L370 450M620 520L730 560';
      s += L(g, '#8A5A00', 20) + L(g, '#FFC933', 13) + L(g, '#FFF0B3', 3) + '</g>' + range(6, i => { const [x, y] = [[230, 170], [300, 90], [950, 130], [1010, 300], [180, 380], [930, 470]][i]; return P(`M${x} ${y - 26}L${x + 7} ${y - 7}L${x + 26} ${y}L${x + 7} ${y + 7}L${x} ${y + 26}L${x - 7} ${y + 7}L${x - 26} ${y}L${x - 7} ${y - 7}Z`, '#fff'); });
      return s;
    }
  },
  'open-education-matters': {
    alt: 'An open book whose pages lift off as twenty-five birds: five gold for the courses MIT opened with in 2003, twenty white for those it has added since',
    draw() {
      let s = `<defs><linearGradient id="oe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A86FF"/><stop offset="1" stop-color="#A9DEF9"/></linearGradient></defs>` + R(0, 0, W, H, 'url(#oe)') + cloud(150, 330, 1.1, '#fff', .5) + cloud(1070, 300, 1.2, '#fff', .5);
      const bird = (x, y, k, c, r) => G(`${x} ${y}`, `<g transform="scale(${k})">` + P('M0 0Q-30 -52 -92 -50Q-54 -22 -36 14Z', c) + P('M0 0Q30 -52 92 -50Q54 -22 36 14Z', c) + P('M-36 14Q0 -14 36 14Q0 34 -36 14Z', c) + P('M0 0Q30 -52 92 -50Q54 -22 36 14Q18 0 0 0Z', '#0B2E6B', 'opacity=".14"') + '</g>', `rotate(${r})`);
      setSeed(12);
      // each bird is a hundred courses
      const b = [[600, 372], [520, 330], [690, 322], [590, 285], [448, 268], [770, 262], [670, 226], [520, 208], [365, 200], [850, 190], [600, 146], [745, 142], [440, 132], [285, 128], [935, 122], [690, 70], [530, 72], [370, 62], [840, 58], [205, 60], [1020, 52], [120, 142], [1100, 130], [60, 48], [1150, 40]];
      s += [...b.keys()].reverse().map(i => bird(b[i][0], b[i][1], .62 - i * .009, i < 5 ? '#FFC933' : '#fff', -16 + rnd() * 32)).join('');
      s += P('M230 470Q420 400 600 470Q780 400 970 470V650Q780 590 600 650Q420 590 230 650Z', '#C1121F') + P('M250 452Q430 384 600 452V628Q430 566 250 624Z', '#FFFDF5') + P('M950 452Q770 384 600 452V628Q770 566 950 624Z', '#FFF3DC') + range(4, i => L(`M292 ${478 + i * 34}Q430 ${436 + i * 34} 560 ${476 + i * 34}`, '#D6CDB8', 9) + L(`M908 ${478 + i * 34}Q770 ${436 + i * 34} 640 ${476 + i * 34}`, '#D6CDB8', 9));
      return s;
    }
  },
  'south-asia-development-landscape': {
    alt: 'Four postage stamps for four countries: a phone paying by code for India, a boat in a storm for Bangladesh, snow peaks for Nepal and tea hills for Sri Lanka',
    draw() {
      let s = R(0, 0, W, H, '#264653');
      const stamp = (x, y, r, bg, lab, art) => G(`${x} ${y}`, `<g>` + R(-268, -146, 536, 292, '#FFFDF5') + range(20, i => C(-268 + i * 28.2, -146, 8, '#264653') + C(-268 + i * 28.2, 146, 8, '#264653')) + range(11, i => C(-268, -146 + i * 29.2, 8, '#264653') + C(268, -146 + i * 29.2, 8, '#264653')) + `<svg x="-244" y="-122" width="488" height="244" viewBox="-244 -122 488 244">` + R(-244, -122, 488, 244, bg) + art + T(-226, 102, 46, lab, {}) + '</svg></g>', `rotate(${r})`);
      const qr = (x, y, u) => { setSeed(19); return R(x - 6, y - 6, 9 * u + 12, 9 * u + 12, '#fff', 4) + range(81, i => { const q = i % 9, r = Math.floor(i / 9), corner = (q < 3 && r < 3) || (q > 5 && r < 3) || (q < 3 && r > 5), v = rnd(); return (corner ? !((q % 6 === 1) && (r % 6 === 1)) || true : v > .5) ? R(x + q * u, y + r * u, u + .4, u + .4, '#1B1B1B') : ''; }) + [[0, 0], [6, 0], [0, 6]].map(([q, r]) => R(x + (q + .75) * u, y + (r + .75) * u, 1.5 * u, 1.5 * u, '#fff') + R(x + (q + 1.1) * u, y + (r + 1.1) * u, .8 * u, .8 * u, '#1B1B1B')).join(''); };
      s += stamp(304, 172, -2, '#FF7F11', 'India', C(-120, -20, 74, '#FFC36B') + R(34, -104, 124, 226, '#1B1B1B', 18) + R(44, -88, 104, 210, '#E8F6FF', 6) + qr(55, -70, 9) + R(58, 44, 76, 20, '#2A9D4A', 10));
      s += stamp(896, 172, 2, '#33658A', 'Bangladesh', cloud(-120, -76, 1, '#1D3F5A') + cloud(60, -88, 1.2, '#1D3F5A') + range(16, i => L(`M${-220 + i * 30} ${-40 + (i % 3) * 14}l-9 28`, '#BFE3F5', 4)) + P('M-10 12H200Q180 56 140 56H40Q6 50 -10 12Z', '#F6AE2D') + P('M50 12Q94 -52 148 12Z', '#8B5E34') + R(-244, 44, 488, 90, '#2F9C95') + L('M-244 44q30 -18 60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0', '#BFE3F5', 6));
      s += stamp(304, 486, 1.5, '#7B2CBF', 'Nepal', C(150, -66, 32, '#FFD166') + P('M-244 122L-120 -30L-60 40L40 -96L130 20L180 -30L244 60V122Z', '#4A148C') + P('M40 -96L82 -42L58 -48L40 -26L18 -46L-2 -38Z', '#fff') + P('M-120 -30L-94 0L-120 -6L-146 2Z', '#fff') + P('M180 -30L204 4L180 -4L160 -8Z', '#fff'));
      s += stamp(896, 486, -1.5, '#90DBF4', 'Sri Lanka', C(130, -50, 40, '#FF9F1C') + P('M-244 20Q-110 -80 30 0Q140 -60 244 10V122H-244Z', '#1B7F3B') + range(5, i => L(`M-244 ${46 + i * 20}Q-110 ${-50 + i * 24} 30 ${26 + i * 20}Q140 ${-30 + i * 24} 244 ${38 + i * 20}`, i % 2 ? '#52B788' : '#2D9C50', 8)) + bust(70, 66, .62, '#D81E5B', '#6B3E1D') + P('M84 32H122L114 66H88Z', '#C98A4B'));
      return s;
    }
  },
  'tools-we-use': {
    alt: 'An old handset on a hilltop with one bar of signal, showing a full page with a picture and text',
    draw() {
      let s = R(0, 0, W, H, '#F9DC5C') + C(210, 160, 82, '#FFF3B0') + P('M0 470Q250 330 560 430Q860 300 1200 420V660H0Z', '#3DA35D') + P('M0 560Q400 460 1200 560V660H0Z', '#1F7A46');
      // a mast a long way off, and one bar out of four
      s += G('1030 372', L('M-34 0L0 -150L34 0M-22 -52H22M-12 -100H12M-28 -26L18 -70M28 -26L-18 -70', '#3D405B', 7) + C(0, -156, 10, '#E63946') + [34, 58].map(r => `<path d="M${-r * .7} ${-156 - r * .7}A${r} ${r} 0 0 0 ${-r * .7} ${-156 + r * .7}M${r * .7} ${-156 - r * .7}A${r} ${r} 0 0 1 ${r * .7} ${-156 + r * .7}" fill="none" stroke="#E63946" stroke-width="7" stroke-linecap="round"/>`).join(''));
      s += G('540 336', R(-172, -312, 344, 640, '#12233F', 42, 'opacity=".25" transform="translate(16 14)"') + R(-172, -312, 344, 640, '#1D3557', 42) + R(-142, -258, 284, 372, '#fff', 10) + R(-40, -290, 80, 12, '#4A6590', 6)
        + range(4, i => R(-124 + i * 20, -210 - i * 11, 14, 14 + i * 11, i ? '#D5DDE8' : '#E63946', 3)) + R(70, -242, 54, 26, '#2A9D4A', 5) + R(124, -235, 7, 12, '#2A9D4A', 2)
        + R(-124, -178, 248, 124, '#9BE3DE', 6) + C(70, -136, 21, '#FFC933') + P('M-124 -54V-90L-60 -140L-6 -86L36 -118L124 -58V-54Z', '#2A9D8F') + range(5, i => R(-124, -32 + i * 28, [248, 220, 240, 190, 120][i], 14, i ? '#A9B8CC' : '#1D3557', 7))
        + range(3, i => range(3, q => R(-128 + q * 90, 146 + i * 54, 76, 40, '#46618C', 12))), 'rotate(-7)');
      return s;
    }
  },
  'impactmojo-mcp-server': {
    alt: 'A speech bubble with library shelves inside it, joined by a plug and lead to a small assistant',
    draw() {
      setSeed(28);
      const c = ['#FF5D73', '#FFD166', '#17C3B2', '#4CC9F0', '#F78154', '#B8F35A', '#fff'];
      let s = R(0, 0, W, H, '#3A0CA3') + range(9, r => range(16, q => C(q * 80 + (r % 2) * 40, r * 82, 5, '#4B1FB8')));
      s += P('M470 40H1110Q1160 40 1160 90V470Q1160 520 1110 520H640L520 620L540 520H470Q420 520 420 470V90Q420 40 470 40Z', '#FFF6E5');
      s += range(3, r => { let x = 462, o = ''; while (x < 1096) { const w = 18 + rnd() * 24, h = 88 + rnd() * 30; if (rnd() > .06) o += R(x, 176 + r * 146 - h, w - 3, h, c[Math.floor(rnd() * 6)], 3) + R(x + 4, 176 + r * 146 - h + 14, w - 11, 7, '#fff', 2, 'opacity=".75"'); x += w; } return o + R(450, 176 + r * 146, 680, 14, '#8B5E34', 4); });
      // the assistant and its lead
      s += L('M250 470C260 600 330 620 380 560S380 400 420 330', '#17C3B2', 14) + G('420 320', R(-34, -30, 56, 60, '#17C3B2', 10) + L('M22 -14H44M22 14H44', '#FFF6E5', 9));
      s += L('M190 220V176', '#FFD166', 10) + C(190, 164, 17, '#FF5D73') + R(66, 220, 248, 190, '#FFD166', 52) + R(94, 256, 192, 96, '#240A6B', 40) + C(148, 304, 18, '#5CE1E6') + C(232, 304, 18, '#5CE1E6') + L('M166 378Q190 392 214 378', '#8A5A00', 8) + P('M100 470Q100 424 190 424Q280 424 280 470V660H100Z', '#FFB703') + R(140, 486, 100, 60, '#FFF6E5', 12);
      return s;
    }
  },
  'github-open-dev-ecosystem': {
    alt: 'A banyan drawn as a branching project history: five coloured branches growing from one trunk, with people in its shade',
    draw() {
      const c = ['#FF5D73', '#FFB703', '#80ED99', '#4CC9F0', '#C77DFF'];
      let s = R(0, 0, W, H, '#0D3B2E') + C(600, 210, 330, '#14523F') + R(0, 580, W, 80, '#08261D');
      const tip = [[120, 210], [330, 96], [600, 56], [870, 96], [1080, 210]], start = [470, 420, 370, 420, 470];
      s += L('M600 600V120', '#A47148', 52) + L('M600 600Q560 610 500 612M600 600Q650 610 706 612', '#A47148', 26);
      tip.forEach(([x, y], i) => {
        const y0 = start[i], d = i === 2 ? `M600 ${y0}V${y}` : `M600 ${y0}C600 ${y0 - 110} ${x} ${y0 - 60} ${x} ${y}`; s += L(d, c[i], 19);
        const q = t => { const m = 1 - t; return i === 2 ? [600, y0 + (y - y0) * t] : [m * m * m * 600 + 3 * m * m * t * 600 + 3 * m * t * t * x + t * t * t * x, m * m * m * y0 + 3 * m * m * t * (y0 - 110) + 3 * m * t * t * (y0 - 60) + t * t * t * y]; };
        s += [.34, .62, .86].map(t => { const [a, b] = q(t); return C(a, b, 19, '#0D3B2E') + `<circle cx="${a}" cy="${b}" r="17" fill="#fff" stroke="${c[i]}" stroke-width="9"/>`; }).join('');
        s += range(9, k => { const a = k * 40 * Math.PI / 180, r = k % 2 ? 56 : 40; return G(`${x + r * Math.cos(a)} ${y + r * .8 * Math.sin(a)}`, P('M0 -30Q24 0 0 30Q-24 0 0 -30Z', c[i]), `rotate(${k * 40 + 90})`); }) + C(x, y, 24, c[i]);
      });
      s += [[190, 0], [290, 1], [390, 2], [810, 3], [910, 4], [1010, 0]].map(([x, k], i) => bust(x, 612, 1.05, c[(k + 1) % 5], skin[i % 4])).join('');
      return s;
    }
  },
  'multilingual-learning': {
    alt: 'Twenty-two speech bubbles, one for each scheduled language of India, holding a letter from the script it is usually written in',
    draw() {
      const c = ['#EF476F', '#FFD166', '#06D6A0', '#118AB2', '#F78C6B', '#8338EC', '#fff'];
      // Assamese, Bengali, Bodo, Dogri, Gujarati, Hindi, Kannada, Kashmiri, Konkani, Maithili, Malayalam,
      // Manipuri, Marathi, Nepali, Odia, Punjabi, Sanskrit, Santali, Sindhi, Tamil, Telugu, Urdu
      const k = 'bengali bengali devanagari devanagari gujarati devanagari kannada arabic devanagari devanagari malayalam meetei-mayek devanagari devanagari oriya gurmukhi devanagari ol-chiki arabic tamil telugu arabic'.split(' ');
      // the order on the page keeps the same script from sitting side by side
      const order = [5, 19, 0, 7, 4, 2, 20, 11, 12, 15, 6, 16, 14, 21, 10, 3, 17, 1, 8, 18, 13, 9], rows = [5, 6, 6, 5];
      let s = R(0, 0, W, H, '#073B4C'), i = 0;
      rows.forEach((n, r) => { for (let q = 0; q < n; q++, i++) { const x = 600 + (q - (n - 1) / 2) * 196, y = 88 + r * 158, f = c[(q * 2 + r * 3) % 7], dark = ['#FFD166', '#fff', '#06D6A0', '#F78C6B'].includes(f), l = r % 2 ? 1 : -1;
        s += R(x - 84, y - 64, 168, 118, f, 34) + P(`M${x + l * 18} ${y + 46}L${x + l * 58} ${y + 80}L${x + l * 58} ${y + 40}Z`, f) + G(`${x} ${y - 5}`, `<g transform="scale(.74)">` + P(letters[k[order[i]]], dark ? '#073B4C' : '#fff') + '</g>'); } });
      return s;
    }
  },
});
