#!/usr/bin/env python3
"""By the numbers: the landing, a page for each figure, and what site search says.

    python3 scripts/by-the-numbers/build.py          # write everything below
    python3 scripts/by-the-numbers/build.py --check  # fail if any of it is stale
    python3 scripts/by-the-numbers/build.py --pages  # the same, and leave site search alone
    node scripts/by-the-numbers/render.mjs           # draw the pictures people download

The figures are in cards.py, their drawings in pictures.py, and the data they
read in data/by-the-numbers/ (fetch.py refreshes the series that a service
returns). This script writes:

    by-the-numbers/index.html      the landing
    by-the-numbers/<id>.html       one page for each figure
    data/by-the-numbers/cards.json what render.mjs draws
    data/search-index.json         the page's own row and one row for each figure

A figure's sentence is written once, in cards.py, and every place above takes it
from there. build-catalog-extras.py carries the search rows into the catalogue,
so run it after this. By the numbers is a page of its own: nothing here writes
to the Data Room (explorers.html). The number of figures must equal
"by-the-numbers" in data/counts.json.

Each picture is named by a hash of what it shows, so a changed figure asks for a
file that is not there, and --check fails until render.mjs draws it.
"""
import hashlib
import html
import importlib.util
import json
import re
import sys
from pathlib import Path

import cards as C

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data" / "by-the-numbers"
FOLDER = ROOT / "by-the-numbers"
MANIFEST = DATA / "cards.json"
SEARCH = ROOT / "data" / "search-index.json"
COUNTS = ROOT / "data" / "counts.json"
CSS = ROOT / "css" / "by-the-numbers.css"
IMG_DIR = "assets/by-the-numbers"
SERIES = "By the Numbers"
SITE = "https://www.impactmojo.in"
LAYOUT = 3  # raise it when render.mjs draws the same content differently
E = html.escape

# The questions, and the figures under each in the order and width they stand (l, m or s).
# Each group's figures in rows, with a slash between rows and a width for each figure.
GROUPS = [
    ("learn", "Who gets to learn", "afghanistan-girls-school:l pakistan-out-of-school:m sri-lanka-university:m / women-online:m bangladesh-reading:l"),
    ("health", "Birth, growth and health", "nepal-stunting:m private-caesareans:l / afghanistan-maternal-risk:m afghanistan-health-costs:m maldives-life-expectancy:m"),
    ("work", "Who works, and who is paid for it", "bangladesh-care-hours:l travel-by-sex:l / neet-women:m womens-work-south-asia:m days-of-work:m"),
    ("money", "Where the money comes from and where it goes", "sri-lanka-interest:m csr-need:m sri-lanka-prices:l / pakistan-womens-accounts:l bhutan-debt:m / reserves-1991:m csr-growth:l"),
    ("climate", "Heat, water, air and land", "bangladesh-heat-days:l pakistan-floods-2022:l / bhutan-forest:m nepal-safe-water:m bangladesh-air:m / renewables-built:l pakistan-water-per-person:m nature-relationship-index:m"),
    ("move", "Who leaves, who arrives and what they send home", "nepal-labour-permits:m nepal-remittances:l / bangladesh-rohingya:l cost-of-sending-money:m maldives-tourists:m"),
    ("law", "Who is safe, and who is behind bars", "bangladesh-child-marriage:m femicide-regions:m undertrials-caste:m"),
    ("decide", "Who decides, and who is counted", "maldives-women-parliament:l bills-committees:m / districts:m exterior-1931:m obc-dates:m")]


def placed(order):
    return [[x.split(":") for x in row.split()] for row in order.split("/")]


# The part of the 600 by 420 drawing area a picture fills, where it leaves room above, below or beside it.
CROP = {"nature-relationship-index": "90 0 470 420", "travel-by-sex": "0 60 600 326", "pakistan-floods-2022": "0 124 600 296", "pakistan-water-per-person": "30 130 550 276",
        "nepal-remittances": "0 28 600 318", "sri-lanka-prices": "0 64 622 346", "sri-lanka-university": "0 26 600 344",
        "afghanistan-girls-school": "18 50 566 362", "bhutan-forest": "0 60 606 360", "bangladesh-rohingya": "0 52 600 368",
        "maldives-women-parliament": "0 38 600 350", "maldives-tourists": "0 86 604 328", "csr-need": "56 -30 490 458",
        "sri-lanka-interest": "70 -4 460 430", "maldives-life-expectancy": "0 36 600 384", "bangladesh-child-marriage": "0 20 600 368"}
PLACES = ["India", "Bangladesh", "Nepal", "Pakistan", "Sri Lanka", "Bhutan", "Maldives", "Afghanistan"]
FEED = ["bangladesh-care-hours", "pakistan-floods-2022", "sri-lanka-prices", "afghanistan-girls-school"]


def fail(msg):
    raise SystemExit("FAIL - " + msg)


def keep(s):
    """Escape, and keep a year range such as 2022-23 on one line."""
    return re.sub(r"(\d{4}-\d{2})(?!\d)", r'<span style="white-space:nowrap">\1</span>', E(s))


def shown(v, chart):
    return f"{chart['prefix']}{v:,.{chart['decimals']}f}{chart['suffix']}"


def pic_hash(c):
    seen = {k: c[k] for k in ("topic", "big", "say", "headline", "sub", "pal", "note")}
    seen.update(svg=c["art"]["svg"], key=c["art"]["key"], src=short_sources(c), layout=LAYOUT)
    return hashlib.sha256(json.dumps(seen, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:8]


def short_sources(c):
    names = []
    for s in c["sources"]:
        n = s.get("short") or s["name"].split(",")[0]
        if n not in names:
            names.append(n)
    return "; ".join(names)


def where(c):
    p = c["places"].split("|")
    return p[0] if len(p) == 1 else " and ".join(p) if len(p) == 2 else "South Asia"


def big(c, tag="span"):
    return f'<{tag} class="huge{" lg" if len(c["big"]) > 6 else ""}">{E(c["big"])}</{tag}>'


def file_png(c):
    return f"/{IMG_DIR}/{c['id']}-{c['hash']}.png"


def tile(c, size):
    return (f'<a class="bit {size} pal-{c["pal"]}" id="{c["id"]}" href="/by-the-numbers/{c["id"]}.html" data-p="{E(c["places"])}" data-k="{c["kick"]}" '
            f'data-pal="{c["pal"]}" data-key="{E(c["art"]["key"])}" data-source="{E(short_sources(c))}" data-png="{file_png(c)}"><span class="in">'
            f'<span class="pix">{c["art"]["svg"]}</span><span class="wd"><span class="where">{E(where(c))}</span>{big(c)}<span class="tell">{keep(c["say"])}</span></span></span></a>')


def stage(c, first="Show the working", another=False, link=True):
    more = '<button type="button" class="line" id="another" hidden>Show another</button>' if another else ""
    work = f'<a class="solid" id="st-link" href="/by-the-numbers/{c["id"]}.html">{first}</a>' if link else ""
    kind = "line" if link else "solid"
    return f"""<section class="stage bleed pal-{c['pal']}" id="figure" aria-label="{'Figure of the day' if another else 'The figure'}">
<div class="pix" id="st-pix">{c['art']['svg']}</div>
<div><p class="where" id="st-where">{E(where(c))}</p>
<h2 id="st-words" aria-live="polite">{big(c)} <span class="tell">{keep(c['say'])}</span></h2>
<p class="key" id="st-key">{E(c['art']['key'])}</p>
<p class="src" id="st-src">Source: {E(short_sources(c))}.</p>
<div class="go">{work}<a class="{kind}" id="st-png" href="{file_png(c)}" download>Download the picture</a>{more}</div></div>
</section>"""


WATCH = """<script>
(function () {
  var pics = [].slice.call(document.querySelectorAll('.pix'));
  if (!('IntersectionObserver' in window)) { pics.forEach(function (p) { p.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
  pics.forEach(function (p) { io.observe(p); });
})();
</script>"""

LANDING = """<script>
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var bits = [].slice.call(document.querySelectorAll('.bit')), order = @@ORDER@@, stage = $('figure'), pix = $('st-pix');
  // One figure for each day in India, in a fixed order, so everybody sees the same one.
  var at = Math.floor((Date.now() + 19800000) / 86400000) % order.length;
  function put(id) {
    var b = $(id), h = b.querySelector('.huge'), s = b.querySelector('.tell');
    stage.className = 'stage bleed pal-' + b.dataset.pal;
    pix.classList.remove('in');
    pix.innerHTML = b.querySelector('.pix').innerHTML;
    $('st-where').textContent = b.querySelector('.where').textContent;
    $('st-words').innerHTML = h.outerHTML + ' ' + s.outerHTML;
    $('st-key').textContent = b.dataset.key;
    $('st-src').textContent = 'Source: ' + b.dataset.source + '.';
    $('st-link').href = b.href; $('st-png').href = b.dataset.png;
    requestAnimationFrame(function () { requestAnimationFrame(function () { pix.classList.add('in'); }); });
  }
  put(order[at]);
  $('another').hidden = false;
  $('another').onclick = function () { at = (at + 1) % order.length; put(order[at]); };

  var chips = [].slice.call(document.querySelectorAll('.chips button')), topic = $('topic'), place = '';
  function show(push) {
    var n = 0;
    bits.forEach(function (b) {
      var on = (!place || b.dataset.p.split('|').indexOf(place) >= 0) && (!topic.value || b.dataset.k === topic.value);
      b.hidden = !on; if (on) n++;
    });
    document.documentElement.classList.toggle('few', n < bits.length);
    document.querySelectorAll('.qset').forEach(function (g) { g.hidden = !g.querySelector('.bit:not([hidden])'); });
    chips.forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.p === place); });
    $('cnt').textContent = n + (n === 1 ? ' figure' : ' figures');
    $('none').hidden = n > 0;
    if (push) {
      var q = new URLSearchParams(); if (place) q.set('place', place); if (topic.value) q.set('topic', topic.value);
      history.replaceState(null, '', location.pathname + (q + '' ? '?' + q : '') + location.hash);
    }
  }
  chips.forEach(function (c) { c.onclick = function () { place = c.dataset.p; show(true); }; });
  topic.onchange = function () { show(true); };
  var q = new URLSearchParams(location.search);
  if (chips.some(function (c) { return c.dataset.p === q.get('place'); })) place = q.get('place');
  if ([].some.call(topic.options, function (o) { return o.value === q.get('topic'); })) topic.value = q.get('topic');
  show(false);
})();
</script>"""


def social():
    spec = importlib.util.spec_from_file_location("build_social_tags", ROOT / "scripts" / "build-social-tags.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    m.missing_local = lambda url: False  # a picture not drawn yet is still this page's picture
    return m


SOCIAL = social()


def page(path, title, desc, main, scripts, image=None, alt=""):
    img = (f'<meta property="og:image" content="{SITE}/{image}">\n<meta property="og:image:width" content="1200">\n'
           f'<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="{E(alt)}">\n') if image else ""
    v = hashlib.md5(CSS.read_bytes()).hexdigest()[:8]
    lv = hashlib.md5((ROOT / "css" / "landing.css").read_bytes()).hexdigest()[:8]
    out = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{E(title, quote=False)} | ImpactMojo</title>
<meta name="description" content="{E(desc)}">
{img}<link href="/assets/images/favicon.png" rel="icon" type="image/png">
<script src="/js/theme.js"></script>
<script>document.documentElement.classList.add('js')</script>
<link rel="stylesheet" href="/css/fonts.css">
<link rel="stylesheet" href="/css/site-chrome.css">
<link rel="stylesheet" href="/css/landing.css?v={lv}">
<link rel="stylesheet" href="/css/by-the-numbers.css?v={v}">
</head>
<body class="lp">
<main class="page nums" id="main-content">
{main.strip()}
</main>
{scripts.strip()}
<script src="/js/translate-sarvam.js" defer></script>
<script src="/js/site-chrome.js" defer></script>
</body>
</html>
"""
    if "\u2014" in out:
        i = out.index("\u2014")
        fail(f"{path}: an em dash near {out[max(0, i - 60):i + 30]!r}")
    return SOCIAL.apply(path, out)


def day_order(cards):
    """The figures in an order that changes the subject and the country from one day to the next."""
    return [c["id"] for c in cards]


def landing(cards):
    by = {c["id"]: c for c in cards}
    chips = '<button type="button" data-p="" aria-pressed="true">All countries</button>' + "".join(
        f'<button type="button" data-p="{p}" aria-pressed="false">{p}</button>' for p in PLACES)
    topics = "".join(f"<option>{k}</option>" for k in sorted({c["kick"] for c in cards}))
    groups = ""
    for gid, name, order in GROUPS:
        groups += f'<section class="qset" id="group-{gid}"><h2>{E(name)}</h2>\n<div class="quilt">\n' + "\n".join(
            '<div class="row">' + "\n".join(tile(by[i], size) for i, size in row) + "</div>" for row in placed(order)) + "\n</div></section>\n"
    main = f"""<div class="hero"><h1>{SERIES}</h1>
<p class="lede">Figures from South Asia, each drawn to scale, with the source to quote. Take one into a talk, a proposal or a classroom.</p></div>
{stage(cards[0], another=True).replace('class="stage ', 'class="stage wait ')}
<div class="pick"><div class="chips" role="group" aria-label="Choose a country">{chips}</div>
<label for="topic">Topic <select id="topic"><option value="">All topics</option>{topics}</select></label><p class="cnt" id="cnt" role="status"></p></div>
<p class="none" id="none" hidden>No figure matches that country and topic. Choose another topic, or all countries.</p>
{groups}"""
    script = LANDING.replace("@@ORDER@@", json.dumps(day_order(cards)))
    desc = "Figures on work, health, schooling, money, climate and migration across South Asia, each drawn to scale with its working and its source."
    return page("by-the-numbers/index.html", SERIES, desc, main, script + "\n" + WATCH)


def chart(ch):
    """Bars for a few items, and columns for many."""
    if not ch:
        return ""
    top = max(abs(v) for _, v in ch["bars"])
    hot = set(ch["highlight"])
    if len(ch["bars"]) <= 11:
        rows = "".join(f'<li{" class=" + chr(34) + "hot" + chr(34) if k in hot else ""}><span>{keep(k)}</span><i style="--v:{max(v, 0) / top:.3f}">{E(shown(v, ch))}</i></li>' for k, v in ch["bars"])
        return f'<h2>{keep(ch["title"])}</h2><ul class="barsx">{rows}</ul>'
    n, w = len(ch["bars"]), 600 / len(ch["bars"])
    out = labels = ""
    for i, (k, v) in enumerate(ch["bars"]):
        h, x = 190 * v / top, i * w
        out += f'<rect{" class=" + chr(34) + "hot" + chr(34) if k in hot else ""} x="{x + 1.5:.1f}" y="{230 - h:.1f}" width="{w - 3:.1f}" height="{h:.1f}"/>'
        if k in hot:
            left = i < n / 2
            y = 18 if left or h > 150 else 230 - h - 10
            labels += f'<text x="{x if left else x + w:.1f}" y="{y:.0f}" text-anchor="{"start" if left else "end"}">{E(k)} {E(shown(v, ch))}</text>'
    ax = ch["axis"] or ["", ""]
    told = ", ".join(f"{k} {shown(v, ch)}" for k, v in ch["bars"] if k in hot)
    return (f'<h2>{keep(ch["title"])}</h2><svg class="colsx" viewBox="0 0 600 256" role="img" aria-label="{E(told)}">{out}{labels}'
            f'<text x="0" y="252">{E(ax[0])}</text><text x="600" y="252" text-anchor="end">{E(ax[1])}</text></svg>')


def figure(c, cards):
    hot = set((c["chart"] or {}).get("highlight", []))
    num = ' class="n"'
    head = "".join(f'<th{num if i else ""} scope="col">{E(h)}</th>' for i, h in enumerate(c["columns"]))
    body = "".join(f"<tr{' class=' + chr(34) + 'hi' + chr(34) if r[0] in hot else ''}>" + "".join(
        f"<td{num if i else ''}>{E(v)}</td>" for i, v in enumerate(r)) + "</tr>" for r in c["rows"])
    srcs = "".join(f'<li><a href="{E(s["url"])}" rel="noopener">{E(s["name"])}</a>. {E(s["detail"])}.</li>' for s in c["sources"])
    meth = "".join(f"<li>{E(m)}</li>" for m in c["method"])
    group, order = next((name, order) for gid, name, order in GROUPS if gid == c["group"])
    by = {x["id"]: x for x in cards}
    mine = [by[i] for row in placed(order) for i, _ in row]
    i = mine.index(c)
    nxt = [mine[(i + k) % len(mine)] for k in range(1, min(4, len(mine)))]
    main = f"""<div class="hero"><p class="crumb"><a href="/by-the-numbers/">{SERIES}</a></p><h1>{E(c['title'], quote=False)}</h1></div>
{stage(c, link=False)}
<div class="facts"><div><p class="top">{keep(c['headline'])} {keep(c['sub'])}</p><p>{keep(c['note'])}</p>
{chart(c['chart'])}
<h2>{E(c['table_title'])}</h2>
<div class="scroll" tabindex="0" role="region" aria-label="{E(c['table_title'])}"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div></div>
<div><h2>How it is worked out</h2><ul>{meth}</ul>
<h2>Sources</h2><ul>{srcs}</ul>
<h2>Read further</h2><p><a href="{E(c['page'])}">{E(c['page_label'])}</a></p></div></div>
<section class="next"><h2>{E(group)}</h2><div class="quilt">
<div class="row">{chr(10).join(tile(x, "m") for x in nxt)}</div>
</div></section>"""
    desc = f"{c['headline']} {c['sub']}"
    if len(desc) > 200:
        desc = c["headline"]
    return page(f"by-the-numbers/{c['id']}.html", c["title"], desc, main, WATCH,
                image=f"{IMG_DIR}/{c['id']}-{c['hash']}.jpg", alt=f"{c['big']} {c['say']} {c['art']['alt']}")


def search_rows(cards, raw):
    """The page's own row and one row for each figure. No other row is touched, and
    the rest of the file is kept byte for byte."""
    rows = json.loads(raw)
    at = [i for i, r in enumerate(rows) if str(r.get("id", "")).startswith("by-the-numbers")]
    if not at or at != list(range(at[0], at[0] + len(at))) or rows[at[0]]["id"] != "by-the-numbers":
        fail("the by-the-numbers rows of data/search-index.json are missing or not together")
    subjects = ", ".join(sorted({c["kick"].lower() for c in cards}))
    by = {c["id"]: c for c in cards}
    pick = [by[i] for i in FEED]
    tags = [SERIES.lower(), "data cards", "South Asia"] + PLACES + sorted({c["kick"] for c in cards})
    new = [dict(id="by-the-numbers", title=SERIES,
                description="Figures from South Asia, each drawn to scale with its source. " + " ".join(c["headline"] for c in pick),
                type="explorer", category=SERIES, url="/by-the-numbers/", tags=tags)]
    new += [dict(id=f"by-the-numbers-{c['id']}", title=f"{c['title']} ({SERIES})", description=f"{c['headline']} {c['sub']}",
                 type="explorer", category=SERIES, url=f"/by-the-numbers/{c['id']}.html",
                 tags=c["tags"] + [t for t in [SERIES.lower(), "data cards", *(p for p in c["places"].split("|") if p != "Worldwide")] if t not in c["tags"]]) for c in cards]
    dump = lambda rs: json.dumps(rs, indent=2, ensure_ascii=False)[2:-2]
    old = dump(rows[at[0]:at[-1] + 1])
    if raw.count(old) != 1:
        fail("the by-the-numbers rows of data/search-index.json are not written the way this script writes them")
    return raw.replace(old, dump(new))


def build():
    cards, seen = [], set()
    for fn in C.CARDS:
        c = fn()
        if c["id"] in seen:
            fail(f"{c['id']} appears twice")
        seen.add(c["id"])
        for p in c["places"].split("|"):
            if p not in PLACES + ["Worldwide"]:
                fail(f"{c['id']}: {p} is not a place on the page")
        if c["id"] in CROP:
            c["art"]["svg"] = c["art"]["svg"].replace('viewBox="0 0 600 420"', f'viewBox="{CROP[c["id"]]}"', 1)
        c["hash"] = pic_hash(c)
        cards.append(c)
    if sorted((i, gid) for gid, _, order in GROUPS for row in placed(order) for i, _ in row) != sorted((c["id"], c["group"]) for c in cards):
        fail("GROUPS and the group named in cards.py do not match")
    n = json.loads(COUNTS.read_text(encoding="utf-8"))
    want = n.get("by-the-numbers", (n.get("counts") or {}).get("by-the-numbers"))
    if len(cards) != want:
        fail(f"{len(cards)} figures here and {want} in data/counts.json")
    manifest = [dict(id=c["id"], topic=c["topic"], places=where(c), pal=c["pal"], big=c["big"], say=c["say"], headline=c["headline"], sub=c["sub"],
                     key=c["art"]["key"], alt=c["art"]["alt"], src=short_sources(c), png=f"{IMG_DIR}/{c['id']}-{c['hash']}.png",
                     jpg=f"{IMG_DIR}/{c['id']}-{c['hash']}.jpg") for c in cards]
    files = {MANIFEST: json.dumps(manifest, indent=1, ensure_ascii=False) + "\n", FOLDER / "index.html": landing(cards)}
    files.update({FOLDER / f"{c['id']}.html": figure(c, cards) for c in cards})
    return cards, manifest, files


def main():
    cards, manifest, files = build()
    left = [p for p in FOLDER.glob("*.html") if p not in files]
    if "--check" in sys.argv:
        files[SEARCH] = search_rows(cards, SEARCH.read_text(encoding="utf-8"))
        stale = [p for p, new in files.items() if not p.exists() or p.read_text(encoding="utf-8") != new] + left
        if stale:
            fail("stale: " + ", ".join(str(p.relative_to(ROOT)) for p in stale) + ". Run python3 scripts/by-the-numbers/build.py")
        missing = [m[k] for m in manifest for k in ("png", "jpg") if not (ROOT / m[k]).exists()]
        if missing:
            fail("pictures not drawn: " + ", ".join(missing) + ". Run node scripts/by-the-numbers/render.mjs")
        print(f"PASS - {len(cards)} figures, their pages, pictures and search rows are current")
        return
    if "--pages" not in sys.argv:
        files[SEARCH] = search_rows(cards, SEARCH.read_text(encoding="utf-8"))
    for p in left:
        p.unlink()
    for p, new in files.items():
        if not p.exists() or p.read_text(encoding="utf-8") != new:
            p.write_text(new, encoding="utf-8")
    print(f"{len(cards)} figures written")


if __name__ == "__main__":
    main()
