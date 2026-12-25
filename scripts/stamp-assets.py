#!/usr/bin/env python3
"""Stamp local CSS/JS references with a content hash, so fresh HTML can never
pair with a stale cached asset.

Why this exists
---------------
service-worker.js serves HTML network-first and static assets
stale-while-revalidate. That is deliberate and good for offline, but it means
the first load after a deploy can pair *fresh* HTML with the *previous*
deploy's JS. On 2026-08-19 that shipped a Fundamentals page whose HTML had a
<svg id="cubeSvg"> and whose cached JS had no code to draw into it: an empty
box on the user's phone, with no error anywhere.

Appending ?v=<hash of the file> makes the URL change whenever the file does, so
new HTML always requests a URL that cannot already be in the cache.

Usage
-----
    python3 scripts/stamp-assets.py            # rewrite stamps in place
    python3 scripts/stamp-assets.py --check    # exit 1 if any stamp is stale
"""

import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Every page that loads a shared /css/ or /js/ file. The stale-pairing risk is
# not specific to Fundamentals -- service-worker.js serves HTML network-first
# and assets stale-while-revalidate site-wide, so any page whose markup and
# script have to agree can pair fresh HTML with a previous deploy's JS. The
# Fundamentals cube is simply where it was noticed.
PAGE_GLOBS = [
    "*.html",
    "fundamentals/*.html",
    "Labs/*.html",
    # `courses/*/index.html` alone missed the one flagship whose entry page is
    # not called index.html (powerBI/powerbi.html) and every course lexicon --
    # 21 pages that load the same shared CSS/JS and so carry the same
    # stale-pairing risk, silently unstamped. Match the whole tree instead.
    "courses/*.html",
    "courses/*/*.html",
    "101-courses/*.html",
    "practice-packs/index.html",
    # Code Studio pages load js/code-studio.js, whose cell markup has to match
    # what scripts/build-code-studio.py writes.
    "code/*.html",
    # The Long View draws every chart from js/longview-charts.js, and its
    # per-chart page reads a generated data script that has to match the
    # renderer that consumes it. An old cached renderer against fresh markup
    # does not error -- the guarded call simply does not run and the reader
    # gets an empty box, which is the exact failure this stamp exists for.
    "the-long-view/*.html",
    # Theories of Development. The pages are generated, and the generator emits
    # the same stamp this script would, so these entries assert the two agree
    # rather than doing the stamping. If they ever disagree, this job fails and
    # scripts/build-theories.py is what needs fixing.
    "theories/*.html",
    # The law guides were rebuilt on 25 December 2026. Their markup and
    # lg-shared.css changed together, so an old cached copy leaves them unstyled.
    "law-guides/*.html",
    # Two section pages written by scripts/landing/build_games_studios.py, which
    # puts the same stamps on them (game-library.html and Labs/ are above).
    "Games/index.html",
    "premium-tools/index.html",
    # Every buy page draws its cover from css/buy-page.css, which changed with
    # the markup on 25 December 2026.
    "products/**/*.html",
]

# Known gap, deliberately not closed here: BookSummaries (186 pages), blog (39),
# 101-courses/poster and /practice (94), DeepDives (25), Games (18),
# premium-tools (14), DataNotes (12) and the Handouts tree all
# load shared /css/ and /js/ files and are outside these globs, so they carry
# the same stale-pairing risk unstamped. Adding them rewrites several thousand
# references across ~400 files and deserves its own change and its own check,
# rather than riding along with a chart.
SKIP = {"PAGE-TEMPLATE.html"}
PAGES = sorted(
    p for g in PAGE_GLOBS for p in ROOT.glob(g) if p.name not in SKIP
)

REF = re.compile(r'(?P<attr>href|src)="(?P<path>/(?:css|js|law-guides)/[A-Za-z0-9._-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"')


def digest(rel: str) -> str | None:
    f = ROOT / rel.lstrip("/")
    if not f.is_file():
        return None
    return hashlib.md5(f.read_bytes()).hexdigest()[:8]


def stamp(html: Path, check: bool):
    src = html.read_text(encoding="utf-8")

    def sub(m):
        h = digest(m.group("path"))
        if h is None:                      # not a local file we manage
            return m.group(0)
        return '%s="%s?v=%s"' % (m.group("attr"), m.group("path"), h)

    out = REF.sub(sub, src)
    if out == src:
        return True
    if check:
        return False
    html.write_text(out, encoding="utf-8")
    return True


def main():
    check = "--check" in sys.argv
    stale = [p for p in PAGES if not stamp(p, check)]
    if check and stale:
        print("FAIL - asset stamps are stale in:")
        for p in stale:
            print("   ", p.relative_to(ROOT))
        print("\nRun: python3 scripts/stamp-assets.py")
        return 1
    verb = "would update" if check else "stamped"
    print("PASS - asset stamps current across %d page(s)" % len(PAGES)
          if check else "%s %d page(s)" % (verb, len(PAGES)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
