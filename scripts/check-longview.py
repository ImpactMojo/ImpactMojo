#!/usr/bin/env python3
"""Check the figures and sources behind The Long View.

    python3 scripts/check-longview.py          # must print PASS
    python3 scripts/check-longview.py DIR      # the same, on another copy of the site

It compares the data files the charts are drawn from with the totals their
publishers print, with each other and with the numbers written in the captions,
and it fails on a chart that has no source, no line on what its figures cannot
show, no reading steps, or a data file with no publisher, date, address and
retrieval date. It needs no network, so it cannot see a source that has changed.
When a data file is refreshed, change the printed totals below from the source,
never from the file.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
D = ROOT / 'data' / 'longview'
SA = {'AFG', 'BGD', 'BTN', 'IND', 'MDV', 'NPL', 'PAK', 'LKA'}
bad = []

# As printed by the publishers.
SIR = {'left': 133903307, 'dead': 27969558, 'moved': 95635923, 'dup': 10148459}   # offtheroll.in, 22 December 2026
SIR_FINAL = {'places': 28, 'left': 104096111, 'net': 13536999}
SEATS = {'now': 543, 'tab': 816, 'up': 824, 'w543': 543, 'w816': 816}
CENSUS_2011 = 1210854977
GHG_2020 = 2958.589                                                               # BUR-4, Table 2.4, without land use


def want(ok, msg):
    if not ok:
        bad.append(msg)


def near(a, b, tol, msg):
    want(abs(a - b) <= tol, f'{msg}: {a:g} against {b:g}')


files = {}
for f in sorted(D.glob('*.json')):
    if f.name == 'catalogue.json':
        continue
    j = json.loads(f.read_text())
    files[f.stem] = j['data']
    want(j.get('id') == f.stem, f'{f.name}: its id is {j.get("id")!r}')
    want(bool(j.get('source')), f'{f.name}: no source')
    for s in j.get('source') or []:
        for k in ('title', 'publisher', 'date', 'url', 'place', 'retrieved'):
            want(bool(str(s.get(k) or '').strip()), f'{f.name}: a source with no {k}')
        want(str(s.get('url', '')).startswith('https://'), f'{f.name}: source address is not https')
        want(re.fullmatch(r'20\d\d-\d\d-\d\d', str(s.get('retrieved', ''))), f'{f.name}: retrieval date is not a date')
g = files.__getitem__

# ---- the electoral roll revision. Left off, net gain and fall stay separate counts.
sir = g('sir')
st = sir['states']
want(len(st) == sir['total']['places'] == 31, 'sir: not 31 places')
for k, v in SIR.items():
    near(sir['total'][k], v, 0, f'sir: total {k} differs from the published total')
for k, v in SIR_FINAL.items():
    near(sir['final'][k], v, 0, f'sir: final {k} differs from the published total')
near(sum(s['left'] for s in st), SIR['left'], 0, 'sir: names left off do not add up')
done = [s for s in st if s['final']]
want(len(done) == SIR_FINAL['places'], f'sir: {len(done)} places have a final roll')
near(sum(s['left'] for s in done), SIR_FINAL['left'], 0, 'sir: names left off where the roll is final do not add up')
near(sum(s['net'] for s in done), SIR_FINAL['net'], 0, 'sir: net change after the draft does not add up')
want({s['n'] for s in st if not s['final']} == set(sir['final']['waiting']), 'sir: the places still waiting differ')
want({s['n'] for s in done if s['net'] < 0} == set(sir['final']['shrank']), 'sir: the places whose roll shrank after the draft differ')
for s in st:
    near(s['per100'], 100 * s['left'] / s['before'], .01, f'sir: {s["n"]} left off per 100')
    if s['final']:
        near(s['fall'], 100 * (s['before'] - s['final']) / s['before'], .01, f'sir: {s["n"]} fall in the roll')
        near(s['before'] - s['left'] + s['net'], s['final'], .002 * s['before'], f'sir: {s["n"]} draft plus net change is not its final roll')
for s in g('sir-women')['states']:
    want(35 < s['out'] < 65 and 40 < s['roll'] < 60, f'sir-women: {s["n"]} has a share that cannot be right')
for s in g('sir-ratio')['states']:
    want(len(s['r']) == 3 and all(850 < v < 1150 for v in s['r']), f'sir-ratio: {s["n"]}')

# ---- seats
u = g('delimitation')['units']
for k, v in SEATS.items():
    near(sum(x[k] for x in u), v, 0, f'delimitation: seats ({k}) do not add up')
near(sum(x['p11'] for x in u), CENSUS_2011, 0, 'delimitation: people do not add to the 2011 census')
near(sum(x['p26'] for x in u), g('delimitation')['totals']['p26'], 0, 'delimitation: projected people do not add up')
want(len(u) == 36, f'delimitation: {len(u)} states and Union Territories')
for x in u:
    want(x['up'] == -(-x['now'] * 3 // 2), f'delimitation: {x["n"]} is not half as many again, rounded up')
    want(0 <= x['up'] - x['tab'] <= 1, f'delimitation: {x["n"]} differs by more than one seat between 816 and 824')
near(g('seats-since')['elections'][-1]['seats'], 543, 0, 'seats-since: seats in the last election')

# ---- shares that must add to 100
for y, b in g('budget').items():
    for side in ('from', 'to'):
        near(sum(v for _, v in b[side]), 100, 0, f'budget {y}: paise under "{side}"')
near(sum(v for _, v in g('electricity')['shares']), 100, .1, 'electricity: shares')
near(sum(g('output')['shares'].values()), 100, .11, 'output: shares')
for c, ys in g('pyramids')['countries'].items():
    for y, sex in ys.items():
        for k, v in sex.items():
            near(sum(v), 100, .6, f'pyramids: {c} {y} {k}')

# ---- totals
e = g('ghg')
near(e['total'], GHG_2020, 0, 'ghg: total differs from the published total')
near(sum(e['sectors'].values()), GHG_2020, .01, 'ghg: sectors do not add up')
near(sum(r[k] for r in e['rows'] for k in ('co2', 'ch4', 'n2o', 'f')), GHG_2020, 1.5, 'ghg: rows do not add up')
rp = {k: v[-1] for k, v in g('regions-population')['series'].items()}
w = g('where')
near(sum(map(sum, w['flows'])) * 1000 if sum(map(sum, w['flows'])) < 100 else sum(map(sum, w['flows'])), sum(rp.values()), 30, 'where: people by region and income against people by region')
for name, row in zip(w['regions'], w['flows']):
    if name in rp:
        near(sum(row) * 1000, rp[name], 3, f'where: {name}')
want(sum(map(sum, g('migration-regions')['matrix'])) <= g('migration-regions')['world'], 'migration-regions: more people move between regions than moved in all')
for y0 in g('stripes')['series'].items():
    v = [t for y, t in y0[1] if 1961 <= y <= 1990]
    near(sum(v) / len(v), 0, .02, f'stripes: {y0[0]} does not average zero over 1961 to 1990')

# ---- series: all eight countries, years in order, values possible
LIMITS = {'remittances': (0, 60), 'public-debt': (0, 400), 'mothers': (1, 3000), 'pocket': (0, 100), 'floods': (0, 1e8), 'stripes': (-4, 4)}
for name, (lo, hi) in LIMITS.items():
    s = g(name)['series']
    want(set(s) == SA, f'{name}: does not hold the eight countries')
    for c, pts in s.items():
        ys = [p[0] for p in pts]
        want(ys == sorted(set(ys)), f'{name}: {c} years are out of order')
        want(all(lo <= p[1] <= hi for p in pts), f'{name}: {c} has a value outside {lo} to {hi}')
for name, hi in (('work-gap', 100), ('schooling', 18)):
    for sex in ('women', 'men'):
        want(set(g(name)[sex]) == SA, f'{name}: {sex} does not hold the eight countries')
        for c, pts in g(name)[sex].items():
            want(all(0 <= p[1] <= hi for p in pts), f'{name}: {c} {sex} has a value outside 0 to {hi}')
want(set(g('migrants')['flows']) == SA and set(g('pyramids')['countries']) == SA, 'migrants or pyramids: not the eight countries')
for c, p in g('poverty-line')['countries'].items():
    v = [q[1] for q in p['curve']]
    want(all(a <= b + .01 for a, b in zip(v, v[1:])) and 0 <= v[0] and v[-1] <= 100, f'poverty-line: {c} falls as the line rises')
want(g('poverty-world')['line'] == 3, 'poverty-world: the line is not $3.00')

# ---- the catalogue
cat = json.loads((D / 'catalogue.json').read_text())
rooms = {r['id'] for r in cat['rooms']}
ids = [c['id'] for c in cat['charts']]
want(len(ids) == len(set(ids)), 'catalogue: an id is used twice')
want({c['room'] for c in cat['charts']} == rooms, 'catalogue: a room with no chart, or a chart in no room')
code = {n: (ROOT / 'js' / n).read_text() for n in ('longview-charts.js', 'longview-rooms.js')}
page = (ROOT / 'the-long-view.html').read_text()
used = {'hero-lives', 'india-map'}
for c in cat['charts']:
    i = c['id']
    for k, n in (('title', 4), ('say', 30), ('cannot', 30), ('source', 12)):
        want(len(str(c.get(k) or '').strip()) >= n, f'{i}: no {k}')
    drawn = re.search(r'\bdrawn here\b|\binvented\b', c.get('source') or '', re.I)
    want(drawn or c['files'] or re.search(r'\d{4}', c.get('source') or ''), f'{i}: its source has no year')
    want(not re.search(r'\bapprox|\bvarious sources\b|\billustrative\b', c.get('source') or '', re.I), f'{i}: its source is vague')
    want(len(c['steps']) >= 2 and all(s.get('t') for s in c['steps']), f'{i}: fewer than two steps')
    want(set(c['countries']) <= SA, f'{i}: an unknown country')
    for f in c['files']:
        want(f in files, f'{i}: data file {f}.json is missing')
    used |= set(c['files'])
    want(i in code['longview-rooms.js' if i.startswith('n-') else 'longview-charts.js'], f'{i}: nothing draws it')
    want(f'id="{i}"' in page, f'{i}: not on the page')
    if i.startswith('n-'):
        want(bool(c['files']) and all(str(l['u']).startswith('https://') for l in c['links']) and c['links'], f'{i}: no data file or no link to its source')
want(set(files) <= used, f'data files no chart uses: {sorted(set(files) - used)}')

# ---- numbers in the captions, worked out again from the data
say = {c['id']: c['say'] for c in cat['charts']}


def at(name, c, y, sex=None):
    s = g(name)[sex] if sex else g(name)['series']
    return dict((p[0], p[1]) for p in s[c])[y]


def said(i, *nums):
    text = say.get(i, '').replace(',', '')
    for n in nums:
        want(re.search(r'(?<![\d.])' + re.escape(str(n)) + r'(?![\d]|\.\d)', text), f'{i}: the caption does not say {n}, which is what the data gives')


def r0(x):
    return int(x + .5)


said('n-remit', r0(at('remittances', 'NPL', 2025)), *(f'{at("remittances", c, 2025):.1f}' for c in ('PAK', 'LKA', 'IND')))
said('n-debt', r0(at('public-debt', 'LKA', 2022)), r0(at('public-debt', 'MDV', 2025)), r0(at('public-debt', 'IND', 2025)))
said('n-oop', *(r0(at('pocket', c, y)) for c in ('MDV', 'BGD') for y in (2000, 2023)))
said('n-mmr', *(r0(at('mothers', c, y)) for c in ('BTN', 'LKA', 'AFG') for y in (1985, 2023)))
said('n-floods', *(f'{v / 1e7:.1f}' for v in (at('floods', 'PAK', 2022), at('floods', 'BGD', 2004))))
said('n-women-work', *(r0(at('work-gap', c, 2025, 'men') - at('work-gap', c, 2025, 'women')) for c in ('AFG', 'IND', 'BTN')))
said('n-school-steps', *(f'{at("schooling", c, 2023, "women"):.1f}' for c in ('LKA', 'AFG')))
said('n-sir-map', f'{100 * sir["total"]["left"] / sum(s["before"] for s in st):.1f}', len(st), len(done))
said('n-sir-back', r0(100 * sir['final']['net'] / sir['final']['left']), len(done))
said('n-migration', f'{sum(sum(f.values()) for f in g("migrants")["flows"].values()) / 1e7:.1f}')

# ---- the page and the script carry these files
if len(sys.argv) == 1:
    b = subprocess.run([sys.executable, str(ROOT / 'scripts' / 'build-longview.py'), '--check'], capture_output=True, text=True)
    want(b.returncode == 0, (b.stdout + b.stderr).strip())

if bad:
    print(f'FAIL: {len(bad)} problem(s) in The Long View\n  ' + '\n  '.join(bad))
    sys.exit(1)
print(f'PASS: {len(ids)} charts in {len(rooms)} rooms, {len(files)} data files; every chart has a source and the totals agree.')
