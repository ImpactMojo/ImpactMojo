#!/usr/bin/env python3
"""Keep the six timelines, data/timelines.json and the timelines landing page in step.

The six pages in timelines/ are the source. This script reads every event and era
from them, writes data/timelines.json, corrects the counts each page prints about
itself ("N nodes", "N eras", "~N years"), and writes the lanes, the overview strip
and the list of timelines in timelines/index.html between their markers.

    python3 scripts/build-timelines.py            write
    python3 scripts/build-timelines.py --check    fail if anything is out of step

To add an event, add its <article class="node"> to the page, with a link of class
node-source to the document it rests on, then run the script.
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TL = ROOT / 'timelines'
NOW = 2026

# slug, lane name, title on the landing page, sentence
LANES = [
    ('development-thinking', 'Theory', 'Development thinking',
     'How economists, activists and governments have argued about what development is, from Adam Smith to the end of USAID.'),
    ('indian-policy', 'Indian policy', 'Indian policy and the welfare state',
     'What the Indian state promised and built, from the Constitution and the Plans to the new rural jobs law and Census 2027.'),
    ('climate-policy', 'Climate', 'Climate policy and justice',
     'Conferences, courts and disasters from Stockholm to Antalya, with Bangladesh, Pakistan and the Maldives in the record.'),
    ('indian-rights', 'Indian rights', 'Rights and social margins in India',
     'Judgments and laws on caste, tribe, disability, gender identity and citizenship, and how far each one reached.'),
    ('gender-work-india', 'Gender and work', 'Gender and work in India',
     'Women&rsquo;s work as the law, the surveys and the unions have counted it, from the Karachi Resolution to the 2025 labour force report.'),
    ('mel-methods', 'Methods', 'Monitoring and evaluation methods',
     'The tools evaluators have used and argued over, from the field site at Matlab and the logframe to rules for AI.'),
]
errors = []


def plain(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s))).strip()


def section(article, label):
    m = re.search(r'node-section-label %s">.*?<p class="node-section-text">(.*?)</p>' % label, article, re.S)
    return plain(m[1]) if m else ''


def read_page(slug):
    text = (TL / f'{slug}.html').read_text(encoding='utf-8')
    eras, events = [], []
    for sec in re.finditer(r'<section class="era"[^>]*id="([^"]+)">(.*?)(?=<section class="era"|</main>)', text, re.S):
        body = sec[2]
        era = plain(re.search(r'class="era-title">(.*?)</div>', body, re.S)[1])
        span = plain(re.search(r'class="era-years">(.*?)</div>', body, re.S)[1])
        first = int(re.search(r'\d{4}', span)[0])
        last = re.findall(r'\d{4}', span.split('–')[-1])
        last = int(last[0]) if last else NOW
        eras.append({'id': sec[1], 'title': era, 'years': span})
        for a in re.finditer(r'<article class="node [^"]*" id="([^"]+)">(.*?)</article>', body, re.S):
            label = plain(re.search(r'node-year">(.*?)</div>', a[2], re.S)[1])
            year = int(label[:4])
            if not first <= year <= last:
                errors.append(f'{slug}: {a[1]} is dated {label}, outside its era {era} ({span})')
            src = re.search(r'<a href="([^"]+)" class="node-link node-source"[^>]*>Source: (.*?)</a>', a[2], re.S)
            ev = {'id': a[1], 'lane': slug, 'year': year, 'label': label,
                  'title': plain(re.search(r'node-title">(.*?)</h3>', a[2], re.S)[1]),
                  'who': plain(re.search(r'node-author">(.*?)</div>', a[2], re.S)[1]),
                  'era': era, 'argued': section(a[2], 'argued'), 'mattered': section(a[2], 'mattered')}
            if not ev['argued'] or not ev['mattered']:
                errors.append(f'{slug}: {a[1]} has no Argued or Mattered text')
            if src:
                ev['source'] = {'title': plain(src[2]), 'url': html.unescape(src[1])}
            events.append(ev)
    if text.count('<article class="node') != len(events):
        errors.append(f'{slug}: {text.count("<article class=" + chr(34) + "node")} events on the page, {len(events)} read')
    ids = [e['id'] for e in events]
    for i in {i for i in ids if ids.count(i) > 1}:
        errors.append(f'{slug}: the id {i} is used twice')
    return text, eras, events


def fix_counts(text, eras, events):
    n, e = len(events), len(eras)
    years = max(ev['year'] for ev in events) - min(ev['year'] for ev in events)
    text = re.sub(r'(<b>)\d+(</b> nodes)', rf'\g<1>{n}\2', text)
    text = re.sub(r'(<b>)\d+(</b> eras)', rf'\g<1>{e}\2', text)
    text = re.sub(r'<b>~?\d+(</b> years)', rf'<b>{years}\1', text)
    text = re.sub(r'\b\d+([ -]nodes?)\b', rf'{n}\1', text)
    text = re.sub(r'\b\d+( eras)\b', rf'{e}\1', text)
    return text


def lanes_html(events):
    short = {s: i for i, (s, *_) in enumerate(LANES)}
    years = sorted({e['year'] for e in events})
    out = ['<ol class="tl-years">']
    prev = None
    for y in years:
        gap = 0 if prev is None else y - prev - 1
        prev = y
        cls = ' far' if gap > 9 else ' near' if gap else ''
        out.append(f'<li class="tl-y{cls}" id="y{y}" data-y="{y}"><h3>{y}</h3>')
        for slug, name, *_ in LANES:
            cell = [e for e in events if e['year'] == y and e['lane'] == slug]
            if not cell:
                continue
            k = short[slug]
            out.append(f'<ul class="tl-c c{k}{" many" if len(cell) > 1 else ""}" aria-label="{name}">')
            for e in cell:
                out.append(f'<li><a href="/timelines/{slug}.html#{e["id"]}" data-id="{e["id"]}">'
                           f'<span class="tl-n">{name}</span>{html.escape(e["title"], quote=False)}</a></li>')
            out.append('</ul>')
        out.append('</li>')
    out.append('</ol>')
    return '\n'.join(out)


X0, X1, Y0 = 90, 1190, 1930


def xpos(y):
    return {1776: 18, 1867: 50}.get(y) or X0 + (y - Y0) / (NOW - Y0) * (X1 - X0)


def strip_html(events):
    out = ['<svg viewBox="0 0 1208 116" preserveAspectRatio="none" aria-hidden="true" focusable="false">']
    for d in range(1930, 2030, 10):
        out.append(f'<path class="g" d="M{xpos(d):.1f} 0V116"/>')
    for i, (slug, *_) in enumerate(LANES):
        seen = {}
        for e in [e for e in events if e['lane'] == slug]:
            seen[e['year']] = seen.get(e['year'], 0) + 1
        for y, n in sorted(seen.items()):
            h = 9 + 0 * n
            w = 5 + 1.6 * (n - 1)
            out.append(f'<rect class="c{i}" x="{xpos(y) - w / 2:.1f}" y="{6 + i * 18}" width="{w:.1f}" height="{h + 4}"/>')
    out.append('</svg>')
    ticks = [(1776, '1776'), (1867, '1867')] + [(d, str(d)) for d in range(1930, 2030, 10)]
    out.append('<div class="tl-ticks" aria-hidden="true">' + ''.join(
        f'<span style="left:{xpos(y) / 12.08:.2f}%">{t}</span>' for y, t in ticks) + '</div>')
    return '\n'.join(out)


def list_html(lanes):
    out = ['<ul class="tl-six">']
    for i, l in enumerate(lanes):
        text = LANES[i][3]
        out.append(f'<li class="c{i}"><a href="/timelines/{l["slug"]}.html"><b>{html.escape(l["title"])}</b></a>'
                   f'<p>{text}</p><span>{l["events"]} events in {l["eras"]} eras, {l["first"]} to {l["last"]}</span></li>')
    out.append('</ul>')
    return '\n'.join(out)


def between(text, name, new):
    a, b = f'<!-- {name}:start -->', f'<!-- {name}:end -->'
    if text.count(a) != 1 or text.count(b) != 1:
        errors.append(f'timelines/index.html: the {name} markers are missing')
        return text
    return text[:text.index(a) + len(a)] + '\n' + new + '\n' + text[text.index(b):]


def main():
    check = '--check' in sys.argv
    outputs, events, lanes = {}, [], []
    for slug, name, title, _ in LANES:
        text, eras, evs = read_page(slug)
        outputs[TL / f'{slug}.html'] = (text, fix_counts(text, eras, evs))
        events += evs
        lanes.append({'slug': slug, 'lane': name, 'title': title, 'events': len(evs), 'eras': len(eras),
                      'first': min(e['year'] for e in evs), 'last': max(e['year'] for e in evs)})
    pages = {p.stem for p in TL.glob('*.html')} - {'index'}
    if pages != {l[0] for l in LANES}:
        errors.append(f'timelines/ holds {sorted(pages)}; the script knows {sorted(l[0] for l in LANES)}')
    order = {l[0]: i for i, l in enumerate(LANES)}
    events.sort(key=lambda e: (e['year'], order[e['lane']]))
    data = {'about': 'Read from the six pages in timelines/ by scripts/build-timelines.py. Edit the pages.',
            'lanes': lanes, 'events': events}
    dp = ROOT / 'data' / 'timelines.json'
    outputs[dp] = (dp.read_text(encoding='utf-8') if dp.exists() else '', json.dumps(data, ensure_ascii=False, indent=1) + '\n')
    ip = TL / 'index.html'
    old = ip.read_text(encoding='utf-8')
    new = between(old, 'timelines-lanes', lanes_html(events))
    new = between(new, 'timelines-strip', strip_html(events))
    new = between(new, 'timelines-list', list_html(lanes))
    new = re.sub(r'<b id="tl-total">\d+</b>', f'<b id="tl-total">{len(events)}</b>', new)
    outputs[ip] = (old, new)
    for e in errors:
        print('FAIL', e)
    stale = [p for p, (a, b) in outputs.items() if a != b]
    if check:
        for p in stale:
            print('FAIL', p.relative_to(ROOT), 'is out of step; run python3 scripts/build-timelines.py')
        if errors or stale:
            sys.exit(1)
        print(f'PASS {len(events)} events in {len(lanes)} timelines agree with the data file and the landing page')
        return
    if errors:
        sys.exit(1)
    for p in stale:
        p.write_text(outputs[p][1], encoding='utf-8')
        print('wrote', p.relative_to(ROOT))
    print(len(events), 'events')


if __name__ == '__main__':
    main()
