#!/usr/bin/env python3
"""Write field-notes/index.html, the Field Notes notebook, from data/field-notes.json.

    python3 scripts/landing/build_field_notes.py           # write
    python3 scripts/landing/build_field_notes.py --check   # fail if the page is stale or a note is badly formed

A note without a "source" is the notebook's own and is set in handwriting. A note
with one was observed by somebody else in published fieldwork: it is set as a
typed slip with its source. Never write a first-person note on the owner's
behalf. A new note comes from the owner, or from a publication that was opened,
with who, title, where, year and url. No respondent is named.

Every note is in the page as an <article>, so the page reads without a script;
js/field-notes.js lays them out on facing pages.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common  # noqa: E402
from common import ROOT, esc, page, read, unstamp  # noqa: E402

common.OWN_CSS = "/css/field-notes.css"
OUT = "field-notes/index.html"
THEMES = [("MEL & Research", "mel"), ("Data & Technology", "data"), ("Policy & Economics", "policy"),
          ("Health & Communication", "health"), ("Gender & Equity", "gender"), ("Philosophy & Governance", "gov")]
KEY = dict(THEMES)


def load():
    notes = json.loads(read("data/field-notes.json"))
    bad, seen = [], set()
    for n in notes:
        w = "note %s" % n.get("id")
        if n["id"] in seen:
            bad.append(w + " appears twice")
        seen.add(n["id"])
        if n["category"] not in KEY:
            bad.append(w + ": no theme called " + n["category"])
        if "source" in n:
            s = n["source"]
            if not all(s.get(k) for k in ("who", "title", "where", "year", "url")) or not s["url"].startswith("http"):
                bad.append(w + ": the source is incomplete")
            if re.search(r"\b(I|my|we|our)\b", n["text"]):
                bad.append(w + ": a sourced note is written in the first person")
        if "\u2014" in json.dumps(n, ensure_ascii=False):
            bad.append(w + " has an em dash")
    if bad:
        raise SystemExit("\n".join("FAIL - " + b for b in bad))
    return notes


def order(notes):
    """The notebook's own notes, newest first, with the typed slips spread evenly between them."""
    own = sorted((n for n in notes if "source" not in n), key=lambda n: -n["id"])
    slips = sorted((n for n in notes if "source" in n), key=lambda n: -n["id"])
    # one slip of each theme in turn, so the slips do not run in blocks
    turn = {}
    for n in slips:
        turn.setdefault(n["category"], []).append(n)
    slips = [q[i] for i in range(max(map(len, turn.values()), default=0)) for q in turn.values() if i < len(q)]
    out, step = [], len(own) / (len(slips) + 1) if slips else 0
    for i, n in enumerate(own):
        out.append(n)
        while slips and i + 1 >= step * (len(out) - i):
            out.append(slips.pop(0))
    return out + slips


def article(n):
    s = n.get("source")
    tags = "".join('<button type="button" class="tg" data-tag="%s">%s</button>' % (esc(t), esc(t)) for t in n.get("tags", []))
    where = '<span class="pl">%s</span>' % esc(n["location"]) if n.get("location") else ""
    src = ('<p class="src">%s, <a href="%s" rel="noopener">%s</a>. %s, %s.</p>'
           % (esc(s["who"]), esc(s["url"]), esc(s["title"]), esc(s["where"]), s["year"])) if s else ""
    return ('<article class="n %s%s" id="note-%d" data-t="%s"><span class="no" aria-hidden="true">%d</span>'
            '<p class="tx">%s</p>%s<div class="mt"><span class="th">%s</span>%s%s'
            '<span class="ac"><button type="button" data-do="keep" aria-pressed="false">Keep</button>'
            '<button type="button" data-do="copy">Copy</button><button type="button" data-do="link">Link</button></span></div></article>'
            % ("slip" if s else "own", " star" if n.get("featured") else "", n["id"], KEY[n["category"]], n["id"],
               esc(n["text"]), src, esc(n["category"]), where, tags))


def build():
    notes = load()
    count = {k: sum(1 for n in notes if KEY[n["category"]] == k) for _, k in THEMES}
    tabs = '<button type="button" class="tab t-all" data-tab="all" aria-pressed="true">All <i>%d</i></button>' % len(notes)
    tabs += "".join('<button type="button" class="tab t-%s" data-tab="%s" aria-pressed="false">%s <i>%d</i></button>' % (k, k, esc(t), count[k]) for t, k in THEMES)
    tabs += '<button type="button" class="tab t-kept" data-tab="kept" aria-pressed="false">Kept <i>0</i></button>'
    return """<header class="fn-top">
<h1>Field Notes</h1>
<p class="lede">What we saw, heard and got wrong in the field, written down before it could be tidied into a report. The handwriting is our own notebook. The typed slips come from other people&rsquo;s published fieldwork across South Asia, with the source on each.</p>
<div class="fn-find"><label for="fnq">Find a word, a place or a subject</label><input id="fnq" type="search" autocomplete="off" placeholder="Bihar, enumerators, toilets"><button type="button" id="fnany">Open anywhere</button></div>
</header>
<section class="nb" id="nb" aria-label="The notebook">
<div class="tabs" role="group" aria-label="Themes">%s</div>
<div class="book" id="book"><div class="all" id="all">
%s
</div></div>
<nav class="turn" aria-label="Turn the pages" hidden><button type="button" id="prev">Previous page</button><p id="where" role="status"></p><button type="button" id="next">Next page</button></nav>
</section>
<section class="fn-end">
<h2>Add a page of your own</h2>
<p>If you have come back from the field with something a report would leave out, <a href="/about.html#contact">send it to us</a>. Say where and when it happened, and leave out the names of the people you met. We will ask you before it goes in.</p>
<p>You can copy any note into your teaching, a proposal or a talk. Please keep the source with a typed slip.</p>
</section>""" % (tabs, "\n".join(article(n) for n in order(notes)))


def main():
    new = page(read(OUT), build()).replace("</body>", '<script src="/js/field-notes.js" defer></script>\n</body>')
    new = common.stamp(new)
    if "--check" in sys.argv:
        if unstamp(new) != unstamp(read(OUT)):
            raise SystemExit("FAIL - %s is stale. Run scripts/landing/build_field_notes.py" % OUT)
        print("PASS - the notebook matches data/field-notes.json")
    else:
        (ROOT / OUT).write_text(new, encoding="utf-8")
        print("written")


main()
