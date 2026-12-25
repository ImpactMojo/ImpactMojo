"""The entries on updates.html, read from the dated release notes.

items()  pages added to the site: every "For Learners" note in
         docs/changelog.md that names a page in data/search-index.json, and
         every page named inside a note that announces several at once
         ("Four new 101 courses").
notes()  data/site-notes.json: news that names no single page.
"""
import html
import importlib.util
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KINDS = ["Courses", "Reading", "Tools and guides", "Films and audio", "Data"]
FAMILY = {
    "Flagship course": "Courses", "101 course": "Courses", "Code School": "Courses",
    "Practice Pack": "Courses", "Fundamentals": "Courses",
    "Reading companion": "Reading", "Deep Dive": "Reading", "Blog post": "Reading", "Theory": "Reading",
    "Investigation": "Data",
    "Free Studio": "Tools and guides", "Pro Studio": "Tools and guides", "Law guide": "Tools and guides",
    "Library": "Tools and guides", "Simulation": "Tools and guides",
    "Films": "Films and audio", "Audio": "Films and audio",
}
SEVERAL = re.compile(r"\b(new|four|five|six|seven|ten|twelve|thirteen|twenty|more)\b")


def load_whats_new():
    spec = importlib.util.spec_from_file_location("whats_new", ROOT / "scripts" / "build-whats-new.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.WINDOW_DAYS = 10 ** 6  # every release, where the home page takes thirty days
    return mod


def key(title):
    return re.sub(r"\W", "", re.sub(r" 101$", "", title.strip()).lower())


def clean(text):
    if re.match(r"^A new (curated |free )*(Deep Dive|Data Note)( reading list)?( on|:)", text):
        text = re.sub(r"^A new (free |curated )*(Deep Dive( reading list)?|Data Note)( on)?:? ", "", text)
    text = text.replace(" genuinely", "").replace(" — ", ", ").replace("—", ", ")
    return text[:1].upper() + text[1:]


def items():
    wn = load_whats_new()
    index = [e for e in json.loads((ROOT / "data/search-index.json").read_text()) if e.get("url", "").startswith("/")]
    out = [dict(x) for x in wn.build()["items"]]
    seen = {x["url"] for x in out}
    by_key = {}
    for e in index:
        if wn.kind(e["url"])[0]:
            by_key.setdefault(key(e["title"].split(":")[0]), e)
    for rel in re.split(r"^## ", (ROOT / "docs/changelog.md").read_text(), flags=re.M)[1:]:
        day = re.search(r"([A-Z][a-z]+) (\d{1,2}), (\d{4})", rel.split("\n", 1)[0])
        block = re.search(r"### For Learners\n(.*?)(?=\n### |\Z)", rel, re.S)
        if not day or not block:
            continue
        date = f"{day[3]}-{wn.MONTHS[day[1]]:02d}-{int(day[2]):02d}"
        for title, desc in re.findall(r"^- \*\*(.+?)\*\*\s*[—:-]?\s*(.+)$", block[1], re.M):
            if not SEVERAL.search(title.lower()):
                continue
            for part in re.split(r",| and |;|\*|\. |\(|\)|\[|\]|:", desc):
                k = key(part)
                e = by_key.get(k)
                if e and len(k) > 7 and e["url"] not in seen:
                    seen.add(e["url"])
                    plain = html.unescape(re.sub(r"<[^>]+>", "", e.get("description", "")))
                    out.append({"title": e["title"], "desc": wn.first_sentence(plain), "url": e["url"],
                                "type": wn.kind(e["url"])[0], "date": date})
    for x in out:
        x["kind"] = FAMILY[x["type"]]
        x["desc"] = clean(x["desc"])
        x["title"] = x["title"].replace(" — ", ": ")
    out.sort(key=lambda x: x["date"], reverse=True)
    return out


def notes():
    return json.loads((ROOT / "data/site-notes.json").read_text())["notes"]
