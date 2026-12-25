// Decks, refreshers, posters, checklists, annotated Acts, calculators, teaching kits and programmes.
import { rings, stack, strand, lens, hatch, box, person, T, line, curve, arrow, band } from './kit.mjs';
const S = { a: 'start' }, N = { a: 'end' }, R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const tick = (x, y, k, c, w = 1.6) => R(3, (i) => curve(`M${x - k} ${y - i * 3.4}L${x - k * .3} ${y + k * .7 - i * 3.4}L${x + k} ${y - k * .8 - i * 3.4}`, c, w));
// 500 small rings, 25 by 20; on(col, row) picks the ones drawn in the second ink.
const bank = (c, d, on, n = 500) => R(n, (i) => { const x = i % 25, y = (i / 25) | 0, h = on(x, y); return curve(`M${64 + x * 19.6 - (h ? 6 : 3.4)} ${368 + y * 16.4}a${h ? 6 : 3.4} ${h ? 6 : 3.4} 0 1 0 ${h ? 12 : 6.8} 0a${h ? 6 : 3.4} ${h ? 6 : 3.4} 0 1 0 ${h ? -12 : -6.8} 0${h ? 'm3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0' : ''}`, h ? d : c, h ? 1.8 : 1.1); });
// The turned-line pattern printed on certificates.
const rosette = (n, amp, k, c, w = .9) => R(n, (j) => { let s = ''; for (let a = 0; a <= 360; a += 2) { const t = a * Math.PI / 180, r = 98 + amp * Math.sin(k * t + j * 6.2832 / n); s += `${s ? 'L' : 'M'}${(300 + r * Math.cos(t)).toFixed(1)} ${(522 + r * Math.sin(t)).toFixed(1)}`; } return curve(s + 'z', c, w); });
const cert = (n, amp, k, word) => (c, d) => rosette(n, amp, k, c) + rings(300, 522, 44, d, { r0: 38, n: 2, wob: 0, w: 1.6 }) + tick(300, 525, 20, d, 2.2) + T(300, 692, word, d);
const Q = 'Five hundred rings, one for each question in the bank.';
export default [
  ['notes-101', 'Course notes', 'The 101 Series', 'Every 101 deck as a printable set of notes.', 'yellow', (c, d) =>
    R(13, (i) => line(104 + i * 5.5, 390, 104 + i * 5.5, 640, c, { dash: '', w: 1.8 }) + line(430 + i * 5.5, 390, 430 + i * 5.5, 640, c, { dash: '', w: 1.8 })) + rings(300, 515, 126, d, { r0: 52, n: 14, wob: 0, sx: .74, w: 1.8 }),
    'Two slides to a page, with ruled space under them for your own notes.'],
  ['intro-mel-deck', 'Trainer deck, PowerPoint', 'Introduction to MEL', 'Ten editable slides with facilitator notes.', 'lilac', (c, d) =>
    R(10, (i) => `<rect x="${72 + i * 17}" y="${368 + i * 15}" width="300" height="168" fill="#DCD0EC"/>` + hatch(box(72 + i * 17, 368 + i * 15, 300, 168), i === 9 ? d : c, { ang: 0, gap: i === 9 ? 14 : 400, w: 1.3 })),
    'Ten slides, ready to teach from or to change.'],
  ['toc-deck', 'Trainer deck, PowerPoint', 'Theory of Change', 'An editable workshop deck with notes for the facilitator.', 'green', (c, d) =>
    R(15, (i) => curve(`M${92 + i * 6} 632C${120 + i * 9} ${330 + i * 14} ${480 - i * 9} ${330 + i * 14} ${508 - i * 6} 632`, c, 1.4)) + rings(134, 640, 30, c, { r0: 3 }) + rings(466, 640, 30, d, { r0: 3, w: 2 }) + T(134, 692, 'Now', c, { z: 17 }) + T(466, 692, 'After', d, { z: 17 }),
    'The arch is the steps and assumptions that lead from one to the other.'],
  ['refresher-causal-designs', 'Refresher', 'Causal Designs', 'RCT, RD, DiD, matching and pre-post, ranked and explained.', 'sky', (c, d) =>
    strand([[70, 610, 13], [190, 584, 13], [298, 552, 13]], c, { n: 7 }) + strand([[302, 452, 13], [410, 420, 13], [530, 396, 13]], d, { n: 7, w: 1.8 }) + line(300, 366, 300, 648, c, { w: 1.8 }) + T(300, 676, 'The cut-off', c) + T(72, 662, 'Just missed out', c, S) + T(530, 446, 'Just qualified', d, N) + arrow(276, 532, 276, 466, d) + T(264, 500, 'Effect', d, N),
    'Regression discontinuity: compare people on either side of a cut-off.'],
  ['refresher-oecd-dac', 'Refresher', 'OECD-DAC Criteria', 'Six criteria and the question each one asks.', 'peach', (c, d) =>
    ['Relevance', 'Coherence', 'Effectiveness', 'Efficiency', 'Impact', 'Sustainability'].map((t, i) => { const a = (i * 60 - 60) * Math.PI / 180, x = 300 + 66 * Math.cos(a), y = 520 + 66 * Math.sin(a), k = i % 2 ? d : c; return `<g transform="rotate(${i * 60 - 60} ${x.toFixed(1)} ${y.toFixed(1)})">${lens(x, y, 58, 26, k, { gap: 5 })}</g>` + T([372, 438, 372, 228, 162, 228][i], [406, 525, 646, 646, 525, 406][i], t, k, { a: i < 3 ? 'start' : 'end' }); }).join(''),
    'The six evaluation criteria as revised by the OECD Development Assistance Committee in 2019.'],
  ['refresher-quant-qual-mixed', 'Refresher', 'Quant, Qual and Mixed', 'What each one answers, and how to combine them.', 'mint', (c, d) =>
    R(99, (i) => rings(74 + (i % 9) * 25, 380 + ((i / 9) | 0) * 25, 7, c, { r0: 2, n: 2, seed: i + 1, w: 1.1 })) + rings(432, 505, 118, d, { r0: 3, n: 30, wob: .05, seed: 6, w: 1.5 }) + T(174, 672, 'Ninety-nine people,\na little about each', c, { z: 14 }) + T(432, 672, 'One person,\nin depth', d, { z: 14 }),
    'How many, on the left. How and why, on the right.'],
  ['refresher-sampling', 'Refresher', 'Sampling and Sample Size', 'Designs, what drives the size, and the common pitfalls.', 'yellow', (c, d) => {
    const pick = [7, 23, 31, 58, 74, 96, 112, 129, 141, 155];
    return R(160, (i) => { const h = pick.includes(i); return rings(74 + (i % 16) * 30, 374 + ((i / 16) | 0) * 30, h ? 12 : 8, h ? d : c, { r0: 2, n: h ? 5 : 1, wob: .03, seed: i + 1, w: h ? 2 : 1.1 }); }) + T(74, 688, '10 drawn from 160', d, S);
  }, 'Every household had the same chance of being drawn.'],
  ['poster-econometrics', 'Poster, A3', 'Econometrics Formulae', 'OLS, DiD, fixed effects, IV and 2SLS, RD and logit.', 'stone', (c, d) =>
    band(70, 630, 530, 392, d, { n: 4, h: 5, w: 1.8 }) + [[96, -44], [140, 30], [182, -22], [224, 52], [262, -60], [304, 20], [342, -34], [384, 58], [424, -26], [462, 40], [506, -30]].map(([x, e], i) => { const y = 630 - (x - 70) * 238 / 460; return line(x, y, x, y + e, c, { dash: '2 4' }) + rings(x, y + e, 9, c, { r0: 2, n: 3, seed: i + 1 }); }).join('') + T(70, 688, 'y = a + bx + e', d, { ...S, z: 20 }),
    'Least squares picks the line that makes the squared dashed distances add to the least.'],
  ['poster-mel-stats', 'Poster, A3', 'MEL and Statistics Formulae', 'Sample size, standard errors, intervals, effect sizes and tests.', 'pink', (c, d) =>
    R(66, (i) => { const z = -3.25 + i * .1, x = 300 + z * 72, k = Math.abs(z) <= 1.97; return line(x, 640, x, 640 - 250 * Math.exp(-z * z / 2), k ? d : c, { dash: '', w: k ? 2 : 1.4 }); }) + line(66, 641, 534, 641, c, { dash: '' }) + T(300, 370, '95 per cent', d, { z: 18 }) + T(159, 668, '−1.96', c) + T(441, 668, '+1.96', c),
    'The normal curve, and the values that leave out 2.5 per cent at each end.'],
  ['checklist-ethics-dpdp', 'Checklist', 'Ethics and DPDP Consent', 'Informed consent and the essentials of India’s 2023 Act.', 'lilac', (c, d) =>
    rings(300, 520, 148, c, { r0: 104, n: 10, wob: .02, seed: 3 }) + person(300, 598, 168, d, { n: 6, w: 1.8 }) + T(300, 698, 'Informed, free, specific', c),
    'The person comes first. The form is there to protect them.'],
  ['checklist-field-readiness', 'Checklist', 'Field Data\u2011Collection Readiness', 'The check before any round of data collection.', 'green', (c, d) =>
    ['Permissions in hand', 'Tool tested', 'Team trained', 'Tablets charged', 'Referral list printed', 'Back-checks planned'].map((t, i) => tick(108, 396 + i * 52, 17, i === 4 ? d : c, 2) + strand([[146, 390 + i * 52, 0], [170, 390 + i * 52, 0]], c, { n: 1 }) + T(184, 396 + i * 52, t, i === 4 ? d : c, { ...S, z: 19 })).join(''),
    'Six of the things to settle before the first interview.'],
  ['checklist-proposal-review', 'Checklist', 'Proposal Review', 'Score bids against your ToR, consistently.', 'sky', (c, d) =>
    R(5, (i) => curve(`M130 ${408 + i * 5}L470 ${448 + i * 5}`, c, 1.6)) + R(5, (i) => line(292 + i * 4, 436, 292 + i * 4, 650, c, { dash: '', w: 1.6 })) + line(210, 652, 390, 652, c, { dash: '', w: 2 }) + line(130, 414, 92, 520, c, { dash: '', w: 1 }) + line(130, 414, 168, 520, c, { dash: '', w: 1 }) + line(470, 456, 432, 560, d, { dash: '', w: 1 }) + line(470, 456, 508, 560, d, { dash: '', w: 1 }) + R(5, (i) => curve(`M${76 + i * 6} ${520 + i * 6}H${184 - i * 6}`, c, 1.6)) + stack(98, 512, 64, 7, c, { gap: 5 }) + R(5, (i) => curve(`M${416 + i * 6} ${560 + i * 6}H${524 - i * 6}`, d, 1.8)) + stack(438, 552, 64, 13, d, { gap: 5, sw: 1.8 }) + T(130, 584, 'Bid A', c) + T(470, 624, 'Bid B', d),
    'The same criteria, in the same order, for every bid.'],
  ['tax-exemption-annotated', 'Annotated law', '12A, 12AB and 80G', 'Tax exemption for NGOs: registration, donor approval and yearly filings.', 'mint', (c, d) =>
    stack(110, 650, 210, 50, c, { gap: 2.8, sw: 1.1, amp: .4 }) + stack(110, 510, 210, 50, d, { gap: 2.8, sw: 1.5, amp: .4, seed: 5 }) + T(340, 448, 'Deducted from\ntaxable income', d, S) + T(340, 588, 'Still taxed', c, S) + T(215, 680, 'A donation of 100', c),
    'The donor’s side of an approval: half the gift is deducted, within the limit the Act sets.'],
  ['dpdp-annotated', 'Annotated law', 'DPDP Act 2023', 'Consent, children’s data and breach duties, annotated for the development sector.', 'pink', (c, d) =>
    R(16, (i) => { const r = 10 + i * 8.4, e = 1.24; return curve(`M${300 - r} ${512 + r * .9}V${512}A${r} ${r * e} 0 0 1 ${300 + r} ${512}V${512 + r * (i % 3 ? .72 : 1)}`, i > 4 && i < 8 ? d : c, i > 4 && i < 8 ? 2.6 : 2.1); }),
    'Digital Personal Data Protection Act, 2023. Personal data is data about someone who can be identified.'],
  ['ngo-formation-annotated', 'Annotated law', 'How Your NGO Exists', 'Trusts, societies and Section 8 companies, annotated.', 'stone', (c, d) =>
    [['Trust', c], ['Society', d], ['Section 8\ncompany', c]].map(([t, k], i) => { const x = 116 + i * 184; return R(8, (j) => curve([`M${x - 62 + j * 4} ${448}L${x} ${378 + j * 9}L${x + 62 - j * 4} ${448}`, `M${x - 62 + j * 7} 448A${62 - j * 7} ${66 - j * 8} 0 0 1 ${x + 62 - j * 7} 448`, `M${x - 62} ${448 - j * 9}H${x + 62}`][i], k, 1.5)) + [-46, 0, 46].map((m) => R(4, (j) => line(x + m - 7 + j * 4.6, 460, x + m - 7 + j * 4.6, 630, k, { dash: '', w: 1.4 }))).join('') + stack(x - 64, 642, 128, 2, k, { gap: 5 }) + T(x, 668, t, k); }).join(''),
    'Three legal forms under three statutes. The choice settles who governs and what you must file.'],
  ['labour-laws-annotated', 'Annotated law', 'Labour Laws for NGOs', 'The four Labour Codes: PF, ESI, gratuity, maternity and more.', 'peach', (c, d) =>
    [['Wages', 2019], ['Industrial relations', 2020], ['Social security', 2020], ['Safety and health', 2020]].map(([t, y], i) => strand([[70, 392 + i * 74, 22], [330, 392 + i * 74, 22]], i === 2 ? d : c, { n: 9, w: i === 2 ? 1.9 : 1.3 }) + T(350, 390 + i * 74, t, i === 2 ? d : c, { ...S, z: 18 }) + T(350, 411 + i * 74, 'Code of ' + y, i === 2 ? d : c, { ...S, z: 14, b: 500 })).join(''),
    'Twenty-nine central labour laws were folded into these four.'],
  ['rti-annotated', 'Annotated law', 'RTI Act 2005', 'The statute section by section, with a practitioner’s notes.', 'yellow', (c, d) =>
    stack(90, 640, 250, 30, c, { gap: 9, sw: 1.7, seed: 6, hot: [0, 1], hotc: d }) + T(360, 616, '48 hours', d, { ...S, z: 21 }) + T(360, 638, 'where life or liberty\nis at stake', d, { ...S, z: 14 }) + T(360, 392, '30 days', c, { ...S, z: 21 }) + T(360, 414, 'for every other\nrequest', c, { ...S, z: 14 }),
    'Thirty lines, one a day: the time allowed for a reply under Section 7(1).'],
  ['evaluation-costing-calculator', 'Calculator, Excel', 'Evaluation and Research Costing', 'From a sample size to enumerator-days to a budget a funder can read.', 'green', (c, d) =>
    [['Households', 40, c], ['Enumerator-days', 24, c], ['Budget', 13, d]].map(([t, n, k], i) => stack(82 + i * 158, 640, 118, n, k, { gap: 6.4, seed: i + 2, sw: i === 2 ? 2.2 : 1.3 }) + T(141 + i * 158, 668, t, k, { z: 14 }) + (i < 2 ? arrow(206 + i * 158, 620, 232 + i * 158, 620, c) : '')).join(''),
    'Change the sample and the days and the budget change with it.'],
  ['unit-economics-calculator', 'Calculator, Excel', 'Programme Unit Economics and Pricing', 'Price a product or a training line, and test whether it pays for itself.', 'sky', (c, d) =>
    band(80, 530, 530, 450, c) + band(80, 636, 530, 380, d, { w: 1.8 }) + line(80, 652, 530, 652, c, { dash: '' }) + line(351, 507, 351, 652, c) + rings(351, 481, 26, c, { r0: 21, n: 2, wob: 0, w: 2 }) + T(351, 680, 'Break-even', c) + T(530, 482, 'Costs', c, N) + T(470, 392, 'Income', d, N),
    'To the left of the ring the programme runs at a loss. To the right it covers its costs.'],
  ['assessment-mel', 'Teaching kit', 'Monitoring, Evaluation and Learning', 'A question bank with answer keys, decks, workbooks and course notes.', 'mint', (c, d) => bank(c, d, (x, y) => y >= 17 - Math.floor(x / 5) * 4), Q + ' The steps are a results chain.'],
  ['assessment-data-tech', 'Teaching kit', 'Data and Technology for Development', 'A question bank with answer keys, course notes and data protection documents.', 'lilac', (c, d) => bank(c, d, (x, y) => x % 5 < 3 && y >= 20 - [5, 9, 7, 14, 18][(x / 5) | 0]), Q + ' The columns are a bar chart.'],
  ['assessment-policy-econ', 'Teaching kit', 'Policy and Economics for Development', 'A question bank with answer keys, course notes and the econometrics poster.', 'stone', (c, d) => bank(c, d, (x, y) => Math.abs(y - x * .8) < .9 || Math.abs(y - (19 - x * .8)) < .9), Q + ' The cross is supply and demand.'],
  ['assessment-ai-for-me', 'Teaching kit', 'AI for Monitoring and Evaluation', 'A question bank with answer keys and the AI for Impact course notes.', 'yellow', (c, d) => bank(c, d, (x, y) => Math.hypot((x - 12) * 1.19, y - 9.5) < 9.4 && Math.hypot((x - 12) * 1.19, y - 9.5) > 6.6 || Math.hypot((x - 12) * 1.19, y - 9.5) < 2.4, 499), 'One ring for each of the 499 questions in the bank. The eye is there because a person still has to look.'],
  ['ai-for-me-certificate', 'Certificate track', 'AI for M&E', 'Self-paced, assessed, and ending in a verified certificate.', 'lilac', cert(9, 36, 12, 'Verified certificate'), 'A flagship path, a game, a Practice Pack, an evaluators’ module and a capstone.'],
  ['data-tech-assessed-certificate', 'Certificate track', 'Data and Technology', 'Two flagship courses, two Studios and an assessed capstone.', 'sky', cert(12, 30, 20, 'Verified certificate'), 'Data Visualization, AI for Impact, the R and Python Studio and the Sampling Design Studio.'],
  ['mel-assessed-certificate', 'Certificate track', 'Monitoring, Evaluation and Learning', 'A flagship course, two Studios, a Practice Pack and an assessed capstone.', 'green', cert(10, 42, 8, 'Verified certificate'), 'MEL, the Theory of Change and MEL Planning Studios, and the Donor Reporting pack.'],
  ['policy-economics-assessed-certificate', 'Certificate track', 'Policy and Economics', 'Two flagship courses, a Studio, a Practice Pack and an assessed capstone.', 'peach', cert(8, 38, 16, 'Verified certificate'), 'Development Economics, Politics of Aspiration, Policy Analysis and Governance Evaluation.'],
  ['credential-upgrade', 'Credential', 'Verified Credential Upgrade', 'For anyone who has already finished a free pathway.', 'pink', (c, d) =>
    rings(300, 522, 140, c, { r0: 76, n: 15, wob: 0, from: -28, to: 268 }) + rings(300, 522, 140, d, { r0: 76, n: 15, wob: 0, from: 276, to: 324, w: 2.2 }) + T(300, 528, 'Capstone', d, { z: 19 }) + line(334, 502, 368, 462, d, { dash: '' }),
    'The pathway you have completed, and the one assessed piece that is left.'],
  ['build-circles', 'Cohort', 'Build Circles', 'Four weeks, a small group and a working AI tool at the end.', 'stone', (c, d) =>
    [[190, 432], [410, 432], [190, 610], [410, 610]].map(([x, y], w) => R(6, (i) => { const a = i * 1.0472 + .5; return rings(x + 56 * Math.cos(a), y + 56 * Math.sin(a), 13, w === 3 ? d : c, { r0: 2, n: 4, seed: i + w * 6 + 1, w: w === 3 ? 1.9 : 1.3 }); }) + T(x, y + 6, w === 3 ? 'Demo' : 'Week ' + (w + 1), w === 3 ? d : c)).join(''),
    'Pick a real problem in week one. Show the group what you built in week four.'],
];
