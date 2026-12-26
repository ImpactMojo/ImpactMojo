#!/usr/bin/env python3
"""Page titles and section headings keep to one type scale.

css/site-chrome.css sets --fs-h1, --fs-h2 and --fs-feature. A section page (body class lp) takes its
sizes from them. This fails when a stylesheet or a style block on such a page gives an h1 a size of its
own, or an h2 a size above the section heading's 2rem. Smaller h2 headings inside a card or a note are
allowed: they are labels, and they do not make a page look zoomed in.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAX = 2.0
# Stylesheets shared with pages that are not section pages.
EXEMPT = {"css/impact-bold.css": "the older skin; its rules need a class no section page uses"}


def largest(v):
    n = [float(x) for x in re.findall(r"(\d*\.?\d+)rem", v)] + [float(x) / 16 for x in re.findall(r"(\d*\.?\d+)px", v)]
    return max(n) if n else 0


def bad(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
        m = re.search(r"(?:^|;)\s*font(?:-size)?:([^;]+)", body)
        if not m or "var(--fs-" in m.group(1):
            continue
        for s in re.split(r",(?![^(]*\))", sel):
            last = re.split(r"[\s>+~]+", s.strip())[-1]
            size = largest(m.group(1).split("/")[0])
            if re.match(r"h1\b", last) and size or re.match(r"h2\b", last) and size > MAX:
                yield s.strip(), m.group(1).strip()


def main():
    pages = subprocess.run(["git", "ls-files", "-z", "*.html"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\0")
    sheets, found, n = set(), [], 0
    for p in filter(None, pages):
        f = ROOT / p
        if not f.exists():
            continue
        t = f.read_text(encoding="utf-8", errors="replace")
        if not re.search(r'<body[^>]*class="[^"]*\blp\b', t):
            continue
        n += 1
        sheets.update(re.findall(r'href="/?([\w/.-]+\.css)', t))
        for s in re.findall(r"<style[^>]*>(.*?)</style>", t, re.S):
            found += [(p, *b) for b in bad(s)]
    for c in sorted(sheets - set(EXEMPT)):
        found += [(c, *b) for b in bad((ROOT / c).read_text(encoding="utf-8"))]
    if not n:
        sys.exit("FAIL - found no section pages, so nothing was checked")
    if found:
        print("FAIL - heading sizes outside the type scale (use var(--fs-h1), --fs-h2 or --fs-feature):")
        for f in found:
            print("  %s: %s { %s }" % f)
        sys.exit(1)
    print(f"PASS - {n} section pages and {len(sheets)} stylesheets keep to the type scale")


if __name__ == "__main__":
    main()
