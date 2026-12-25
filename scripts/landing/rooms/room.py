"""The Data Room: a state sheet, questions, every explorer, and the By the numbers block."""
import re

from . import states
from .lib import E, ROOT, fail, js, load

FIRST = "Bihar"  # the state written into the page; a reader picks another
CARDS = re.compile(r"<!-- by-the-numbers:start -->.*?<!-- by-the-numbers:end -->", re.S)
ONES = "no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "x x twenty thirty forty fifty".split()


def word(n):
    return ONES[n] if n < 20 else TENS[n // 10] + (f"-{ONES[n % 10]}" if n % 10 else "")


def number(v, unit, dec):
    whole, _, frac = f"{v:.{dec}f}".partition(".")
    if len(whole) > 3:  # Indian grouping, as the browser writes it
        whole = re.sub(r"(?<=\d)(?=(\d\d)+$)", ",", whole[:-3]) + "," + whole[-3:]
    t = whole + ("." + frac if frac else "")
    return "₹" + t if unit == "₹" else t + unit


def row(r):
    label, unit, vals, india, src, as_of, href, dec = r
    every = list(vals.values()) + ([india] if india is not None else [])
    lo, hi = min(every), max(every)
    at = lambda v: round(7 + (v - lo) / ((hi - lo) or 1) * 386, 1)
    dots = "".join(f'<circle cx="{at(v)}" cy="13" r="4"/>' for k, v in vals.items() if k != FIRST)
    mark = f'<line x1="{at(india)}" x2="{at(india)}" y1="2" y2="24"/>' if india is not None else ""
    me = f'<circle class="me" cx="{at(vals[FIRST])}" cy="13" r="7"/>' if FIRST in vals else ""
    value = f'<span class="fv">{number(vals[FIRST], unit, dec)}</span>' if FIRST in vals else '<span class="fv none">No figure</span>'
    beside = f"India {number(india, unit, dec)}" if india is not None else f"Highest {number(hi, unit, dec)}"
    return (f'<li><a href="{href}"><span class="ftop"><span class="fl">{E(label)}</span>{value}</span>'
            f'<svg class="strip" viewBox="0 0 400 26" aria-hidden="true"><line class="ax" x1="0" x2="400" y1="13" y2="13"/>{dots}{mark}{me}</svg>'
            f'<span class="fs"><span>{beside}</span><span>{E(src)}, {as_of}</span></span></a></li>')


def build():
    src = load("data/explorers.json")
    figures = states.figures()
    line = lambda s: E(s.format(**figures))
    rows = states.sheet()
    ex = src["explorers"]
    by_id = {x["id"]: x for x in ex}
    explorers = [x for x in ex if x.get("kind") != "tracker"]
    want = load("data/counts.json")["data-explorers"]
    if len(explorers) != want or len(ex) != want + 1:
        fail(f"data/counts.json says {want} data explorers and data/explorers.json lists {len(explorers)} beside the scheme tracker")
    for x in ex:
        if not (ROOT / x["url"].lstrip("/")).exists():
            fail(f"data/explorers.json: {x['url']} is not a page")
    options = "".join(f'<option{" selected" if s == FIRST else ""}>{E(s)}</option>' for s in sorted(states.NAMES))
    questions = "".join(f'<li><a href="{by_id[q["explorer"]]["url"]}"><b>{E(q["question"])}</b><span>{line(q["line"])}</span></a></li>' for q in src["questions"])
    topics = "\n".join(
        f"<section><h3>{E(t)}</h3><ul>" + "".join(
            f'<li><a href="{x["url"]}"><b>{E(x["title"].replace(" Explorer", ""))}</b><span>{line(x["line"])}</span><small>{E(x["source"].split(" · ")[0])}</small></a></li>'
            for x in ex if x["topic"] == t) + "</ul></section>"
        for t in dict.fromkeys(x["topic"] for x in ex))
    cards = CARDS.search((ROOT / "explorers.html").read_text(encoding="utf-8"))
    if not cards:
        fail("explorers.html has lost its by-the-numbers markers, which scripts/by-the-numbers/build.py writes between")
    main = f"""<div class="hero"><h1>The Data Room</h1>
<p class="lede">Pick a place and see how its people live, learn, work and wait. Each figure opens the explorer it came from.</p></div>
<div class="sheetbox" id="sheet"><div class="pickst"><label for="stsel">Your state or union territory</label><select id="stsel" autocomplete="off">{options}</select>
<p class="key"><span class="k1"></span> your state <span class="k2"></span> India <span class="k3"></span> every other state</p></div>
<ol class="figs" id="figs">
{chr(10).join(row(r) for r in rows)}
</ol></div>
<h2>Start with a question</h2>
<ul class="qs">{questions}</ul>
<h2>All {want} explorers and the scheme tracker</h2>
<div class="topics">
{topics}
</div>
{cards.group(0)}
<h2>Why one room?</h2>
<p class="note">A single survey is a snapshot. Placed side by side, these {word(want)} follow one life. A child sits in an under-equipped classroom (UDISE+), struggles to read a simple paragraph (ASER), falls further behind the syllabus each year (NAS) and in most cases never reaches college (AISHE). The same child grows into the worker counted by PLFS, the migrant traced in the Census, the resident of a city the LEAP index scores and the voter tallied by the Election Commission. The IHDS shows the caste line still drawn in that household, the Energy explorer shows the power it runs on, and the Happy Planet Index sets the life it gets against what it costs the planet.</p>
<h2>Where the figures come from</h2>
<p class="note">Every explorer draws on the official published survey or, for the LEAP Cities Explorer and the HPI Explorer, on openly published academic datasets (Zenodo, CC BY 4.0, and the Hot or Cool Institute's public data file, cited as it asks). Where a number is derived, such as a district average assembled from official learning-outcome figures, the explorer says so and shows how close it lands to the published total. The Scheme Tracker sets an official government claim beside an official audit finding from the CAG, a parliamentary committee or official data, and cites both.</p>
<p class="note">Everything here is free to use and to teach with, and needs no login. Share a link or pull a chart into a class.</p>"""
    return main, js("room.js", ROWS=rows)
