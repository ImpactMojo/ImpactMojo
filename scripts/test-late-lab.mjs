#!/usr/bin/env node
// Tests for the Noncompliance and LATE Studio. Run: node scripts/test-late-lab.mjs [path-to-html]
//
// The Studio's calculation core sits in <script> between the LATE-CORE markers. This test cuts it out,
// runs it under node and compares it with scripts/late-lab-reference.py, which computes the same
// quantities by listing every (arm, type) cell in exact fractions. Two independent routes to one number.
//
// It also checks what a formula cannot show on its own: that the bias split adds up, that two different
// populations really do give identical data, that the inequalities fail where they should, and that a
// simulated experiment lands on the population answer (and misses it when an assumption is broken).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || path.join(here, '..', 'Labs', 'noncompliance-late-lab.html');
const html = readFileSync(file, 'utf8');
const m = html.match(/\/\*LATE-CORE-START\*\/([\s\S]*?)\/\*LATE-CORE-END\*\//);
if (!m) { console.error('FAIL - no LATE-CORE block in ' + file); process.exit(1); }
const LATE = new Function(m[0] + '\nreturn LATE;')();
const ref = JSON.parse(execFileSync('python3', ['-I', path.join(here, 'late-lab-reference.py')], { encoding: 'utf8' }));

let fails = 0, checks = 0;
function eq(label, got, want, tol = 1e-9) {
  checks++;
  const ok = Number.isFinite(got) && Math.abs(got - want) <= tol * Math.max(1, Math.abs(want));
  if (!ok) { fails++; console.error('FAIL ' + label + ': got ' + got + ', want ' + want); }
}
function yes(label, cond) { checks++; if (!cond) { fails++; console.error('FAIL ' + label); } }

// 1. Population quantities against the exact reference.
for (const sc of ref.populations) {
  const S = LATE.shares(sc.S.at, sc.S.co, sc.S.de);
  eq(sc.name + ' never-taker share', S.nt, sc.S.nt);
  const r = LATE.population(S, sc.m0, sc.tau, sc.p, { gamma: sc.gamma, delta: sc.delta });
  for (const k of ['firstStage', 'itt', 'wald', 'late', 'ate', 'asTreated', 'perProtocol', 'biasDefiers', 'biasIndependence', 'biasExclusion']) {
    eq(sc.name + ' ' + k, r[k], sc.expected[k]);
  }
  // The three parts of the bias add to the whole.
  eq(sc.name + ' bias parts add up', r.biasDefiers + r.biasIndependence + r.biasExclusion, r.wald - r.late);
}

// 2. Binary-outcome worlds: cells, the Wald ratio, the four inequalities.
const W = {};
for (const w of ref.worlds) {
  const S = LATE.shares(w.S.at, w.S.co, w.S.de);
  const c = LATE.cells(S, w.q0, w.q1);
  W[w.name[0]] = { c, w };
  for (const z of [0, 1]) for (const d of [0, 1]) for (const y of [0, 1]) {
    eq(w.name + ' cell z' + z + ' d' + d + ' y' + y, c[z][d][y], w.expected.cells['z' + z + 'd' + d + 'y' + y]);
  }
  const wd = LATE.waldFromCells(c);
  eq(w.name + ' first stage', wd.firstStage, w.expected.firstStage);
  eq(w.name + ' itt', wd.itt, w.expected.itt);
  eq(w.name + ' wald', wd.wald, w.expected.wald);
  const iq = LATE.inequalities(c);
  iq.forEach((q, i) => eq(w.name + ' inequality ' + (i + 1), q.diff, w.expected.ineq[i]));
}
// Worlds A and B: identical observed data, different complier effects. This is the point of the tab.
for (const z of [0, 1]) for (const d of [0, 1]) for (const y of [0, 1]) {
  eq('A and B share cell z' + z + ' d' + d + ' y' + y, W.A.c[z][d][y], W.B.c[z][d][y]);
}
yes('A and B differ in the true complier effect', Math.abs(W.A.w.expected.late - W.B.w.expected.late) > 0.1);
yes('A and B give the same Wald ratio', Math.abs(W.A.w.expected.wald - W.B.w.expected.wald) < 1e-12);
yes('in A the Wald ratio is the complier effect', Math.abs(W.A.w.expected.wald - W.A.w.expected.late) < 1e-12);
yes('in A and B every inequality holds', [...W.A.w.expected.ineq, ...W.B.w.expected.ineq].every(x => x >= 0));
yes('in C exactly the first inequality fails', W.C.w.expected.ineq[0] < 0 && W.C.w.expected.ineq.slice(1).every(x => x >= 0));
yes('in C every type gains from treatment yet the Wald ratio is negative',
  W.C.w.q1.co > W.C.w.q0.co && W.C.w.q1.de > W.C.w.q0.de && W.C.w.expected.wald < 0);

// 3. Simulation lands where the population says it should.
const s1 = ref.populations[0], s3 = ref.populations[2];
function mc(sc, n, sigma, reps, seed) {
  const S = LATE.shares(sc.S.at, sc.S.co, sc.S.de);
  return LATE.monteCarlo(S, sc.m0, sc.tau, sc.p, { gamma: sc.gamma, delta: sc.delta }, n, sigma, reps, seed);
}
{
  const r = mc(s1, 4000, 10, 300, 7);
  const sm = LATE.summarise(r.wald);
  yes('S1 mean Wald near 12 (got ' + sm.mean.toFixed(2) + ')', Math.abs(sm.mean - 12) < 0.3);
  const cov = r.cover / r.used;
  yes('S1 interval covers the complier effect about 95% of the time (got ' + cov.toFixed(3) + ')', cov > 0.90 && cov < 0.99);
  yes('S1 first stage is strong', LATE.summarise(r.F).p05 > 100);
  const at = LATE.summarise(r.asTreated);
  yes('S1 as-treated comparison is far from the complier effect (got ' + at.mean.toFixed(1) + ')', Math.abs(at.mean - 12) > 4);
  const a = mc(s1, 500, 10, 20, 99), b = mc(s1, 500, 10, 20, 99);
  yes('same seed, same draws', JSON.stringify(a.wald) === JSON.stringify(b.wald));
}
{
  const r = mc(s3, 4000, 10, 300, 11);
  const sm = LATE.summarise(r.wald);
  yes('S3 mean Wald near 24.5, not 12 (got ' + sm.mean.toFixed(2) + ')', Math.abs(sm.mean - 24.5) < 0.4);
  const cov = r.cover / r.used;
  yes('S3 interval almost never covers the complier effect (got ' + cov.toFixed(3) + ')', cov < 0.05);
}
{
  // A weak instrument: a 4% first stage at n = 500. The first-stage F says so, and the Wald ratio is spread very wide.
  const weak = { S: { at: 0.1, co: 0.05, nt: 0.84, de: 0.01 }, m0: s1.m0, tau: s1.tau, p: 0.5, gamma: 0, delta: 0 };
  const r = mc(weak, 500, 10, 300, 5);
  yes('weak first stage has F below 10 in most draws (got ' + (r.weak / r.used).toFixed(2) + ')', r.weak / r.used > 0.5);
  const sm = LATE.summarise(r.wald);
  yes('weak first stage spreads the Wald ratio (p95 - p05 = ' + (sm.p95 - sm.p05).toFixed(0) + ')', sm.p95 - sm.p05 > 50);
}

// 4. The inequality test: it should rarely reject where all four hold, and should reject a clear violation.
{
  let falseReject = 0, power = 0, lowPower = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const rA = LATE.rng(seed), rC = LATE.rng(seed + 1000), rC2 = LATE.rng(seed + 2000);
    if (LATE.testInequalities(LATE.drawCells(W.A.c, 2000, rA), 2000).reject) falseReject++;
    if (LATE.testInequalities(LATE.drawCells(W.C.c, 2000, rC), 2000).reject) power++;
    if (LATE.testInequalities(LATE.drawCells(W.C.c, 100, rC2), 100).reject) lowPower++;
  }
  yes('test rarely rejects world A (rejected ' + falseReject + ' of 200)', falseReject <= 5);
  yes('test usually rejects world C at 2000 per arm (rejected ' + power + ' of 200)', power >= 180);
  yes('test often misses world C at 100 per arm (rejected ' + lowPower + ' of 200)', lowPower < 100);
}

console.log((fails ? 'FAIL' : 'PASS') + ' - ' + (checks - fails) + ' of ' + checks + ' checks');
process.exit(fails ? 1 : 0);
