#!/usr/bin/env python3
"""Every public page carries the shared menu, and none has a menu of its own.

    python3 scripts/check-shared-menu.py

A reader who moves between pages should meet one menu. Three things broke that,
and each left a page that worked and looked finished:

  - a page that never loaded js/site-chrome.js (27 on 26 December 2026),
  - a page that loaded the script and not css/site-chrome.css, so the bar
    arrives after first paint and moves the page down,
  - a trail of links above the heading ("Products > Template > RAID Log"), which
    reads as a second menu. A page may carry one link back (class im-back).

A page left out needs a reason in EXEMPT, and an exemption that no longer
applies fails too.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTSIDE = ("tests/", "scripts/", "docs/", "supabase/", "node_modules/", "build/")
EXEMPT = {
    "certificate.html": "printed as a certificate, so nothing but the certificate is on it",
    "offline.html": "shown with no connection, so it carries everything it needs itself",
}
TRAIL = re.compile(r'<(?:nav|div|p|ol|ul|span)\b[^>]*class="[^"]*crumb[^"]*"[^>]*>(.*?)</(?:nav|div|p|ol|ul)>', re.S)


def main():
    out = subprocess.run(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard", "*.html"],
                         cwd=ROOT, capture_output=True, text=True, check=True).stdout
    pages = [p for p in out.split("\0") if p and not p.startswith(OUTSIDE) and (ROOT / p).exists()]
    bad, lacking = [], set()
    for p in pages:
        t = (ROOT / p).read_text(encoding="utf-8", errors="replace")
        body = re.sub(r"<script\b.*?</script\b[^>]*>", "", t, flags=re.S | re.I)
        js = re.search(r'<script\b[^>]*src="[^"]*js/site-chrome\.js', t)
        css = re.search(r'<link\b[^>]*href="[^"]*css/site-chrome\.css', t)
        if not js or not css:
            lacking.add(p)
            if p not in EXEMPT:
                bad.append("%s does not load %s" % (p, " or ".join(n for n, x in (("js/site-chrome.js", js), ("css/site-chrome.css", css)) if not x)))
        for m in TRAIL.finditer(body):
            if m.group(1).count("<a ") > 1 or re.search(r"<a [^>]*>.*?</a>\s*(?:›|/|&rsaquo;|&middot;|&gt;|·)", m.group(1), re.S):
                bad.append("%s has a trail of links: %s" % (p, re.sub(r"<[^>]+>|\s+", " ", m.group(1)).strip()[:70]))
    for p in sorted(set(EXEMPT) - lacking):
        bad.append("%s is exempt and carries the menu, or is gone: take it out of EXEMPT" % p)
    if not pages:
        bad.append("no pages were found")
    for b in bad:
        print("  " + b)
    print("%s - %d pages, %d exempt" % ("FAIL" if bad else "PASS", len(pages), len(EXEMPT)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
