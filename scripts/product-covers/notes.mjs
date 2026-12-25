// Course notes: [slug, title, line under the title, ground, drawing, caption].
// A drawing shows the course's own idea. A number on it is a count anyone can
// check by eye, simple arithmetic, or a published figure named in the caption.
import { rings, stack, strand, lens, hatch, box, person, T, line, curve, arrow } from './kit.mjs';
const K = 'Course notes';
export default [
  ['notes-devai', K, 'AI for Impact', 'Where machine learning helps a programme, and where it harms the people in it.', 'sky', (c, d) =>
    T(212, 352, 'In need', c) + T(420, 352, 'Not in need', c) + T(92, 446, 'Model\nsays yes', c, { z: 14 }) + T(92, 598, 'Model\nsays no', c, { z: 14 }) +
    hatch(box(142, 372, 140, 140), c, { ang: 0 }) + hatch(box(350, 372, 140, 140), d, { ang: 45, w: 2.2 }) + hatch(box(142, 528, 140, 140), d, { ang: 45, w: 2.2 }) + hatch(box(350, 528, 140, 140), c, { ang: 0 }),
    'The two shaded squares are the mistakes: someone helped who did not need it, and someone in need who was missed.'],
  ['notes-causal', K, 'Causal Inference for Development', 'From a change you can see to a cause you can defend.', 'lilac', (c, d) =>
    line(130, 350, 130, 660, c) + line(400, 350, 400, 660, c) + strand([[130, 560, 9], [400, 392, 9]], c, { n: 8 }) + strand([[130, 618, 9], [400, 574, 9]], d, { n: 8 }) +
    curve('M130 560C265 560 265 516 400 516', c, 1.8, '4 6') + arrow(424, 512, 424, 398, c) + T(440, 460, 'Effect', c, { a: 'start' }) + T(416, 580, 'Comparison', d, { a: 'start', z: 14 }) + T(416, 390, 'Programme', c, { a: 'start', z: 14 }) + T(130, 684, 'Before', c) + T(400, 684, 'After', c),
    'The dashed line is the change that would have come without the programme. It has to be estimated.'],
  ['notes-law', K, 'Constitution and Law for Development Practice', 'Rights, institutions and the work you do between them.', 'peach', (c, d) =>
    rings(228, 470, 108, c, { r0: 60, n: 9, wob: .03, seed: 2 }) + rings(372, 470, 108, d, { r0: 60, n: 9, wob: .03, seed: 5 }) + rings(300, 584, 108, c, { r0: 60, n: 9, wob: .03, seed: 9 }) +
    T(206, 466, 'Article\n14', c, { z: 16 }) + T(394, 466, 'Article\n19', d, { z: 16 }) + T(300, 606, 'Article\n21', c, { z: 16 }),
    'Equality, freedom, life and liberty: read together since Maneka Gandhi v Union of India (1978).'],
  ['notes-intervention', K, 'Designing What Works', 'Development programmes from model to scale.', 'yellow', (c, d) =>
    strand([[70, 510, 112], [215, 510, 82], [365, 510, 50], [530, 510, 17]], c, { n: 23 }) +
    [[70, 'Planned'], [215, 'Delivered'], [365, 'Taken up'], [530, 'Kept up']].map(([x, t], i) => line(x, 380, x, 646, d) + T(x + (i ? i > 2 ? -2 : 0 : 2), 672, t, c, { a: i ? i > 2 ? 'end' : 'middle' : 'start' })).join(''),
    'The same people, four stages. Each stage is a place where a programme loses some of them.'],
  ['notes-gandhi', K, 'Gandhi’s Political Thought', 'Swaraj, satyagraha and the village, read with their critics.', 'stone', (c, d) =>
    rings(300, 506, 168, c, { r0: 30, n: 27, wob: .035, seed: 11 }) + rings(300, 506, 22, d, { r0: 2, n: 6, wob: .03, seed: 11, w: 1.8 }) +
    line(322, 506, 500, 412, d, { dash: '' }) + T(506, 408, 'One\nperson', d, { a: 'start' }) + line(368, 556, 500, 610, c, { dash: '' }) + T(506, 612, 'The\nvillage', c, { a: 'start' }),
    'An “oceanic circle whose centre will be the individual”. Harijan, 28 July 1946.'],
  ['notes-gender', K, 'Gender Studies', 'Power, work and the household, from theory to survey tables.', 'pink', (c, d) =>
    stack(120, 640, 150, 28, d, { gap: 9.6, seed: 4, sw: 2 }) + stack(350, 640, 150, 3, c, { gap: 9.6, seed: 8, sw: 2 }) + T(195, 356, '283 minutes', d, { z: 18 }) + T(425, 596, '26 minutes', c, { z: 18 }) + T(195, 672, 'Women', d) + T(425, 672, 'Men', c),
    'Unpaid housework a day, ages 15 to 59, India, 2024. One line is ten minutes. Time Use Survey, unit-level data.'],
  ['notes-livelihoods', K, 'Livelihoods in India', 'How households put a living together, and what breaks it.', 'green', (c, d) => {
    const p = [0, 1, 2, 3, 4].map((i) => [300 + 118 * Math.sin(i * 1.2566), 508 - 118 * Math.cos(i * 1.2566)]);
    return p.map((a, i) => { const b = p[(i + 1) % 5]; return [0, 1, 2, 3, 4, 5].map((k) => line(300 + (a[0] - 300) * (1 - k * .13), 508 + (a[1] - 508) * (1 - k * .13), 300 + (b[0] - 300) * (1 - k * .13), 508 + (b[1] - 508) * (1 - k * .13), c, { dash: '', w: 1.5 })).join(''); }).join('') +
      p.map(([x, y], i) => rings(x, y, [22, 17, 27, 14, 24][i], d, { r0: 3, seed: i + 3, wob: .06 })).join('') +
      T(300, 350, 'Human', c) + T(446, 468, 'Natural', c, { a: 'start' }) + T(406, 636, 'Financial', c, { a: 'start' }) + T(194, 636, 'Physical', c, { a: 'end' }) + T(154, 468, 'Social', c, { a: 'end' });
  }, 'Five kinds of asset a household can draw on, in the sustainable livelihoods framework.'],
  ['notes-media', K, 'Media for Development', 'Telling true stories about people who will read them.', 'mint', (c, d) =>
    rings(108, 508, 40, d, { r0: 4, seed: 3, w: 1.6 }) + [382, 508, 634].map((y, i) => strand([[150, 508, 7], [262, y, 7]], c, { n: 5 }) + rings(290, y, 25, c, { r0: 3, seed: i + 5 }) +
      [-40, 0, 40].map((k, j) => curve(`M318 ${y}C370 ${y} 385 ${y + k} 440 ${y + k}`, c, 1.2) + rings(454, y + k, 11, c, { r0: 2, n: 3, seed: i * 3 + j + 1 })).join('')).join('') +
    T(108, 576, 'Broadcast', d) + T(290, 552, 'Someone\nthey know', c, { z: 14 }) + T(480, 513, 'Audience', c, { a: 'start' }),
    'Many messages arrive second-hand. Katz and Lazarsfeld called this the two-step flow (1955).'],
  ['notes-mel', K, 'MEL for Development', 'Monitoring, evaluation and learning, one module at a time.', 'sky', (c, d) =>
    ['Inputs', 'Activities', 'Outputs', 'Outcomes', 'Impact'].map((t, i) => stack(62 + i * 98, 640, 80, 5 + i * 9, i === 3 ? d : c, { gap: 5.6, seed: i + 2, sw: i === 3 ? 1.9 : 1.4 }) + T(102 + i * 98, 670, t, i === 3 ? d : c, { z: 14 })).join('') + line(356, 360, 356, 640, d) + T(346, 372, 'Within your control', c, { a: 'end', z: 14 }) + T(366, 372, 'Not yours alone', d, { a: 'start', z: 14 }),
    'A results chain. Past outputs, other people’s choices decide what happens.'],
  ['notes-nvc-rj', K, 'Nonviolence in Practice', 'Communication, resistance and repair.', 'lilac', (c, d) =>
    strand([[60, 400, 13], [150, 610, 13], [235, 410, 13], [320, 560, 13], [420, 470, 13], [545, 470, 13]], c, { n: 9 }) + strand([[60, 610, 13], [150, 400, 13], [235, 600, 13], [320, 460, 13], [420, 548, 13], [545, 548, 13]], d, { n: 9 }) +
    T(60, 668, 'Two people in dispute', c, { a: 'start' }) + T(545, 604, 'Still two', c, { a: 'end' }),
    'Two sides of a dispute, before and after a restorative process.'],
  ['notes-nothing-about-us', K, 'Nothing About Us Without Us', 'Disability, rights and who sits at the table.', 'yellow', (c, d) =>
    [0, 1, 2, 3, 4, 5].map((i) => person(96 + i * 82, 640, 150, i === 3 ? d : c, { n: 7, w: i === 3 ? 2.1 : 1.3 })).join('') + line(56, 641, 546, 641, c, { dash: '' }) + T(342, 672, 'One in six', d, { z: 18 }),
    'Share of the world’s people with a significant disability. World Health Organization, 2022.'],
  ['notes-esg', K, 'Sustainability, ESG and CSR', 'Company law, disclosure and what the money does.', 'green', (c, d) =>
    stack(110, 660, 230, 100, c, { gap: 3.05, sw: 1.1, amp: .5, seed: 6, hot: [98, 99], hotc: d }) + line(350, 359, 398, 359, d, { dash: '' }) + T(408, 364, '2 per cent', d, { a: 'start', z: 17 }) + T(408, 520, 'Average net\nprofit of the last\nthree years', c, { a: 'start', z: 14 }),
    'One hundred lines, two of them for CSR: Section 135, Companies Act 2013.'],
  ['notes-gender-mel', K, 'Gender\u2011Sensitive MEL', 'Indicators that can see who gained and who did not.', 'pink', (c, d) =>
    strand([[80, 510, 24], [270, 510, 24], [430, 420, 12]], c, { n: 8 }) + strand([[80, 510, 24], [270, 510, 24], [430, 612, 12]], d, { n: 8 }) + curve('M80 510H520', c, 2, '5 6') + T(80, 470, 'The average holds steady', c, { a: 'start' }) + T(444, 425, 'Men', c, { a: 'start', z: 17 }) + T(444, 618, 'Women', d, { a: 'start', z: 17 }),
    'An average can stay flat while men’s figures rise and women’s fall, which is why the data are split by sex.'],
  ['notes-social-movements', K, 'Social Movements and Protests', 'How people organise, from Chipko to the farmers’ protest.', 'peach', (c, d) => {
    let o = ''; [[1, 420], [3, 494], [6, 568], [9, 642]].forEach(([n, y], r) => { for (let i = 0; i < n; i++) o += person(300 + (i - (n - 1) / 2) * 54, y, 64, r ? c : d, { n: 4, w: r ? 1.3 : 2.1 }); });
    return o + T(332, 396, 'One', d, { a: 'start', z: 17 }) + T(516, 676, 'Nineteen', c, { a: 'end', z: 17 });
  }, 'One person, then three, then six, then nine more.'],
  ['notes-poa', K, 'Politics of Aspiration', 'Rights, insurance and the ability to plan a different life.', 'stone', (c, d) => {
    const tree = (x, y, w, h, n, col) => { let o = '', q = [[x, y]]; for (let l = 0; l < n; l++) { const s = []; q.forEach(([a, b], i) => { const k = w / 2 ** (l + 1); [-1, 1].forEach((m) => { const X = a + m * k, Y = b - h / n; o += curve(`M${a} ${b}C${a} ${b - h / n / 2} ${X} ${Y + h / n / 2} ${X} ${Y}`, col, 2.4 - l * .4); s.push([X, Y]); }); }); q = s; } return o + q.map(([a, b], i) => rings(a, b - 6, n > 2 ? 6 : 9, col, { r0: 1.5, n: 2, seed: i + 1 })).join(''); };
    return tree(140, 640, 70, 120, 1, c) + tree(390, 640, 130, 250, 4, d) + rings(140, 650, 12, c, { r0: 2 }) + rings(390, 650, 12, d, { r0: 2 }) + T(140, 688, 'Few paths in view', c, { z: 14 }) + T(390, 688, 'Many paths in view', d, { z: 14 });
  }, 'The capacity to aspire is a map of routes, and it is shared out unequally. After Appadurai (2004).'],
  ['notes-powerbi', K, 'Power BI for Practitioners', 'From a folder of spreadsheets to a report people use.', 'yellow', (c, d) =>
    [[128, 398, 'Date'], [472, 398, 'District'], [128, 620, 'Partner'], [472, 620, 'Indicator']].map(([x, y, t]) => strand([[x < 300 ? x + 56 : x - 56, y, 8], [x < 300 ? 246 : 354, 508, 8]], c, { n: 4 }) + hatch(box(x - 56, y - 32, 112, 64), c, { ang: 0, gap: 7 }) + T(x, y + (y < 500 ? -44 : 56), t, c)).join('') + rings(300, 508, 62, d, { r0: 8, seed: 4, w: 1.7, wob: .03 }) + T(300, 600, 'Visits', d, { z: 17 }),
    'A star schema: one table of events, and the tables that describe them.'],
  ['notes-pubchoice', K, 'Public Choice', 'Voters, officials and the rules that shape both.', 'mint', (c, d) => {
    let o = ''; for (let i = 0; i < 15; i++) { const k = 1 - i * .062; let s = ''; for (let x = -200; x <= 200; x += 8) s += `${s ? 'L' : 'M'}${300 + x * (1 - i * .035)} ${(640 - 240 * k * Math.exp(-((x / 82) ** 2) / 2) + i * 0).toFixed(1)}`; o += curve(s, c, 1.2); }
    return o + line(300, 372, 300, 640, d, { w: 2.2 }) + line(90, 641, 510, 641, c, { dash: '' }) + T(300, 360, 'Median voter', d) + T(92, 668, 'Wants less', c, { a: 'start' }) + T(508, 668, 'Wants more', c, { a: 'end' });
  }, 'Two parties chasing a majority drift towards the voter in the middle. Downs, 1957.'],
  ['notes-pubpol', K, 'Public Policy', 'How a problem becomes a law, a budget and a programme.', 'peach', (c, d) =>
    strand([[60, 396, 15], [250, 420, 15], [330, 500, 11], [410, 420, 15], [545, 380, 15]], c, { n: 9 }) + strand([[60, 510, 15], [330, 508, 11], [545, 512, 15]], d, { n: 9 }) + strand([[60, 624, 15], [250, 600, 15], [330, 516, 11], [410, 600, 15], [545, 640, 15]], c, { n: 9 }) +
    rings(330, 508, 60, d, { r0: 44, n: 5, wob: .02, w: 1.7 }) + T(60, 368, 'Problems', c, { a: 'start' }) + T(60, 482, 'Policies', d, { a: 'start' }) + T(60, 662, 'Politics', c, { a: 'start' }) + T(330, 430, 'Window', d),
    'Three streams that rarely meet. When they do, a policy can pass. Kingdon, 1984.'],
  ['notes-dataviz', K, 'Seeing Data', 'Charts that tell the reader what the figures say.', 'sky', (c, d) =>
    stack(80, 640, 70, 50, c, { gap: 4.6, sw: 1.2, amp: .7 }) + stack(166, 640, 70, 52, c, { gap: 4.6, sw: 1.2, amp: .7, seed: 5 }) + stack(360, 640, 70, 12, d, { gap: 4.6, sw: 1.8, amp: .7 }) + stack(446, 640, 70, 50, d, { gap: 4.6, sw: 1.8, amp: .7, seed: 5 }) +
    [[115, 400, '50', c], [201, 390, '52', c], [395, 574, '50', d], [481, 398, '52', d]].map(([x, y, t, k]) => T(x, y, t, k, { z: 18 })).join('') + T(158, 672, 'Axis from 0', c) + T(438, 672, 'Axis from 49.4', d),
    'The same two numbers, drawn twice.'],
  ['notes-sel', K, 'Social-Emotional Learning for Development', 'Five competencies, and the frameworks that disagree about them.', 'pink', (c, d) =>
    ['Self-\nawareness', 'Self-\nmanagement', 'Social\nawareness', 'Relationship\nskills', 'Responsible\ndecisions'].map((t, i) => { const a = i * 1.2566, x = 300 + 76 * Math.sin(a), y = 526 - 76 * Math.cos(a), L = [[300, 356], [462, 492], [408, 672], [192, 672], [138, 492]][i];
      return rings(x, y, 56, i % 2 ? d : c, { r0: 30, n: 7, wob: .04, seed: i + 2 }) + T(L[0], L[1] - (i ? 0 : 0), t, i % 2 ? d : c, { z: 14, a: ['middle', 'start', 'middle', 'middle', 'end'][i] }); }).join(''),
    'The five competencies in the CASEL framework.'],
  ['notes-devecon', K, 'Understanding Development', 'Growth, poverty, institutions and the evidence on each.', 'green', (c, d) => {
    let o = ''; for (let i = 0; i <= 13; i++) { const g = 1 + i * .17; let s = 'M110 650'; for (let x = 0; x <= 1.001; x += .04) s += `L${(110 + 290 * x).toFixed(1)} ${(650 - 290 * x ** g).toFixed(1)}`; o += curve(s, i === 13 ? d : c, i === 13 ? 2.6 : i ? 1.1 : 2); }
    return o + line(110, 650, 400, 650, c, { dash: '' }) + line(400, 650, 400, 360, c, { dash: '' }) + T(218, 484, 'Everyone equal', c, { r: -45 }) + T(414, 640, 'What people\nactually hold', d, { a: 'start' }) + T(110, 676, 'Poorest', c, { a: 'start', z: 14 }) + T(400, 676, 'Richest', c, { a: 'end', z: 14 });
  }, 'A Lorenz curve. The wider the hatched gap, the more unequal the country.'],
  ['notes-social-protection', K, 'Social Protection and Welfare Delivery in India', 'Entitlements, payments and the people the list leaves out.', 'lilac', (c, d) =>
    hatch('M236 390a122 122 0 1 0 0 244a122 122 0 1 0 0-244z', c, { ang: 0, gap: 7 }) + hatch('M364 390a122 122 0 1 0 0 244a122 122 0 1 0 0-244z', d, { ang: 90, gap: 7 }) + T(190, 366, 'Poor households', c) + T(410, 366, 'On the list', d) + T(152, 662, 'Left out', c) + T(300, 662, 'Reached', c) + T(448, 662, 'Not poor', d),
    'Two kinds of targeting error: poor households left off the list, and households on it that are not poor.'],
  ['notes-llms', K, 'Language Models for Development Research', 'Coding, extracting and checking text at scale.', 'mint', (c, d) =>
    ['The', 'hand', 'pump', 'is'].map((t, i) => T(94, 402 + i * 78, t, c, { z: 21 }) + rings(166, 396 + i * 78, 24, c, { r0: 3, seed: i + 2 }) + strand([[192, 396 + i * 78, 6], [306, 512, 6]], c, { n: 4 })).join('') +
    rings(336, 512, 32, d, { r0: 3, seed: 8, w: 1.7 }) + [['broken', 62, 1], ['new', 38, 0], ['far', 24, 0], ['blue', 10, 0]].map(([t, n, h], i) => strand([[368, 512, n / 10], [452, 402 + i * 73, n / 5]], h ? d : c, { n: Math.max(2, Math.round(n / 7)), w: h ? 1.7 : 1.1 }) + T(462, 408 + i * 73, t, h ? d : c, { a: 'start', z: 19 })).join(''),
    'A language model scores each possible next word. It has not been to look at the pump.'],
];
