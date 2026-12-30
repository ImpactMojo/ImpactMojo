#!/usr/bin/env python3
"""Write walkthrough.html, the slide deck for the head of an NGO, a CSR team or
a university department.

Everything in it that can change is read from the place the site keeps it:

  data/counts.json            every number (the file check-counts.py enforces)
  js/site-chrome.js  MENU     the menu groups, their links and names
  js/translate-sarvam.js      the languages of the translation switch
  premium.html                the plans, their prices and what each adds
  products.html               the prices of the files sold one at a time
  workshops.html              the workshop prices
  partnerships.html           the partners
  scripts/landing/flagship.py the course path and its hours
  practice-packs/logframe-building/index.html   the before and after indicator
  data/neet-india.json        the state figures in the drawn chart
  Labs/fieldwork-planner-lab.html               the holidays in the drawn calendar

The pictures in assets/images/walkthrough/ are captures of the site's own pages.
scripts/walkthrough/capture.mjs takes them, runs this script and prints the PDF.

    python3 scripts/build-walkthrough.py          # write walkthrough.html
    python3 scripts/build-walkthrough.py --check  # fail if it or the PDF is stale
    node scripts/walkthrough/capture.mjs          # captures, page and PDF
    node scripts/walkthrough/capture.mjs --pdf    # page and PDF only
"""
import hashlib
import html
import importlib.util
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "scripts"), str(ROOT / "scripts/landing"), str(ROOT / "scripts/brochure")]
OUT = ROOT / "walkthrough.html"
PDF = ROOT / "assets/downloads/impactmojo-walkthrough.pdf"
STAMP = ROOT / "scripts/walkthrough/pdf.json"
SHOTS = "assets/images/walkthrough"
TITLE = "ImpactMojo for your organisation"
DESC = ("Fifteen slides for the head of an NGO, a CSR team or a university department: what staff can "
        "learn and make on ImpactMojo, what is free, and what a plan or a workshop costs.")
E = html.escape


def text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def fail(msg):
    raise SystemExit(f"[walkthrough] {msg}")


# ------------------------------------------------------------------ sources
C = json.loads((ROOT / "data/counts.json").read_text(encoding="utf-8"))


def n(key):
    if key not in C:
        fail(f"data/counts.json has no '{key}'")
    return C[key]


def read_menu():
    src = (ROOT / "js/site-chrome.js").read_text(encoding="utf-8")
    m = re.search(r"var MENU = (\[[\s\S]*?\]\]\]\s*\]);", src)
    if not m:
        fail("could not find MENU in js/site-chrome.js")
    groups = []
    for g in re.finditer(r"\['([^']+)', \[([\s\S]*?)\]\]", m.group(1)):
        links = re.findall(r"\['([^']+)', '([^']+)', '([^']+)'", g.group(2))
        groups.append((html.unescape(g.group(1)), [(h, html.unescape(l), html.unescape(d)) for h, l, d in links]))
    if len(groups) < 4 or any(not ls for _, ls in groups):
        fail("MENU in js/site-chrome.js did not parse into groups of links")
    return groups


def read_langs():
    src = (ROOT / "js/translate-sarvam.js").read_text(encoding="utf-8")
    block = re.search(r"var LANGS = \{([\s\S]*?)\};", src)
    if not block:
        fail("could not find LANGS in js/translate-sarvam.js")
    return [m.group(2) for m in re.finditer(r"\b(\w\w): \{ label: \"[^\"]+\", native: \"([^\"]+)\"", block.group(1))
            if m.group(1) != "en"]


def read_tiers():
    src = (ROOT / "premium.html").read_text(encoding="utf-8")
    tiers = []
    for t in re.finditer(r'<div class="tier [^"]*">([\s\S]*?)<a href="#detail-', src):
        b = t.group(1)
        name = text(re.search(r'<div class="tname">(.*?)</div>', b).group(1))
        tag = text(re.search(r'<div class="ttag">(.*?)</div>', b).group(1))
        price = text(re.search(r'<div class="price">(.*?)</div>', b, re.S).group(1)).replace("₹ ", "₹")
        annual = text(re.search(r'<div class="annual">(.*?)</div>', b).group(1))
        feats = [text(f) for f in re.findall(r"<li[^>]*>(.*?)</li>", b, re.S)]
        tiers.append(dict(name=name, tag=tag, price=price, annual=annual, feats=feats))
    if len(tiers) < 3:
        fail(f"premium.html: expected the tier cards, found {len(tiers)}")
    return tiers


def read_products():
    src = (ROOT / "products.html").read_text(encoding="utf-8")
    parts = re.split(r'<h2 class="anchor">', src)[1:]
    out = []
    for p in parts:
        head = text(p.split("</h2>", 1)[0])
        items = re.findall(r'<div class="dl">([\s\S]*?)</a></div>', p)
        if not items:
            continue
        prices = sorted({int(x.replace(",", "")) for it in items
                         for x in re.findall(r"₹([\d,]+)", html.unescape(re.sub(r"<s>.*?</s>", "", it)))})
        count = len(items)
        if "101" in head:  # one card stands for the notes to every 101 deck
            count = len(json.loads((ROOT / "data/course-notes-101.json").read_text(encoding="utf-8")))
        out.append(dict(name=head, count=count, prices=prices))
    if not out:
        fail("products.html: no product sections found")
    return out


def read_partners():
    src = (ROOT / "about.html").read_text(encoding="utf-8")
    body = text(src)
    names = [p for p in ("Populi", "India Institute", "PinPoint Ventures") if p in body]
    if not names:
        fail("about.html names none of the partners this deck describes")
    return names


def link_ok(href):
    """A link in the deck must point at a page that exists."""
    if href.startswith(("http", "mailto:")):
        return True
    p = href.split("#")[0].split("?")[0]
    if p in ("", "/"):
        return True
    # An address that _redirects sends to another site, such as /brochure.
    rows = [r.split() for r in (ROOT / "_redirects").read_text(encoding="utf-8").splitlines()]
    if any(len(r) > 1 and r[0] == p and r[1].startswith("https://") for r in rows):
        return True
    cand = [ROOT / p.lstrip("/")]
    if p.endswith("/"):
        cand = [ROOT / p.lstrip("/") / "index.html"]
    elif not p.endswith(".html"):
        cand += [ROOT / (p.lstrip("/") + ".html"), ROOT / p.lstrip("/") / "index.html"]
    low = {str(c).lower() for c in cand}
    return any(c.exists() for c in cand) or any(
        str(f).lower() in low for f in ROOT.glob(p.lstrip("/").split("/")[0] + "*"))


# ------------------------------------------------------------------ drawings
def neet_dots():
    """Women aged 15 to 29 not in work, study or training, one dot a state."""
    rows = json.loads((ROOT / "data/neet-india.json").read_text(encoding="utf-8"))["rates"]["usual"]["Rural+Urban"]["Female"]
    v = {k: r[1] for k, r in rows.items() if k != "all India"}
    india = rows["all India"][1]
    lo, hi = min(v, key=v.get), max(v, key=v.get)

    def x_of(t):
        return 20 + t / 60 * 1120
    placed = []
    for k, t in sorted(v.items(), key=lambda z: z[1]):
        x, y, s = x_of(t), 0, 0
        while any((x - a) ** 2 + (y - b) ** 2 < 30 ** 2 for a, b in placed):
            s += 1
            y = ((s + 1) // 2) * 7 * (1 if s % 2 else -1)
        placed.append((x, y))
    top, low = min(y for _, y in placed) - 14, max(y for _, y in placed) + 14
    ends = {x_of(v[lo]), x_of(v[hi])}
    dots = "".join(f'<circle class="{"end" if x in ends else "dot"}" cx="{x:.0f}" cy="{y:.0f}" r="12.5"/>' for x, y in placed)
    axis = "".join(f'<text class="ax" x="{x_of(t):.0f}" y="{low + 46:.0f}" text-anchor="middle">{t}%</text>' for t in range(0, 61, 10))
    ix = x_of(india)
    svg = (f'<svg class="dots" viewBox="0 {top - 62:.0f} 1180 {low - top + 120:.0f}" role="img" aria-label="One dot for each state and union territory. '
           f'{E(lo)} is lowest at {v[lo]:.0f} per cent, {E(hi)} is highest at {v[hi]:.0f} per cent, and India as a whole is at {india:.0f} per cent.">'
           f'<path class="base" d="M20 {low + 14:.0f}H1140"/>{axis}{dots}<path class="ind" d="M{ix:.0f} {top - 22:.0f}V{low + 14:.0f}"/>'
           f'<text class="lab" x="{ix:.0f}" y="{top - 32:.0f}" text-anchor="middle">India {india:.0f}%</text>'
           f'<text class="lab e" x="{x_of(v[lo]):.0f}" y="-30" text-anchor="middle">{E(lo)} {v[lo]:.0f}%</text>'
           f'<text class="lab e" x="{x_of(v[hi]) + 20:.0f}" y="-30" text-anchor="middle">{E(hi)} {v[hi]:.0f}%</text></svg>')
    return svg, len(v), lo, v[lo], hi, v[hi], india


def calendar():
    """March 2027 in the Fieldwork Planner; 1 March is a Monday."""
    hol = {int(d) for d in re.findall(r"\['2027-03-(\d\d)','[^']+',1,1\]", (ROOT / "Labs/fieldwork-planner-lab.html").read_text(encoding="utf-8"))}
    if not hol:
        fail("no March 2027 holidays found in the Fieldwork Planner")
    s = "".join(f'<text class="wd" x="{i * 92 + 42}" y="22" text-anchor="middle">{d}</text>' for i, d in enumerate("Mon Tue Wed Thu Fri Sat Sun".split()))
    for d in range(1, 32):
        c, r = (d - 1) % 7, (d - 1) // 7
        k = "h" if d in hol else "w" if 4 <= d <= 20 and c != 6 else "o"
        s += f'<rect class="{k}" x="{c * 92}" y="{r * 72 + 38}" width="84" height="64" rx="6"/><text class="{k}t" x="{c * 92 + 42}" y="{r * 72 + 78}" text-anchor="middle">{d}</text>'
    days = sum(1 for d in range(4, 21) if (d - 1) % 7 != 6 and d not in hol)
    return (f'<svg class="cal" viewBox="0 0 636 392" role="img" aria-label="March 2027. Fieldwork runs from 4 to 20 March on {days} days, '
            f'leaving out Sundays and the holiday on {min(hol)} March.">{s}</svg>'), days, min(hol)


def paper(x, y, rot, fill, body, w=250, h=330):
    return (f'<g transform="translate({x} {y}) rotate({rot} {w / 2} {h / 2})"><rect class="sh" x="7" y="9" width="{w}" height="{h}" rx="5"/>'
            f'<rect class="pp" width="{w}" height="{h}" rx="5"/><rect width="{w}" height="12" rx="5" fill="{fill}"/>{body}</g>')


def lines(x, y, widths, gap=15):
    return "".join(f'<rect class="ln" x="{x}" y="{y + i * gap}" width="{w}" height="6" rx="3"/>' for i, w in enumerate(widths))


def desk():
    grid = "".join(f'<rect class="cell" x="{20 + c * 54}" y="{88 + r * 52}" width="48" height="44" rx="2"/>' for r in range(4) for c in range(4))
    ticks = "".join(f'<rect class="box" x="22" y="{96 + i * 38}" width="18" height="18" rx="3"/>{lines(52, 102 + i * 38, [w])}' for i, w in enumerate((160, 130, 168, 110, 150)))
    bars = "".join(f'<rect x="{26 + i * 42}" y="{290 - h}" width="28" height="{h}" fill="#5B21B6" opacity="{.45 + i * .11:.2f}"/>' for i, h in enumerate((44, 78, 62, 118, 150)))

    def t(s):
        return "".join(f'<text class="pt" x="20" y="{44 + i * 22}">{l}</text>' for i, l in enumerate(s.split("|")))
    return ('<svg class="desk" viewBox="0 0 800 640" aria-hidden="true">'
            + paper(40, 20, -5, "#1D4ED8", t("Logframe") + grid)
            + paper(300, 0, 3, "#5B21B6", t("CSR impact|assessment") + lines(20, 88, (200, 170)) + bars)
            + paper(170, 275, 4, "#0369A1", t("Survey plan|and budget") + lines(20, 90, (110, 130, 96, 124, 104, 118, 90), 28)
                    + "".join(f'<rect class="ln d" x="180" y="{90 + i * 28}" width="{w}" height="6" rx="3"/>' for i, w in enumerate((50, 42, 50, 36, 50, 44, 50))))
            + paper(470, 255, -4, "#047857", t("Course outline") + ticks) + '</svg>')


def table_for_six():
    """A workshop table seen from above: six people, six sheets, one plan."""
    seats = [(200, 78), (400, 62), (600, 78), (200, 402), (400, 418), (600, 402)]
    shirt = ["#1D4ED8", "#7C3AED", "#0E7490", "#B45309", "#BE185D", "#15803D"]
    hair = ["#1C1917", "#292524", "#44403C", "#1C1917", "#292524", "#1C1917"]
    s = '<ellipse class="tb" cx="400" cy="240" rx="320" ry="130"/><ellipse class="tt" cx="400" cy="234" rx="312" ry="124"/>'
    for i, (x, y) in enumerate(seats):
        up = 1 if y < 240 else -1
        s += (f'<g transform="translate({x} {y})"><ellipse cx="0" cy="0" rx="54" ry="27" fill="{shirt[i]}"/>'
              f'<path d="M-40 {6 * up}Q-34 {52 * up} -14 {58 * up}M40 {6 * up}Q34 {52 * up} 14 {58 * up}" stroke="{shirt[i]}" stroke-width="15" stroke-linecap="round" fill="none"/>'
              f'<circle cx="0" cy="{-3 * up}" r="23" fill="{hair[i]}"/></g>')
        s += f'<rect class="pp" x="{x - 25}" y="{y + (62 if up > 0 else -98)}" width="50" height="36" rx="3" transform="rotate({(i % 3 - 1) * 5} {x} {y})"/>'
    plan = "".join(f'<rect x="{318 + i * 58}" y="222" width="46" height="26" rx="4" fill="{c}"/>' for i, c in enumerate(("#93C5FD", "#C4B5FD", "#A7F3D0")))
    arrows = "".join(f'<path d="M{364 + i * 58} 235h12" stroke="#475569" stroke-width="3"/>' for i in range(2))
    return ('<svg class="six" viewBox="0 0 800 480" role="img" aria-label="Six people around one table, seen from above, with a plan in the middle.">'
            + s + '<rect class="pp" x="300" y="206" width="200" height="58" rx="5"/>' + plan + arrows + '</svg>')


# ------------------------------------------------------------------ slides
import flagship  # noqa: E402  the course titles, links and hours
from qr import ROWS  # noqa: E402

MENU = read_menu()
LANGS = read_langs()
TIERS = read_tiers()
PRODUCTS = read_products()
PARTNERS = read_partners()
BY_HREF = {h: l for _, ls in MENU for h, l, _ in ls}
LINKS = []


def a(href, label):
    LINKS.append(href)
    return f'<a href="{E(href)}">{label}</a>'


def m(href, label=None):
    """A link to a page in the menu. Fails if the menu no longer has it."""
    if href not in BY_HREF:
        fail(f"MENU in js/site-chrome.js no longer links {href}, and the deck does")
    return a(href, E(label or BY_HREF[href]))


def shot(name, alt, w=1600, h=1000):
    """A capture, in the light and the dark theme."""
    out = ""
    for theme in ("light", "dark"):
        p = ROOT / SHOTS / f"{name}-{theme}.webp"
        if not p.exists():
            fail(f"{SHOTS}/{p.name} is missing. Run node scripts/walkthrough/capture.mjs")
        v = hashlib.sha256(p.read_bytes()).hexdigest()[:8]
        out += (f'<img class="s-{theme}" src="/{SHOTS}/{p.name}?v={v}" width="{w}" height="{h}" loading="lazy" decoding="async" alt="{E(alt)}">')
    return f'<span class="shot">{out}</span>'


def rupees(rel, pattern, what):
    f = re.search(pattern, html.unescape((ROOT / rel).read_text(encoding="utf-8")))
    if not f:
        fail(f"{rel}: could not find {what}")
    return f.group(1)


def words(k):
    w = "zero one two three four five six seven eight nine ten eleven twelve".split()
    return w[k] if k < len(w) else str(k)


def slides():
    S = []

    def add(sid, short, cls, body):
        S.append((sid, short, cls, body))

    # 1
    add("start", "ImpactMojo", "s-title", f'''<div class="tx"><h1>ImpactMojo for <mark>your organisation</mark></h1>
<p class="lead">Free courses, working tools and public data for people who run, fund and study development programmes in South Asia.</p></div>
<div class="pic">{shot("home", "The ImpactMojo home page, with a search box and three groups of pages: learn a method, find a tool and look up the data.")}</div>''')

    # 2
    add("work", "The work", "s-desk", f'''<div class="pic">{desk()}</div>
<div class="tx"><h2>The work runs on documents that take training to write</h2>
<p>A funder asks for a logframe. A finance team asks what a survey will cost. A department needs a course outline before the term starts.</p>
<p>Some of it is law. An Indian company with an average CSR obligation of ₹10 crore or more must have an independent agency assess each project of ₹1 crore or more, once it has been complete for a year.</p>
<p class="src">Rule 8(3) of the CSR Rules, explained in {a("/law-guides/csr-law-social-sector.html", "our guide to CSR law")}.</p></div>''')

    # 3
    say = {"Tools": "Make the document you were asked for.", "Read": "Get through a book or a debate with help.",
           "Data": "Find a figure and see where it came from.", "Learn": "Study a method at your own pace."}
    groups = {g: ls for g, ls in MENU}
    for g in say:
        if g not in groups:
            fail(f"MENU has no group called {g}")
    cols = "".join(f'<section class="st st-{g.lower()}"><h3>{g}</h3><p>{say[g]}</p><ul>'
                   + "".join(f"<li>{m(h)}</li>" for h, _, _ in groups[g]) + "</ul></section>"
                   for g in sorted(say, key=lambda g: (len(groups[g]), list(say).index(g))))
    add("library", "What it is", "s-stair", f'''<div class="tx"><h2>Courses, tools, data and reading in one place</h2>
<p>Staff can study a method, use it and check a figure, all in the browser.</p></div>
<div class="stair">{cols}</div>''')

    # 4
    FC = flagship.courses()
    if len(FC) != n("flagship-courses"):
        fail("the flagship courses and data/counts.json disagree")
    name, steps = flagship.PATHS[0]
    total = sum(FC[k]["hours"] for k, _ in steps)
    path = "".join(f'<li><span class="mo"><img src="/assets/images/products/notes-{k}.webp" width="600" height="800" loading="lazy" decoding="async" alt=""></span><span><b>{a(FC[k]["url"], E(FC[k]["title"].split(":")[0]))}</b><span>{E(why)}</span><small>{FC[k]["hours"]} hours</small></span></li>' for k, why in steps)
    add("courses", "Courses", "s-path", f'''<div class="tx"><h2>A programme manager can start with these four courses</h2>
<p>Together they take about {total} hours. The library has {n("flagship-courses")} {m("/courses/", "flagship courses")} and {n("foundational-courses")} {m("/101-courses/", "short ones")}, and finishing one earns a free certificate.</p></div>
<ol class="path">{path}</ol>''')

    # 5
    cal, days, hday = calendar()
    add("tools", "Tools", "s-plan band", f'''<div class="pic">{cal}<p class="key"><span class="k w"></span>Fieldwork <span class="k h"></span>Public holiday</p></div>
<div class="tx"><h2>Plan a household survey and see what it will cost</h2>
<p>This survey starts on 4 March 2027 and ends on 20 March. The Fieldwork Planner gives it {days} working days, because it leaves out the Sundays and the holiday on {hday} March.</p>
<p>It also warns you about the monsoon and adds up the cost in rupees. It is one of {n("labs")} tools in the {m("/Labs/")}. All of them are free, and so is exporting the work.</p>
<p>{a("/Labs/fieldwork-planner-lab.html", "Open the Fieldwork Planner")}</p></div>''')

    # 6
    src = (ROOT / "practice-packs/logframe-building/index.html").read_text(encoding="utf-8")
    bad = re.search(r"<strong>Bad:</strong>\s*(?:&quot;|\")(.+?)(?:&quot;|\")", src)
    good = re.search(r"<strong>Good:</strong>\s*(?:&quot;|\")(.+?)(?:&quot;|\")", src)
    if not bad or not good:
        fail("the before and after indicator is gone from the logframe Practice Pack")
    add("practice", "Practice", "s-ink", f'''<h2>One indicator, before and after a Practice Pack</h2>
<p class="was"><span>{E(text(bad.group(1)))}</span></p>
<p class="now">{E(text(good.group(1)))}</p>
<p class="src">The figures are hypothetical. There are {n("practice-packs")} {m("/practice-packs/")}, and each one ends with a finished document for your own programme.</p>''')

    # 7
    dots, k, lo, lov, hi, hiv, ind = neet_dots()
    add("data", "Data", "s-dots", f'''<div class="tx"><h2>In {E(hi)}, {hiv:.0f}% of young women are not working, studying or training</h2>
<p>In {E(lo)} it is {lov:.0f}%. The {m("/explorers.html")} has {n("data-explorers")} explorers like the one behind this chart, on schools, nutrition, work, prisons and air. Each names its source, so a figure can go straight into a proposal.</p></div>
<div class="pic">{dots}</div>
<p class="src">Women aged 15 to 29. Each dot is a state or union territory of India. Source: Periodic Labour Force Survey, 2025, in the {a("/neet.html", "NEET Explorer")}.</p>''')

    # 8
    add("law", "Law", "s-law", f'''<div class="pic">{shot("law", "The law guides page, with the time limits the law sets and the filing dates coming up.")}</div>
<div class="tx"><h2>Know which form is due and what the law asks</h2>
<p>{words(n("law-guides")).capitalize()} {m("/law-guides/")} explain the law for people who run programmes. Eight cover India: foreign funding, CSR, workplace harassment, child protection, disability, information, land and running an NGO. One covers Nepal.</p>
<p>They list the steps and the dates. They do not replace advice from a lawyer.</p></div>''')

    # 9
    add("reading", "Reading", "s-shelf", f'''<div class="pic">{shot("shelf", "A shelf of reading companions, with drawn covers for six books.", 1600, 540)}</div>
<div class="tx"><h2>Read the book the meeting is about</h2>
<p>There are {n("reading-companions")} {m("/BookSummaries/")} to books and papers, with evidence from South Asia beside each argument.</p>
<p>{n("deep-dives")} {a("/DeepDives/", "Deep Dives")} give an annotated reading list on one question, and {n("handouts")} {m("/handouts.html", "handouts")} can be printed for a session.</p></div>''')

    # 10
    add("teaching", "Teaching", "s-teach", f'''<div class="tx"><h2>Teach with slides that are already made</h2>
<dl><div><dt>{m("/101-courses/", "Slide decks")}</dt><dd>{n("foundational-courses")} decks of about a hundred slides, on one topic each.</dd></div>
<div><dt>{a("/facilitator-kits/", "Facilitator kits")}</dt><dd>{words(n("facilitator-kits")).capitalize()} sessions of 45 minutes for up to 30 people, which you can edit.</dd></div>
<div><dt>{a("/lms-export.html", "LMS Export")}</dt><dd>Puts a course into Moodle, Canvas or Blackboard.</dd></div>
<div><dt>{a("/gradebook.html", "Gradebook")}</dt><dd>Turns a folder of student work into one marks file on your own computer.</dd></div></dl>
<p>{a("/teach.html", "Teach with ImpactMojo")} matches the courses to syllabi.</p></div>
<div class="pic fan">{shot("deck-1", "A slide from the Survey Design course, on the order of a questionnaire.", 1280, 880)}{shot("deck-2", "A slide from the Causal Inference course, on a cycle scheme for girls in Bihar.", 1280, 880)}</div>''')

    # 11
    bill = [(f"{n('courses')} courses, with certificates", "/courses/"), (f"{n('labs')} Free Studio tools, with export", "/Labs/"),
            (f"{n('games')} games and simulations", "/game-library.html"), (f"{n('data-explorers')} data explorers", "/explorers.html"),
            (f"{n('reading-companions')} reading companions", "/BookSummaries/"), (f"{n('handouts')} handouts", "/handouts.html"),
            (f"{n('law-guides')} law guides", "/law-guides/")]
    rows = "".join(f"<tr><th scope=\"row\">{m(h, t)}</th><td>₹0</td></tr>" for t, h in bill)
    add("free", "What is free", "s-free", f'''<div class="tx"><h2>Most of the library is <mark>free for everyone</mark></h2>
<p>There is no trial period, and all of your staff can use it. Most pages open without an account. A free account keeps a person's progress and certificates.</p>
<p>The content is released under CC BY-NC-ND 4.0. You may share it unchanged, with credit, for any purpose that is not commercial.</p></div>
<div class="pic"><table class="bill"><caption>Bill for one organisation</caption><tbody>{rows}</tbody><tfoot><tr><th scope="row">Total</th><td>₹0</td></tr></tfoot></table></div>''')

    # 12
    adds = {"Practitioner": f"Opens all {n('practice-packs')} Practice Packs in full, and exports from the Research Question Builder and the ToR Builder.",
            "Professional": "Adds export from the interview coding, code conversion and AI strategy tools.",
            "Team Plan": "Gives every member Professional, and gives you a dashboard of who has finished what."}
    paid = [t for t in TIERS if "₹" in t["price"]]
    if [t["name"] for t in paid] != list(adds):
        fail("the paid plans on premium.html have changed: " + ", ".join(t["name"] for t in paid))
    tr = ""
    for t in paid:
        amount = re.search(r"₹\s?([\d,]+)", t["price"]).group(1)
        year = re.search(r"₹\s?([\d,]+)\s?/year", t["annual"])
        unit = "a person a month" if "user" in t["price"] else "a month"
        tr += (f'<div class="pl"><h3>{E(t["name"].replace(" Plan", ""))}</h3><p>{adds[t["name"]]}</p>'
               f'<p class="amt"><b>₹{amount}</b> {unit}{f"<small>or ₹{year.group(1)} a year</small>" if year else "<small>yearly price on request</small>"}</p></div>')
    once = [p for p in PRODUCTS if p["prices"] and not re.search(r"organisation|Program", p["name"])]
    lowest, highest = min(min(p["prices"]) for p in once), max(max(p["prices"]) for p in once)
    add("plans", "Plans", "s-plans band2", f'''<div class="tx"><h2>What a paid plan adds</h2>
<p>A plan pays for the exports and the team dashboard, and it helps keep everything else free. {m("/premium.html", "Compare the plans")}</p></div>
<div class="pls">{tr}</div>
<p class="src">Course notes, templates and workbooks are also {a("/products.html", "sold one at a time")}, from ₹{lowest} to ₹{highest} a file. A file is bought once and is yours to keep.</p>''')

    # 13
    std = rupees("workshops.html", r"Standard - ₹([\d,]+) per cohort", "the standard workshop price")
    adv = rupees("workshops.html", r"Advanced - ₹([\d,]+) per cohort", "the advanced workshop price")
    if not re.search(r"up to (six|6) people", text((ROOT / "workshops.html").read_text(encoding="utf-8"))):
        fail("workshops.html no longer says a workshop is for up to six people")
    each = f"{int(std.replace(',', '')) // 6:,}"
    add("workshop", "Workshops", "s-shop", f'''<div class="pic">{table_for_six()}</div>
<div class="tx"><h2>Bring six people and one subject, for three days</h2>
<p class="big">₹{std} <span>for the whole group</span></p>
<p>With six people that is ₹{each} each. In the {m("/workshops.html", "research methods workshop")}, every person drafts a study of their own and presents it on the third afternoon.</p>
<p>An advanced workshop is ₹{adv}. It can include Stata or R, and it comes with mentoring afterwards.</p></div>''')

    # 14
    names = json.loads((ROOT / "scripts/walkthrough/names.json").read_text(encoding="utf-8"))
    langs = "<span>English</span>" + "".join(
        f'<svg viewBox="-20 -960 {names[l]["w"] + 40} 1340" style="width:{(names[l]["w"] + 40) / 1000:.2f}em" role="img" aria-label="{E(l)}"><path d="{names[l]["d"]}"/></svg>'
        if l in names else f"<span>{E(l)}</span>" for l in LANGS)
    who = text((ROOT / "about.html").read_text(encoding="utf-8"))
    for need in ("Development economist (PhD)", "15+ years", "Honorary Technical Lead"):
        if need not in who:
            fail(f"about.html no longer says '{need}'")
    link = {"Populi": "Populi advises on monitoring and evaluation", "India Institute": "India Institute on measurement",
            "PinPoint Ventures": "PinPoint Ventures is the sponsor"}
    add("people", "Who makes it", "s-who", f'''<div class="tx"><h2>Practitioners write and run it</h2>
<p>A development economist with a PhD leads the courses. A colleague with more than 15 years in education leads the learning programmes, and an honorary technical lead looks after the tools. {m("/about.html", "Meet the team")}</p>
<p>{", ".join(link[p] for p in PARTNERS[:-1])}, and {link[PARTNERS[-1]]}. {m("/about.html#partnerships", "Read about the partnerships")}</p></div>
<div class="pic"><p class="langs" translate="no">{langs}</p><p class="src">Pages can be read in these {words(len(LANGS) + 1)} languages. The translations are made by machine, so check a term against the English page before you quote it.</p></div>''')

    # 15
    size = len(ROWS)
    d = "".join(f"M{x} {y}h1v1h-1z" for y, r in enumerate(ROWS) for x, c in enumerate(r) if c == "1")
    qr = (f'<svg class="qr" viewBox="-3 -3 {size + 6} {size + 6}" role="img" aria-label="QR code for the ImpactMojo home page">'
          f'<rect x="-3" y="-3" width="{size + 6}" height="{size + 6}" fill="#fff"/><path fill="#0F172A" shape-rendering="crispEdges" d="{d}"/></svg>')
    add("begin", "How to start", "s-begin band", f'''<div class="tx"><h2>Pick one person and one task this week</h2>
<ol><li><b>Choose a document that is due.</b> {m("/Labs/", "The Free Studio")} lists its tools by what you need to make.</li>
<li><b>Ask one person to try it.</b> They need a browser and no account.</li>
<li><b>Write to us about the rest of the team.</b> We answer questions about plans, workshops and teaching at {a("mailto:hello@impactmojo.in", "hello@impactmojo.in")}.</li></ol>
<p class="scan">To show this to a colleague, {a("/" + str(PDF.relative_to(ROOT)), "download the slides as a PDF")}.</p></div>
<div class="pic">{qr}<p class="scan">Scan the code to open ImpactMojo on a phone.</p><p class="addr">www.impactmojo.in</p></div>''')
    return S


CSS = (ROOT / "scripts/walkthrough/deck.css").read_text(encoding="utf-8")
JS = (ROOT / "scripts/walkthrough/deck.js").read_text(encoding="utf-8")


def stamped(rel):
    """An asset address with the hash scripts/stamp-assets.py uses."""
    return f"/{rel}?v={hashlib.md5((ROOT / rel).read_bytes()).hexdigest()[:8]}"


def build():
    S = slides()
    bad = sorted({h for h in LINKS if not link_ok(h)})
    if bad:
        fail("links to pages that do not exist: " + ", ".join(bad))
    body = "\n".join(f'<section class="slide {cls}" id="{sid}" aria-label="{E(short)}"><div class="in">{b}</div></section>' for sid, short, cls, b in S)
    dots = "".join(f'<a href="#{sid}"><span>{E(short)}</span></a>' for sid, short, _, _ in S)
    pdf = "/" + str(PDF.relative_to(ROOT))
    out = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{TITLE} | ImpactMojo</title>
<meta name="description" content="{E(DESC)}">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/images/favicon-32x32.png">
<link rel="stylesheet" href="{stamped("css/fonts.css")}">
<link rel="stylesheet" href="{stamped("css/site-chrome.css")}">
<script src="{stamped("js/theme.js")}"></script>
<style>
{CSS}</style>
</head>
<body>
<main id="main-content">
<div class="deck" id="deck">
<div class="run" id="run" tabindex="0" role="region" aria-label="Slides">
{body}
</div>
<nav class="ctl" aria-label="Slides"><button type="button" id="prev">Back</button><div class="trail">{dots}<svg class="plane" id="plane" viewBox="0 0 28 28" aria-hidden="true"><path d="M26 3 3 12l8 4 4 9z"/><path d="m11 16 6-5"/></svg></div>
<p class="where" id="where" aria-live="polite"></p><button type="button" id="next">Next</button><button type="button" id="full" hidden>Full screen</button><a class="pdf" href="{pdf}" download>Download PDF</a></nav>
</div>
</main>
<script>
{JS}</script>
<script src="{stamped("js/ga-load.js")}" defer></script>
<script src="{stamped("js/translate-sarvam.js")}" defer></script>
<script src="{stamped("js/site-chrome.js")}" defer></script>
</body>
</html>
'''
    # What the PDF shows: the slides and their styles, and nothing around them.
    mark = hashlib.sha256((body + CSS).encode("utf-8")).hexdigest()[:16]
    spec = importlib.util.spec_from_file_location("build_social_tags", ROOT / "scripts/build-social-tags.py")
    share = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(share)
    return share.apply("walkthrough.html", out), len(S), mark


def main():
    out, total, mark = build()
    if "--mark" in sys.argv:
        print(mark)
        return
    if "--check" in sys.argv:
        cur = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if cur != out:
            fail("walkthrough.html is stale. Run node scripts/walkthrough/capture.mjs --pdf and commit the result.")
        made = json.loads(STAMP.read_text(encoding="utf-8")) if STAMP.exists() else {}
        if not PDF.exists() or made.get("slides") != mark or made.get("pdf") != hashlib.sha256(PDF.read_bytes()).hexdigest()[:16]:
            fail("the walkthrough PDF does not match the slides. Run node scripts/walkthrough/capture.mjs --pdf and commit the result.")
        print(f"PASS - walkthrough.html and its PDF are current ({total} slides)")
        return
    OUT.write_text(out, encoding="utf-8")
    print(f"wrote walkthrough.html ({total} slides, {len(out) // 1024} KB)")


if __name__ == "__main__":
    main()
