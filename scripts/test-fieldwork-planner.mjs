#!/usr/bin/env node
// Tests for the Fieldwork Planner Studio. Run: node scripts/test-fieldwork-planner.mjs [path-to-html]
//
// Cuts the calculation core out of the page (between the FP-CORE markers) and compares its dates and
// rupees with scripts/fieldwork-planner-reference.py, which walks the calendar a day at a time.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || path.join(here, '..', 'Labs', 'fieldwork-planner-lab.html');
const m = readFileSync(file, 'utf8').match(/\/\*FP-CORE-START\*\/([\s\S]*?)\/\*FP-CORE-END\*\//);
if (!m) { console.error('FAIL - no FP-CORE block in ' + file); process.exit(1); }
const FP = new Function(m[0] + '\nreturn FP;')();
const ref = JSON.parse(execFileSync('python3', ['-I', path.join(here, 'fieldwork-planner-reference.py')], { encoding: 'utf8' }));

let fails = 0, checks = 0;
function is(label, got, want) {
  checks++;
  const ok = typeof want === 'number' ? Number.isFinite(got) && Math.abs(got - want) <= 1e-6 * Math.max(1, Math.abs(want)) : got === want;
  if (!ok) { fails++; console.error(`FAIL ${label}: got ${got}, want ${want}`); }
}

for (const c of ref.cases) {
  const i = { ...c.input }, e = c.expected;
  for (const k of ['q', 'listDays', 'moveDays']) i[k] = Number(i[k]);
  i.start = FP.toDay(i.start);
  i.blocked = Object.fromEntries(i.blocked.map((x) => [FP.toDay(x), 'x']));
  i.station = ['', '', i.wet[0], i.wet[1]];
  const p = FP.plan(i);
  is(`${c.name}: field days`, p.effort.fieldDays, e.fieldDays);
  is(`${c.name}: phases`, p.sched.phases.map((x) => x.key).join(), Object.keys(e.phases).join());
  for (const x of p.sched.phases) is(`${c.name}: ${x.key}`, FP.toIso(x.from) + ' ' + FP.toIso(x.to), e.phases[x.key].join(' '));
  is(`${c.name}: monsoon days`, p.wetDays, e.wet);
  for (const [k] of FP.LINES) is(`${c.name}: ${k}`, p.cost.lines[k] ?? 0, e.lines[k]);
  is(`${c.name}: total`, p.cost.total, e.total);
  is(`${c.name}: per interview`, p.cost.per, e.per);
  // A line nobody filled in is named as missing and never shown as zero.
  is(`${c.name}: missing lines`, p.cost.missing.length, FP.LINES.filter(([k]) => p.cost.lines[k] === null).length);
}

// Every festival date falls on the weekday the government order prints, and none is left out.
const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
is('number of holiday dates', FP.HOLIDAYS.length, Object.keys(ref.weekdays).length);
for (const [d] of FP.HOLIDAYS) is('weekday of ' + d, names[FP.dow(FP.toDay(d))], ref.weekdays[d]);
const states = new Set(FP.STATIONS.map((s) => s[0]));
for (const h of FP.HOLIDAYS) for (const s of h[4] || []) is(`${h[1]}: ${s} has a station`, states.has(s), true);
for (const s of FP.STATIONS) {
  is(`${s[1]}: onset is June or early July`, s[2] >= '06-01' && s[2] <= '07-08', true);
  is(`${s[1]}: withdrawal is 17 September to 15 October, or blank`, s[3] === '' || (s[3] >= '09-17' && s[3] <= '10-15'), true);
}
is('station names are unique', new Set(FP.STATIONS.map((s) => s[1])).size, FP.STATIONS.length);
// Where IMD gives no withdrawal date the rains run on into the northeast monsoon.
const at = (name, d) => FP.monsoonOn(FP.toDay(d), FP.STATIONS.find((s) => s[1] === name));
is('Gaya on its onset date', at('Gaya', '2027-06-16'), true);
is('Gaya the day after withdrawal', at('Gaya', '2027-10-09'), false);
is('Chennai in December', at('Chennai', '2027-12-01'), true);
// A main festival takes its neighbours with it, an ordinary one does not.
const b = FP.blockedSet([['2027-10-29', 'Diwali', 1, 1], ['2027-10-02', 'Gandhi Jayanti', 1, 0]], 1, [[FP.toDay('2027-07-01'), FP.toDay('2027-07-03'), 'own']]);
is('blocked days', Object.keys(b).map((x) => FP.toIso(+x)).sort().join(), '2027-07-01,2027-07-02,2027-07-03,2027-10-02,2027-10-28,2027-10-29,2027-10-30');

if (fails) { console.error(`FAIL - ${fails} of ${checks} checks`); process.exit(1); }
console.log(`PASS - ${checks} checks: dates, budget lines, festival weekdays and monsoon dates agree with the reference`);
