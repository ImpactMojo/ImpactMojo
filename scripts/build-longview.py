#!/usr/bin/env python3
"""Write The Long View from its data.

    python3 scripts/build-longview.py           # write
    python3 scripts/build-longview.py --check   # fail if anything is stale

Reads data/longview/catalogue.json (rooms, order, words, steps) and the data
files beside it, and writes:
  * the DATA and TEXT blocks in js/longview-charts.js, which the older charts and
    the single-chart page (/the-long-view/chart.html) read;
  * the rooms in the-long-view.html, between the longview:rooms markers.
Edit the JSON, never the blocks.
"""
import html, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'data' / 'longview'
JS = ROOT / 'js' / 'longview-charts.js'
PAGE = ROOT / 'the-long-view.html'
sys.path.insert(0, str(ROOT / 'scripts' / 'landing'))
from sargam import tile  # noqa: E402
COUNTRY = {'AFG': 'Afghanistan', 'BGD': 'Bangladesh', 'BTN': 'Bhutan', 'IND': 'India',
           'MDV': 'Maldives', 'NPL': 'Nepal', 'PAK': 'Pakistan', 'LKA': 'Sri Lanka'}


def load(name):
    return json.loads((D / (name + '.json')).read_text())['data']


def dump(x):
    return json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


def data_block():
    sir = load('sir')
    st = load('stripes')
    ind = st['series']['IND']
    return {
        'world': [[r[0], r[1]] for r in load('poverty-world')['series']],
        'trends': load('trends'),
        'electricity': load('electricity')['shares'],
        'output': load('output')['shares'],
        'stripesIND': ind,
        'regions': load('migration-regions')['matrix'],
        'where': load('where'),
        'ghg': load('ghg')['rows'],
        'regionsPop': load('regions-population'),
        'budget': load('budget')['y2627'],
        'poorDots': load('poor-dots')['cells'],
        'sir': {'total': sir['total'], 'states': [{'n': s['n'], 'per100': s['per100']} for s in sir['states']]},
        'sirWomen': load('sir-women')['states'],
        'classics': load('classics'),
        'rainIND': load('rainfall')['series']['IND'],
    }


def text_block(cat):
    out = {}
    for c in cat['charts']:
        if c['id'].startswith('c-'):
            out[c['id']] = {'title': c['title'], 'takeaway': c['say'], 'source': c['source'],
                            'how': c['steps'][0]['t'], 'look': c['steps'][2]['t'] + ' ' + c['cannot']}
    return out


def swap(text, name, body):
    a, b = f'/* {name}:start', f'/* {name}:end */'
    i, j = text.index(a), text.index(b)
    head = text[i:text.index('*/', i) + 2]
    return text[:i] + head + '\n  ' + body + '\n  ' + text[j:]


def article(c, room):
    e = html.escape
    names = [COUNTRY[k] for k in c['countries']]
    cover = ('All eight countries of South Asia' if len(names) == 8 else ', '.join(names)) if names else ''
    return '\n'.join([
        f'<article class="pic" id="{c["id"]}">', f'<h3>{e(c["title"])}</h3>', f'<p class="tell">{e(c["say"])}</p>',
        f'<p class="cannot">{e(c["cannot"])}</p>',
        f'<p class="src">{e(cover + ". " if cover and len(names) > 1 else "")}Source: {e(c["source"])}</p></article>'])


ICON = {'votes': ('Ballot', 'blue'), 'people': ('User_alt_4', 'sky'), 'work': ('Rupee', 'violet'), 'health': ('Heart', 'blue'),
        'climate': ('Sunny_snowing', 'sky'), 'gender': ('Equalizer', 'violet'), 'ideas': ('Lamp', 'slate')}
ARROW = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="%s"/></svg>'
OPENING = 'lives'          # the moving chart, first in the People list, drawn by the gallery script
VIEW = '''<div class="lv-main">
<section class="lives" id="lives" aria-label="Births and length of life, 1960 to 2024" data-label="Bubble chart of 160 countries, births for each woman against years of life at birth, from 1960 to 2024. The eight countries of South Asia are named. By 2024 all eight sit to the left of and above where they began.">
<h2>Longer lives, smaller families</h2>
<p class="v-say">Each circle is a country and its size is its population. Between 1960 and 2024 all eight countries of South Asia, in orange, moved to longer lives and smaller families, and they did not move together.</p>
<div class="lives-plot"></div>
<div class="lives-run"><button type="button" id="lives-play"></button><input type="range" id="lives-year" min="1960" max="2024" value="2024" step="1" aria-label="Year"><output id="lives-out" for="lives-year">2024</output></div>
<p class="cap">Source: World Bank, World Development Indicators, updated 16 December 2026. A national average cannot show the distance between a rich district and a poor one, and many of the early values are estimates made from few surveys. The figures are in <a href="/data/longview/hero-lives.json" download>this file</a>.</p>
</section>
<section class="view" id="lv-view" aria-labelledby="v-title" hidden>
<h2 class="v-title" id="v-title" tabindex="-1"></h2>
<p class="v-say"></p>
<div class="v-stage" role="group" aria-label="Chart"></div>
<p class="v-swipe" hidden>Swipe the chart sideways to see all of it.</p>
<div class="v-walk"><button type="button" class="v-prev" aria-label="Previous step">''' + ARROW % 'm14 16-4-4 4-4' + '''</button><div><span class="v-count"></span><p class="v-step" aria-live="polite"></p></div><button type="button" class="v-next" aria-label="Next step">''' + ARROW % 'm10 16 4-4-4-4' + '''</button></div>
<div class="v-notes"><div><h3>What the figures cannot show</h3><p class="v-cannot"></p></div>
<div><h3>Source</h3><p class="v-source"></p><ul class="v-links"></ul></div>
<div class="v-data"><h3>Data</h3><button type="button" class="v-csv">''' + ARROW % 'm8 12 4 4m0 0 4-4m-4 4V4m7 13v.6c0 1.33-1.07 2.4-2.4 2.4H7.4C6.07 20 5 18.93 5 17.6V17' + '''Download as CSV</button><p class="v-files"></p></div></div>
<details class="v-table"><summary>Show the figures as a table</summary><div class="v-rows" tabindex="0" role="region" aria-label="Table of figures"></div></details>
</section>
<p class="v-more" hidden><button type="button" class="v-before">''' + ARROW % 'm10 16-4-4m0 0 4-4m-4 4h12' + '''<span></span></button><button type="button" class="v-after"><span></span>''' + ARROW % 'm14 16 4-4m0 0-4-4m4 4H6' + '''</button></p>
</div>'''


def rooms_html(cat):
    """The subjects, the list of charts and the one stage. The articles that follow
    hold every chart's words for a reader without JavaScript and for search."""
    e = html.escape
    out = ['<nav class="subjects" id="rooms" aria-label="Subjects">']
    rail = []
    for r in cat['rooms']:
        n = [(c['id'], c['title']) for c in cat['charts'] if c['room'] == r['id']]
        if r['id'] == 'people':
            n.insert(0, (OPENING, 'Longer lives, smaller families'))
        out.append(f'<a href="#room-{r["id"]}" data-room="{r["id"]}">{tile(*ICON[r["id"]])}<span><b>{e(r["name"])}</b><small>{len(n)} charts</small></span></a>')
        rail.append(f'<div data-room="{r["id"]}" hidden><p>{e(r["line"])}</p><ol>' + ''.join(f'<li><a href="#{i}" data-open="{i}">{e(t)}</a></li>' for i, t in n) + '</ol></div>')
    out.append('</nav>')
    out.append('<div class="lv-desk"><div class="lv-side"><label class="lv-pick" hidden>Chart<select id="lv-pick"></select></label><label class="lv-cover" hidden>Country<select id="lv-cover"></select></label>')
    out.append('<nav class="rail" id="lv-rail" aria-label="Charts in this subject">' + '\n'.join(rail) + '</nav></div>')
    out.append(VIEW + '</div>')
    out.append('<div class="all-rooms">')
    for r in cat['rooms']:
        out.append(f'<section class="room" id="room-{r["id"]}" aria-labelledby="h-{r["id"]}"><h2 id="h-{r["id"]}">{e(r["name"])}</h2>')
        out += [article(c, r) for c in cat['charts'] if c['room'] == r['id']]
        out.append('</section>')
    out.append('</div>')
    steps = {c['id']: {k: c[k] for k in ('title', 'room', 'cannot', 'source', 'links', 'files', 'steps', 'countries')} for c in cat['charts']}
    out.append('<script type="application/json" id="lv-catalogue">' + dump(steps) + '</script>')
    return '\n'.join(out)


def build():
    cat = json.loads((D / 'catalogue.json').read_text())
    js = JS.read_text()
    js = swap(js, 'LV-DATA', 'var DATA = ' + dump(data_block()) + ';')
    js = swap(js, 'LV-TEXT', 'var TEXT = ' + dump(text_block(cat)) + ';')
    res = {JS: js}
    if PAGE.exists() and '<!-- longview:rooms:start -->' in PAGE.read_text():
        p = PAGE.read_text()
        a, b = '<!-- longview:rooms:start -->', '<!-- longview:rooms:end -->'
        res[PAGE] = p[:p.index(a) + len(a)] + '\n' + rooms_html(cat) + '\n' + p[p.index(b):]
    return res


if __name__ == '__main__':
    res = build()
    if '--check' in sys.argv:
        bad = [str(p.relative_to(ROOT)) for p, t in res.items() if p.read_text() != t]
        if len(res) < 2:
            bad.append('the-long-view.html has lost its longview:rooms markers')
        if bad:
            print('FAIL: stale. Run python3 scripts/build-longview.py\n  ' + '\n  '.join(bad))
            sys.exit(1)
        print('PASS: The Long View matches its data files.')
    else:
        for p, t in res.items():
            if p.read_text() != t:
                p.write_text(t)
                print('wrote', p.relative_to(ROOT))
