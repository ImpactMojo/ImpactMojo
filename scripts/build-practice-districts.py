#!/usr/bin/env python3
"""Write the practice file the statistics handouts use.

    python3 scripts/build-practice-districts.py           # write
    python3 scripts/build-practice-districts.py --check   # fail if stale

data/practice/nfhs6-districts.csv is one row a district, 715 of them, cut from
data/nfhs/nfhs6-districts.json (NFHS-6, 2023-24, with the NFHS-5 figure printed
beside it in the same fact sheet as *_2019). Every figure is a percentage as
IIPS prints it. An empty cell is a figure the sheet does not give.
"""
import csv, io, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'data/nfhs/nfhs6-districts.json'
OUT = ROOT / 'data/practice/nfhs6-districts.csv'

COLS = {
    'electricity': 3, 'ever_school_women': 8, 'schooling10_women': 11, 'schooling10_men': 12,
    'internet_women': 13, 'child_marriage': 15, 'teen_mother': 18, 'modern_contraception': 20,
    'anc4': 29, 'institutional_birth': 34, 'csection': 37, 'full_vaccination': 43,
    'stunted': 67, 'wasted': 68, 'underweight': 70, 'thin_women': 72, 'overweight_women': 73,
    'bank_women': 86, 'mobile_women': 87, 'hygienic': 88, 'tobacco_women': 89, 'tobacco_men': 90,
}
# What each index must be called in the source, so a reordered catalogue fails.
WORDS = {
    'electricity': 'electricity', 'ever_school_women': 'attended school', 'schooling10_women': 'women with 10 or more years',
    'schooling10_men': '\nmen with 10 or more years', 'internet_women': '\nwomen who have ever used the internet', 'child_marriage': 'married before age 18',
    'teen_mother': 'already mothers', 'modern_contraception': 'modern', 'anc4': '4 antenatal', 'institutional_birth': 'institutional birth',
    'csection': 'caesarean', 'full_vaccination': 'fully vaccinated', 'stunted': 'stunted', 'wasted': 'wasted',
    'underweight': 'underweight', 'thin_women': 'body mass index', 'overweight_women': 'overweight',
    'bank_women': '\nwomen having a bank', 'mobile_women': '\nwomen having a mobile', 'hygienic': 'hygienic', 'tobacco_women': '\nwomen age 15 years and above who use any kind of tobacco', 'tobacco_men': '\nmen age 15 years and above who use any kind of tobacco',
}
PANEL = ['schooling10_women', 'internet_women', 'child_marriage', 'full_vaccination', 'stunted']

# The six regions NFHS reports use.
REGION = {
    'North': ['Chandigarh', 'NCT of Delhi', 'Haryana', 'Himachal Pradesh', 'Jammu & Kashmir', 'Ladakh', 'Punjab', 'Rajasthan', 'Uttarakhand'],
    'Central': ['Chhattisgarh', 'Madhya Pradesh', 'Uttar Pradesh'],
    'East': ['Bihar', 'Jharkhand', 'Odisha', 'West Bengal'],
    'Northeast': ['Arunachal Pradesh', 'Assam', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Sikkim', 'Tripura'],
    'West': ['Dadra & Nagar Haveli and Daman & Diu', 'Goa', 'Gujarat', 'Maharashtra'],
    'South': ['Andaman & Nicobar Islands', 'Andhra Pradesh', 'Karnataka', 'Kerala', 'Lakshadweep', 'Puducherry', 'Tamil Nadu', 'Telangana'],
}


def build():
    src = json.loads(SRC.read_text(encoding='utf-8'))
    names = {c['id']: '\n' + c['name'].lower() for c in src['catalog']}
    for col, i in COLS.items():
        if WORDS[col].lower() not in names[i]:
            sys.exit(f'{col}: catalogue entry {i} is now "{names[i]}"')
    where = {s: r for r, states in REGION.items() for s in states}
    rows = []
    for rec in src['data'].values():
        if rec['s'] not in where:
            sys.exit(f'no region for {rec["s"]}')
        row = [rec['s'], rec['d'], where[rec['s']]]
        cell = lambda i, k: '' if not rec['v'][i] or rec['v'][i][k] is None else rec['v'][i][k]
        row += [cell(i, 0) for i in COLS.values()]
        row += [cell(COLS[c], 1) for c in PANEL]
        rows.append(row)
    rows.sort(key=lambda r: (r[0], r[1]))
    if len(rows) != src['meta']['districts']:
        sys.exit(f'{len(rows)} rows, source says {src["meta"]["districts"]}')
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator='\n')
    w.writerow(['state', 'district', 'region', *COLS, *(c + '_2019' for c in PANEL)])
    w.writerows(rows)
    return buf.getvalue()


text = build()
if '--check' in sys.argv:
    if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
        sys.exit('FAIL: data/practice/nfhs6-districts.csv is stale; run scripts/build-practice-districts.py')
    print('PASS: practice district file matches the NFHS-6 data')
else:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(text, encoding='utf-8')
    print('wrote', OUT.relative_to(ROOT), text.count('\n') - 1, 'districts')
