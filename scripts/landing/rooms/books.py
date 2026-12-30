"""Reading companions: the window of six, the shelves, and the drawn covers."""
import json
import os
import re
import textwrap

from .lib import E, ROOT, art, fail, img, js, load, plain, seed

# The homepage's blues, violets and slates, light and dark, with one amber.
COLOURS = ["#1d4ed8", "#1e293b", "#6d28d9", "#bae6fd", "#0369a1", "#ddd6fe", "#4338ca", "#475569",
           "#bfdbfe", "#1e3a8a", "#7c3aed", "#e2e8f0", "#075985", "#fcd34d"]
CREAM, BLACK = "#ffffff", "#0f172a"
# Last words of an author line that name an organisation and not a person.
NOT_A_SURNAME = set("Resources Programs Programmes Passages Impact Organization Organisation Centre Center Institute "
                    "Bank University Group Team NCERT Various Press Government Commission Ministry Development Studies".split())


def light(c):
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    v = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]


def ink(c):
    """White or navy, whichever reads better on this colour."""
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
                        file=b["file"], colour=COLOURS[h % len(COLOURS)], pick=h // 97, motif=0,
                        width=30 + min(26, int(size ** .5 / 14)), height=168 + h // 7 % 5 * 11,
                        about=plain(d.get("tagline") or b["description"]), ideas=[i for i in ideas if i]))
    # The six books on show come first and take six different patterns. After them
    # each book takes the pattern used least so far, so a new book at the end of
    # the list changes no cover before it, and no two covers match in both
    # pattern and colour.
    squash = lambda t: re.sub(r"\W", "", t.lower())
    shown = [next((b for b in out if squash(b["title"]).startswith(squash(f["title"]))), None) for f in src["window"]]
    used, pairs = [0] * PATTERNS, set()
    for b in [x for x in shown if x] + [x for x in out if not any(x is y for y in shown)]:
        order = sorted(range(PATTERNS), key=lambda m: (used[m], (m + b["pick"]) % PATTERNS))
        b["motif"] = next(m for m in order if (m, b["colour"]) not in pairs)
        used[b["motif"]] += 1
        pairs.add((b["motif"], b["colour"]))
    return src, shelves, out


PATTERNS = 28


def pattern(m, q, a, c):
    """The drawing on the lower half of a cover, in one accent `a` on ground `c`.
    `q` is the title's seed, so two covers with the same pattern still differ."""
    r = lambda k, n: (q >> k) % n
    rng = range
    soft = f'fill="{a}" opacity=".45"'
    full = f'fill="{a}"'
    line = lambda w: f'fill="none" stroke="{a}" stroke-width="{w}"'
    j = "".join
    if m == 0:
        return j(f'<rect x="0" y="{150 + k * 18}" width="200" height="{3 + k * 2}" {full}/>' for k in rng(8))
    if m == 1:
        return j(f'<circle cx="{70 + r(3, 60)}" cy="225" r="{x}" {line(5)}/>' for x in rng(12, 110, 16))
    if m == 2:
        return j(f'<rect x="{18 + k % 6 * 28}" y="{152 + k // 6 * 28}" width="{8 + r(k, 18)}" height="{8 + r(k, 18)}" {full}/>' for k in rng(24))
    if m == 3:
        x = 40 + r(2, 50)
        return (f'<path d="M0 290V240L{x + 60} 178L200 262V290z" {soft}/><path d="M0 290L{x} 165L{x + 70} 250L200 200V290z" {full}/>')
    if m == 4:
        return j(f'<path d="M{-20 + k * 30} 290L{30 + k * 30} 150" stroke="{a}" stroke-width="{2 + r(k, 9)}"/>' for k in rng(8))
    if m == 5:
        return f'<circle cx="{70 + r(3, 60)}" cy="225" r="58" {full}/><rect y="222" width="200" height="6" fill="{c}"/><rect y="240" width="200" height="4" fill="{c}"/>'
    if m == 6:
        return j(f'<path d="M{x - (row % 2) * 20} {182 + row * 30}a20 20 0 0 1 40 0z" {full if (row + r(1, 2)) % 2 else soft}/>' for row in rng(4) for x in rng(0, 240, 40))
    if m == 7:
        turn = ["M0 0H40A40 40 0 0 1 0 40z", "M40 0V40A40 40 0 0 1 0 0z", "M40 40H0A40 40 0 0 1 40 0z", "M0 40V0A40 40 0 0 1 40 40z"]
        return j(f'<path transform="translate({k % 5 * 40} {170 + k // 5 * 40})" d="{turn[r(k, 4)]}" {full if r(k + 2, 3) else soft}/>' for k in rng(15))
    if m == 8:
        return j(f'<rect x="{20 + k * 27}" y="{262 - 22 - k * 13 - r(k, 14)}" width="18" height="{22 + k * 13 + r(k, 14)}" {full}/>' for k in rng(6)) + f'<rect x="14" y="266" width="172" height="3" {full}/>'
    if m == 9:
        h = 8 + r(3, 9)
        return j(f'<path d="M-10 {165 + k * 18}q26 {-h * 2} 52 0t52 0t52 0t52 0t52 0" {line(4)}/>' for k in rng(7))
    if m == 10:
        return j(f'<circle cx="{24 + k % 7 * 25.5:.0f}" cy="{165 + k // 7 * 25}" r="{2 + (k % 7 + k // 7) * .95:.1f}" {full}/>' for k in rng(35))
    if m == 11:
        return j(f'<path d="M{x} {y + 34}l20 -34l20 34z" {full if (x // 20 + y + r(2, 2)) % 3 else soft}/>' for y in rng(160, 280, 38) for x in rng(0, 200, 40))
    if m == 12:
        return (j(f'<path d="M{x} 262a46 46 0 0 1 92 0" {line(8)}/>' for x in (8, 100)) + f'<rect y="204" width="200" height="8" {full}/><rect y="262" width="200" height="28" {soft}/>'
                + j(f'<rect x="{x}" y="190" width="5" height="16" {full}/>' for x in rng(12, 200, 34)))
    if m == 13:
        return j(f'<rect x="{k * 34}" y="{268 - k * 19}" width="34" height="{22 + k * 19}" {full if k % 2 else soft}/>' for k in rng(6))
    if m == 14:
        x = 66 + r(2, 12)
        return f'<circle cx="{x}" cy="222" r="46" {soft}/><circle cx="{x + 52}" cy="222" r="46" {line(6)}/>'
    if m == 15:
        return j(f'<path d="M{22 + k % 5 * 38} {162 + k // 5 * 32}v18m-9 -9h18" {line(3 + r(k, 5))}/>' for k in rng(20))
    if m == 16:
        pts = [(24 + k % 4 * 50 + r(k, 14) - 7, 172 + k // 4 * 42 + r(k + 3, 16) - 8) for k in rng(12)]
        links = [(k, k + 1) for k in rng(11) if k % 4 != 3 and r(k, 4)] + [(k, k + 4) for k in rng(8) if r(k + 1, 3)] + [(k, k + 5) for k in rng(7) if k % 4 != 3 and not r(k + 5, 3)]
        return (j(f'<path d="M{pts[u][0]} {pts[u][1]}L{pts[v][0]} {pts[v][1]}" {line(2)}/>' for u, v in links)
                + j(f'<circle cx="{x}" cy="{y}" r="{4 + r(k, 5)}" {full}/>' for k, (x, y) in enumerate(pts)))
    if m == 17:
        x = 80 + r(2, 40)
        return (f'<path d="M{x} 290V160" {line(4)}/>' + j(f'<path d="M{x} {278 - k * 24}q{d * 14} -34 {d * 50} -34q{-d * 4} 34 {-d * 50} 34z" {full if (k + (d > 0)) % 2 else soft}/>' for k in rng(4) for d in (-1, 1)))
    if m == 18:
        return f'<circle cx="100" cy="222" r="56" {soft}/><path transform="rotate({r(2, 360)} 100 222)" d="M100 222V166A56 56 0 0 1 148.5 250z" {full}/>'
    if m == 19:
        return j(f'<path d="M{-20 + k * 36} 165l34 57l-34 57" {line(4 + r(k, 8))}/>' for k in rng(6))
    if m == 20:
        return j(f'<rect x="{x - (row % 2) * 25}" y="{160 + row * 22}" width="46" height="18" {full if r(row + x // 50, 3) else soft}/>' for row in rng(6) for x in rng(2, 252, 50))
    if m == 21:
        return j(f'<path transform="translate({88 + r(2, 24)} 222) rotate({r(4, 40)}) scale({k / 6.6:.2f})" d="M-88 6C-92 -50 -30 -66 12 -52S92 -34 82 14S20 62 -28 56S-86 44 -88 6z" fill="none" stroke="{a}" stroke-width="{3 * 6 / k:.1f}"/>' for k in rng(1, 7))
    if m == 22:
        return j(f'<circle cx="{26 + k * 37}" cy="{198 + (k % 2) * 44}" r="27" {line(6)}/>' for k in rng(5))
    if m == 23:
        x = 50 + r(3, 100)
        return f'<path d="M0 290V{214 + r(1, 20)}L200 {176 + r(5, 20)}V290z" {full}/><circle cx="{x}" cy="188" r="17" {soft}/>'
    if m == 24:
        return j(f'<path d="M{x} 290V{150 + r(x, 50)}" {line(5)}/><circle cx="{x}" cy="{150 + r(x, 50)}" r="9" {full}/>' for x in rng(22, 190, 26))
    if m == 25:
        return j(f'<path d="M{6 + k * 39} 290V{216 + r(k, 34)}l16 -22l16 22V290z" {full if k % 2 else soft}/><rect x="{17 + k * 39}" y="262" width="10" height="28" fill="{c}"/>' for k in rng(5))
    if m == 26:
        x = 120 + r(3, 50)
        return j(f'<path transform="translate({k * 11 - 20})" d="M{x} 145C{x - 90} 180 {x + 70} 215 {x - 40} 250S40 280 30 295" {line(4)}/>' for k in rng(5))
    return j(f'<rect transform="rotate({k * 15 + r(1, 15)} 100 222)" x="98" y="162" width="5" height="{26 + (k % 2) * 12}" {full}/>' for k in rng(24)) + f'<circle cx="100" cy="222" r="13" {full}/>'


def cover(b):
    c, i, q = b["colour"], ink(b["colour"]), seed(b["title"])
    ratio = lambda x: (max(light(x), light(c)) + .05) / (min(light(x), light(c)) + .05)
    al = ["#fbbf24", CREAM, "#a78bfa", "#38bdf8", BLACK, "#1d4ed8", "#6d28d9"]
    al = next(x for x in al[q // 11 % 7:] + al if ratio(x) >= 2.2)
    s = pattern(b["motif"], q, al, c)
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
    name = b["author"].split(",")[0].split(" & ")[0].split(" and ")[0].split(" (")[0]
    # A long name goes on to a second line; it is never cut short.
    name = "".join(f'<tspan x="16" dy="{0 if k == 0 else 14}">{E(x)}</tspan>' for k, x in enumerate(textwrap.wrap(name, 30))) if len(name) > 30 else E(name)
    return (f'<svg viewBox="0 0 200 290"><rect width="200" height="290" fill="{c}"/>{s}'
            f'<text x="16" y="{fs + 16}" font-size="{fs}" font-weight="700" fill="{i}">{title}</text>'
            f'<text class="an" x="16" y="{34 + fs * 1.08 * len(lines):.0f}" font-size="11" fill="{i}">{name}</text>'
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
    main = f"""<div class="hero slim"><h1>The Reading Room</h1>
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
