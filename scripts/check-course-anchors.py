#!/usr/bin/env python3
"""Fail when a course page links to a section it does not have.

A menu link to a missing #id does nothing when clicked and raises no error, so
eleven flagship courses carried dead Lexicon, Papers and founders links until
28 December 2026 (#1559). Reads every courses/<name>/index.html.
"""
import glob
import re
import sys

bad = []
pages = sorted(glob.glob("courses/*/index.html"))
for path in pages:
    text = open(path, encoding="utf-8").read()
    ids = set(re.findall(r"""\bid=["']?([^"'\s>]+)""", text))
    markup = re.sub(r"<script\b.*?</script>", "", text, flags=re.S | re.I)
    for target in re.findall(r"""href=["']#([^"']+)["']""", markup):
        if target not in ids:
            bad.append(f"{path}: #{target}")
if not pages:
    sys.exit("FAIL: no course pages found")
if bad:
    print("\n".join(bad))
    sys.exit(f"FAIL: {len(bad)} course links go to a section that is not there")
print(f"PASS: every section link on {len(pages)} course pages has its section")
