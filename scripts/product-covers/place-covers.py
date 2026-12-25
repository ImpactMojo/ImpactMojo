#!/usr/bin/env python3
"""Put the covers printed by pdf.mjs on the PDFs on sale. Needs pikepdf.

  python3 scripts/product-covers/place-covers.py COVERS IN OUT

COVERS holds one PDF per slug, IN the files as they are sold. Flagship notes and
question banks opened on a cover already, so theirs is replaced. The 101 notes and
the annotated laws open on a page of content, so theirs is added in front.
Every other page is carried over as it is. The files go to OUT, never over IN.
"""
import sys
from multiprocessing import Pool
from pathlib import Path
import pikepdf

LAWS = {'dpdp-annotated': 'DPDP-Act-Annotated', 'rti-annotated': 'RTI-Act-Annotated', 'ngo-formation-annotated': 'NGO-Formation-Annotated',
        'tax-exemption-annotated': 'Tax-Exemption-12A-12AB-80G', 'labour-laws-annotated': 'Labour-Laws-NGOs-Digest'}
BANKS = {'mel': 'mel', 'data-tech': 'data-tech', 'policy-econ': 'policy-econ', 'ai-for-me': 'ai-for-me'}


def target(slug):
    """File name on sale, and whether its first page is an old cover."""
    if slug.startswith('101-'):
        return f'ImpactMojo-101-Notes-{slug[4:]}.pdf', False
    if slug.startswith('notes-'):
        return f'ImpactMojo-Notes-{slug[6:]}.pdf', True
    if slug.startswith('assessment-'):
        return f'{BANKS[slug[11:]]}-500-assessment.pdf', True
    return f'ImpactMojo-{LAWS[slug]}.pdf', False


def place(job):
    cover, old, dest, replace = job
    with pikepdf.open(old) as doc, pikepdf.open(cover) as cov:
        n = len(doc.pages)
        title = str(cov.docinfo.get('/Title', '')).strip()
        doc.pages.insert(0, cov.pages[0])
        if replace:
            # Overwrite the old page object, so links and bookmarks that name it still work.
            doc.pages[1].emplace(doc.pages[0])
            del doc.pages[0]
        assert len(doc.pages) == n + (0 if replace else 1), old
        if title:
            with doc.open_metadata(set_pikepdf_as_editor=False) as m:
                m['dc:title'] = f'{title} | ImpactMojo'
        doc.save(dest, linearize=True)


def main():
    covers, src, out = map(Path, sys.argv[1:4])
    out.mkdir(parents=True, exist_ok=True)
    have = {p.name.lower(): p for p in src.glob('*.pdf')}
    jobs, missing = [], []
    for c in sorted(covers.glob('*.pdf')):
        name, replace = target(c.stem)
        old = have.get(name.lower())
        if old:
            jobs.append((c, old, out / old.name, replace))
        else:
            missing.append(name)
    if missing:
        sys.exit('No file to put a cover on: ' + ', '.join(missing))
    with Pool(4) as pool:
        pool.map(place, jobs, chunksize=1)
    print(f'{len(jobs)} files written')


if __name__ == '__main__':
    main()
