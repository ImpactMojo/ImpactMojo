#!/usr/bin/env python3
"""Read a lychee report and fail on dead links to this site's own pages.

    python3 scripts/check-own-links.py lychee/out.md

The crawler opens files on a disk that tells capitals apart and knows nothing
of _redirects. The live site lowercases every path and follows _redirects, so
an address counts as dead only when neither a file (compared without case) nor
a redirect answers it. Without that the check was red every day on four
addresses that work (#1559).

The guides in docs/ are read by Docsify, which takes a link such as
/hi/welcome.md from the docs folder. The crawler takes it from the root of the
site, so a guide address is looked for under docs/ as well. The other half is
checked with --docs: inside a guide, Docsify turns /premium.html into a guide
that does not exist, so a link from a guide to a page of the site has to carry
the full address.

    python3 scripts/check-own-links.py --docs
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
        if low.startswith("/docs/") and low.endswith(".md"):
            paths.add(low[len("/docs"):])
            # A guide not yet translated opens in English (fallbackLanguages in docs/index.html).
            if low.count("/") == 2:
                paths.update("/docs/%s/%s" % (code, low[len("/docs/"):]) for code in ("hi", "ta", "bn", "mr", "te"))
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
        path = re.sub(r"^(%s|.*/ImpactMojo/ImpactMojo)(?=/)" % re.escape(ROOT), "", path)
        if (path.lower().rstrip("/") or "/") not in ok:
            out.add(line)
    return sorted(out)


def guides():
    """Root-relative links in a guide that Docsify cannot open."""
    bad = []
    for folder, _, names in os.walk(os.path.join(ROOT, "docs")):
        for name in sorted(names):
            if not name.endswith(".md"):
                continue
            path = os.path.join(folder, name)
            with open(path, encoding="utf-8") as fh:
                for no, line in enumerate(fh, 1):
                    for link in re.findall(r"\]\((/[^)\s]*)", line):
                        target = re.split("[#?]", link)[0]
                        if not target.endswith(".md") or not os.path.isfile(os.path.join(ROOT, "docs") + target):
                            bad.append("%s:%d %s" % (os.path.relpath(path, ROOT), no, link))
    return bad


def main():
    if sys.argv[1:] == ["--docs"]:
        bad = guides()
        if bad:
            sys.exit("FAIL - these links in the guides open an empty guide. Write the full "
                     "https://www.impactmojo.in address:\n" + "\n".join(bad))
        print("PASS - every link from a guide opens a guide or a page")
        return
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
