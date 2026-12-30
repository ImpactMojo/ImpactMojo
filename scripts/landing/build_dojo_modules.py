#!/usr/bin/env python3
"""Write the free dojo modules under /dojos/ from scripts/landing/dojo_modules/.

    python3 scripts/landing/build_dojo_modules.py           # write
    python3 scripts/landing/build_dojo_modules.py --check   # fail if a page is stale

Each source holds the page body, then a line <!--DATA-->, then the JSON that
js/dojo-module.js draws. The confounding module's figures are computed here from
data/practice/nfhs6-districts.csv, so none is typed. The group packs are sold and
this repository is public: never commit a pack's content.
"""
import csv
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common  # noqa: E402
from common import ROOT, esc, page, unstamp  # noqa: E402

common.OWN_CSS = "/css/dojo-module.css"
SRC = ROOT / "scripts/landing/dojo_modules"
PRICE, LIVE, SEATS = 2499, 5000, 8
PARTS = ("<li><strong>A host script</strong> for 75 minutes, with a timer. The host does not have to be an expert.</li>"
         "<li><strong>A new case</strong> about %s</li>"
         "<li><strong>Eight role cards</strong>, each with a fact that nobody else knows</li>"
         "<li><strong>A decision sheet and a scoring sheet</strong></li>"
         "<li><strong>Answer notes</strong> and what usually goes wrong</li>")
MODULES = [
    dict(slug="will-it-work-here", title="Will it work here?", kind="dojo", pack="dojo-will-it-work-here",
         desc="A free 25-minute dojo on judging whether a programme that worked somewhere else would work in your district, with four checks and two real cases.",
         case="learning camps in schools, with real study results and a dummy district"),
    dict(slug="what-else-could-explain-it", title="What else could explain it?", kind="dojo", pack="dojo-what-else-could-explain-it",
         desc="A free 25-minute dojo on confounding. Run four checks before you say that one thing caused another, with figures from India's districts.",
         case="private school vouchers, with real results from a lottery in Andhra Pradesh"),
    dict(slug="is-it-worth-the-money", title="Is it worth the money?", kind="dojo", pack="dojo-is-it-worth-the-money",
         desc="A free 25-minute dojo on cost-effectiveness. Work out what each extra result costs, and what a budget leaves out.",
         case="two ways of helping children who are behind in school, with real costs and results"),
    dict(slug="is-this-a-job-for-ai", title="Is this a job for AI?", kind="circle", pack="build-circle-is-this-a-job-for-ai",
         desc="A free 25-minute module on choosing a safe first job for an AI tool, spotting what it got wrong, and testing it before you trust it.",
         case=""),
]


def rupees(n):
    s = str(n)
    return "&#8377;" + (s if len(s) < 4 else s[:-3] + "," + s[-3:])


def offer(m):
    if m["kind"] == "circle":
        head, lead = "Build something as a group", "Over three weeks, a group of up to eight takes one job from an idea to a tool that somebody checks. The group pack has all you need to run it yourselves."
        items = ("<li><strong>A guide for each week</strong>, with a 60-minute meeting and what to do between meetings</li>"
                 "<li><strong>A one-page sheet</strong> for choosing the job and saying who checks it</li>"
                 "<li><strong>A test sheet of thirty</strong> that keeps the score</li>"
                 "<li><strong>A form for testing each other&rsquo;s tool</strong></li>"
                 "<li><strong>A rule sheet</strong> for your office and a plan for the last meeting</li>")
        live = "Want somebody to look over what your group built? A one-hour live review is %s." % rupees(LIVE)
    else:
        head, lead = "Practise it as a group", "You have done one case alone. Judging a harder one with colleagues who want different things is the part that needs other people. The group pack has all you need to run it yourselves."
        items, live = PARTS % m["case"], "Want somebody to look over your group&rsquo;s decision? A one-hour live debrief is %s." % rupees(LIVE)
    return ('<div class="offer"><div class="cols w" style="margin:0"><div><h2>%s</h2><p style="margin-top:12px">%s</p><ul style="margin-top:14px">%s</ul></div>'
            '<div><p class="pr">%s</p><p>for one group of up to eight people. That is %s each for eight.</p><p style="margin-top:14px">%s</p>'
            '<a class="btn" href="/products/%s/">See the group pack</a></div></div></div>'
            % (head, lead, items, rupees(PRICE), rupees(round(PRICE / SEATS)), live, m["pack"]))


def crumb(m):
    href, name = ("/build-circles.html", "AI Build Circles") if m["kind"] == "circle" else ("/dojos.html", "Dojos")
    return '<p class="crumb"><a href="%s">%s</a>, free module</p>' % (href, name)


def districts():
    """Stunting by thirds of caesarean share, over all districts and inside thirds of women's schooling."""
    rows = []
    with open(ROOT / "data/practice/nfhs6-districts.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            try:
                rows.append((float(r["csection"]), float(r["stunted"]), float(r["schooling10_women"])))
            except ValueError:
                pass
    mean = lambda x, i: sum(r[i] for r in x) / len(x)

    def thirds(x, k):
        x = sorted(x, key=lambda r: r[k])
        n = len(x)
        return x[:n // 3], x[n // 3:2 * n // 3], x[2 * n // 3:]
    lo, _, hi = thirds(rows, 0)
    f = lambda v: round(v)
    out = {"all": (mean(lo, 1), mean(hi, 1))}
    for key, group in zip("abc", thirds(rows, 2)):
        a, _, c = thirds(group, 0)
        out[key] = (mean(a, 1), mean(c, 1))
    gap = {k: a - b for k, (a, b) in out.items()}
    if not all(0 < gap[k] < gap["all"] for k in "abc"):
        raise SystemExit("FAIL - the gap no longer shrinks inside every schooling group; the module's text says it does")
    slices = {k: dict(low=f(a), high=f(b), say=(
        "Over all districts the gap is about %d in 100." % f(gap[k]) if k == "all" else
        "Among districts with about the same schooling, the gap falls from about %d to about %d in 100." % (f(gap["all"]), f(gap[k]))))
        for k, (a, b) in out.items()}
    return dict(N=str(len(rows)), L0=str(f(mean(lo, 1))), H0=str(f(mean(hi, 1))), S0=str(f(mean(lo, 2))), S1=str(f(mean(hi, 2)))), slices


def build(m):
    body, data = (SRC / (m["slug"] + ".html")).read_text(encoding="utf-8").split("<!--DATA-->")
    fill = dict(CRUMB=crumb(m), OFFER=offer(m))
    slices = None
    if "{{N}}" in body:
        nums, slices = districts()
        fill.update(nums)
    sub = lambda s: re.sub(r"\{\{(\w+)\}\}", lambda x: fill.get(x.group(1), x.group(0)), s)
    body, data = sub(body), json.loads(sub(data))
    if slices:
        data["slices"] = slices
    if "{{" in body or "{{" in json.dumps(data):
        raise SystemExit("FAIL - %s has a placeholder nobody filled" % m["slug"])
    blob = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    url = "https://www.impactmojo.in/dojos/%s.html" % m["slug"]
    old = ROOT / "dojos" / (m["slug"] + ".html")
    head = ('<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n'
            '<title>%s A free dojo module | ImpactMojo</title>\n<meta name="description" content="%s">\n<link rel="canonical" href="%s">\n'
            '<link rel="icon" type="image/png" href="/assets/images/favicon.png">\n<link rel="stylesheet" href="/css/fonts.css">\n<link rel="stylesheet" href="/css/site-chrome.css">\n'
            '<link rel="stylesheet" href="/css/impact-bold.css">\n</head>' % (esc(m["title"]), esc(m["desc"]), url))
    if m["kind"] == "circle":
        head = head.replace("A free dojo module", "A free AI module")
    html = page(head, body, "").replace('<main class="page"', '<main class="page dm"')
    html = html.replace("</body>", '<script type="application/json" id="dm-data">%s</script>\n<script src="/js/dojo-module.js" defer></script>\n</body>' % blob)
    if "\u2014" in html:
        raise SystemExit("FAIL - an em dash reached %s" % m["slug"])
    rel = "dojos/%s.html" % m["slug"]
    social = common.module("social", "scripts/build-social-tags.py")
    return rel, common.stamp(social.apply(rel, html)), old


def main():
    stale = []
    (ROOT / "dojos").mkdir(exist_ok=True)
    for m in MODULES:
        rel, new, old = build(m)
        if "--check" in sys.argv:
            if not old.exists() or unstamp(new) != unstamp(old.read_text(encoding="utf-8")):
                stale.append(rel)
        else:
            old.write_text(new, encoding="utf-8")
    if stale:
        raise SystemExit("FAIL - stale: %s. Run scripts/landing/build_dojo_modules.py" % ", ".join(stale))
    print("PASS - %d free modules" % len(MODULES))


main()
