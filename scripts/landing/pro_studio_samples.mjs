// Runs the Pro Studio tools on small examples and saves what they return to
// data/pro-studio-samples.json, which build_games_studios.py puts on the Pro
// Studio page. Run it after changing one of these tools:
//   python3 -m http.server 8231   (in the repository, in another terminal)
//   node scripts/landing/pro_studio_samples.mjs http://localhost:8231
// Needs playwright or playwright-core. The people and programmes are dummy examples.
import { createRequire } from 'module';
import { writeFileSync } from 'fs';
const req = createRequire(process.env.PLAYWRIGHT_DIR ? process.env.PLAYWRIGHT_DIR + '/' : import.meta.url);
let pw; try { pw = req('playwright'); } catch { pw = req('playwright-core'); }
const base = process.argv[2] || 'http://localhost:8231';

const RQ = {
  topic: 'I want to understand how cash transfers affect schooling for girls in rural Sindh',
  p: 'girls aged 11 to 14 in rural Sindh, Pakistan', i: 'a monthly cash transfer paid to the mother',
  c: 'similar girls whose families receive no transfer', o: 'days attended in a school year',
};
const CODE = 'df <- read.csv("nepal_households.csv")\nmodel <- lm(income ~ education + age, data = df)\nsummary(model)';
const TALK = 'The estate clinic is close, but the doctor comes only on Tuesdays. If I go I lose the day’s wage. My sister went twice and nobody was there, so now we wait until it is serious.';
const CODES = [['Service not reliable', ['the doctor comes only on Tuesdays', 'nobody was there']],
  ['Cost of going', ['I lose the day’s wage']], ['Delay in seeking care', ['we wait until it is serious']]];

const b = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage();
const open = (f) => p.goto(`${base}/premium-tools/${f}.html`, { waitUntil: 'load' }).then(() => p.waitForTimeout(800));
const out = {};

await open('tor-builder');
out.tor = await p.evaluate(async () => {
  loadExample(); await new Promise((r) => setTimeout(r, 400));
  const v = (i) => document.getElementById(i).value;
  return { title: v('title'), background: v('background'), geography: v('geography'), population: v('population'),
    start: v('start'), end: v('end'), document: document.querySelector('#doc, #preview, .doc, .preview').innerText };
});

await open('rq-builder');
out.rq = await p.evaluate((q) => {
  document.querySelector('[name=framework][value=pico]').checked = true;
  for (const k of 'pico') document.getElementById('pico-' + k).value = q[k];
  generateDraftRQ();
  return { ...q, question: document.getElementById('generatedRQ').value };
}, RQ);

await open('code-converter-pro');
out.code = await p.evaluate((code) => {
  document.getElementById('srcLang').value = 'r'; document.getElementById('tgtLang').value = 'python';
  document.getElementById('srcCode').value = code; convertCode();
  return { from: code, to: document.getElementById('outDisplay').innerText };
}, CODE);

await open('qual-insights-lab');
out.interview = await p.evaluate(({ talk, codes }) => {
  state = defaultState();
  state.transcripts.push({ id: 't', name: 'Interview', text: talk, content: talk }); state.activeTranscript = 't';
  codes.forEach(([name, bits], n) => {
    state.codes.push({ id: 'c' + n, name, color: '#e94560', parent: null });
    bits.forEach((x, m) => { const s = talk.indexOf(x); state.codings.push({ id: n + '-' + m, transcriptId: 't', codeId: 'c' + n, start: s, end: s + x.length }); });
  });
  renderAnalysis();
  const seen = document.getElementById('freq-chart').textContent.replace(/\s+/g, ' ').trim();
  localStorage.removeItem('qualInsightsState');
  return { text: talk, passages: state.codings.map((c) => ({ start: c.start, end: c.end, code: codes[+c.codeId.slice(1)][0] })), counts: seen };
}, { talk: TALK, codes: CODES });

await open('ai-canvas-pro');
out.canvas = await p.evaluate(() => {
  loadExample();
  const g = (f) => document.querySelector('[data-field="' + f + '"]').value;
  const r = { name: g('projectName'), problem: g('problem'), non_ai: g('non_ai'), risks: g('risks'), next_steps: g('next_steps'),
    scores: [...document.querySelectorAll('.score-item')].map((x) => [x.querySelector('label').innerText.trim(), +x.querySelector('input').value]),
    total: +document.getElementById('totalScore').innerText, verdict: document.getElementById('verdict').innerText };
  localStorage.removeItem('impactmojo_ai_canvas'); return r;
});

await open('advisory-board-pro');
out.board = await p.evaluate(() => document.getElementById('preview').innerText);

await open('vaniscribe');
out.audio = await p.evaluate(() => ({ said: document.querySelector('.example-label').innerText.match(/"(.+)"/)[1], ...MODE_EXAMPLES }));
await b.close();
writeFileSync(new URL('../../data/pro-studio-samples.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log('wrote data/pro-studio-samples.json');
