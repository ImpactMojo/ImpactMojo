"""practice-packs/index.html. Titles, numbers and lengths are read from each
pack's own page; the name of the document each one produces is here."""
import re

from common import COUNTS, ROOT, esc, one, page, read, text, words

DOCS = {
    "sel-evaluation": "Evaluation design for an SEL programme",
    "livelihoods-evaluation": "Evaluation design for a livelihoods programme",
    "gender-impact": "Gender impact assessment design",
    "education-evaluation": "Evaluation design for an education programme",
    "health-evaluation": "Evaluation design for a health programme",
    "climate-evaluation": "Evaluation design for a climate adaptation programme",
    "policy-evaluation": "Evaluation design for a public policy",
    "media-evaluation": "Evaluation design for a media campaign",
    "governance-evaluation": "Evaluation design for a governance reform",
    "tor-writing": "Terms of reference and a costing sheet",
    "survey-instrument": "A 30-item survey with a pilot plan",
    "logframe-building": "A complete logframe",
    "programme-costing": "An activity-based budget",
    "focus-group-discussion": "A focus group facilitator's guide",
    "critiquing-evidence": "A one-page critique of a paper",
    "stakeholder-mapping": "A stakeholder map and engagement plan",
    "donor-reporting": "A four-page donor report outline",
    "mel-from-scratch": "A 90-day plan to set up MEL",
}


def packs():
    out = []
    for f in (ROOT / "practice-packs").glob("*/index.html"):
        s = f.read_text(encoding="utf-8")
        body = text(re.sub(r"<(script|style)[\s\S]*?</\1>", "", s))
        kind, num = re.search(r"(Subject|Method) Pack · [SM](\d+)", body).groups()
        assert re.search(r"freeModules:\s*2\b", s), "%s no longer opens two modules free" % f.parent.name
        out.append(dict(slug=f.parent.name, kind=kind, num=int(num), title=text(one(r"<h1[^>]*>(.*?)</h1>", s, "title")),
                        time=re.search(r"4 modules\s+~(3 hours|100 min)", body)[1].replace("min", "minutes")))
    return sorted(out, key=lambda p: (p["kind"], p["num"]))


def build(head):
    P = packs()
    if {p["slug"] for p in P} != set(DOCS) or len(P) != COUNTS["practice-packs"]:
        raise SystemExit("FAIL - name the document of each pack in scripts/landing/packs.py: %s" % sorted({p["slug"] for p in P} ^ set(DOCS)))
    log = read("practice-packs/logframe-building/index.html")
    bad = text(one(r'<strong>Bad:</strong> "([^"]+)"', log, "the weak indicator"))
    good = text(one(r'<strong>Good:</strong> "(60%[^"]+)"', log, "the strong indicator"))
    pack = one(r"PACK\.price \|\| '₹(\d+)'", read("js/practice-pack-gate.js"), "the price of a pack")
    plan = one(r"Practitioner - ₹(\d+)/month", read("premium.html"), "the Practitioner price")

    def group(kind):
        return "".join('<li><a href="/practice-packs/%s/"><b>%s</b><span>%s</span><small>About %s</small></a></li>'
                       % (p["slug"], esc(DOCS[p["slug"]]), esc(p["title"]), p["time"]) for p in P if p["kind"] == kind)

    main = """<section class="hero two"><div><h1>Practice Packs</h1><p class="lede">Finish one document you need for work. You answer questions about your own programme, and the pack puts your answers together into a draft you can export.</p><p class="note">%s packs of four modules. The first two modules of every pack are free. The full pack is ₹%s, or all of them with <a href="/premium.html#detail-practitioner">Practitioner</a> at ₹%s a month.</p></div>
<div class="versus"><p class="from">From <a href="/practice-packs/logframe-building/">%s</a></p><div class="bad"><h3>Before</h3><p>%s</p></div><div class="good"><h3>After</h3><p>%s</p></div><p class="cap">The figures are hypothetical.</p></div></section>
<h2>Which document do you need?</h2>
<section class="grp"><h3>For any programme<small>One skill, one document.</small></h3><ul class="lines docs">%s</ul></section>
<section class="grp"><h3>An evaluation, by sector<small>A design brief you can give to an agency or a funder.</small></h3><ul class="lines docs">%s</ul></section>
<p class="cont wide">Each module has a short reading, a worked example, a form to fill in and a question to check yourself. Your answers stay in your browser and are there when you come back, and the free modules need no login. To suggest a pack, or to write one with us, use the <a href="/about.html?topic=PracticePacks#contact">contact page</a>.</p>""" % (
        words(len(P)).capitalize(), pack, plan, esc(next(p["title"] for p in P if p["slug"] == "logframe-building")),
        esc(bad), esc(good), group("Method"), group("Subject"))
    return page(head, main)
