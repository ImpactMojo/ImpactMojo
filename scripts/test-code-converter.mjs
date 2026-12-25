// Checks the conversion core in premium-tools/code-converter-pro.html against code written by hand.
// Until 25 December 2026 the paid output for the page's own first example raised a KeyError (#1513).
// With --python EXE (pandas, statsmodels, scipy) it also runs every Python result on made-up data.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const html = fs.readFileSync(new URL('../premium-tools/code-converter-pro.html', import.meta.url), 'utf8');
const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
const CC = new Function(cut('/* CC-CORE-START', '/* CC-CORE-END */') + '\nreturn CC;')();
const SNIPPETS = new Function(cut('var SNIPPETS = [', '/* ===== Reference ===== */') + '\nreturn SNIPPETS;')();
const LANGS = ['r', 'stata', 'python', 'spss'];
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.error('FAIL ' + m); } };
const eq = (src, tgt, code, want) => { const got = CC.convert(code, src, tgt).code.trim(); ok(got === want, `${src} to ${tgt}: ${code}\n  got:  ${got}\n  want: ${want}`); };
const has = (src, tgt, code, want) => { const got = CC.convert(code, src, tgt).code; ok(got.includes(want), `${src} to ${tgt}: ${code}\n  got:  ${got}\n  must contain: ${want}`); };

eq('r', 'stata', 'm <- lm(y ~ a + factor(g), data = df)\nsummary(m)', 'regress y a i.g');
has('r', 'python', 'm <- lm(y ~ a + factor(g), data = df)', 'm = smf.ols("y ~ a + C(g)", data=df).fit()');
eq('stata', 'r', 'reg y a b', 'model <- lm(y ~ a + b, data = df)\nsummary(model)');
has('stata', 'python', 'reg y a, robust', '.fit(cov_type="HC1")');
has('stata', 'r', 'reg y a, vce(robust)', 'type = "HC1"');
has('stata', 'python', 'reg y a, vce(cluster v)', '# NOT CONVERTED');
eq('spss', 'stata', 'REGRESSION\n  /DEPENDENT y\n  /METHOD = ENTER a b.', 'regress y a b');
eq('python', 'r', 'm = smf.logit("y ~ a", data=df).fit()', 'm <- glm(y ~ a, data = df, family = binomial)');
// The default t-test differs: R does not assume equal variances, Stata and scipy do.
eq('r', 'stata', 't.test(y ~ g, data = df)', 'ttest y, by(g) unequal');
eq('stata', 'r', 'ttest y, by(g)', 't.test(y ~ g, data = df, var.equal = TRUE)');
has('r', 'python', 't.test(y ~ g, data = df)', 'equal_var=False');
eq('stata', 'python', 'correlate a b', 'print(df[["a", "b"]].dropna().corr())');
eq('python', 'stata', 'df[["a", "b"]].corr()', 'pwcorr a b');
// Stata counts a missing value as larger than any number.
eq('r', 'stata', 'df <- subset(df, a > 1 | b == 2)', 'keep if (a > 1 & !missing(a)) | b == 2');
eq('python', 'stata', 'df = df[(df["a"] > 1) & (df["b"] == 2)]', 'keep if a > 1 & !missing(a) & b == 2');
eq('spss', 'python', 'SELECT IF (a > 1 AND (b = 2 OR b = 3)).', 'df = df[(df["a"] > 1) & ((df["b"] == 2) | (df["b"] == 3))]');
has('stata', 'r', 'keep if a > 1', '# Stata counts a missing a as very large');
has('python', 'r', 'df = df[df["a"] != 1]', 'drops rows where the value is missing');
eq('r', 'spss', 'df$z <- log(df$x)^2 / 3', 'COMPUTE z = LN(x)**2 / 3.\nEXECUTE.');
eq('stata', 'spss', '* a note', '* a note.');
eq('r', 'stata', '# a note', '* a note');
eq('stata', 'r', 'reg y a ///\n  b', 'model <- lm(y ~ a + b, data = df)\nsummary(model)');
has('r', 'python', 'x <- mystery(df)', '# NOT CONVERTED: x <- mystery(df)');
has('r', 'python', 'df$z <- mystery(df$x)', '# NOT CONVERTED');

const runs = [];
for (const s of SNIPPETS) for (const t of LANGS) if (t !== s.lang) {
  const o = CC.convert(s.code, s.lang, t);
  const csv = t === 'spss' && /read_?\.?csv/.test(s.code);
  ok(o.left === (csv ? 1 : 0), `example "${s.title}" to ${t} is not converted in full:\n${o.code}`);
  if (t === 'python') runs.push(o.code);
  const plain = CC.paint(o.code, t).replace(/<\/?span[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  ok(plain === o.code, `colouring changes the code for "${s.title}" to ${t}`);
}
const at = process.argv.indexOf('--python');
if (at > -1) {
  runs.push(...['reg y a i.g, robust\nkeep if a > 1 | b == 2\ngen z = log(b)*2\ntabstat y, by(g)\nrename z w\nttest y, by(h)\nlogit h a b\ncorrelate a b\nsummarize a b'].map(c => CC.convert(c, 'stata', 'python').code));
  runs.push(CC.convert('SELECT IF (a > 1 AND (b = 2 OR b = 3)).\nFREQUENCIES VARIABLES=g.\nCROSSTABS /TABLES=g BY h.', 'spss', 'python').code);
  for (const code of runs) {
    const pre = `import numpy as np, pandas as pd\nR=np.random.default_rng(1);n=400\ndf=pd.DataFrame(dict(y=R.normal(size=n),a=R.normal(2,1,n),b=R.integers(1,4,n),g=R.integers(0,3,n),h=R.integers(0,2,n),income=R.lognormal(9,1,n),education=R.integers(0,16,n),age=R.integers(18,70,n),gender=R.choice(["Male","Female"],n),region=R.choice(["N","S","E"],n)))\ndf.loc[:9,"a"]=np.nan\npd.read_csv=lambda *a,**k:df\n`;
    try { execFileSync(process.argv[at + 1], ['-c', pre + code], { stdio: 'pipe' }); n++; } catch (e) { ok(false, `Python raised an error:\n${code}\n${String(e.stderr).slice(-400)}`); }
  }
  console.log(`ran ${runs.length} Python results`);
}
console.log(bad ? `${bad} of ${n} checks failed` : `PASS - ${n} conversion checks`);
process.exit(bad ? 1 : 0);
