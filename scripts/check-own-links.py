#!/usr/bin/env python3
"""Read a lychee report and fail on dead links to this site's own pages.

    python3 scripts/check-own-links.py lychee/out.md

The crawler opens files on a disk that tells capitals apart and knows nothing
of _redirects. The live site lowercases every path and follows _redirects, so
an address counts as dead only when neither a file (compared without case) nor
a redirect answers it. Without that the check was red every day on four
addresses that work (#1559).
"""
import os
import re
import subprocess
import sys
from urllib.parse import unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def served():
    files = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, check=True,
                           capture_output=True, text=True).stdout.split("\0")
    paths = set()
    for name in filter(None, files):
        low = "/" + name.lower()
        paths.add(low)
        if low.endswith("/index.html"):
            paths.add(low[:-len("/index.html")] or "/")
        elif low.endswith(".html"):
            paths.add(low[:-len(".html")])
    with open(os.path.join(ROOT, "_redirects"), encoding="utf-8") as fh:
        for line in fh:
            parts = line.split()
            if len(parts) > 1 and not line.startswith("#") and "*" not in parts[0]:
                paths.add(parts[0].lower().split("?")[0])
    return paths


def dead(report):
    ok = served()
    out = set()
    for line in re.findall(r"^\* \[[A-Z0-9]+\] <file://[^>]+>.*$", report, flags=re.M):
        path = unquote(re.search(r"<file://([^>]+)>", line)[1]).split("#")[0].split("?")[0]
        if path.startswith(ROOT):
            path = path[len(ROOT):]
        if (path.lower().rstrip("/") or "/") not in ok:
            out.add(line)
    return sorted(out)


def main():
    if len(sys.argv) != 2 or not os.path.isfile(sys.argv[1]):
        sys.exit("No report was written, so nothing was checked.")
    with open(sys.argv[1], encoding="utf-8") as fh:
        found = dead(fh.read())
    if not found:
        print("PASS: no broken link to this site's own pages. Links to other sites "
              "are listed in the report and do not fail the run.")
        return
    print("Broken links to this site's own pages:\n" + "\n".join(found))
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as fh:
            fh.write("## Broken links to our own pages\n\n" + "\n".join(found) + "\n\n")
    sys.exit(1)


if __name__ == "__main__":
    main()
