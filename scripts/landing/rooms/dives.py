"""Deep Dives: the lead review, the grid, the drawn covers and the item list."""
import re

from .lib import E, ROOT, art, fail, img, js, load, plain, text_of

COLOURS = ["#1e3a8a", "#5b21b6", "#1e293b", "#075985", "#3730a3"]
MONTHS = "January February March April May June July August September October November December".split()
KEEP_CAPS = {"India", "Indian", "India's", "South", "Asia", "NFHS-6", "AI", "SEL", "UHC", "Global"}


def readings(d):
    """The reading items of one page, in order: kind, citation and last year in the citation."""
    s = (ROOT / d["url"].lstrip("/")).read_text(encoding="utf-8")
    out = []
    for a in re.findall(r'<article class="dd-item".*?</article>', s, re.S):
        kind = re.search(r'data-t="(\w+)"', a)
        c = re.search(r'class="dd-cite">(.*?)</span>\s*</div>', a, re.S) or re.search(r'class="dd-cite">(.*?)</span>', a, re.S)
        if not c:
            fail(f"{d['url']}: a reading has no citation")
        cite = text_of(c.group(1))
        years = [int(y) for y in re.findall(r"\b(1[789]\d\d|20[012]\d)\b", cite)]
        out.append(dict(kind=kind.group(1) if kind else "article", cite=plain(cite), year=years[-1] if years else None))
    if len(out) != d["reading_count"]:
        fail(f"{d['url']} holds {len(out)} readings and data/deep-dives.json says {d['reading_count']}")
    return out


def sentence(t):
    """Sentence case, keeping names."""
    w = plain(t).split()
    s = " ".join([w[0]] + [x if x.strip(":,") in KEEP_CAPS or x.isupper() else x.lower() for x in w[1:]])
    return s.replace("doesn't", "doesn’t").replace(" & ", " and ")


def cover(d, colour):
    dots, stack = "", {}
    for y, kind in sorted((i["year"], i["kind"]) for i in d["items"] if i["year"]):
        x = round((24 + (max(y, 1950) - 1950) / 77 * 352) / 11)
        stack[x] = stack.get(x, 0) + 1
        fill = "#fbbf24" if kind in ("paper", "book") else "#ffffff" if kind == "dataset" else "#a5c8f5"
        dots += f'<circle cx="{x * 11}" cy="{222 - (stack[x] - 1) * 11}" r="4.6" fill="{fill}"/>'
    lines = [""]
    for w in d["question"].split():
        if len(lines[-1]) + len(w) > 21 and lines[-1]:
            lines.append("")
        lines[-1] = (lines[-1] + " " + w).strip()
    fs = 33 if len(lines) < 4 else 29
    text = "".join(f'<tspan x="24" dy="{0 if i == 0 else fs * 1.08:.0f}">{E(x)}</tspan>' for i, x in enumerate(lines))
    return (f'<svg viewBox="0 0 400 260"><rect width="400" height="260" fill="{colour}"/>'
            f'<text x="24" y="{fs + 14}" font-size="{fs}" font-weight="700" fill="#ffffff">{text}</text>'
            f'<path d="M24 230H376" stroke="#ffffff" stroke-opacity=".5"/>{dots}'
            f'<text class="an" x="24" y="246" font-size="10.5" fill="#ffffff">1950</text>'
            f'<text class="an" x="376" y="246" text-anchor="end" font-size="10.5" fill="#ffffff">2026</text></svg>')


def date(s):
    y, m, d = s.split("-")
    return f"{int(d)} {MONTHS[int(m) - 1]} {y}"


def curator(d):
    return "ImpactMojo editors" if "Editorial" in d["curator"] else d["curator"]


def build():
    src = load("data/deep-dives.json")
    shelves = src["shelves"]
    want = load("data/counts.json")["deep-dives"]
    all_ = sorted(src["deep_dives"], key=lambda d: d["published"])
    if len(all_) != want:
        fail(f"data/counts.json says {want} deep dives and data/deep-dives.json lists {len(all_)}")
    pics = []
    for n, d in enumerate(all_, 1):
        for k in ("question", "shelf"):
            if not d.get(k):
                fail(f"data/deep-dives.json: {d['id']} needs a {k} (the question on its cover, one of the shelves)")
        if d["shelf"] not in shelves:
            fail(f"data/deep-dives.json: {d['id']} is on a shelf called {d['shelf']!r}, which is not in shelves")
        d["n"], d["items"] = n, readings(d)
        pics.append(art("dives", d["id"], cover(d, COLOURS[shelves.index(d["shelf"]) % len(COLOURS)]), 800, 520))
    ol = lambda d: "".join(f"<li>{E(sentence(s))}</li>" for s in d["sections"])
    region = lambda d: "1" if {"india", "south-asia"} & set(d["tags"]) else ""

    lead, lp = all_[-1], pics[-1]
    top = f"""<article class="lead" id="latest" data-t="{E(lead['shelf'])}" data-r="{region(lead)}"><a class="lk" href="{lead['url']}" tabindex="-1" aria-hidden="true">{img(lp, "dc", 800, 520, lazy=False)}</a>
<div class="lm"><p class="kick">Latest, no. {lead['n']}</p><h2><a href="{lead['url']}">{E(sentence(lead['title']))}</a></h2><p class="lede">{E(plain(lead['tagline']))}</p>
<p class="by">{E(curator(lead))}, {date(lead['published'])}. {lead['reading_count']} readings.</p><p class="sw"><b>Start with</b> {E(lead['items'][0]['cite'])}</p></div>
<div class="lr"><h3>In this review</h3><ol>{ol(lead)}</ol></div></article>"""

    def entry(d, pic):
        return f"""<article class="dv" data-t="{E(d['shelf'])}" data-r="{region(d)}"><a class="lk" href="{d['url']}" tabindex="-1" aria-hidden="true">{img(pic, "dc", 800, 520)}</a>
<h3><a href="{d['url']}">{E(sentence(d['title']))}</a></h3><p>{E(plain(d['tagline']))}</p><p class="by">{E(curator(d))}, {date(d['published'])}. {d['reading_count']} readings.</p>
<details><summary>Contents, and where to start</summary><ol>{ol(d)}</ol><p><b>Start with</b> {E(d['items'][0]['cite'])}</p></details></article>"""

    chips = "".join(f'<button type="button" data-dt="{E(t)}" aria-pressed="false">{E(t)}</button>' for t in shelves)
    main = f"""<div class="hero slim"><h1>Deep Dives</h1>
<p class="lede">What to read on a hard question, in what order, and why. Each review sets out the argument, then takes you through the papers, books and data behind it.</p></div>
{top}
<p class="cap dkey">On each cover, one dot is one dated reading, placed at the year it came out. <span class="d1"></span> papers and books <span class="d2"></span> datasets <span class="d3"></span> articles and web pages</p>
<h2>All {len(all_)} reviews</h2>
<div class="chips" role="group" aria-label="Choose a subject"><button type="button" data-dt="" aria-pressed="true">All</button>{chips}<button type="button" data-dt="@region" aria-pressed="false">India and South Asia</button></div>
<p class="cnt" id="dcount" aria-live="polite"></p>
<div class="dgrid">
{chr(10).join(entry(d, p) for d, p in reversed(list(zip(all_, pics))[:-1]))}
</div>
<h2>Curate a Deep Dive</h2>
<p class="note">If you teach, research or practise in development and have a reading list worth sharing, write to us. We work closely with curators on framing, tone and links to our courses.</p>
<p class="go"><a class="btn" href="/contact.html?topic=DeepDive">Pitch a Deep Dive</a></p>"""

    site = "https://www.impactmojo.in"
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "Deep Dives: Curated Reading Lists | ImpactMojo",
          "description": "Themed annotated reading lists from the ImpactMojo team and guest curators, for development researchers and evaluators.",
          "url": f"{site}/deepdives/", "publisher": {"@type": "Organization", "name": "ImpactMojo", "url": site},
          "mainEntity": {"@type": "ItemList", "numberOfItems": len(all_), "itemListElement": [
              {"@type": "ListItem", "position": n, "url": site + d["url"].lower(), "name": plain(d["title"])}
              for n, d in enumerate(src["deep_dives"], 1)]}}
    return main, js("dives.js"), pics, ld
