#!/usr/bin/env python3
"""Counts for Research to Action poster 8-8, "Test the code it writes".

data/practice/nfhs6-districts.csv has one row for each district. Split it into
the 2023-24 columns and the 2019-21 columns, then join the two halves again:
once on the district name alone, and once on state and district together. Some
district names occur in two states, so the first join makes extra rows.

    python3 scripts/research-to-action/join-trap.py           print the counts
    python3 scripts/research-to-action/join-trap.py --check   fail if the poster disagrees
"""
import csv, os, re, sys
from collections import defaultdict

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')


def join(rows, key):
    """Number of rows an inner join gives, and how many pair two different districts."""
    right = defaultdict(list)
    for r in rows:
        right[key(r)].append(r)
    pairs = [(a, b) for a in rows for b in right[key(a)]]
    return len(pairs), sum(a['state'] != b['state'] for a, b in pairs)


def main():
    with open(os.path.join(ROOT, 'data/practice/nfhs6-districts.csv'), encoding='utf-8') as f:
        rows = list(csv.DictReader(f))
    states = defaultdict(list)
    for r in rows:
        states[r['district']].append(r['state'])
    twice = {d: s for d, s in sorted(states.items()) if len(s) > 1}
    name, wrong = join(rows, lambda r: r['district'])
    both, wrong_both = join(rows, lambda r: (r['state'], r['district']))
    print(f'districts in the file: {len(rows)}')
    for d, s in twice.items():
        print(f'  {d}: {", ".join(s)}')
    print(f'joined on the name alone: {name} rows, {wrong} of them pair districts of two states')
    print(f'joined on state and name: {both} rows, {wrong_both} wrong pairs')
    if '--check' in sys.argv:
        with open(os.path.join(ROOT, 'scripts/research-to-action/render-posters.mjs'), encoding='utf-8') as f:
            fig = re.search(r"'8-8':.*", f.read()).group(0)
        missing = [str(v) for v in (len(rows), name, *twice) if str(v) not in fig]
        if missing or wrong_both:
            sys.exit('FAIL: poster 8-8 does not carry ' + ', '.join(missing))
        print('PASS')


if __name__ == '__main__':
    main()
