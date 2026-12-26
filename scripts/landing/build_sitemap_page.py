#!/usr/bin/env python3
"""Write sitemap.html from the site's own lists, so that it cannot name a page the menus do not.

    python3 scripts/landing/build_sitemap_page.py          # write
    python3 scripts/landing/build_sitemap_page.py --check  # exit 1 if stale

The groups are the footer's (NAV in js/site-chrome.js), the lines under a page come from the header and
phone menus (MENU, SHEET, FAMILY), and what each section holds comes from data/search-index.json. A page
in sitemap.xml that is in none of those is listed under More Pages, or fails the build if MORE has no
name for it. Run it after a menu change, after adding content, and after scripts/build-sitemap.py.
"""
import html
import json
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import ROOT, esc, page, read, stamp, unstamp  # noqa: E402

OUT = ROOT / "sitemap.html"

# A section page, what its contents are called, and the addresses that belong to it.
HOLDS = [
    ("/courses/", "courses", r"/courses/[^/]+/|/courses/powerbi/powerbi\.html"),
    ("/courses/", "glossaries", r"/courses/[^/]+/lexicon\.html"),
    ("/courses/", "reading lists", r"/courses/[^/]+/readings\.html"),
    ("/101-courses/", "courses", r"/101-courses/[^/]+\.html"),
    ("/101-courses/", "course outlines", r"/101-courses/poster/.+"),
    ("/101-courses/", "practice workbooks", r"/101-courses/practice/.+"),
    ("/code/", "courses", r"/code/.+"),
    ("/practice-packs/", "packs", r"/practice-packs/[^/]+/"),
    ("/games/", "simulations", r"/games/[^/]+\.html"),
    ("/fundamentals/", "explorers", r"/fundamentals/[^/]+\.html"),
    ("/theories/", "arguments", r"/theories/[^/]+\.html"),
    ("/challenges.html", "cases", r"/challenges\.html#.+"),
    ("/labs/", "tools", r"/labs/[^/]+\.html"),
    ("/premium-tools/", "tools", r"/premium-tools/[^/]+\.html"),
    ("/law-guides/", "guides", r"/law-guides/(?!development-law-docket)[^/]+\.html"),
    ("/products.html", "products", r"/products/.+"),
    ("/explorers.html", "explorers", None),
    ("/by-the-numbers/", "figures", r"/by-the-numbers/[^/]+(\.html|/)"),
    ("/the-long-view.html", "rooms", r"/the-long-view/.+"),
    ("/datanotes/", "investigations", r"/datanotes/[^/]+\.html"),
    ("/field-radio.html", "notes", r"/field-radio\.html#.+"),
    ("/field-talkies.html", "videos", r"/field-talkies\.html#.+"),
    ("/booksummaries/", "companions", r"/booksummaries/[^/]+\.html"),
    ("/deepdives/", "reading lists", r"/deepdives/[^/]+\.html"),
    ("/handouts.html", "handouts", r"/handouts/.+"),
    ("/timelines/", "timelines", r"/timelines/[^/]+\.html"),
    ("/specials/marginalia/", "essays", r"/specials/(?!marginalia).+"),
    ("/blog.html", "posts", r"/blog/[^/]+\.html"),
]
# Pages that are in no menu. A new one needs a name here.
MORE = {
    "/ai-agents-for-evaluators.html": "AI Agents for Evaluators",
    "/ai-for-me-certificate.html": "AI for M&E Certificate Track",
    "/api-docs.html": "Partner API",
    "/bookcompaniontools/budget-template-generator.html": "Budget Template Generator",
    "/build-circles.html": "Build Circles",
    "/credential-upgrade.html": "Verified Credential Upgrade",
    "/data-tech-assessed-certificate.html": "Data & Technology Assessed Track",
    "/dataverse-rubrics.html": "Learning Rubrics",
    "/impactmojo_presskit.html": "Press Kit",
    "/maps/": "Maps",
    "/maps/content-map.html": "Content Map",
    "/maps/csr-india.html": "CSR in India Map",
    "/maps/funding-map.html": "Funding Map",
    "/mel-assessed-certificate.html": "MEL Assessed Track",
    "/policy-economics-assessed-certificate.html": "Policy & Economics Assessed Track",
    "/subscribe/": "Newsletter",
    "/teaching-principles.html": "Teaching Principles",
}
# Pages that only work with something else on the address.
SKIP = {"/impactlex/term.html"}
# What a search title carries after the name.
TAIL = (r"(: Marginalia|, Practice Pack \(Interactive\)|: Interactive Companion|: Course Outline|: Practice Workbook"
        r"| \((By the Numbers|Investigations)\))$")


def key(u):
    u = unquote(html.unescape(u)).lower()
    at = urlsplit(u)
    if at.netloc == "www.impactmojo.in":
        u = (at.path or "/") + ("?" + at.query if at.query else "") + ("#" + at.fragment if at.fragment else "")
    u = re.sub(r"/index\.html$", "/", u)
    return re.sub(r"^/(updates|about|premium)(?=$|#)", r"/\1.html", u)


def menus():
    js = read("js/site-chrome.js")
    parts = []
    for name, start in (("MENU", "  var MENU = ["), ("NAV", "  var NAV = ["), ("SHEET", "  var SHEET = ["), ("FAMILY", "    FAMILY = [")):
        i = js.index(start)
        close = "\n" + start[: len(start) - len(start.lstrip())] + "];"
        parts.append("%s:%s" % (name, js[js.index("[", i): js.index(close, i)] + "]"))
    code = "var SITE='https://www.impactmojo.in';process.stdout.write(JSON.stringify({%s}))" % ",".join(parts)
    return json.loads(subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout)


def lines(m):
    """The one-line description of each page that has one."""
    out = {"/products.html": "Kits, notes, bundles and calculators to buy"}

    def walk(rows):
        for r in rows:
            if isinstance(r[1], list):
                walk(r[1])
            elif len(r) > 2:
                out.setdefault(key(r[0]), r[2])
    for g in m["MENU"] + m["SHEET"]:
        walk(g[1])
    for r in m["FAMILY"]:
        out.setdefault(r[1].lower(), r[2])
    return out


def contents():
    """Section address -> [(title, address)], from the search index, one row for an address."""
    idx = json.loads(read("data/search-index.json"))
    got, seen, shelf = {}, set(), read("BookSummaries/index.html").lower()
    for d in idx:
        k = key(d["url"])
        if k.startswith("/booksummaries/") and k[15:] not in shelf:
            continue
        for sec, what, rx in HOLDS:
            hit = d["type"] == "explorer" and not k.startswith("/by-the-numbers") if rx is None else re.fullmatch(rx, k)
            if hit and k != sec and k not in seen:
                seen.add(k)
                title = re.sub(TAIL, "", re.sub(r"^Reading list: ", "", html.unescape(d["title"])))
                got.setdefault(sec, {}).setdefault(what, []).append((title, d["url"]))
                break
    for lists in got.values():
        for v in lists.values():
            v.sort(key=lambda r: re.sub(r"^(the|a|an) ", "", r[0].lower().lstrip("‘“'\"")))
    return got


def build_main():
    m, inside = menus(), contents()
    say = lines(m)
    listed = SKIP | {key(u) for v in inside.values() for rows in v.values() for _, u in rows}
    groups = []
    for name, links in m["NAV"]:
        rows = [(u, t, say.get(key(u)) or say.get(html.unescape(t).lower(), "")) for u, t in links]
        listed |= {key(u).split("#")[0] for u, _ in links}
        groups.append((name, rows))
    listed.add("/")
    names = {}
    for d in json.loads(read("data/search-index.json")):
        names.setdefault(key(d["url"]), d["title"])
    more = []
    for u in re.findall(r"<loc>([^<]+)</loc>", read("sitemap.xml")):
        k = key(u)
        if k in listed or k.startswith("/booksummaries/"):  # the older companion pages
            continue
        if k not in MORE and k not in names:
            raise SystemExit("FAIL - %s is in sitemap.xml and in no menu: name it in MORE" % k)
        more.append((html.unescape(u).replace("https://www.impactmojo.in", ""), esc(MORE.get(k) or names[k]), ""))
    more.sort(key=lambda r: r[1].lower())
    sites = [(u.replace("https://www.impactmojo.in", ""), t, d) for u, t, d in m["FAMILY"]]
    groups[-1:-1] = [("More Pages", more)]
    groups[4:4] = [("Our Other Sites", sites)]

    side, body = [], []
    for name, rows in groups:
        gid = re.sub(r"[^a-z]+", "-", name.lower()).strip("-")
        side.append('<li><a href="#%s">%s</a></li>' % (gid, name))
        body.append('<section id="%s"><h2>%s</h2><ul class="sm-pages">' % (gid, name))
        for u, t, d in rows:
            li = '<li><a class="sm-t" href="%s">%s</a>' % (esc(html.unescape(u)), t)
            li += "<p>%s</p>" % d if d else ""
            lists = ""
            for what, kids in inside.get(key(u), {}).items():
                lists += '<details><summary>The %s</summary><ul>%s</ul></details>' % (
                    what, "".join('<li><a href="%s">%s</a></li>' % (esc(x), esc(y)) for y, x in kids))
            body.append(li + ('<div class="sm-in">%s</div>' % lists if lists else "") + "</li>")
        body.append("</ul></section>")
    return ('<header class="hero"><h1>Sitemap</h1><p>Every section of ImpactMojo, and what each one holds.</p></header>\n'
            '<div class="fq sm"><nav class="fq-side" aria-label="Sections"><label for="smq">Find a page</label>'
            '<input id="smq" type="search" autocomplete="off" placeholder="gender, budgets, sampling"><p class="fq-n" role="status"></p>'
            '<ul>%s</ul></nav>\n<div class="fq-list">\n%s\n<p class="fq-none" hidden>No page has all of those words in its title. '
            'Site search, at the top of the page, also reads descriptions.</p></div></div>') % ("".join(side), "\n".join(body))


SCRIPT = """(function () {
  var q = document.getElementById('smq'), n = document.querySelector('.fq-n'), none = document.querySelector('.fq-none');
  var secs = [].slice.call(document.querySelectorAll('.sm section'));
  function has(t, w) { t = t.toLowerCase(); return w.every(function (x) { return t.indexOf(x) > -1; }); }
  q.addEventListener('input', function () {
    var w = q.value.toLowerCase().split(/\\s+/).filter(Boolean), c = 0;
    secs.forEach(function (s) {
      var any = false;
      s.querySelectorAll('.sm-pages > li').forEach(function (li) {
        var p = li.querySelector('p'), k = 0;
        var own = has(li.querySelector('.sm-t').textContent + ' ' + (p ? p.textContent : ''), w);
        li.querySelectorAll('details').forEach(function (d) {
          var j = 0;
          d.querySelectorAll('li').forEach(function (x) { var ok = has(x.textContent, w); x.hidden = !ok; if (ok) j++; });
          d.hidden = !j; d.open = w.length > 0 && j > 0; k += j;
        });
        li.hidden = !own && !k; if (!li.hidden) any = true; c += (own ? 1 : 0) + k;
      });
      s.hidden = !any;
    });
    none.hidden = c > 0;
    n.textContent = w.length ? c + (c === 1 ? ' page' : ' pages') : '';
  });
})();
"""


def build():
    old, base = read("sitemap.html"), unstamp(read("accessibility.html"))
    share = r"<!-- share:start -->.*?<!-- share:end -->"
    line = "Every section of ImpactMojo and what each one holds: courses, tools, data, reading, workshops, policies and our other sites."
    tags = re.search(share, old, re.S).group(0).replace("Site Map", "Sitemap")
    tags = re.sub(r'((?:name|property)="(?:description|og:description|twitter:description)" content=)"[^"]*"', r'\1"%s"' % line, tags)
    head = re.sub(share, lambda _: tags, base, flags=re.S)
    head = re.sub(r"<title>.*?</title>", "<title>Sitemap | ImpactMojo</title>", head)
    head = head.replace("/css/about.css", "/css/faq.css")
    return stamp(page(head, build_main(), SCRIPT))


if __name__ == "__main__":
    new = build()
    if "--check" in sys.argv:
        if OUT.read_text(encoding="utf-8") != new:
            sys.exit("FAIL - sitemap.html is stale: run python3 scripts/landing/build_sitemap_page.py")
        print("PASS - sitemap.html")
    else:
        OUT.write_text(new, encoding="utf-8")
        print("written")
