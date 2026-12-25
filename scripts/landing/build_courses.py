#!/usr/bin/env python3
"""Build the landing pages for courses: flagship, 101 Series, Code School and
Practice Packs.

    python3 scripts/landing/build_courses.py           # write the four pages
    python3 scripts/landing/build_courses.py --check   # fail if one is stale

Each page keeps its own <head> (title, share tags, structured data, analytics)
and everything after it is written from the site's own files. Edit the wording
in the four modules beside this one, never in the page. A new course, deck or
pack that has no group yet stops the build and names itself.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import codeschool  # noqa: E402
import flagship  # noqa: E402
import packs  # noqa: E402
import series101  # noqa: E402
from common import ROOT, module, read, unstamp  # noqa: E402


def code_page():
    return module("build_code_studio", "scripts/build-code-studio.py").landing_page()


PAGES = {
    "courses/index.html": lambda: flagship.build(read("courses/index.html")),
    "101-courses/index.html": lambda: series101.build(read("101-courses/index.html")),
    "code/index.html": code_page,
    "practice-packs/index.html": lambda: packs.build(read("practice-packs/index.html")),
}


def main():
    check, stale = "--check" in sys.argv[1:], []
    for rel, make in PAGES.items():
        new = make()
        if check:
            if unstamp(new) != unstamp(read(rel)):
                stale.append(rel)
        else:
            (ROOT / rel).write_text(new, encoding="utf-8")
    if stale:
        print("FAIL - out of date: %s. Run python3 scripts/landing/build_courses.py" % ", ".join(stale))
        sys.exit(1)
    print("PASS - %d course landing pages match their sources" % len(PAGES) if check else "wrote %d pages" % len(PAGES))


if __name__ == "__main__":
    main()
