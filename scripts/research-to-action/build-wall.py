#!/usr/bin/env python3
"""Write the poster wall in research-to-action/index.html.

  python3 scripts/research-to-action/build-wall.py           write the wall
  python3 scripts/research-to-action/build-wall.py --check   fail if it is stale
  python3 scripts/research-to-action/build-wall.py --images  draw the 640px copies (needs Pillow)

The words come from series-1-7.json (posters drawn before this script) and
new-series.json (posters drawn by render-posters.mjs). GROUPS puts each poster
under one problem. In a group, "*" marks a poster shown at double size. The script
fails when a group leaves a hole in the wall at four or at two columns, when a
poster is in no group or in two, or when a file is missing.
"""
import html, json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
PAGE = ROOT / 'research-to-action/index.html'
POSTERS = ROOT / 'research-to-action/posters'

GROUPS = [
    ('ai', 'I want to use an AI tool in my research', 'What a tool may draft, what you check line by line, and what the law says about the people in your data.',
     '8-1* 8-2 8-3 8-4 8-5 8-6 8-7 8-10* 8-8 8-9'),
    ('figures', 'I have to quote an official figure', 'Census years, poverty lines, base years and brackets, with examples from eight South Asian countries.',
     '9-1 9-2 9-3* 9-4 9-5 9-8* 9-7 9-6 9-9 9-10'),
    ('plan', 'I am planning a study', 'Settle the question and the design before anyone goes to the field.',
     '1-1* 1-2 1-3 1-4 4-2 4-1 2-7 4-9 2-5'),
    ('collect', 'I am collecting data', 'Questions, indicators, interviews and the care owed to the people who answer.',
     '4-3 1-5 4-4* 4-5 1-6 4-10* 2-6 4-6 4-7 2-1'),
    ('read', 'I am working out what the data say', 'Coding, comparing sources, and claims that go no further than the design allows.',
     '1-8* 1-7 2-2 2-9 4-8'),
    ('evaluate', 'I need to know if a programme worked', 'Ten ways into an evaluation, from the theory of change to the report.',
     '3-1* 3-2 3-3 3-4 3-5 3-6 3-7 3-8* 3-9 3-10'),
    ('use', 'I want the findings to be used', 'Dashboards, stories and meetings that end in a decision.',
     '1-9* 1-10 2-3 2-10* 2-4 2-8'),
    ('design', 'I am designing a policy or programme', 'Start from the problem, choose the lever, and plan for the office that will deliver it.',
     '7-1 7-2 7-3* 7-4 7-5 7-9* 7-6 7-7 7-8 7-10'),
    ('delivery', 'Delivery keeps going wrong', 'Ten problems that people who run programmes will recognise.',
     '6-1* 6-2 6-3 6-4 6-5 6-6 6-7 6-8* 6-9 6-10'),
    ('climate', 'I work on heat, floods and health', 'What a warming climate does to water, food, disease and clinics.',
     '5-1 5-2 5-3* 5-4 5-5 5-9* 5-6 5-7 5-8 5-10'),
]
WORDS = 'zero one two three four five six seven eight nine ten eleven twelve'.split()
TENS = {80: 'eighty', 90: 'ninety', 100: 'one hundred', 110: 'one hundred and ten', 120: 'one hundred and twenty'}
e = lambda s: html.escape(s.replace("'", '’'), quote=False).replace('"', '&quot;')


def load():
    series = json.loads((HERE / 'series-1-7.json').read_text('utf-8'))
    new = json.loads((HERE / 'new-series.json').read_text('utf-8'))
    return series + (new if isinstance(new, list) else new['series'])


def title(p):
    if 't' not in p:
        return p['title']
    return p.get('title') or ' '.join(p['t'])


def figure(s, p, big):
    n = '%02d' % p['n']
    base = '/research-to-action/posters/series-%d/poster-%s' % (s['id'], n)
    sizes = '(min-width:900px) 46vw, 92vw' if big else '(min-width:900px) 23vw, 45vw'
    more = ''
    if p.get('points'):
        more = '<ul hidden>%s</ul>' % ''.join('<li><b>%s</b> %s</li>' % (e(h), e(t)) for h, t in p['points'])
        if p.get('source'):
            more += '<p hidden class="so">Source: %s</p>' % e(p['source'])
    return ('<li id="p%d-%d"%s data-dl="impactmojo-%s-%s.jpg"><a href="%s.jpg">'
            '<img src="%s-640.webp" srcset="%s-640.webp 640w, %s.jpg 1000w" sizes="%s" width="1000" height="1000" alt="" loading="lazy" decoding="async">'
            '<b>%s</b></a><p>%s</p>%s</li>') % (
        s['id'], p['n'], ' class="twice"' if big else '', s['slug'], n, base, base, base, base, sizes, e(title(p)), e(p['blurb']), more)


def holes(ids, cols, tall):
    """Place the posters as CSS grid does (rows, no backfilling) and count empty cells."""
    used, r, c = set(), 0, 0
    for i in ids:
        w, h = (2, tall) if i.endswith('*') else (1, 1)
        while c + w > cols or any((r + y, c + x) in used for y in range(h) for x in range(w)):
            r, c = (r, c + 1) if c + w < cols else (r + 1, 0)
        used |= {(r + y, c + x) for y in range(h) for x in range(w)}
        c += w
    return (max(y for y, _ in used) + 1) * cols - len(used)


def build():
    series = load()
    by = {'%d-%d' % (s['id'], p['n']): (s, p) for s in series for p in s['posters']}
    seen, out, nav = [], [], []
    for gid, head, line, ids in GROUPS:
        ids = ids.split()
        if holes(ids, 4, 2) or holes(ids, 2, 1):
            sys.exit('FAIL: "%s" leaves a hole in the wall' % head)
        nav.append('<a href="#%s">%s</a>' % (gid, e(head)))
        out.append('<section id="%s" aria-labelledby="h-%s">\n<h2 id="h-%s">%s</h2>\n<p class="note">%s</p>\n<ul class="wall">' % (gid, gid, gid, e(head), e(line)))
        for i in ids:
            k = i.rstrip('*')
            seen.append(k)
            out.append(figure(*by[k], i.endswith('*')))
        out.append('</ul>\n</section>')
    if sorted(seen) != sorted(by):
        sys.exit('FAIL: in no group or in two: %s' % (set(by) ^ set(seen) or [x for x in seen if seen.count(x) > 1]))
    for k in by:
        for suf in ('.jpg', '-640.webp'):
            f = POSTERS / ('series-%s/poster-%02d%s' % (k.split('-')[0], int(k.split('-')[1]), suf))
            if not f.exists():
                sys.exit('FAIL: missing %s' % f.relative_to(ROOT))
    ser = ['<li><a href="#p%d-1" data-s="%d"><b>%s</b></a><p>%s</p></li>' % (s['id'], s['id'], e(s['label']), e(s['sub'])) for s in reversed(series)]
    return {'count': '%s posters in %s series' % (TENS[len(by)].capitalize(), WORDS[len(series)]),
            'problems': '\n'.join(nav), 'wall': '\n'.join(out), 'series': '\n'.join(ser)}


def images():
    from PIL import Image
    for f in sorted(POSTERS.glob('series-*/poster-??.jpg')):
        Image.open(f).convert('RGB').resize((640, 640), Image.LANCZOS).save(f.with_name(f.stem + '-640.webp'), quality=80, method=6)


def main():
    if '--images' in sys.argv:
        images()
    old = text = PAGE.read_text('utf-8')
    for name, body in build().items():
        nl = '' if name == 'count' else '\n'
        text, n = re.subn(r'(<!-- wall-%s:start -->).*?(<!-- wall-%s:end -->)' % (name, name), lambda m: m[1] + nl + body + nl + m[2], text, flags=re.S)
        if n != 1:
            sys.exit('FAIL: marker wall-%s found %d times' % (name, n))
    if '--check' in sys.argv:
        if text != old:
            sys.exit('FAIL: research-to-action/index.html is stale. Run build-wall.py')
        print('PASS: the poster wall matches its sources')
    else:
        PAGE.write_text(text, 'utf-8')
        print('written')


main()
