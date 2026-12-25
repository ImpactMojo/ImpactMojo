// Draws the pictures of the simulations into assets/images/landing/games/, 960
// by 480, from the scenes the games themselves show (js/game-art.js and
// js/game-art-<scene>.js). They stand on Games/index.html, on the pages that
// link to a game and in the brochure.
//   CHROME=<chromium> node scripts/landing/sims/render.mjs [slug ...]
// Then run scripts/landing/build_games_studios.py. Needs playwright-core.
// A new game needs a line here: its scene, a state of play that shows what it
// is about, and how far down the 960 by 720 drawing the picture starts.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const PICTURES = {
  'bidding-wars-game': ['bidding', { round: 4, item: 'Antique Vase', bids: { nandini: 40, you: 70, sameer: 85, zara: 60 }, win: 'sameer' }, 190],
  'climate-action-game': ['climate', { temp: 1.6, sums: { solar: 60, reforest: 60, transport: 30, flood: 50, warning: 20 }, good: 80 }, 232],
  'commons-crisis-game': ['commons', { level: .8, round: 5, you: 50, priya: 22, raj: 80, ananya: 45, karthik: 45 }, 150],
  'cooperation-paradox-game': ['cooperation', { picks: { imran: 'defect', you: 'cooperate', reshma: 'cooperate' }, kept: 74, rounds: 3 }, 236],
  'counterfactual-game': ['counterfactual', { round: 1, pts: 2, end: null }, 230],
  'digital-ethics-game': ['ethics', { round: 1, e: 6, f: 5, p: 4, t: 6 }, 170],
  'econ-concepts-game': ['econ', { q: 5, right: 6, done: 1 }, 220],
  'externality-game': ['externality', { q: 45 }, 140],
  'gender-equity-game': ['care', { eq: 40 }, 128],
  'info-asymmetry-game': ['lemons', { seen: ['mohan'] }, 236],
  'network-effects-game': ['network', { on: [0, 1, 2, 3, 5, 6, 8] }, 226],
  'opportunity-cost-game': ['opportunity', { h: 45, e: 30, l: 25, round: 3 }, 170],
  'prisoners-dilemma-game': ['dilemma', { opp: 1, me: 'c', them: 'd', both: 3, cheat: 0, n: 4 }, 200],
  'public-good-game': ['well', { me: 60, a: [70, 20, 45, 0], well: 62 }, 170],
  'public-health-game': ['clinic', { n: 120, use: 62, trust: 68, r: 1.5, sv: .2, pr: .2, co: .4, cm: .1 }, 222],
  'real-middle-india': ['middle', {}, 215],
  'risk-reward-game': ['fair', { val: '500', odds: 60, at: 'risky' }, 216],
  'sel-simulation-game': ['school', { mode: 'designer', n: 2, g: .8 }, 150],
};
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const out = process.env.OUT || root + '/assets/images/landing/games';
const file = (p) => readFileSync(root + '/' + p, 'utf8');
const font = readFileSync(root + '/assets/fonts/inter-var.woff2').toString('base64');
const ext = readFileSync(root + '/assets/fonts/inter-var-ext.woff2').toString('base64');
const want = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
const page = await b.newPage({ viewport: { width: 960, height: 480 }, reducedMotion: 'reduce', colorScheme: 'light' });
await page.setContent(`<html data-theme="light"><style>@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font})}@font-face{font-family:J;font-weight:100 900;src:url(data:font/woff2;base64,${ext})}body{margin:0;overflow:hidden;font-family:Inter,J}#s{position:relative;width:960px;height:720px}*{transition:none!important;animation:none!important}
${file('css/game-art.css')}</style><p>a?</p><p style="font-family:J">₹</p><div id="s"></div></html>`);
await page.addScriptTag({ content: file('js/game-art.js') });
await page.evaluate(() => document.fonts.ready.then(() => document.querySelectorAll('p').forEach((p) => p.remove())));
const cdp = await page.context().newCDPSession(page);
for (const [k, [scene, state, top]] of Object.entries(PICTURES)) {
  if (want.length && !want.includes(k)) continue;
  if (!file(`Games/${k}.html`).includes(`data-scene="${scene}"`)) throw new Error(`${k} does not show the ${scene} scene`);
  await page.addScriptTag({ content: file(`js/game-art-${scene}.js`) });
  await page.evaluate(([scene, state, top]) => {
    const el = document.getElementById('s'); el.innerHTML = ''; el.style.top = -top + 'px';
    window.GameArt.mount(el, scene).set(state);
  }, [scene, state, top]);
  await page.waitForTimeout(150);
  const shot = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 88 });
  writeFileSync(`${out}/${k}.webp`, Buffer.from(shot.data, 'base64'));
}
await b.close();
console.log((want.length || Object.keys(PICTURES).length) + ' drawn');
