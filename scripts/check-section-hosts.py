#!/usr/bin/env python3
"""The sections with an address of their own agree everywhere.

_redirects serves the folder, js/site-chrome.js sends other links back to www,
js/pwa.js keeps the service worker off, and live-projects.html lists the site.
A section named in one and missing in another opens the home page or a 404.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
red = (ROOT / "_redirects").read_text()
chrome = (ROOT / "js/site-chrome.js").read_text()
pwa = (ROOT / "js/pwa.js").read_text()
live = (ROOT / "live-projects.html").read_text()
bad = []
own = dict(re.findall(r"'([a-z]+)\.impactmojo\.in': '(/[a-z/-]+/)'", chrome))
root = dict(re.findall(r"^https://([a-z]+)\.impactmojo\.in/\s+(/\S+/)index\.html\s+200!$", red, re.M))
rest = dict(re.findall(r"^https://([a-z]+)\.impactmojo\.in/\*\s+(/\S+/):splat\s+200$", red, re.M))
if len(own) < 7:
    bad.append("js/site-chrome.js names %d sections, expected at least 7" % len(own))
if not (set(own) == set(root) == set(rest)):
    bad.append("the sections differ: chrome %s, root rules %s, folder rules %s" % (sorted(own), sorted(root), sorted(rest)))
for h, folder in root.items():
    if rest.get(h) != folder or own.get(h) != folder.lower():
        bad.append("%s points at different folders" % h)
    f = ROOT / folder.strip("/") / "index.html"
    if not f.is_file():
        bad.append("%s: %s does not exist" % (h, f.relative_to(ROOT)))
    elif 'rel="canonical" href="https://www.impactmojo.in%s"' % folder.lower() not in f.read_text():
        bad.append("%s: the canonical address is not on www" % h)
    if "https://%s.impactmojo.in/" % h not in live:
        bad.append("live-projects.html does not list %s" % h)
    if not re.search(r"\(%s|\|%s" % (h, h), pwa):
        bad.append("js/pwa.js would register the service worker on %s" % h)
print("\n".join("FAIL - " + b for b in bad) if bad else "PASS - %d sections have their own address" % len(root))
sys.exit(bool(bad))
