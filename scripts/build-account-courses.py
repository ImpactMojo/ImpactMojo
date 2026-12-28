#!/usr/bin/env python3
"""Refresh the small flagship-course resume index embedded in account-learning.js.

The course title, destination and ordered module links come from the actual
course pages, not a separate list. Run with --check to detect stale links.
"""
import argparse
import html
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "js/account-learning.js"
BEGIN = "/* account-course-index:start */"
END = "/* account-course-index:end */"


def clean(value):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", "", value)).split())


class Sections(HTMLParser):
    """Match the section ID and module placeholder as course-progress.js does."""

    def __init__(self):
        super().__init__()
        self.stack = []
        self.modules = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "section":
            anchor = attrs.get("id", "")
            entry = [anchor, attrs.get("data-cpb-module", anchor if anchor.startswith("module") else "")]
            self.stack.append(entry)
            self.modules.append(entry)
        elif self.stack:
            match = re.fullmatch(r"(module\d+)-content", attrs.get("id", ""))
            if match and not self.stack[-1][0].startswith("module"):
                self.stack[-1][1] = match.group(1)

    def handle_endtag(self, tag):
        if tag == "section" and self.stack:
            self.stack.pop()


def index():
    courses = {}
    for folder in sorted(p for p in (ROOT / "courses").iterdir() if p.is_dir()):
        f = folder / "index.html"
        if not f.exists():
            f = folder / "powerbi.html"
        if not f.exists():
            continue
        source = f.read_text(encoding="utf-8")
        heading = re.search(r'id="ch-title">(.*?)</h1>', source, re.S)
        if not heading:
            continue
        labels = {
            anchor: clean(label)
            for anchor, label in re.findall(r'<a href="#([^"]+)"[^>]*>\s*<span class="ch-mn"[^>]*>.*?</span>\s*<span class="ch-mt">(.*?)</span>\s*</a>', source, re.S)
        }
        # These opening and closing sections in Livelihoods are unnumbered.
        if folder.name == "livelihoods":
            labels.update({"framing": "Framing the Field", "synthesis": "Synthesis & Tensions"})
        parser = Sections()
        parser.feed(source)
        modules = [
            [module, anchor, labels.get(anchor, "Module " + module.removeprefix("module"))]
            for anchor, module in parser.modules
            if re.fullmatch(r"module\d+", module) and anchor
        ]
        if not modules or len({m[0] for m in modules}) != len(modules):
            raise ValueError(f"Missing or duplicate module IDs in {f}")
        facts = re.search(r'class="ch-meta"[^>]*>\s*<li>(\d+)\s+modules( and a capstone)?', source)
        if not facts or int(facts.group(1)) + bool(facts.group(2)) != len(modules):
            raise ValueError(f"Module count differs from course header in {f}")
        if any(anchor not in labels for _, anchor, _ in modules):
            raise ValueError(f"Module link title missing in {f}")
        route = f"/courses/{folder.name}/" + ("" if f.name == "index.html" else f.name)
        courses[folder.name] = [clean(heading.group(1)), route, modules]
    if not courses:
        raise ValueError("No flagship courses found")
    return courses


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    courses = index()
    content = TARGET.read_text(encoding="utf-8")
    block = BEGIN + "\n  var COURSES = " + json.dumps(courses, ensure_ascii=False, separators=(",", ":")) + ";\n  " + END
    updated, n = re.subn(re.escape(BEGIN) + r".*?" + re.escape(END), lambda _: block, content, flags=re.S)
    if n != 1:
        raise ValueError("Index markers missing or duplicated")
    if args.check and updated != content:
        raise SystemExit("Account course index is stale. Run scripts/build-account-courses.py")
    if not args.check:
        TARGET.write_text(updated, encoding="utf-8")
    print(f"{len(courses)} flagship course routes and {sum(len(c[2]) for c in courses.values())} module anchors checked")


if __name__ == "__main__":
    main()
