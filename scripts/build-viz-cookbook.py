#!/usr/bin/env python3
"""Write premium-tools/viz-cookbook.html from data/viz-cookbook.json.

The recipes come from the DevData Practice repository (docs/charts.html), whose
tests run every one. Until 25 December 2026 this page held its own older copy,
and 34 of the 63 raised an error (#1510). The pictures in
assets/images/cookbook/ are drawn by scripts/viz-cookbook/draw.py, which runs each
recipe on the datasets at their default size and seed after the style in
scripts/viz-cookbook/style.txt. The recipes here differ from that repository's only
in colour, figure size and legend position. When a recipe changes there, change it
here and run draw.py again. The page's script is js/viz-cookbook.js.

--check fails when the page is stale, or a recipe has no picture, a repeated id,
or a picture whose size differs from the one recorded.
"""
import html
import json
import pathlib
import struct
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = ROOT / 'premium-tools' / 'viz-cookbook.html'
DATA = ROOT / 'data' / 'viz-cookbook.json'
PICS = ROOT / 'assets' / 'images' / 'cookbook'
e = html.escape
sys.path.insert(0, str(ROOT / 'scripts' / 'landing'))
import common  # noqa: E402
common.OWN_CSS = '/css/viz-cookbook.css'

QUESTIONS = [('compare', 'How do groups compare?'), ('relate', 'Are two things related?'),
             ('compose', 'What is it made of?'), ('trend', 'How does it change over time?'),
             ('distribute', 'How is it spread out?')]
CHARTS = {'bar': 'Bar', 'histogram': 'Histogram', 'box': 'Box plot', 'scatter': 'Scatter', 'line': 'Line',
          'heatmap': 'Heatmap', 'stacked_bar': 'Stacked bar', 'violin': 'Violin', 'lollipop': 'Lollipop',
          'density': 'Density', 'paired_bar': 'Paired bar', 'area': 'Area'}
SETS = {'labor_market': 'Labour market', 'wash': 'Water and sanitation', 'rct_experiment': 'Randomised trial',
        'girls_education': "Girls' education", 'irt_assessment': 'Test items', 'ngo_finance': 'NGO finance',
        'targeting': 'Poverty targeting', 'behaviour_change': 'Behaviour change',
        'field_survey_quality': 'Survey quality', 'cost_effectiveness': 'Cost-effectiveness',
        'social_emotional_learning': 'Social-emotional learning', 'health_nutrition': 'Health and nutrition',
        'trade_markets': 'Trade and markets', 'advocacy_rights': 'Advocacy and rights'}
GUIDE = [
    ('Bar', 'You are comparing up to about 15 categories on one measure.', 'Start the axis at zero. Turn the bars sideways when the labels are long.'),
    ('Histogram', 'You want to see the shape of one variable: its skew, its outliers, whether it has two peaks.', 'Try several bin widths. Too few hide the shape and too many show noise.'),
    ('Box plot', 'You are comparing the spread of 3 to 12 groups.', 'Say in the caption what the box and the line mean. Many readers have never been told.'),
    ('Scatter', 'You are looking at how two measured variables move together.', 'Make the points see-through once there are thousands of them.'),
    ('Line', 'The horizontal axis has a natural order, usually time.', 'Keep to four or five lines, and label each at its end.'),
    ('Heatmap', 'You have two sets of categories and a number in every cell.', 'Keep each side under about 20 items. Use a two-colour scale for correlations.'),
    ('Stacked bar', 'You are showing shares of a whole, with five parts or fewer.', 'Put the part that matters at the base, where it can be compared.'),
    ('Violin', 'The groups have unusual shapes, such as two peaks.', 'Avoid it for groups under about 30, where the smooth curve is mostly guesswork.'),
    ('Lollipop', 'You are ranking many items, or showing the gap to a target.', 'It is a bar chart with less ink, so the zero rule still holds.'),
    ('Table', 'You have five rows or fewer, or the reader needs the exact figures.', 'Line up the decimals and shade the row you are talking about.'),
]


def name(key):
    return SETS.get(key, key.replace('_', ' ').capitalize())


def webp_size(path):
    b = path.read_bytes()[:30]
    if b[12:16] == b'VP8 ':
        return [n & 0x3fff for n in struct.unpack('<HH', b[26:30])]
    if b[12:16] == b'VP8X':
        return [int.from_bytes(b[24:27], 'little') + 1, int.from_bytes(b[27:30], 'little') + 1]
    n = int.from_bytes(b[21:25], 'little')
    return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]


GLYPHS = {
    'bar': '<path d="M5 27V13h7v14zM16 27V5h7v22zM27 27V17h7v10z"/>',
    'histogram': '<path d="M3 27v-5h5v5zM9 27V15h5v12zM15 27V5h5v22zM21 27V10h5v17zM27 27v-8h5v8zM33 27v-3h4v3z"/>',
    'box': '<path class="o" d="M11 4v5M11 21v6M7 4h8M7 27h8M29 8v5M29 22v4M25 8h8M25 26h8"/><path d="M6 9h10v12H6zM24 13h10v9H24z"/><path class="k" d="M6 15h10M24 18h10"/>',
    'scatter': '<path d="M7 22a2.4 2.4 0 1 0 .1 0zM13 17a2.4 2.4 0 1 0 .1 0zM17 21a2.4 2.4 0 1 0 .1 0zM21 12a2.4 2.4 0 1 0 .1 0zM26 15a2.4 2.4 0 1 0 .1 0zM29 7a2.4 2.4 0 1 0 .1 0zM35 5a2.4 2.4 0 1 0 .1 0z"/>',
    'line': '<path class="o" d="M4 24l8-7 7 4 8-12 9-4"/>',
    'heatmap': '<path d="M5 4h9v7H5zM26 12h9v7h-9zM15.5 20h9v7h-9z"/><path class="f" d="M15.5 4h9v7h-9zM26 4h9v7h-9zM5 12h9v7H5zM15.5 12h9v7h-9zM5 20h9v7H5zM26 20h9v7h-9z"/>',
    'stacked_bar': '<path d="M5 27V18h8v9zM16 27V14h8v13zM27 27V20h8v7z"/><path class="f" d="M5 17V5h8v12zM16 13V5h8v8zM27 19V5h8v14z"/>',
    'violin': '<path d="M11 3c1 5 6 7 6 13s-5 7-6 12c-1-5-6-6-6-12s5-8 6-13zM29 3c1 7 4 8 4 11s-3 7-4 14c-1-7-4-11-4-14s3-4 4-11z"/>',
    'lollipop': '<path class="o" d="M4 7h26M4 16h17M4 25h10"/><path d="M31 3.5a3.5 3.5 0 1 0 .1 0zM22 12.5a3.5 3.5 0 1 0 .1 0zM15 21.5a3.5 3.5 0 1 0 .1 0z"/>',
    'density': '<path class="f" d="M3 27c9 0 8-20 15-20s7 20 19 20z"/><path class="o" d="M3 27c9 0 8-20 15-20s7 20 19 20"/>',
    'paired_bar': '<path d="M4 27V12h6v15zM22 27V6h6v21z"/><path class="f" d="M11 27V17h6v10zM29 27V14h6v13z"/>',
    'area': '<path class="f" d="M3 27V20l9-5 9 3 8-8 8 2v15z"/><path class="o" d="M3 20l9-5 9 3 8-8 8 2"/>',
    'table': '<path class="o" d="M5 5h30v21H5zM5 12h30M5 19h30M16 5v21"/><path d="M5 5h30v7H5z"/>'}
QGLYPH = {'compare': 'paired_bar', 'relate': 'scatter', 'compose': 'stacked_bar', 'trend': 'line', 'distribute': 'density'}
FIRST = 'consumption-inequality-across-wealth-quintiles'
STYLE = (ROOT / 'scripts' / 'viz-cookbook' / 'style.txt').read_text(encoding='utf-8')


def glyph(kind):
    return f'<svg class="g" viewBox="0 0 40 31" aria-hidden="true">{GLYPHS[kind]}</svg>'


def entry(r):
    return (f'<li data-q="{r["question"]}" data-c="{r["chart"]}" data-kind="{CHARTS[r["chart"]]}" data-k="{e((name(r["dataset"]) + " " + CHARTS[r["chart"]] + " " + " ".join(r["columns"])).lower())}">'
            f'<a href="#{r["id"]}"{" aria-current=true" if r["id"] == FIRST else ""}>{glyph(r["chart"])}<span><b>{e(r["title"])}</b><small>{e(name(r["dataset"]))}</small></span></a></li>')


def body(R):
    n = {k: sum(r['question'] == k for r in R) for k, _ in QUESTIONS}
    qs = f'<button type="button" data-v="" aria-pressed="true">All {len(R)}</button>' + ''.join(
        f'<button type="button" class="q-{k}" data-v="{k}" aria-pressed="false">{glyph(QGLYPH[k])}<span>{e(v)} <small>{n[k]}</small></span></button>' for k, v in QUESTIONS)
    keys = {v: k for k, v in CHARTS.items()}
    guide = ''.join(
        f'<li>{glyph(keys.get(a, "table"))}<div><h3>{a}</h3><p>{b}</p><p class="how">{c}</p>'
        + (f'<button type="button" data-c="{keys[a]}">See the {sum(r["chart"] == keys[a] for r in R)} recipes</button>' if a in keys else '')
        + '</div></li>' for a, b, c in GUIDE)
    f = next(r for r in R if r['id'] == FIRST)
    return f'''<div class="hero"><h1>Visualization Cookbook</h1>
<p class="lede">{len(R)} charts for survey and programme data. Pick one, type in your own file and column names, and copy Python that fits your data. Free.</p></div>
<section class="cb" aria-label="Find a recipe">
<div class="cb-q" role="group" aria-label="What do you want to know?">{qs}</div>
<div class="cb-in">
<nav class="cb-list" aria-label="Recipes"><label for="ckSearch">Search the recipes</label><input type="search" id="ckSearch" placeholder="wage, stunting, trust" autocomplete="off">
<p id="ckCount" role="status">{len(R)} recipes</p>
<ul id="ckList" tabindex="-1">
{chr(10).join(entry(r) for r in R)}
</ul></nav>
<article class="cb-book" id="ckBook" aria-labelledby="ckName">
<div class="cb-l"><p class="cb-kind" id="ckKind">{CHARTS[f["chart"]]}, {e(name(f["dataset"]))}</p>
<h2 id="ckName" tabindex="-1">{e(f["title"])}</h2>
<img id="ckImg" src="/assets/images/cookbook/{f["id"]}.webp" alt="{e(f["shows"])}" width="{f["size"][0]}" height="{f["size"][1]}">
<h3>What it shows</h3><p id="ckShows">{e(f["shows"])}</p>
<h3>When you draw it</h3><p id="ckTip">{e(f["tip"])}</p></div>
<div class="cb-r"><h3>Ingredients</h3><p class="cb-say">Type your own names here and the code below changes with them.</p>
<div class="cb-ing" id="ckIng"></div>
<h3>Method</h3>
<div class="cb-code"><pre tabindex="0" aria-label="Python code"><code id="ckCode">{e(f["code"])}</code></pre></div>
<div class="cb-go"><button type="button" class="btn" id="ckCopy">Copy the recipe</button><label><input type="checkbox" id="ckSty" checked> with the colours and lettering you see here</label></div></div>
<div class="cb-turn"><button type="button" id="ckPrev">Previous recipe</button><button type="button" id="ckNext">Next recipe</button></div>
</article>
</div>
</section>
<section class="cb-set" aria-labelledby="cb-seth"><h2 id="cb-seth">Before you start</h2>
<p>You need Python with two libraries: <code>pip install pandas seaborn</code>. The pictures use simulated data from <a href="/premium-tools/devdata-practice.html">DevData Practice</a>. Download a dataset there to run a recipe exactly as it is printed, then swap in your own survey.</p></section>
<section class="cb-guide" id="guide" aria-labelledby="cb-gh">
<h2 id="cb-gh">Which chart to use</h2>
<p class="note">Decide what you want to say first, and pick the chart that says it. Give the reader something to compare each number with, such as a target, a threshold or last year. The advice draws on <a href="https://www.chartosaur.com/playbook" target="_blank" rel="noopener">Chartosaur&rsquo;s Present with Data Playbook</a>.</p>
<ul>{guide}</ul>
</section>
<script type="text/plain" id="ckStyle">{STYLE}</script>'''


def build():
    R = json.loads(DATA.read_text(encoding='utf-8'))
    page = common.page(PAGE.read_text(encoding='utf-8'), body(R))
    page = page.replace('</body>', '<script src="/js/viz-cookbook.js" defer></script>\n</body>')
    return common.stamp(page), R


def main():
    page, R = build()
    bad = []
    ids = [r['id'] for r in R]
    bad += [f'repeated id {i}' for i in set(ids) if ids.count(i) > 1]
    for r in R:
        p = PICS / (r['id'] + '.webp')
        if not p.exists():
            bad.append(f'no picture for {r["id"]}')
        elif webp_size(p) != r['size']:
            bad.append(f'{r["id"]}: picture is {webp_size(p)}, data says {r["size"]}')
    bad += [f'picture with no recipe: {p.name}' for p in PICS.glob('*') if p.stem not in ids]
    if '--check' in sys.argv:
        if common.unstamp(page) != common.unstamp(PAGE.read_text(encoding='utf-8')):
            bad.append('premium-tools/viz-cookbook.html is stale. Run python3 scripts/build-viz-cookbook.py')
    elif not bad:
        PAGE.write_text(page, encoding='utf-8')
    if bad:
        print('FAIL\n  ' + '\n  '.join(bad))
        return 1
    print(f'PASS - {len(R)} recipes, each with its picture')
    return 0


if __name__ == '__main__':
    sys.exit(main())
