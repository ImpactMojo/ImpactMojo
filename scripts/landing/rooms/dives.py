"""Deep Dives: every question in large type, and the reading path behind each one.

The questions, blurbs and the three sentences of each path are in
data/deep-dives.json. The readings, the parts and the minutes come from the pages."""
import math
import re

from .lib import E, ROOT, fail, js, load, plain, text_of

MONTHS = "January February March April May June July August September October November December".split()
KEEP_CAPS = {"India", "Indian", "India's", "South", "Asia", "NFHS-6", "AI", "SEL", "UHC", "Global"}
# One flat colour for each subject, in the order of "shelves" in the data file.
BANDS = ["blue", "green", "violet", "amber", "slate"]
STEPS = ["First", "Then", "If you have more time"]
WORDS_A_MINUTE = 200
SHOWN = 5


def sentence(t):
    """Sentence case, keeping names."""
    w = plain(t).split()
    s = " ".join([w[0]] + [x if x.strip(":,") in KEEP_CAPS or x.isupper() else x.lower() for x in w[1:]])
    return s.replace("doesn't", "doesn’t").replace(" & ", " and ")


def short(cite):
    """Author, title and year, without the publisher."""
    years = re.findall(r"\b(1[789]\d\d|20[012]\d)\b", cite)
    s = plain(cite).replace(" & ", " and ")
    cut = re.split(r" \((?!eds?\.\)|PLFS|NFHS)", s)[0].rstrip(" ,.")
    cut = cut if len(cut) > 28 else s
    # A long tail after a quoted title is the journal or the publisher.
    m = re.match(r'(.*?["”])[,.]? .{12,}$', cut)
    if m and len(m.group(1)) > 28:
        cut = m.group(1)
    if len(cut) > 170:
        cut = cut[:165].rsplit(" ", 1)[0].rstrip(" ,") + "…"
    cut = re.sub(r'(^|[\s(])"', r"\1“", cut).replace('"', "”").replace("'", "’")
    cut = cut.replace(",”", "”")
    return cut if not years or years[-1] in cut else f"{cut}, {years[-1]}"


def parts(d):
    """The page's own parts, in order: title, readings and the words we wrote in each."""
    s = (ROOT / d["url"].lstrip("/")).read_text(encoding="utf-8")
    out = []
    for b in re.split(r'<section[^>]*class="dd-section"|<div[^>]*class="dd-section"', s)[1:]:
        b = re.split(r"</section>", b)[0]
        title = re.search(r'class="dd-section-title"[^>]*>(.*?)</h', b, re.S)
        items = []
        for a in re.findall(r'<article class="dd-item".*?</article>', b, re.S):
            kind = re.search(r'data-t="(\w+)"', a)
            c = re.search(r'class="dd-cite">(.*?)</span>\s*</div>', a, re.S) or re.search(r'class="dd-cite">(.*?)</span>', a, re.S)
            if not c:
                fail(f"{d['url']}: a reading has no citation")
            items.append((kind.group(1) if kind else "article", short(text_of(c.group(1)))))
        prose = " ".join(text_of(p) for p in re.findall(r"<p\b[^>]*>(.*?)</p>", b, re.S))
        out.append(dict(title=text_of(title.group(1)), items=items, words=len(prose.split())))
    n = sum(len(p["items"]) for p in out)
    if n != d["reading_count"]:
        fail(f"{d['url']} holds {n} readings and data/deep-dives.json says {d['reading_count']}")
    return out


def legs(p):
    """First is the opening part. The last part, or parts, wait until there is more time."""
    n = len(p)
    cut = n - 1 if n in (4, 6) else n - 2 if n == 5 else n - 3
    return [p[:1], p[1:cut], p[cut:]]


def date(s):
    y, m, d = s.split("-")
    return f"{int(d)} {MONTHS[int(m) - 1]} {y}"


def curator(d):
    return "ImpactMojo editors" if "Editorial" in d["curator"] else d["curator"]


def minutes(ps):
    return max(1, math.ceil(sum(p["words"] for p in ps) / WORDS_A_MINUTE))


def leg(name, ps, settles, start, show):
    # A review that is mostly our own analysis has parts and no readings until the end.
    items = [i for p in ps for i in p["items"]] or [("", sentence(p["title"])) for p in ps]
    li = "".join(f'<li><span>{E(c)}</span>{f"<i>{E(k.capitalize())}</i>" if k else ""}</li>' for k, c in items[:show])
    more = f'<li class="mo"><span>and {len(items) - show} more</span></li>' if len(items) > show else ""
    lst = f'<ol start="{start}" style="counter-reset:r {start - 1}">{li}{more}</ol>'
    return (f'<div class="leg"><h4>{name} <small>{minutes(ps)} min</small></h4><p>{E(settles)}</p>{lst}</div>', len(items))


def build():
    src = load("data/deep-dives.json")
    shelves = src["shelves"]
    want = load("data/counts.json")["deep-dives"]
    all_ = src["deep_dives"]
    if len(all_) != want:
        fail(f"data/counts.json says {want} deep dives and data/deep-dives.json lists {len(all_)}")
    if len(shelves) != len(BANDS):
        fail(f"{len(shelves)} subjects and {len(BANDS)} colours")
    by = {s: [] for s in shelves}
    for d in sorted(all_, key=lambda d: d["published"], reverse=True):
        for k in ("question", "shelf", "path"):
            if not d.get(k):
                fail(f"data/deep-dives.json: {d['id']} needs a {k}")
        if d["shelf"] not in by:
            fail(f"data/deep-dives.json: {d['id']} is on a shelf called {d['shelf']!r}, which is not in shelves")
        if len(d["path"]) != 3:
            fail(f"data/deep-dives.json: {d['id']} needs three sentences in path: {', '.join(STEPS)}")
        said = re.search(r"These (\d+) readings", d["tagline"])
        if said and int(said.group(1)) != d["reading_count"]:
            fail(f"data/deep-dives.json: {d['id']} says {said.group(1)} readings and holds {d['reading_count']}")
        by[d["shelf"]].append(d)
    newest = max(all_, key=lambda d: d["published"])["id"]

    def entry(d):
        ps = parts(d)
        cols, at = [], 1
        for name, group, settles in zip(STEPS, legs(ps), d["path"]):
            h, n = leg(name, group, settles, at, SHOWN if ps[0]["items"] else 3)
            cols.append(h)
            at += n
        return f"""<details class="dq" id="{d['id']}"{' open' if d['id'] == newest else ''}><summary><h3>{E(d['question'])}</h3><span class="dn">{d['reading_count']} readings, {sum(minutes(g) for g in legs(ps))} min</span></summary>
<div class="dp"><p class="db">{E(d['tagline'])}</p>
<div class="legs">{''.join(cols)}</div>
<p class="dg"><a class="btn" href="{d['url']}">Open this review</a> <span>{E(curator(d))}, {date(d['published'])}</span></p></div></details>"""

    slug = lambda s: re.sub(r"[^a-z]+", "-", s.lower()).strip("-")
    jump = "".join(f'<a class="{c}" href="#{slug(s)}">{E(s)}</a>' for s, c in zip(shelves, BANDS))
    bands = "\n".join(
        f'<section class="band {c}" id="{slug(s)}" aria-labelledby="h-{slug(s)}"><h2 id="h-{slug(s)}">{E(s)}</h2><div class="dqs">\n'
        + "\n".join(entry(d) for d in by[s]) + "\n</div></section>" for s, c in zip(shelves, BANDS))
    main = f"""<div class="hero slim"><h1>Deep Dives</h1>
<p class="lede">Choose a question to see what to read first, what to read next and what can wait. Each review explains every reading and says what it adds.</p>
<nav class="jump" aria-label="Subjects">{jump}</nav></div>
{bands}
<p class="note dkey">The minutes are for reading our notes on the review page. The papers and books themselves take longer.</p>
<h2>Curate a Deep Dive</h2>
<p class="note">If you teach, research or practise in development and have a reading list worth sharing, write to us. We work closely with curators on framing, tone and links to our courses.</p>
<p class="go"><a class="btn" href="/about.html?topic=DeepDive#contact">Pitch a Deep Dive</a></p>"""

    site = "https://www.impactmojo.in"
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "Deep Dives: Curated Reading Lists | ImpactMojo",
          "description": "Themed annotated reading lists from the ImpactMojo team and guest curators, for development researchers and evaluators.",
          "url": f"{site}/deepdives/", "publisher": {"@type": "Organization", "name": "ImpactMojo", "url": site},
          "mainEntity": {"@type": "ItemList", "numberOfItems": len(all_), "itemListElement": [
              {"@type": "ListItem", "position": n, "url": site + d["url"].lower(), "name": plain(d["title"])}
              for n, d in enumerate(all_, 1)]}}
    return main, js("dives.js"), [], ld
