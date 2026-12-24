#!/usr/bin/env python3
"""Write the Related work block on the pages named in data/related-work.json.

    python3 scripts/build-related-work.py           # write
    python3 scripts/build-related-work.py --check   # fail if a page is stale

The block sits between markers, so a rerun replaces it. A page taken off the
list loses its block. The styles are in js/site-chrome.js (.im-rel).
"""
import html
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
START, END = "<!-- related-work:start -->", "<!-- related-work:end -->"
BLOCK = re.compile(re.escape(START) + r".*?" + re.escape(END) + r"\n?", re.S)
# Where the block goes: before the back link. Failing that, before the page's own
# footer or the end of <main>, whichever comes first, so that on a course with a
# fixed sidebar the block stays inside the content and is not covered.
BACK = r'^[ \t]*<a class="back" href="/explorers\.html"'
ENDS = [r"^[ \t]*<footer[ >]", r"^[ \t]*</main>"]


def block(items):
    rows = "".join(
        '<li><a href="%s" rel="noopener">%s</a><span>%s</span></li>\n'
        % (html.escape(u, quote=True), html.escape(n, quote=False), html.escape(d, quote=False))
        for u, n, d in items)
    return ('%s\n<aside class="im-sc im-rel" aria-labelledby="im-rel-h">\n<h2 id="im-rel-h">Related work</h2>\n'
            "<ul>\n%s</ul>\n"
            '<p><a href="/live-projects.html">All related projects</a></p>\n</aside>\n%s\n'
            % (START, rows, END))


def place(text, piece, name):
    text = BLOCK.sub("", text)
    if piece is None:
        return text
    last = lambda a: [m.start() for m in re.finditer(a, text, re.M)][-1:]
    spots = last(BACK) or [i for a in ENDS for i in last(a)]
    if not spots:
        sys.exit("FAIL - no place for the block in %s" % name)
    i = min(spots)
    return text[:i] + piece + text[i:]


def main():
    data = json.loads((ROOT / "data/related-work.json").read_text(encoding="utf-8"))
    projects, pages = data["projects"], data["pages"]
    used = {k for v in pages.values() for k in v}
    bad = [k for k in used if k not in projects] + ["unused: " + k for k in projects if k not in used]
    bad += ["repeated on " + p for p, v in pages.items() if len(set(v)) != len(v)]
    if bad:
        sys.exit("FAIL - data/related-work.json: " + ", ".join(bad))
    carrying = subprocess.run(["git", "grep", "-l", "--untracked", START, "--", "*.html"],
                              cwd=ROOT, capture_output=True, text=True).stdout.split("\n")
    stale = []
    for name in sorted(set(pages) | {c for c in carrying if c}):
        path = ROOT / name
        old = path.read_text(encoding="utf-8")
        new = place(old, block([projects[k] for k in pages[name]]) if name in pages else None, name)
        if new != old:
            stale.append(name)
            if "--check" not in sys.argv:
                path.write_text(new, encoding="utf-8")
    if "--check" in sys.argv and stale:
        sys.exit("FAIL - run scripts/build-related-work.py: " + ", ".join(stale))
    print("PASS - related work on %d pages, %d projects%s"
          % (len(pages), len(projects), "" if "--check" in sys.argv else ", %d written" % len(stale)))


if __name__ == "__main__":
    main()
