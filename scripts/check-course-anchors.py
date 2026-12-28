#!/usr/bin/env python3
"""Fail when a course page links to a section it does not have.

A menu link to a missing #id does nothing when clicked and raises no error, so
eleven flagship courses carried dead Lexicon, Papers and founders links until
28 December 2026 (#1559). Reads every courses/<name>/index.html.
"""
import glob
import sys
from html.parser import HTMLParser


class Page(HTMLParser):
    """Collects ids and #links. The parser reads a script's body as text."""

    def __init__(self):
        super().__init__()
        self.ids = set()
        self.targets = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        href = attrs.get("href") or ""
        if tag == "a" and href.startswith("#") and len(href) > 1:
            self.targets.append(href[1:])


bad = []
links = 0
pages = sorted(glob.glob("courses/*/index.html"))
for path in pages:
    page = Page()
    with open(path, encoding="utf-8") as fh:
        page.feed(fh.read())
    links += len(page.targets)
    bad += [f"{path}: #{t}" for t in page.targets if t not in page.ids]
if not links:
    sys.exit("FAIL: no section links found on the course pages")
if bad:
    print("\n".join(bad))
    sys.exit(f"FAIL: {len(bad)} course links go to a section that is not there")
print(f"PASS: all {links} section links on {len(pages)} course pages have their section")
