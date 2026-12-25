// Declining analytics deletes the cookies Google Analytics set, on every domain
// they can sit on, and leaves every other cookie alone. The privacy policy says
// so, and nothing on a page would show it if it stopped.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../js/site-chrome.js', import.meta.url), 'utf8');
const ga = readFileSync(new URL('../js/ga-load.js', import.meta.url), 'utf8');
const m = src.match(/ {2}function analyticsOff\(off\) \{[\s\S]*?\n {2}\}\n/);
const fails = [];
const ok = (name, v) => { if (!v) fails.push(name); };

ok('js/site-chrome.js has analyticsOff()', m);
if (m) {
  // A cookie jar that, like a browser, deletes only on the exact domain.
  const run = (host, off) => {
    const jar = new Map([
      ['_ga|.impactmojo.in', 'x'], ['_ga_JRCMEB9TBW|.impactmojo.in', 'x'],
      ['_gid|' + host, 'x'], ['theme|' + host, 'dark'], ['_gallery|' + host, '1'],
    ]);
    const window = {};
    const document = {
      get cookie() { return [...jar].map(([k, v]) => k.split('|')[0] + '=' + v).join('; '); },
      set cookie(c) {
        const [pair, ...attrs] = c.split(';').map((s) => s.trim());
        const dom = attrs.find((a) => a.startsWith('domain='));
        if (!attrs.some((a) => /^expires=Thu, 01 Jan 1970/.test(a)) || !attrs.includes('path=/')) return;
        jar.delete(pair.split('=')[0] + '|' + (dom ? dom.slice(7) : host));
      },
    };
    vm.runInNewContext(m[0] + `;analyticsOff(${off})`, { window, document, location: { hostname: host } });
    return { left: [...jar.keys()].map((k) => k.split('|')[0]).sort().join(), window };
  };
  for (const host of ['www.impactmojo.in', 'climatetrace.impactmojo.in']) {
    const d = run(host, true), a = run(host, false);
    ok(`${host}: decline leaves only our own cookies (left: ${d.left})`, d.left === '_gallery,theme');
    ok(`${host}: accept deletes nothing`, a.left === '_ga,_ga_JRCMEB9TBW,_gallery,_gid,theme');
    const key = 'ga-disable-' + (ga.match(/ID = '(G-[A-Z0-9]+)'/) || [])[1];
    ok(`${host}: decline sets ${key}`, d.window[key] === true);
    ok(`${host}: accept clears ${key}`, a.window[key] === false);
  }
}
ok("the notice calls analyticsOff(c === 'denied')", src.includes("analyticsOff(c === 'denied')"));

if (fails.length) { console.log('FAIL\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS - declining analytics deletes its cookies and nothing else');
