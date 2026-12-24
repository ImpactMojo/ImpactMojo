#!/usr/bin/env python3
"""Fail when a 101 deck chart would print an HTML entity as text.

A chart label is drawn on a canvas, which does not decode HTML. A label
written "0&ndash;14" or "&#8377; lakh" shows those characters to the reader.
The page renders, no error is raised and the source looks correct, because the
same entity is right in the markup a few lines above. On 24 December 2026
fourteen decks printed one.

Only the lines that build a chart are read: mk('id', ...) calls and the
new Chart(...) blocks. An ECharts tooltip may return HTML, so a line with
`formatter` is skipped.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ENTITY = re.compile(r'&(?:#\d+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);')
CHART = re.compile(r"\bmk\('|new Chart\(|\blabels?\s*:|\bdata\s*:\s*\[")
SCRIPT = re.compile(r'<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script', re.S | re.I)


def faults(src):
    out = []
    for m in SCRIPT.finditer(src):
        if 'json' in m.group(1):
            continue
        first = src.count('\n', 0, m.start(2)) + 1
        for n, line in enumerate(m.group(2).split('\n')):
            if 'formatter' in line or 'innerHTML' in line or not CHART.search(line):
                continue
            hit = ENTITY.search(line)
            if hit:
                out.append((first + n, hit.group(0)))
    return out


def main():
    decks = sorted((ROOT / '101-courses').glob('*.html'))
    charts = bad = 0
    for p in decks:
        src = p.read_text(encoding='utf-8')
        charts += len(CHART.findall(src))
        for line, ent in faults(src):
            bad += 1
            print(f'{p.relative_to(ROOT)}:{line}: chart text holds {ent}; write the character itself')
    if not charts:
        print('FAIL: no chart code found, so nothing was checked')
        return 1
    if bad:
        print(f'FAIL: {bad} chart line(s) would print an HTML entity')
        return 1
    print(f'PASS: no HTML entity in the chart text of {len(decks)} decks')
    return 0


if __name__ == '__main__':
    sys.exit(main())
