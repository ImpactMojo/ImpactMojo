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
    python3 scripts/stamp-assets.py --all      # every page, every local css/js

--all is for the deploy. scripts/stamp-version.sh runs it in Netlify's checkout,
so every page goes out stamped and nothing is committed. It also reads relative
addresses (js/x.js, ../css/y.css) and scripts outside /css and /js.
"""

import hashlib
import re
import sys
from pathlib import Path
from urllib.parse import unquote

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

# These are the pages whose stamps are committed. Every other page is stamped at
# deploy by --all, so the repository does not carry several thousand hashes that
# change with every edit to a shared file.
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


# Any local stylesheet or script a tag loads, by any kind of address.
ANY_REF = re.compile(
    r'(?P<head><(?:script|link)\b[^>]*?\s(?:src|href)=)(?P<q>["\'])'
    r'(?P<path>(?!https?:|//|data:)[^"\'?#<>$\s]+\.(?:css|js|mjs))(?:\?v=[0-9a-f]+)?(?P=q)', re.I)
NOT_SERVED = {"node_modules", ".git", ".claude", "build", "tests"}


def stamp_all(root: Path = ROOT) -> tuple[int, int, list[str]]:
    """Stamp every page under root. Returns pages changed, stamps written, misses."""
    cache, missing, pages, count = {}, [], 0, 0
    for html in sorted(root.rglob("*.html")):
        if NOT_SERVED & set(html.relative_to(root).parts):
            continue
        src = html.read_bytes().decode("utf-8", "surrogateescape")

        def sub(m):
            nonlocal count
            rel = unquote(m.group("path"))
            f = (root / rel.lstrip("/")) if rel.startswith("/") else (html.parent / rel)
            f = f.resolve()
            if f not in cache:
                cache[f] = hashlib.md5(f.read_bytes()).hexdigest()[:8] if f.is_file() else None
            if cache[f] is None:
                missing.append("%s -> %s" % (html.relative_to(root), m.group("path")))
                return m.group(0)
            count += 1
            q = m.group("q")
            return "%s%s%s?v=%s%s" % (m.group("head"), q, m.group("path"), cache[f], q)

        out = ANY_REF.sub(sub, src)
        if out != src:
            html.write_bytes(out.encode("utf-8", "surrogateescape"))
            pages += 1
    return pages, count, missing


def main():
    if "--all" in sys.argv:
        pages, count, missing = stamp_all()
        for m in missing:
            print("   no such file:", m)
        print("stamped every page: %d stamps, %d pages changed, %d addresses with no file"
              % (count, pages, len(missing)))
        return 0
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
