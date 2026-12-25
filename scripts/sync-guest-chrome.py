#!/usr/bin/env python3
"""Copy the top bar into the subdomain sites, or say which copies are stale.

    python3 scripts/sync-guest-chrome.py            # write
    python3 scripts/sync-guest-chrome.py --check    # compare, exit 1 on a difference

climatetrace, devindicators, sdgtracker, howindialives, industrygroups,
policydhara, devdiscourses, casestudies, devdata and workbooks are separate repositories on their own
hosting. Each carries
its own copy of the bar, so none of them depends on impactmojo.in being up and
each one's Content-Security-Policy can stay at script-src 'self'. The copies are
never edited there. Change js/site-chrome.js, css/site-chrome-guest.css or
css/site-row.css, css/data-site.css, js/data-forms.js, js/india-outline.js or js/ga-load.js here, run this, and commit in each repository.

The site icons are copied the same way, to all ten. workbooks keeps its own icon.

It expects the repositories cloned beside this one and names any it cannot find.
CI cannot run it, because CI has only this repository.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / 'assets' / 'fonts'

BAR_FONTS = ['inter-var.woff2', 'amaranth-700.woff2', 'Inter-OFL.txt', 'Amaranth-OFL.txt']
READING = ['opendyslexic-400.woff2', 'opendyslexic-700.woff2', 'opendyslexic-400-italic.woff2',
           'opendyslexic-700-italic.woff2', 'OpenDyslexic-OFL.txt']
SERIF = ['source-serif-4-var.woff2', 'SourceSerif4-OFL.txt']
# Authors' names in the library need the accented letters.
EXTENDED = ['source-serif-4-var-ext.woff2', 'inter-var-ext.woff2']

# Loads Google Analytics only after the reader accepts. The others have no analytics.
GA = ['js/ga-load.js']
DASH = ['css/data-site.css', 'js/data-forms.js'] + GA

# repository: (folder the copy goes in, extra fonts, the files of the shared dashboards it takes)
# The two sites with a reading font of their own do not need a second copy of it.
SITES = {
    'climate-trace-india': ('site-chrome', READING + SERIF, DASH + ['js/india-outline.js']),
    'india-development-indicators': ('site-chrome', READING + SERIF, DASH),
    'sdg-progress-tracker': ('site-chrome', READING + SERIF, DASH),
    'industry-conglomerates-database': ('assets/site-chrome', SERIF, GA),
    'how-india-lives': ('assets/site-chrome', [], GA),
    'PolicyDhara': ('public/site-chrome', READING + SERIF, []),
    'development-discourses': ('site-chrome', READING + SERIF + EXTENDED, []),
    'dev-case-studies': ('site-chrome', READING + SERIF + EXTENDED, []),
    'devdata-practice': ('docs/site-chrome', READING + SERIF, []),
    'fieldbooks': ('site/site-chrome', READING, []),
}
# The browser tab shows the ImpactMojo mark on every subdomain site. The two larger
# sizes are for a site with a web app manifest.
APP_ICONS = {'how-india-lives', 'development-discourses'}
NOTE = '/* Copied from ImpactMojo/ImpactMojo by scripts/sync-guest-chrome.py. Edit it there. */\n'


def script():
    """site-chrome.js without its comments, which are a quarter of the file."""
    src = (ROOT / 'js' / 'site-chrome.js').read_text(encoding='utf-8')
    src = re.sub(r'\A/\*\*.*?\*/\n', '', src, flags=re.S)
    src = re.sub(r'(?m)^[ \t]*//.*\n', '', src)
    return (NOTE + src).encode()


def bar_css(reading):
    """A site with its own reading font gets no OpenDyslexic rules here. They
    name files it was not given, and an @font-face that answers 404 replaces the
    site's own working one."""
    src = (ROOT / 'css' / 'site-chrome-guest.css').read_text(encoding='utf-8')
    head, tail = src.split('/* OpenDyslexic, for a site with no reading font of its own.')
    row = (ROOT / 'css' / 'site-row.css').read_text(encoding='utf-8')
    return (src if reading else head.rstrip()) + '\n' + row


def icons(app):
    images = ROOT / 'assets' / 'images'
    out = {'favicon.png': (images / 'favicon-32x32.png').read_bytes(),
           'logo.png': (images / 'apple-touch-icon.png').read_bytes()}
    if app:
        for size in (192, 512):
            out[f'icon-{size}.png'] = (images / f'android-chrome-{size}x{size}.png').read_bytes()
    return out


def files(extra, shared):
    out = {
        'site-chrome.js': script(),
        'site-chrome.css': (NOTE + bar_css(READING[0] in extra)).encode(),
    }
    for f in shared:
        out[f.split('/')[-1]] = (NOTE + (ROOT / f).read_text(encoding='utf-8')).encode()
    for f in BAR_FONTS + extra:
        out['fonts/' + f] = (FONTS / f).read_bytes()
    return out


def main():
    check = '--check' in sys.argv
    stale, missing = [], []
    copies = {repo: (folder, {**files(extra, shared), **icons(repo in APP_ICONS)})
              for repo, (folder, extra, shared) in SITES.items()}
    for repo, (folder, want) in copies.items():
        base = ROOT.parent / repo
        if not base.is_dir():
            missing.append(repo)
            continue
        dest = base / folder
        have = {str(p.relative_to(dest)) for p in dest.rglob('*') if p.is_file()} if dest.is_dir() else set()
        for name, data in want.items():
            p = dest / name
            if p.is_file() and p.read_bytes() == data:
                continue
            stale.append(f'{repo}/{folder}/{name}')
            if not check:
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(data)
        for name in sorted(have - set(want)):
            stale.append(f'{repo}/{folder}/{name} (not part of the copy)')
            if not check:
                (dest / name).unlink()
    for r in missing:
        print(f'not cloned beside this repository: {r}')
    if check:
        for s in stale:
            print(f'STALE {s}')
        print('FAIL' if stale or missing else 'PASS: every copy matches')
        return 1 if stale or missing else 0
    print(f'{len(stale)} files written' if stale else 'nothing to do')
    return 1 if missing else 0


if __name__ == '__main__':
    sys.exit(main())
