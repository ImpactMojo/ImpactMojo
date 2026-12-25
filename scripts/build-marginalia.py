#!/usr/bin/env python3
"""Write the wall of cartoons in specials/marginalia/index.html from the seven essay pages.

  python3 scripts/build-marginalia.py           write the wall
  python3 scripts/build-marginalia.py --check   fail if the page and the essays disagree
  python3 scripts/build-marginalia.py --images  draw the 640px copies (needs Pillow)

Each drawing, its address in the essay and its alternative text are read from the
essay. The titles and the short descriptions are in ESSAYS, newest first; the
letter picks one of the layouts in marginalia.css.
"""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / 'specials/marginalia/index.html'
WALL = ROOT / 'specials/marginalia/wall'

ESSAYS = [
    ('the-volunteer-is-paid-in-honorarium', 'a', 'The Volunteer Is Paid in Honorarium', 'The words the state uses for its frontline women meet the women: the ASHA called a volunteer and paid by the task, the anganwadi worker called honorary and part-time, the incentive that doubled, the Labour Conference recommendation still unmet, and an award that cannot be deposited at the bank.'),
    ('the-proposal-wrote-the-programme', 'c', 'The Proposal Wrote the Programme', 'The gap between the proposal and the programme: community-led on paper, demand-driven until the donor’s priorities arrive, the innovation angle nobody asked for, the consortium that meets more than it delivers, and the sustainability plan that was written to be filed.'),
    ('the-theory-of-change', 'b', 'The Theory of Change', 'The logic-model industry meets the district it diagrams: the theory of change drawn after the plan, the logframe that can’t be reopened, the assumptions in six-point font, systems change in a two-year grant. The field answers each planning-tool cliché, and the evidence is in the footnotes.'),
    ('the-beneficiary-is-not-a-job-title', 'a', 'The Beneficiary Is Not a Job Title', 'The sector’s vocabulary meets the people it files under it: sensitised, hard-to-reach, vulnerable, captured, amplified, people-centred. The person wearing each label answers it, and the footnotes give the evidence behind the reply.'),
    ('the-indicator-ate-the-village', 'c', 'The Indicator Ate the Village', 'Monitoring &amp; evaluation meets the people it measures: the baseline that learns nothing, the dashboard at 87% beside an empty clinic, real-time data for whom, the endline that never saw the year after exit, and accountability that only points up.'),
    ('the-fine-print', 'b', 'The Fine Print', 'Every promise has a clause the slide leaves out: inclusion with stairs, ownership without the budget, evidence that never reaches the allocation, resilience without reducing the shock.'),
    ('capacity-for-irony', 'a', 'Capacity for Irony', 'The language of help meets the people it claims to help. Capacity-building, scale, pilots, logframes, &ldquo;mainstreamed&rdquo; gender, and the last mile, each cliché answered by the frontline worker who already knew better.'),
]


def panels(slug):
    text = (ROOT / 'specials' / slug / 'index.html').read_text('utf-8')
    found = []
    for a in re.findall(r'<article class="cfi-panel".*?</article>', text, re.S):
        img = re.search(r'<img [^>]*>', a)[0]
        get = lambda k: re.search(r'%s="([^"]*)"' % k, img)[1]
        found.append((re.search(r'id="([^"]+)"', a)[1], get('src'), get('width'), get('height'), get('alt')))
    if len(found) != 10:
        sys.exit('FAIL: %s has %d drawings, and the layouts are for ten' % (slug, len(found)))
    return found


def build():
    nav, out = [], []
    for slug, layout, title, line in ESSAYS:
        nav.append('<a href="#%s">%s</a>' % (slug, title))
        out.append('<section id="%s" aria-labelledby="h-%s">\n<div class="es"><h2 id="h-%s">%s</h2><a class="read" href="/specials/%s/">Read the essay<span class="vh">: %s</span></a></div>\n<ul class="dr l-%s">' % (slug, slug, slug, title, slug, title, layout))
        for n, (pid, src, w, h, alt) in enumerate(panels(slug), 1):
            small = WALL / ('%s-%02d.webp' % (slug, n))
            if not small.exists() or not (ROOT / src.lstrip('/')).exists():
                sys.exit('FAIL: missing drawing %d of %s' % (n, slug))
            out.append('<li><a href="/specials/%s/#%s"><img src="/specials/marginalia/wall/%s" srcset="/specials/marginalia/wall/%s 640w, %s %sw" sizes="(min-width:1200px) %s, (min-width:900px) 46vw, 80vw" width="%s" height="%s" alt="%s" loading="lazy" decoding="async"></a></li>'
                       % (slug, pid, small.name, small.name, src, w, size(layout, n), w, h, alt))
        out.append('</ul>\n<p class="about">%s</p>\n</section>' % line)
    return {'essays': '\n'.join(nav), 'drawings': '\n'.join(out)}


def size(layout, n):
    if layout == 'b':
        return '23vw' if 4 <= n <= 7 else '31vw'
    big = {'a': 1, 'c': 8}[layout]
    fifth = range(6, 11) if layout == 'a' else range(1, 6)
    return '46vw' if n == big else '18vw' if n in fifth else '23vw'


def images():
    from PIL import Image
    for slug, *_ in ESSAYS:
        for n, p in enumerate(panels(slug), 1):
            im = Image.open(ROOT / p[1].lstrip('/')).convert('RGB')
            im.resize((640, round(im.height * 640 / im.width)), Image.LANCZOS).save(WALL / ('%s-%02d.webp' % (slug, n)), quality=72, method=6)


def main():
    if '--images' in sys.argv:
        images()
    old = text = PAGE.read_text('utf-8')
    for name, body in build().items():
        text, n = re.subn(r'(<!-- %s:start -->).*?(<!-- %s:end -->)' % (name, name), lambda m: m[1] + '\n' + body + '\n' + m[2], text, flags=re.S)
        if n != 1:
            sys.exit('FAIL: marker %s found %d times' % (name, n))
    if '--check' in sys.argv:
        if text != old:
            sys.exit('FAIL: specials/marginalia/index.html is stale. Run scripts/build-marginalia.py')
        print('PASS: the Marginalia wall matches the seven essays')
    else:
        PAGE.write_text(text, 'utf-8')
        print('written')


main()
