// Templates and workbooks. Each drawing shows the job the file does.
import { rings, stack, strand, lens, hatch, box, person, T, line, curve, arrow } from './kit.mjs';
const W = 'Template, Word', X = 'Template, Excel', B = 'Workbook, Word', G = 'Group pack', S = { a: 'start' }, N = { a: 'end' };
const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const tick = (x, y, k, c, w = 1.6) => R(3, (i) => curve(`M${x - k} ${y - i * 3.4}L${x - k * .3} ${y + k * .7 - i * 3.4}L${x + k} ${y - k * .8 - i * 3.4}`, c, w));
export default [
  ['dojo-will-it-work-here', G, 'Will it work here?', 'A case for a group: adapt a programme to a new district.', 'mint', (c, d) =>
    rings(172, 500, 104, c, { r0: 6, n: 20, wob: .05, seed: 5 }) + rings(436, 500, 104, d, { r0: 6, n: 20, wob: .16, seed: 23, w: 1.7 }) + arrow(284, 500, 324, 500, c) + T(172, 648, 'Where it worked', c) + T(436, 648, 'Your district', d),
    'The same programme, in a place with a different shape.'],
  ['dojo-what-else-could-explain-it', G, 'What else could explain it?', 'A case for a group: test a claim about cause.', 'peach', (c, d) =>
    curve('M300 400C240 440 190 510 168 574', d, 2) + curve('M300 400C360 440 410 510 432 574', d, 2) + line(200, 602, 400, 602, c, { w: 1.8 }) + rings(300, 378, 34, d, { r0: 3, seed: 4, w: 2 }) + rings(160, 602, 34, c, { r0: 3, seed: 2 }) + rings(440, 602, 34, c, { r0: 3, seed: 8 }) + T(350, 372, 'Something else', d, S) + T(160, 664, 'Private school', c) + T(440, 664, 'Can read', c),
    'One thing can sit behind both, and make them look like cause and effect.'],
  ['dojo-is-it-worth-the-money', G, 'Is it worth the money?', 'A case for a group: compare cost with result.', 'yellow', (c, d) =>
    stack(96, 640, 90, 5, c, { gap: 8, seed: 3 }) + stack(196, 640, 90, 14, d, { gap: 8, seed: 4, sw: 2 }) + stack(330, 640, 90, 34, c, { gap: 8, seed: 5 }) + stack(430, 640, 90, 23, d, { gap: 8, seed: 6, sw: 2 }) + T(141, 668, 'Cost', c) + T(241, 668, 'Result', d) + T(375, 668, 'Cost', c) + T(475, 668, 'Result', d),
    'The bigger result is not always the better buy.'],
  ['build-circle-is-this-a-job-for-ai', G, 'Is this a job for AI?', 'Four meetings: choose one job, build it, test it.', 'lilac', (c, d) =>
    R(30, (i) => { const x = 110 + (i % 6) * 76, y = 392 + Math.floor(i / 6) * 60, bad = [8, 21, 27].includes(i); return rings(x, y, 20, bad ? d : c, { r0: bad ? 3 : 12, n: bad ? 6 : 2, wob: .02, seed: i + 1, w: bad ? 2 : 1.3 }); }),
    'Thirty real examples. The three it got wrong are the ones to read.'],
  ['budget', X, 'Activity Budget and Costing', 'Cost each activity, and let the total work itself out.', 'yellow', (c, d) =>
    [6, 11, 4, 9, 5].map((n, i) => stack(62 + i * 62, 640, 48, n, c, { gap: 7, seed: i + 2 }) + T(86 + i * 62, 668, String(i + 1), c)).join('') + stack(414, 640, 116, 35, d, { gap: 7, seed: 9, sw: 1.9 }) + T(472, 668, 'Total', d) + T(204, 692, 'Activities', c, { z: 14 }) + arrow(368, 520, 402, 520, c),
    'Thirty-five lines on the left in five activities. The same thirty-five on the right.'],
  ['data-consent', W, 'Data Management and Consent Pack', 'Consent forms, a data plan and a DPDP Act checklist.', 'mint', (c, d) =>
    rings(300, 512, 140, c, { r0: 62, n: 17, wob: .025, seed: 4 }) + rings(300, 490, 22, d, { r0: 3, n: 5, wob: .02, w: 1.8 }) + R(6, (i) => curve(`M${290 + i * 4} 514L${280 + i * 8} 560`, d, 1.8)),
    'What you may collect, who agreed to it, where it is kept and when it is deleted.'],
  ['donor-report', W, 'Donor Report', 'A report that opens with the results.', 'green', (c, d) =>
    [[420, 340], [300, 322], [380, 214], [250, 250]].map(([a, b], i) => { const y = 380 + i * 76; return strand([[70, y, 9], [70 + a, y, 9]], c, { n: 5 }) + strand([[70, y + 28, 9], [70 + b, y + 28, 9]], d, { n: 5, w: 1.8 }); }).join('') + T(500, 385, 'Target', c, S) + T(420, 413, 'Result', d, S),
    'Every result beside the target it was set against, including the ones that fell short.'],
  ['fgd-guide', W, 'FGD Facilitator’s Guide', 'Setup, consent and a question route with probes.', 'peach', (c, d) => {
    const p = Array.from({ length: 9 }, (_, i) => [300 + 132 * Math.sin(i * .698), 514 - 132 * Math.cos(i * .698)]);
    return p.map((a, i) => p.slice(i + 1).map((b, j) => (i * 3 + j) % 4 ? '' : curve(`M${a[0]} ${a[1]}Q300 514 ${b[0]} ${b[1]}`, c, 1)).join('')).join('') + p.slice(1).map((b) => curve(`M${p[0][0]} ${p[0][1]}Q300 514 ${b[0]} ${b[1]}`, d, 1.3)).join('') + p.map(([x, y], i) => rings(x, y, i ? 19 : 26, i ? c : d, { r0: 2, seed: i + 1, w: i ? 1.4 : 2 })).join('') + T(338, 372, 'Facilitator', d, S);
  }, 'Eight people and a facilitator. The curves are who speaks to whom.'],
  ['logframe', X, 'Logframe', 'Results, indicators, baselines, targets and assumptions.', 'sky', (c, d) =>
    ['Impact', 'Outcomes', 'Outputs', 'Activities'].map((t, r) => T(136, 406 + r * 74, t, c, N) + R(4, (k) => hatch(box(152 + k * 98, 370 + r * 74, 88, 62), k === 3 ? d : c, { ang: k === 3 ? 45 : 0, gap: 5 + r * 2.2, w: k === 3 ? 1.7 : 1.2 }))).join('') + ['Summary', 'Indicator', 'Source', 'Assumption'].map((t, k) => T(196 + k * 98, 686, t, k === 3 ? d : c, { z: 14 })).join(''),
    'Four levels by four columns. The shaded column holds what has to stay true for the rest to work.'],
  ['mel-plan', W, 'MEL Plan', 'Who measures what, how, and in which month.', 'lilac', (c, d) =>
    [1, 3, 6, 12].map((every, r) => { const y = 402 + r * 74; return line(70, y, 540, y, c, { dash: '' }) + R(12, (m) => (m + 1) % every ? '' : rings(84 + m * 40, y, 15, every === 12 ? d : c, { r0: 2, n: 4, seed: r * 12 + m + 1, w: every === 12 ? 2 : 1.3 })) + T(70, y - 24, ['Monthly', 'Quarterly', 'Half-yearly', 'Yearly'][r], every === 12 ? d : c, { ...S, z: 14 }); }).join(''),
    'Twelve months across. Each ring is a time to collect or report.'],
  ['proposal-scoring', X, 'Proposal Scoring Rubric', 'Weighted scores for every bid, added up for you.', 'stone', (c, d) =>
    [[16, 10, 7], [11, 15, 12], [19, 6, 6]].map((v, i) => { let y = 640; return v.map((n, k) => { const s = stack(82 + i * 158, y, 118, n, i === 1 ? d : c, { gap: 6.2, seed: i * 3 + k + 1, sw: i === 1 ? 1.9 : 1.3 }); y -= n * 6.2 + 11; return s; }).join('') + T(141 + i * 158, 668, `Bid ${'ABC'[i]}`, i === 1 ? d : c) + T(141 + i * 158, y - 4, String(v[0] + v[1] + v[2]), i === 1 ? d : c, { z: 18 }); }).join(''),
    'Three bids scored on method, team and price. The second leads on the total.'],
  ['results-framework', X, 'Results Framework and Indicator Bank', 'A framework to fill, and indicators for six sectors.', 'green', (c, d) =>
    rings(300, 396, 26, d, { r0: 3, w: 1.9 }) + [150, 300, 450].map((x, i) => strand([[300, 424, 5], [x + .1, 486, 5]], c, { n: 3 }) + curve(`M300 424C300 460 ${x} 455 ${x} 490`, c) + rings(x, 512, 21, c, { r0: 3, seed: i + 2 }) + [-42, 42].map((k, j) => curve(`M${x} 536C${x} 570 ${x + k} 570 ${x + k} 602`, c) + rings(x + k, 622, 18, c, { r0: 2, seed: i * 2 + j + 5 })).join('')).join('') + T(338, 401, 'Goal', d, S) + T(300, 676, 'Six sectors, each with its own indicators', c),
    'One goal, three outcomes, six sectors.'],
  ['bid-no-bid-scorecard', X, 'Bid or No\u2011Bid Scorecard', 'Score a ToR before you write the proposal.', 'peach', (c, d) =>
    strand([[60, 520, 30], [240, 520, 30], [400, 410, 15], [540, 410, 15]], d, { n: 9, w: 1.7 }) + strand([[60, 520, 30], [240, 520, 30], [400, 622, 15], [540, 622, 15]], c, { n: 9 }) + T(470, 376, 'Bid', d, { z: 22 }) + T(470, 672, 'No bid', c, { z: 22 }) + T(62, 474, 'The ToR', c, S),
    'The decision comes before the writing starts.'],
  ['inception-report-template', W, 'Inception Report and Evaluation Matrix', 'Turn a winning bid into a plan before fieldwork.', 'sky', (c, d) => {
    const q = [392, 452, 512, 572, 632], m = [402, 472, 542, 612];
    return [[0, 0], [0, 2], [1, 1], [2, 0], [2, 1], [2, 3], [3, 2], [4, 3], [4, 1]].map(([a, b]) => strand([[182, q[a], 4], [412, m[b], 4]], a === 2 ? d : c, { n: 3, w: a === 2 ? 1.8 : 1.2 })).join('') + q.map((y, i) => rings(164, y, 18, i === 2 ? d : c, { r0: 2, seed: i + 1 }) + T(134, y + 5, 'Q' + (i + 1), i === 2 ? d : c, N)).join('') + m.map((y, i) => hatch(box(412, y - 18, 36, 36), c, { ang: 0 }) + T(460, y + 5, ['Survey', 'Interviews', 'Records', 'Visits'][i], c, S)).join('');
  }, 'An evaluation matrix joins each question to the data that will answer it.'],
  ['tor-clarification-letter', W, 'ToR Clarification Letter Builder', 'Every question to the client, in one letter, before the deadline.', 'yellow', (c, d) =>
    R(9, (i) => { const r = 40 + i * 6; return curve(`M${300 - r} 446A${r} ${r} 0 1 1 ${300 + r * .5} ${446 + r * .866}C${278 + i * 5.2} ${500 + i * 5.2} ${276 + i * 6} 540 ${276 + i * 6} 584`, c, 1.6); }) + rings(300, 636, 25, d, { r0: 3, w: 2 }),
    'Asked together, in writing, and early enough to change the bid.'],
  ['three-option-offer', W, 'Three-Option Offer', 'Three priced designs the client can choose between.', 'mint', (c, d) =>
    [14, 26, 42].map((n, i) => stack(82 + i * 158, 640, 118, n, i === 1 ? d : c, { gap: 6, seed: i + 3, sw: i === 1 ? 2 : 1.3 }) + T(141 + i * 158, 668, ['Essential', 'Standard', 'Full'][i], i === 1 ? d : c)).join(''),
    'More work and more evidence from left to right, each at its own price.'],
  ['engagement-charter-template', W, 'Engagement Charter and Independence Declaration', 'Who decides, who owns, and what happens in a dispute.', 'lilac', (c, d) =>
    rings(182, 516, 102, c, { r0: 6, n: 20, wob: .04, seed: 5 }) + rings(418, 516, 102, d, { r0: 6, n: 20, wob: .04, seed: 9 }) + line(300, 380, 300, 650, c, { w: 1.8 }) + T(182, 660, 'Client', c) + T(418, 660, 'Evaluator', d),
    'The line between them is what makes the findings independent.'],
  ['weekly-status-note-template', W, 'Weekly Status Note and Escalation', 'One page, three lights, and who is told.', 'stone', (c, d) =>
    [['On track', 'The team'], ['At risk', 'The manager'], ['Off track', 'The client']].map(([t, u], i) => rings(158, 398 + i * 116, 46, i === 2 ? d : c, { r0: 4, n: [4, 8, 14][i], wob: .02, seed: i + 1, w: i === 2 ? 1.9 : 1.5 }) + T(232, 394 + i * 116, t, i === 2 ? d : c, { ...S, z: 22 }) + T(232, 418 + i * 116, 'Tell: ' + u.toLowerCase(), i === 2 ? d : c, { ...S, z: 15, b: 500 })).join(''),
    'The worse the week, the further up the note goes.'],
  ['evidence-strength-rating', W, 'Evidence Strength Rating Guide', 'Rate every finding strong, moderate or limited.', 'green', (c, d) =>
    [['Strong', 34, 17], ['Moderate', 18, 9], ['Limited', 5, 3]].map(([t, h, n], i) => strand([[60, 402 + i * 112, h], [220, 396 + i * 112, h], [400, 408 + i * 112, h]], i ? c : d, { n, w: i ? 1.3 : 1.8 }) + T(424, 408 + i * 112, t, i ? c : d, { ...S, z: 19 })).join(''),
    'More sources that agree make a thicker band.'],
  ['findings-storyline-template', W, 'Findings Storyline Template', 'The answer first, then the evidence behind it.', 'pink', (c, d) =>
    R(10, (i) => stack(290 - i * 23 - 10, 374 + i * 30, 40 + i * 46, i ? 3 : 4, i ? c : d, { gap: 5, seed: i + 2, sw: i ? 1.3 : 2.3 })) + T(336, 372, 'The answer', d, S),
    'One line at the top that a busy reader can stop at. Everything below it is support.'],
  ['validation-workshop-plan-template', W, 'Validation Workshop Plan', 'Test the draft findings with the people who know.', 'peach', (c, d) =>
    R(5, (i) => person(116 + i * 92, 486, 118, c, { n: 6 })) + hatch('M70 520H530L560 640H40Z', d, { ang: 0, gap: 7, w: 1.5 }) + T(300, 674, 'The draft findings', d),
    'The people the findings describe see them while they can still be changed.'],
  ['after-action-review-template', W, 'After-Action Review', 'Ninety minutes that change the next assignment.', 'sky', (c, d) =>
    ['What we planned', 'What happened', 'Why', 'What we change'].map((t, i) => R(6, (k) => { const r = 88 + k * 6, a = (i * 90 - 84) * Math.PI / 180, b = (i * 90 - 6) * Math.PI / 180; return curve(`M${300 + r * Math.cos(a)} ${520 + r * Math.sin(a)}A${r} ${r} 0 0 1 ${300 + r * Math.cos(b)} ${520 + r * Math.sin(b)}`, i === 3 ? d : c, i === 3 ? 2 : 1.4); }) + T([408, 408, 192, 192][i], [420, 640, 640, 420][i], t, i === 3 ? d : c, { a: i === 0 || i === 1 ? 'start' : 'end' })).join('') + T(300, 526, '90 min', c, { z: 24 }),
    'Four questions, taken in turn, while everyone still remembers.'],
  ['client-feedback-template', W, 'Client Feedback Survey and Debrief', 'Ten questions and a call, while the work is fresh.', 'yellow', (c, d) =>
    [8, 9, 7, 9, 4, 8, 6, 9, 7, 8].map((v, i) => { const y = 372 + i * 31; return T(74, y + 5, String(i + 1), c, { ...N, z: 14 }) + line(92, y, 540, y, c, { dash: '' }) + rings(92 + v * 44.8, y, 11, v < 5 ? d : c, { r0: 2, n: 4, seed: i + 1, w: v < 5 ? 2.2 : 1.5 }); }).join('') + T(74, 692, 'Poor', c, { ...S, z: 14 }) + T(540, 692, 'Excellent', c, { ...N, z: 14 }),
    'One low mark among ten is the subject of the call.'],
  ['case-study-consent-template', W, 'Case Study Template with Consent', 'Write a story the people in it have agreed to.', 'mint', (c, d) =>
    person(206, 650, 280, c, { n: 11, w: 1.4 }) + hatch('M330 384H530V494H396L356 528L362 494H330Z', d, { ang: 0, gap: 9, w: 1.4 }) + tick(430, 580, 34, d, 2) + T(430, 640, 'Agreed, in writing', d),
    'Their words, their name or a changed one, and the right to withdraw.'],
  ['invoice-gst-tds-pack', X, 'Invoice Pack: GST and TDS', 'A tax invoice, an advance receipt and a log.', 'stone', (c, d) =>
    stack(70, 650, 190, 100, c, { gap: 2.4, sw: 1, amp: .35 }) + stack(70, 404, 190, 18, d, { gap: 2.4, sw: 1.4, amp: .35, seed: 5 }) + stack(340, 650, 120, 108, c, { gap: 2.4, sw: 1, amp: .35, seed: 7 }) + stack(340, 384, 120, 10, d, { gap: 2.4, sw: 1.4, amp: .35, seed: 8 }) + T(270, 388, 'GST 18', d, { ...S, z: 14 }) + T(270, 540, 'Fee 100', c, { ...S, z: 14 }) + T(470, 376, 'TDS 10', d, { ...S, z: 14 }) + T(470, 524, 'Paid 108', c, { ...S, z: 14 }) + T(165, 680, 'You bill', c) + T(400, 680, 'You receive', c),
    'A professional fee of 100 with GST at 18 per cent and tax deducted at 10 per cent of the fee.'],
  ['kickoff-workplan-template', X, 'Kick-off Checklist and Workplan', 'Twenty items and a plan everyone can read.', 'lilac', (c, d) =>
    [[0, 4], [2, 5], [5, 6], [6, 11], [10, 14], [13, 16]].map(([a, b], i) => strand([[70 + a * 29, 390 + i * 48, 13], [70 + b * 29, 390 + i * 48, 13]], i === 3 ? d : c, { n: 6, w: i === 3 ? 1.9 : 1.3 })).join('') + R(17, (i) => line(70 + i * 29, 366, 70 + i * 29, 652, c, { w: .6, dash: '1 6' })) + T(70, 680, 'Week 1', c, S) + T(534, 680, 'Week 16', c, N) + T(400, 539, 'Fieldwork', d, S),
    'Six stages over sixteen weeks. Fieldwork takes the longest.'],
  ['raid-log-template', X, 'RAID Log', 'Risks, assumptions, issues and dependencies, scored.', 'peach', (c, d) =>
    [['Risks', 45, 5], ['Assumptions', 0, 9], ['Issues', 90, 4.5], ['Dependencies', -45, 7]].map(([t, ang, gap], i) => { const x = 82 + (i % 2) * 226, y = 370 + (i > 1 ? 156 : 0); return hatch(box(x, y, 210, 116), i === 2 ? d : c, { ang, gap, w: i === 2 ? 1.8 : 1.3 }) + T(x + 105, y + 135, t, i === 2 ? d : c); }).join(''),
    'What might happen, what you are counting on, what has happened, and who you are waiting for.'],
  ['impact-ease-prioritisation', X, 'Impact and Ease Prioritisation', 'Rank recommendations and see the choice on one grid.', 'green', (c, d) =>
    hatch(box(322, 366, 200, 136), d, { ang: 45, gap: 11, w: .9 }) + line(120, 366, 120, 640, c, { dash: '' }) + line(120, 640, 522, 640, c, { dash: '' }) + line(322, 366, 322, 640, c) + line(120, 502, 522, 502, c) + [[170, 590, 14], [236, 430, 22], [286, 560, 12], [380, 580, 18], [470, 548, 12], [404, 440, 27], [478, 410, 20], [190, 480, 13]].map(([x, y, r], i) => rings(x, y, r, i === 5 || i === 6 ? d : c, { r0: 2, seed: i + 1, w: i === 5 || i === 6 ? 2 : 1.4 })).join('') + T(522, 668, 'Easier', c, N) + T(108, 380, 'More\nimpact', c, N) + T(422, 354, 'Start here', d),
    'Eight recommendations placed by effect and effort.'],
  ['management-response-tracker', X, 'Management Response Tracker', 'From recommendation to response, owner and date.', 'sky', (c, d) =>
    [4, 4, 3, 2, 1].map((n, r) => R(4, (k) => (k < n ? rings(116 + k * 122, 396 + r * 60, 21, c, { r0: 2, seed: r * 4 + k + 1 }) : curve(`M${95 + k * 122} ${396 + r * 60}a21 21 0 1 0 42 0a21 21 0 1 0 -42 0`, d, 1.8, '3 5')) + (k < 3 ? line(140 + k * 122, 396 + r * 60, 214 + k * 122, 396 + r * 60, k < n - 1 ? c : d, { dash: k < n - 1 ? '' : '3 5' }) : ''))).join('') + ['Advised', 'Accepted', 'Owned', 'Done'].map((t, k) => T(116 + k * 122, 690, t, c)).join(''),
    'Five recommendations. The dashed rings are what has not happened yet.'],
  ['stakeholder-map', X, 'Stakeholder Map', 'Interest, influence, stance and a plan for each.', 'pink', (c, d, g) =>
    rings(300, 520, 22, d, { r0: 2, w: 2 }) + [66, 108, 150].map((r) => curve(`M${300 - r} 520a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`, c, 1.2, '3 5')).join('') + [[66, 20, 20, 'Panchayat'], [66, 200, 15, ''], [108, 300, 24, 'Donor'], [108, 130, 17, 'ASHA'], [150, 75, 14, ''], [150, 230, 20, 'Press'], [150, 345, 15, 'Block office']].map(([r, a, s, t], i) => { const x = 300 + r * Math.cos(a * Math.PI / 180), y = 520 + r * Math.sin(a * Math.PI / 180); return rings(x, y, s, c, { r0: 2, seed: i + 3, w: 1.5 }) + (t ? T(x + (x > 300 ? s + 8 : -s - 8), y + 5, t, c, { a: x > 300 ? 'start' : 'end', z: 14, halo: g }) : ''); }).join(''),
    'Nearer means more interested. Larger means more influence.'],
  ['sow-change-request-template', W, 'Statement of Work and Change Request', 'Scope, review rounds, payment and change control.', 'yellow', (c, d) =>
    hatch('M90 390H350V640H90Z', c, { ang: 0, gap: 7 }) + hatch('M350 470H500V640H350Z', d, { ang: 45, gap: 7, w: 1.7 }) + T(220, 668, 'Agreed', c) + T(425, 668, 'Added later', d) + arrow(426, 420, 426, 460, d) + T(426, 406, 'Priced and signed', d),
    'Extra work is written down and paid for as extra work.'],
  ['survey-instrument', W, 'Survey Instrument', 'Consent, profile and core modules, with the traps removed.', 'mint', (c, d) =>
    R(6, (i) => rings(170, 384 + i * 52, 19, i === 3 ? d : c, { r0: 2, seed: i + 1 }) + (i < 5 ? line(170, 405 + i * 52, 170, 415 + i * 52, c, { dash: '' }) : '')) + [0, 1, 2, 3].map((k) => curve(`M192 ${430 + k * 4}C${300 + k * 8} ${430 + k * 4} ${300 + k * 8} ${596 - k * 4} 192 ${596 - k * 4}`, d, 1.6)).join('') + ['Do you agree to take part?', 'Do you own land?', 'How much land?', 'Who owns it?', 'Do you rent any?', 'Thank you'].map((t, i) => T(i > 0 && i < 5 ? 336 : 212, 389 + i * 52, t, i === 2 || i === 3 ? d : c, { ...S, z: 15 })).join(''),
    'A “no” to the second question skips two that would make no sense.'],
  ['tor-template', W, 'Terms of Reference', 'A ToR skeleton with guidance for every section.', 'lilac', (c, d) =>
    R(17, (i) => { const y = 366 + i * 18.5, k = [6, 8, 10].includes(i); return curve(`M70 ${y}C200 ${y} 230 ${k ? 440 + (i - 6) * 35 : 514 + (i - 8) * 2} ${k ? 330 : 270} ${k ? 440 + (i - 6) * 35 : 514 + (i - 8) * 2}`, k ? d : c, k ? 2.4 : 1.1); }) + [440, 510, 580].map((y, i) => strand([[330, y, 1], [400, y, 13], [530, y, 13]], d, { n: 7, w: 1.6 }) + T(430, y + 32, `Question ${i + 1}`, d)).join(''),
    'Seventeen things the client wants to know, and the three worth paying to find out.'],
  ['toc-canvas', W, 'Theory of Change Canvas', 'A one-page results chain with its assumptions.', 'stone', (c, d) =>
    [[92, 610], [196, 552], [300, 494], [404, 436], [508, 378]].map(([x, y], i, a) => rings(x, y, 25, i === 4 ? d : c, { r0: 3, seed: i + 2, w: i === 4 ? 2 : 1.4 }) + (i < 4 ? strand([[x + 24, y - 13, 5], [a[i + 1][0] - 24, a[i + 1][1] + 13, 5]], c, { n: 4 }) + line((x + a[i + 1][0]) / 2, (y + a[i + 1][1]) / 2 + 12, (x + a[i + 1][0]) / 2, y + 16, d) + T((x + a[i + 1][0]) / 2, y + 33, 'if', d, { z: 17 }) : '')).join('') + T(66, 666, 'What we do', c, S) + T(508, 346, 'What changes', d),
    'Each “if” is an assumption that someone should be able to check.'],
  ['commissioning-workbook', B, 'Commissioning Research', 'Seven guided steps before you write the ToR.', 'sky', (c, d) =>
    R(7, (i) => stack(62 + i * 68, 650, 62, 5 + i * 7, i === 6 ? d : c, { gap: 5.8, seed: i + 1, sw: i === 6 ? 1.9 : 1.3 }) + T(93 + i * 68, 678, String(i + 1), i === 6 ? d : c, { z: 17 })),
    'Seven steps, each resting on the one before it.'],
  ['mel-from-scratch-workbook', B, 'MEL from Scratch', 'Stand up a working MEL system in 90 days.', 'green', (c, d) =>
    [0, 1, 2].map((i) => stack(82 + i * 158, 640, 118, 30, i === 2 ? d : c, { gap: 8.6, seed: i + 4, sw: i === 2 ? 1.9 : 1.4 }) + T(141 + i * 158, 670, ['Days 1 to 30', 'Days 31 to 60', 'Days 61 to 90'][i], i === 2 ? d : c)).join(''),
    'Ninety lines, one for each day.'],
  ['survey-design-workbook', B, 'Survey Design', 'From a research question to a field\u2011ready instrument.', 'peach', (c, d) =>
    strand([[60, 510, 128], [200, 510, 70], [300, 510, 9], [400, 510, 60], [540, 510, 100]], c, { n: 21 }) + rings(300, 510, 25, d, { r0: 3, w: 2 }) + T(62, 672, 'What you could ask', c, S) + T(540, 672, 'What you do ask', c, N) + T(300, 440, 'The question', d),
    'Everything passes through one research question.'],
  ['toc-workshop-workbook', B, 'Theory of Change: Workshop', 'Run a half-day workshop from end to end.', 'pink', (c, d) =>
    rings(490, 510, 56, d, { r0: 4, w: 1.8 }) + [366, 242, 118].map((x, i) => rings(x, 510, 30, c, { r0: 3, seed: i + 4 }) + R(4, (k) => curve(`M${x + (i ? 124 : 124)} ${(i ? 476 : 450) - k * 5}C${x + 90} ${410 - k * 6} ${x + 30} ${410 - k * 6} ${x} ${472 - k * 5}`, c, 1.4)) + T(x, 566, ['3', '2', '1'].reverse()[i], c, { z: 18 })).join('') + T(490, 594, 'The change\nyou want', d),
    'Begin with the change you want and work back to what has to happen first.'],
];
