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
    kind = 'live' if c.get('new') else ('plate' if c['id'].startswith('viz-') else 'old')
    a = [f'<article class="pic s-{c["size"]} k-{kind}" id="{c["id"]}" data-cover="{" ".join(c["countries"])}">',
         f'<div class="frame"><div class="draw" data-draw="{c["id"]}"></div></div>',
         '<div class="label">',
         f'<h3><a href="#{c["id"]}" data-open="{c["id"]}">{e(c["title"])}</a></h3>',
         f'<p class="tell">{e(c["say"])}</p>']
    if c['size'] == 'feature':
        a.append(f'<p class="cannot">{e(c["cannot"])}</p>')
    a.append(f'<p class="src">{e(cover + ". " if cover and len(names) > 1 else "")}Source: {e(c["source"])}</p>')
    a.append('</div></article>')
    return '\n'.join(a)


def rooms_html(cat):
    e = html.escape
    out = []
    plan = ['<nav class="plan" id="rooms" aria-label="Rooms"><ol>']
    for r in cat['rooms']:
        n = [c for c in cat['charts'] if c['room'] == r['id']]
        dots = ''.join(f'<i data-dot="{c["id"]}"></i>' for c in n)
        plan.append(f'<li class="wall w-{r["id"]}" style="--n:{len(n)}"><a href="#room-{r["id"]}"><b>{e(r["name"])}</b><span class="dots" aria-hidden="true">{dots}</span><span class="count">{len(n)} charts</span></a></li>')
    plan.append('</ol></nav>')
    out.append('\n'.join(plan))
    for r in cat['rooms']:
        out.append(f'<section class="room wall w-{r["id"]}" id="room-{r["id"]}" aria-labelledby="h-{r["id"]}">')
        out.append(f'<div class="room-top"><h2 id="h-{r["id"]}">{e(r["name"])}</h2><p>{e(r["line"])}</p><a class="back" href="#rooms">All rooms</a></div>')
        out.append('<p class="none" hidden></p>')
        if r['id'] == 'ideas':
            out.append('<div class="hang" id="frameworks">')
        else:
            out.append('<div class="hang">')
        out += [article(c, r) for c in cat['charts'] if c['room'] == r['id']]
        out.append('</div></section>')
    steps = {c['id']: {k: c[k] for k in ('title', 'cannot', 'source', 'links', 'files', 'steps', 'countries')} for c in cat['charts']}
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
