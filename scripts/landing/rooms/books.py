"""Reading companions: the window of six, the shelves, and the drawn covers."""
import json
import os
import re
import textwrap

from .lib import E, ROOT, art, fail, img, js, load, plain, seed

COLOURS = ["#7a1f2b", "#1d3f58", "#c98a1b", "#2f5d43", "#4a2f5c", "#b5482a", "#e3d6b8", "#20484a",
           "#8a6d3b", "#33363d", "#a9bcc4", "#6e2f4b", "#5b6b2f", "#d9a7a0"]
CREAM, BLACK = "#fffaf0", "#16181b"
# Last words of an author line that name an organisation and not a person.
NOT_A_SURNAME = set("Resources Programs Programmes Passages Impact Organization Organisation Centre Center Institute "
                    "Bank University Group Team NCERT Various Press Government Commission Ministry Development Studies".split())


def light(c):
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    v = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]


def ink(c):
    """Cream or black, whichever reads better on this colour."""
    a, b, d = light(CREAM), light(c), light(BLACK)
    return CREAM if (a + .05) / (b + .05) >= (b + .05) / (d + .05) else BLACK


def companion_data(path):
    """The DATA object inside a companion page, where it carries one."""
    text = path.read_text(encoding="utf-8", errors="replace")
    m = re.search(r"const DATA\s*=\s*", text)
    if m:
        try:
            return json.JSONDecoder().raw_decode(text[m.end():])[0]
        except ValueError:
            pass
    return {}


def books():
    src = load("data/reading-companions.json")
    shelves = {s["id"]: s["name"] for s in src["shelves"]}
    seen = set()
    out = []
    for b in src["companions"]:
        path = ROOT / "BookSummaries" / b["file"]
        if not path.exists():
            fail(f"data/reading-companions.json lists {b['file']}, which is not in BookSummaries/")
        if b["category"] not in shelves:
            fail(f"{b['file']}: no shelf called {b['category']}")
        if b["file"] in seen:
            fail(f"{b['file']} is listed twice")
        seen.add(b["file"])
        d = companion_data(path)
        size = len(json.dumps(d)) if d else 45000
        by = plain(b["authors"]).replace(" : ", ": ")
        author = re.split(r"\s*(?:, (?=[A-Z][\w /]*(?:Press|Books|, \d{4}))|:|·| , )\s*", by, maxsplit=1)[0][:90]
        year = (re.findall(r"\b(1[5-9]\d\d|20\d\d)\b", b["authors"]) or [""])[-1]
        h = seed(re.sub(r"\W", "", b["title"].lower()))
        short = b["title"].split(": ")[0] if len(b["title"]) > 34 else b["title"]
        ideas = [plain(c.get("term", "")) for c in (d.get("concepts") or [])][:6]
        out.append(dict(short=plain(short), title=plain(b["title"]), author=author, year=year, shelf=b["category"],
                        file=b["file"], colour=COLOURS[h % len(COLOURS)], motif=h // 97 % 6,
                        width=30 + min(26, int(size ** .5 / 14)), height=168 + h // 7 % 5 * 11,
                        about=plain(d.get("tagline") or b["description"]), ideas=[i for i in ideas if i]))
    return src, shelves, out


def cover(b):
    c, i, q = b["colour"], ink(b["colour"]), seed(b["title"])
    al = ["#e9b44c", CREAM, "#d1495b", "#8fb8ca", BLACK][q // 11 % 5]
    al = al if abs(light(al) - light(c)) > .09 else i
    m = b["motif"]
    if m == 0:
        s = "".join(f'<rect x="0" y="{150 + k * 18}" width="200" height="{3 + k * 2}" fill="{al}"/>' for k in range(8))
    elif m == 1:
        s = "".join(f'<circle cx="{100 + q % 60 - 30}" cy="225" r="{r}" fill="none" stroke="{al}" stroke-width="5"/>' for r in range(12, 110, 16))
    elif m == 2:
        s = "".join(f'<rect x="{18 + (k % 6) * 28}" y="{152 + (k // 6) * 28}" width="{8 + (q >> k) % 18}" height="{8 + (q >> k) % 18}" fill="{al}"/>' for k in range(24))
    elif m == 3:
        s = f'<path d="M0 290L{40 + q % 50} 165L110 240L160 180L200 290z" fill="{al}"/>'
    elif m == 4:
        s = "".join(f'<path d="M{-20 + k * 30} 290L{30 + k * 30} 150" stroke="{al}" stroke-width="{2 + (q >> k) % 9}"/>' for k in range(8))
    else:
        s = f'<circle cx="100" cy="225" r="58" fill="{al}"/><rect x="0" y="222" width="200" height="6" fill="{c}"/>'
    wide = 15 if len(b["short"]) < 48 else 19
    lines = [""]
    for w in b["short"].split():
        if len(lines[-1]) + len(w) + 1 > wide and lines[-1]:
            lines.append("")
        lines[-1] = (lines[-1] + " " + w).strip()
    lines = lines[:5]
    longest = max(map(len, lines))
    fs = 24 if wide == 15 and longest < 13 else 20 if wide == 15 else 16
    if longest * fs * .55 > 172:
        fs = int(172 / (longest * .55))
    title = "".join(f'<tspan x="16" dy="{0 if k == 0 else fs * 1.08:.0f}">{E(x)}</tspan>' for k, x in enumerate(lines))
    name = b["author"].split(",")[0].split(" & ")[0].split(" and ")[0][:26]
    return (f'<svg viewBox="0 0 200 290"><rect width="200" height="290" fill="{c}"/>{s}'
            f'<text x="16" y="{fs + 16}" font-size="{fs}" font-weight="700" fill="{i}">{title}</text>'
            f'<text class="an" x="16" y="{34 + fs * 1.08 * len(lines):.0f}" font-size="11" fill="{i}">{E(name)}</text>'
            f'<rect width="7" height="290" fill="#000" opacity=".16"/></svg>')


def spine(n, b):
    a = re.sub(r"\(.*?\)|\bed\. |Edited by |Eds?\. |\bet al\.?", "", b["author"]).split(" & ")[0].split(" and ")[0].split(",")[0].strip()
    who = a.split()[-1] if a else ""
    if who in NOT_A_SURNAME or len(who) > 12 or not re.fullmatch(r"[^\W\d_][^\W\d_'’.-]+", who):
        who = ""
    ht = b["height"]
    fit = lambda: int((ht - 24 - (len(who) * 5.6 + 8 if who else 0)) / 6.9)
    lines = textwrap.wrap(b["short"], fit(), break_long_words=False)
    while (len(lines) > 3 or any(len(x) > fit() for x in lines)) and ht < 216:
        ht += 8
        lines = textwrap.wrap(b["short"], fit(), break_long_words=False)
    w = max(b["width"], len(lines) * 15 + 12)
    return (f'<li><a class="sp" href="/BookSummaries/{b["file"]}" data-b="{n}" style="--c:{b["colour"]};--i:{ink(b["colour"])};width:{w}px;height:{ht}px" '
            f'title="{E(b["title"])}, {E(b["author"])}"><b>{"<br>".join(E(x) for x in lines)}</b>{f"<i>{E(who)}</i>" if who else ""}</a></li>')


def build():
    src, shelves, all_ = books()
    disk = {p.name for p in (ROOT / "BookSummaries").glob("*-companion.html")}
    listed = {b["file"] for b in all_}
    want = load("data/counts.json")["reading-companions"]
    if len(all_) != want:
        fail(f"data/counts.json says {want} reading companions and data/reading-companions.json lists {len(all_)}")
    missing = sorted(disk - listed)
    pics = [art("books", re.sub(r"(-companion)?\.html$", "", b["file"]).lower(), cover(b), 400, 580) for b in all_]
    squash = lambda t: re.sub(r"\W", "", t.lower())
    front = []
    for f in src["window"]:
        n = next((n for n, b in enumerate(all_) if squash(b["title"]).startswith(squash(f["title"]))), None)
        if n is None:
            fail(f"the window asks for {f['title']!r}, which is not in data/reading-companions.json")
        b = all_[n]
        front.append(f'<li><a class="face" href="/BookSummaries/{b["file"]}" data-b="{n}">{img(pics[n], "cov", 200, 290, lazy=False)}'
                     f'<span>{E(f["question"])}</span><small>{E(b["short"])}, {E(b["author"].split(",")[0])}</small></a></li>')
    count = {c: sum(b["shelf"] == c for b in all_) for c in shelves}
    rows = "\n".join(f'<section class="shelf" data-c="{c}"><h3>{E(name)} <small>{count[c]}</small></h3>\n<ul>'
                     + "\n".join(spine(n, b) for n, b in enumerate(all_) if b["shelf"] == c) + "</ul></section>"
                     for c, name in shelves.items())
    options = "".join(f'<option value="{c}">{E(name)} ({count[c]})</option>' for c, name in shelves.items())
    main = f"""<div class="hero slim"><h1>The reading room</h1>
<p class="lede">Take a book off the shelf. Each one opens a companion with its argument, chapter by chapter, its main ideas, and what they mean for work in South Asia.</p></div>
<ul class="front">{"".join(front)}</ul>
<h2>The shelves</h2>
<div class="find"><label for="bq">Find a book</label><input id="bq" type="search" placeholder="Title, author or idea" autocomplete="off">
<select id="bs" aria-label="Choose a shelf"><option value="">All {len(all_)} books</option>{options}</select>
<button class="lnk" id="bany" type="button">Surprise me</button><button class="lnk" id="bclr" type="button" hidden>Clear</button></div>
<p class="cnt" id="bcnt" aria-live="polite"></p>
{rows}
<dialog id="bd" aria-labelledby="bdt"><div class="bdin"><div id="bdc"></div><div><h2 id="bdt"></h2><p id="bda" class="from"></p><p id="bdd"></p><p id="bdi"></p>
<div class="go"><a class="btn" id="bdl" href="/BookSummaries/">Open the companion</a><button class="lnk" id="bdn" type="button">Next on the shelf</button><button class="lnk" id="bdx" type="button">Put it back</button></div></div></div></dialog>"""
    data = [[b["title"], b["author"] + (", " + b["year"] if b["year"] and b["year"] not in b["author"] else ""), b["about"], b["ideas"],
             os.path.basename(p["file"])] for b, p in zip(all_, pics)]
    return main, js("books.js", BOOKS=data), pics, missing
