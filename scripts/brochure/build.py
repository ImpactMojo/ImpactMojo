#!/usr/bin/env python3
"""Write the ImpactMojo brochure: a twelve-page A4 booklet.

Names, prices, hours, counts and tools are read from the site's own pages and
data when this runs, through the modules in scripts/landing/. The prose is here.
The PDF is downloads/impactmojo-brochure.pdf in Supabase Storage, and /brochure
in _redirects points at it. After a count, a course or a price changes, run this
again and upload the PDF over the old file, because nothing compares the two.

Usage:
  python3 scripts/brochure/build.py OUT_DIR          write OUT_DIR/brochure.html and
                                                     print OUT_DIR/impactmojo-brochure.pdf
  python3 scripts/brochure/build.py OUT_DIR --html   write the HTML only
"""
import base64
import html
import io
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "scripts" / "landing")]
import codeschool  # noqa: E402
import flagship  # noqa: E402
import games_studios_text as gst  # noqa: E402
import motifs  # noqa: E402
import packs  # noqa: E402
from build_games_studios import words  # noqa: E402
import series101  # noqa: E402
from qr import ROWS  # noqa: E402
from sargam import tile  # noqa: E402

C = json.loads((ROOT / "data/counts.json").read_text())
SEARCH = json.loads((ROOT / "data/search-index.json").read_text())
INK = "#0f172a"
e = html.escape


def stop(msg):
    sys.exit("FAIL - " + msg)


def read(p):
    return (ROOT / p).read_text(encoding="utf-8")


def plain(p):
    s = re.sub(r"(?s)<(script|style).*?</\1>", " ", read(p))
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s)))


def find(rx, s, what):
    m = re.search(rx, s)
    return m[1] if m else stop("could not find " + what)


def font(name):
    return base64.b64encode((ROOT / "assets/fonts" / name).read_bytes()).decode()


def img(rel, width, cls="", alt=""):
    """A picture from the site, sized for print at about 220 dots an inch."""
    im = Image.open(ROOT / rel).convert("RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    b = io.BytesIO()
    im.save(b, "JPEG", quality=86)
    return f'<img class="{cls}" alt="{e(alt)}" src="data:image/jpeg;base64,{base64.b64encode(b.getvalue()).decode()}">'


def qr_code():
    n = len(ROWS)
    d = "".join(f"M{x} {y}h1v1h-1z" for y, r in enumerate(ROWS) for x, c in enumerate(r) if c == "1")
    return (f'<svg class="qr" viewBox="-4 -4 {n + 8} {n + 8}"><rect x="-4" y="-4" width="{n + 8}" height="{n + 8}" fill="#fff"/>'
            f'<path fill="{INK}" shape-rendering="crispEdges" d="{d}"/></svg>')


# The three paper planes of the homepage.
PLANES = ('<svg class="pl {0}" viewBox="0 0 380 420" fill="none"><path d="M30 360C130 330 220 220 300 96" stroke="#93c5fd" stroke-width="2" stroke-dasharray="5 8"/>'
          '<path d="M342 68 300 96l12 4 6 16 24-48z" stroke="#0ea5e9" stroke-width="2" stroke-linejoin="round" fill="#fff"/>'
          '<path d="M150 300C200 290 240 270 268 250" stroke="#a5b4fc" stroke-width="2" stroke-dasharray="5 8"/>'
          '<path d="M292 232 268 250l7 2 4 10 13-28z" stroke="#10b981" stroke-width="2" stroke-linejoin="round" fill="#fff"/></svg>')
PLANE = ('<svg class="pl {0}" viewBox="0 0 130 140" fill="none"><path d="M10 130C40 110 70 80 92 46" stroke="#a5b4fc" stroke-width="2" stroke-dasharray="5 8"/>'
         '<path d="M118 24 92 46l8 3 4 11 14-36z" stroke="#6366f1" stroke-width="2" stroke-linejoin="round" fill="#fff"/></svg>')


def neet_strip():
    """Women aged 15 to 29 not in work, study or training, one dot a state."""
    rows = json.loads(read("data/neet-india.json"))["rates"]["usual"]["Rural+Urban"]["Female"]
    v = {k: r[1] for k, r in rows.items() if k != "all India"}
    india = rows["all India"][1]
    lo, hi = min(v, key=v.get), max(v, key=v.get)

    def x_of(n):
        return 6 + n / 60 * 164
    placed = []
    for k, n in sorted(v.items(), key=lambda z: z[1]):
        x, y, s = x_of(n), 0, 0
        while any((x - a) ** 2 + (y - b) ** 2 < 4.3 ** 2 for a, b, _ in placed):
            s += 1
            y = ((s + 1) // 2) * 1.1 * (1 if s % 2 else -1)
        placed.append((x, y, k))
    top, low = min(y for _, y, _ in placed) - 1.9, max(y for _, y, _ in placed) + 1.9
    dots = "".join(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="1.8" fill="{"#c2410c" if k in (lo, hi) else "#7dabd0"}"/>' for x, y, k in placed)
    axis = "".join(f'<path d="M{x_of(t):.1f} {low + 1:.2f}v1.4" stroke="#94a3b8" stroke-width=".3"/><text x="{x_of(t):.1f}" y="{low + 5.6:.2f}" text-anchor="middle" style="fill:#475569;font-weight:400">{t}%</text>' for t in range(0, 61, 10))
    ends = "".join(f'<text x="{x_of(v[k]) + d:.2f}" y="1.1" text-anchor="{a}" style="fill:#9a3412">{e(k)} {v[k]:.0f}%</text>' for k, a, d in ((lo, "end", -3), (hi, "start", 3)))
    return (f'<svg class="st" viewBox="0 {top - 5:.2f} 176 {low - top + 12:.2f}">{axis}{dots}<path d="M{x_of(india):.2f} {top - 1:.2f}V{low + 1:.2f}" stroke="{INK}" stroke-width=".5"/>'
            f'<text x="{x_of(india):.2f}" y="{top - 2:.2f}" text-anchor="middle">India {india:.0f}%</text>{ends}</svg>')


def cal():
    """March 2027 in the Fieldwork Planner; 1 March is a Monday."""
    holidays = {int(d) for d in re.findall(r"\['2027-03-(\d\d)','[^']+',1,1\]", read("Labs/fieldwork-planner-lab.html"))}
    if not holidays:
        stop("no March 2027 holidays found in the Fieldwork Planner")
    s = "".join(f'<text x="{i * 12.2 + 5.6:.1f}" y="-2" text-anchor="middle" fill="#475569">{d}</text>' for i, d in enumerate("Mon Tue Wed Thu Fri Sat Sun".split()))
    for d in range(1, 32):
        col, row = (d - 1) % 7, (d - 1) // 7
        hol, work = d in holidays, 4 <= d <= 20 and col != 6
        fill, ink = ("#ffedd5", "#9a3412") if hol else ("#bae6fd", "#075985") if work else ("#fff", "#475569")
        s += (f'<rect x="{col * 12.2:.1f}" y="{row * 8.6:.1f}" width="11.2" height="7.6" rx="1" fill="{fill}"/>'
              f'<text x="{col * 12.2 + 5.6:.1f}" y="{row * 8.6 + 4.9:.1f}" text-anchor="middle" fill="{ink}">{d}</text>')
    return f'<svg class="cal" viewBox="0 -5 84.4 47">{s}</svg>'


def head(title, lede, planes=PLANE):
    return f'<header>{planes.format("ph")}<h2>{title}</h2><p class="ld">{lede}</p></header>'


def rows(items, cls="rw"):
    return f'<ul class="{cls}">' + "".join(f"<li><b>{e(a)}</b><span>{e(b)}</span></li>" for a, b in items) + "</ul>"


def nums(items):
    return '<ul class="nm">' + "".join(f"<li><b>{e(str(a))}</b><span>{e(b)}</span></li>" for a, b in items) + "</ul>"


def first(what, page_list, *patterns):
    """The first match of any pattern on any of the pages, tried in order."""
    for p in page_list:
        if not (ROOT / p).exists():
            continue
        s = plain(p)
        for rx in patterns:
            m = re.search(rx, s)
            if m:
                return m[1]
    return stop(f"could not find {what} on {', '.join(page_list)}")


def cap(n):
    w = words(n) if n < 100 else str(n)
    return w[0].upper() + w[1:]


# What each Pro Studio tool does, in the brochure's words. A tool that is not
# here takes its description from scripts/landing/games_studios_text.py.
PRO = {
    "tor-builder": "It drafts terms of reference for an evaluation or a study, with a costing sheet that calculates the totals.",
    "rq-builder": "It helps you turn a topic into a research question, using the PICO or SPIDER framework.",
    "qual-insights-lab": "It is for coding interview transcripts, keeping memos and comparing cases.",
    "viz-cookbook": "It has {recipes} charts for survey and programme data, with the Python code for each.",
    "code-converter-pro": "It converts analysis code between R, Python, Stata and SPSS.",
    "ai-canvas-pro": "It asks ten questions about how a programme plans to use AI.",
    "field-notes": "It is a collection of {notes} short observations from fieldwork in South Asia.",
    "advisory-board-pro": "Four AI advisers discuss a decision: an economist, a field practitioner, a behavioural scientist and a critic.",
    "vaniscribe": "It transcribes recorded interviews in Indian languages, or translates them into English.",
}
SIMS = {
    "commons-crisis-game": "Five families fish the same sea, and each one decides how much to take.",
    "gender-equity-game": "Players divide the 24 hours of one household between paid and unpaid work.",
    "public-health-game": "Players have ten weeks and a limited budget to contain an outbreak.",
    "counterfactual-game": "Players work out what would have happened without a programme.",
    "climate-action-game": "Players divide 100 credits between cutting emissions and protecting people.",
    "real-middle-india": "Players try to run a household on ₹25,000 a month.",
    "prisoners-dilemma-game": "Two traders each choose between a fair deal and cheating the other.",
    "digital-ethics-game": "Players decide whether an algorithm should approve loans.",
}
DIVES = {
    "farm-animal-welfare-india": "These {n} readings cover India's cruelty law, the Supreme Court judgment on the dignity of animals, and the treatment of farmed birds.",
    "randomista-economics": "These {n} readings cover the rise of randomised trials, the 2019 Nobel Prize and the criticism of experiments in development.",
    "measuring-empowerment": "These {n} readings are for evaluators who have to measure agency and autonomy, and who find that income is a poor substitute.",
    "politics-of-targeting": "These {n} readings ask whether welfare should go to everyone or only to the poor, and who gets left out.",
    "the-stunting-puzzle": "These {n} readings ask why South Asia's children are among the most stunted in the world, and what has reduced stunting.",
    "ai-and-development": "These {n} readings look at what AI can do for poor people and at the harm it can do to them.",
}
EXPLORERS = {"NFHS": "Health and nutrition", "NEET": "Young people out of work and study", "MGNREGA": "Rural work guarantee", "Union Budget": "The Union Budget",
             "CSR Explorer": "Company giving (CSR)", "Prisons": "Prisons and undertrials", "Air Quality": "Air quality", "Caste Lists": "Caste lists since 1931",
             "District Lineage": "How districts have split", "Travel Survey": "Travel to work and school", "Energy": "Energy", "Election": "Election turnout",
             "NAS": "What children learn (NAS)", "Data Centres": "Data centres", "Scheme Tracker": "Schemes and their audits", "Case Outcomes": "What happens after an FIR"}


def build():
    flag = flagship.courses()
    if len(flag) != C["flagship-courses"]:
        stop("the flagship courses and data/counts.json disagree")
    hours = [c["hours"] for c in flag.values() if c["hours"]]
    price = {k: first(k + " price", ("premium.html",), k + r"\b[^₹]{0,160}₹ ?([\d,]+) ?(?:/ ?(?:month|user)|a (?:month|person))") for k in ("Practitioner", "Professional", "Team Plan")}
    dives = {d["id"]: d for d in json.loads(read("data/deep-dives.json"))["deep_dives"]}
    readings = sum(d["reading_count"] for d in dives.values())
    if len(dives) != C["deep-dives"]:
        stop("data/deep-dives.json and data/counts.json disagree")
    judgments = len(json.loads(read("data/judgments.json"))["judgments"])
    code = len([p for p in (ROOT / "code").glob("*.html") if p.name != "index.html"])
    if code != sum(len(l.split()) for _, _, l in codeschool.GROUPS):
        stop("the Code School courses changed")
    P = packs.packs()
    if len(P) != C["practice-packs"]:
        stop("the Practice Packs and data/counts.json disagree")
    for what, n, key in (("Free Studio tools", sum(len(t) for _, _, t in gst.STUDIO), "labs"), ("Pro Studio tools", len(gst.PRO), "premium-tools")):
        if n != C[key]:
            stop(f"{n} {what} are listed in scripts/landing/games_studios_text.py and data/counts.json says {C[key]}")
    decks = {d["slug"]: html.unescape(d["title"]) for d in json.loads(read("data/decks.json"))["decks"]}
    if len(decks) != C["foundational-courses"]:
        stop("the 101 decks and data/counts.json disagree")
    as_of = " ".join(re.search(r"^## v.*?([A-Z][a-z]+) \d{1,2}, (\d{4})", read("docs/changelog.md"), re.M).groups())

    def pg(n, body, cls=""):
        foot = f'<footer><span>ImpactMojo</span><span>www.impactmojo.in</span><span>{n}</span></footer>' if 1 < n < 12 else ""
        return f'<section class="pg {cls}" id="p{n}">{body}{foot}</section>'

    covers = "".join(img(f"assets/images/products/notes-{k}.webp", 520, f"f{i}") for i, k in enumerate(("mel", "gender", "causal", "devecon", "law")))
    inside = "".join(f"<li><span>{a}</span><b>{b}</b></li>" for a, b in (
        ("Courses", "3"), ("Free Studio", "6"), ("Pro Studio and games", "7"), ("Data", "8"), ("Reading", "9"), ("Law and teaching", "10"), ("What is sold", "11")))
    cover = (PLANES.format("pc") + '<p class="wm">ImpactMojo</p><h1>Free <span class="hl">courses, tools and data</span> for development work in South Asia</h1>'
             '<p class="sub">This booklet describes what ImpactMojo offers to programme staff, researchers, evaluators and teachers.</p>'
             + f'<div class="fan"><div class="in"><h2>Contents</h2><ul>{inside}</ul></div>{covers}</div>')

    jobs = [("Planning a survey", "The Fieldwork Planner works out the days, the budget and the calendar. The Sampling Design Studio works out how many people to interview.", 6),
            ("Writing a logframe", "The LogFrame Builder takes you through the table one row at a time. You can export the finished table free of charge.", 6),
            ("Reading an evaluation", "The course on causal inference explains what an evaluation must compare before it can say that a programme caused a change.", 4),
            ("Quoting a figure", "The Data Room has figures on schools, nutrition, work, prisons and air quality. Each figure names its source.", 8),
            ("Following the law", f"{cap(C['law-guides'])} guides explain Indian laws, including those on foreign funding, CSR, workplace harassment and child protection.", 10),
            ("Training a team", "There are slides for teaching, handouts for printing and simulations for groups. You can also book a workshop.", 10)]
    p2 = (head("What ImpactMojo offers", "ImpactMojo is a library of courses, tools and data for people who work in development. This page lists six common tasks and the page of this booklet that covers each one.")
          + '<ul class="jobs">' + "".join(f"<li><h3>{a}</h3><p>{b}</p><small>Page {n}</small></li>" for a, b, n in jobs) + "</ul>"
          + "<h3 class='bar'>What the library holds</h3>"
          + nums([(C["flagship-courses"], "flagship courses"), (C["foundational-courses"], "short 101 courses"), (C["labs"], "Free Studio tools"), (C["games"], "games and simulations"),
                  (C["data-explorers"], "data explorers"), (C["reading-companions"], "reading companions"), (C["handouts"], "handouts to print"), (C["law-guides"], "law guides")])
          + '<div class="two t"><div><h3>Who it is for</h3><p>ImpactMojo is for NGO staff, researchers, evaluators, teachers and students. It is also for people in government and foundations who have to read evaluations and proposals. The examples come from India, Bangladesh, Nepal, Pakistan and Sri Lanka.</p></div>'
          "<div><h3>What it costs</h3><p>The courses, the reading, the data and the Free Studio are free, and most pages open without an account. A free account saves your progress. Page 11 lists what is sold and the prices.</p></div></div>")

    def course(k):
        c = flag[k]
        size = c["size"].replace(" and a capstone", ", capstone") + (f", {c['hours']} hours" if c["hours"] else "")
        return f'<li>{motifs.svg(k)}<div><h4>{e(c["title"])}</h4><p>{e(c["lede"])}</p><small>{size}</small></div></li>'

    def group(names):
        return "".join(f"<h3 class='bar'>{e(g)}</h3><ul class='cs{" three" if len(l.split()) == 3 else ""}'>{''.join(course(k) for k in l.split())}</ul>" for g, l in flagship.GROUPS if g in names)
    G = [g for g, _ in flagship.GROUPS]
    p3 = head("Flagship courses", f"There are {C['flagship-courses']} flagship courses, all of them free. Most take between {min(hours)} and {max(hours)} hours, and you study at your own pace.") + group(G[:1] + [g for g, l in flagship.GROUPS if len(l.split()) == 3])
    p4 = group([g for g, l in flagship.GROUPS[1:] if len(l.split()) != 3]) + ('<p class="nb">If you finish a course while signed in, you receive a free completion certificate, which is kept on your account page. Most courses also have an AI study companion that answers questions from the text of the course.</p>')

    tr = "".join(f"<div><h3>{e(name)}</h3><p>{e(', '.join(sorted(re.sub(r' 101$', '', decks[s]) for s in slugs.split())))}</p></div>" for _, name, slugs in series101.TRACKS)
    p5 = (head("Short courses", f"The 101 series has {C['foundational-courses']} courses. Each one covers a single topic in about a hundred slides.")
          + f"<h3 class='bar'>The 101 series, by subject</h3><div class='tr'>{tr}</div>"
          + f"<h3 class='bar'>Code School</h3><p class='nt'>Code School has {code} free courses on software for analysis and data collection.</p>"
          + rows([("In the browser", "R, Python, SQL, pandas, the tidyverse, survey data and Shiny. The code runs inside the page."),
                  ("In other software", "Excel, Google Sheets, Power BI, Stata, SPSS, jamovi, JASP, OpenRefine, Open Data Editor, QGIS, Git and Quarto."),
                  ("On a phone", "KoboToolbox and ODK forms for fieldwork.")])
          + "<h3 class='bar'>Practice Packs and case challenges</h3>"
          + f'<div class="two t"><p>There are {len(P)} Practice Packs. Each has four modules and helps you write one document for your own programme, such as {e(packs.DOCS["logframe-building"].lower())} or {e(packs.DOCS["programme-costing"].lower())}. The first two modules of every pack are free.</p>'
          f'<p>There are also {C["challenges"]} case challenges. Each one gives the facts of a realistic decision and a guide for scoring your answer. You can work through them alone or with a team.</p></div>')

    st = "".join(f"<div><h3>{e(g)}</h3><ul>{''.join(f'<li><b>{e(n)}</b> {e(w)}</li>' for w, n, _ in t)}</ul></div>" for g, _, t in gst.STUDIO)
    p6 = head("Free Studio", f"The Free Studio has {C['labs']} tools that run in the browser. Each one helps you produce a piece of work, such as a logframe, a sample size or a budget. Your work stays in your browser, and exporting it is free.") + f'<div class="stu">{st}</div>'

    sims = "".join(f'<li>{img(f"assets/images/landing/games/{k}.webp", 760)}<h4>{e(gst.SIMS[k][1])}</h4><p>{e(d)}</p></li>' for k, d in SIMS.items())
    notes = json.loads(read("premium-tools/field-notes-data/notes.json"))
    fill = {"recipes": len(json.loads(read("data/viz-cookbook.json"))), "notes": len(notes if isinstance(notes, list) else notes["notes"])}
    pro = [(v[0], PRO.get(k, v[1]).format(**fill)) for k, v in gst.PRO.items()]
    p7 = (f'<div class="two sp"><div><h3>The Fieldwork Planner</h3><p>You enter your sample and your team. The planner finds the working days, leaves out Sundays and festivals, warns you about the rains and adds up the cost in rupees. In this example for March 2027 the blue days are for fieldwork and the orange days are holidays.</p></div>{cal()}</div>'
          + f"<h3 class='bar'>Pro Studio</h3><p class='nt'>Pro Studio has {words(C['premium-tools'])} tools for research work. Page 11 says which plan each export needs.</p>" + rows(pro, "rw c2")
          + f"<h3 class='bar'>Simulations and games</h3><p class='nt'>There are {C['games']} games, and {C['game-simulations']} of them are simulations in which players make a decision and see what follows. The others are short puzzles for revision or for the start of a session.</p>"
          + f'<ul class="sims">{sims}</ul>')

    ex = [x["title"] for x in SEARCH if x["type"] == "explorer"]
    for k in EXPLORERS:
        if not any(k in t for t in ex):
            stop(f"no explorer is called {k} any more")
    p8 = (head("Data Room", f"The Data Room has {C['data-explorers']} explorers with figures for India's states and districts. Each explorer names the source of its figures.")
          + f'<div class="fig"><h3>Women aged 15 to 29 who are not working, studying or training</h3>{neet_strip()}<small>Each dot is a state or union territory of India. The source is the Periodic Labour Force Survey, 2025, and the figures are in the NEET Explorer.</small></div>'
          + "<h3 class='bar'>Some of the subjects covered</h3><ul class='tags'>" + "".join(f"<li>{e(n)}</li>" for n in EXPLORERS.values()) + "</ul>"
          + "<h3 class='bar'>More data</h3>"
          + rows([("Dataverse", f"This is a list of {C['dataverse']} places to find data, papers and software, with South Asian sources first."),
                  ("By the numbers", f"There are {C['by-the-numbers']} charts. Each one explains a single figure, its source and what it leaves out."),
                  ("Investigations", f"There are {C['data-notes']} articles that check public claims against public data.")])
          + "<h3 class='bar'>Related sites</h3><ul class='sites'>"
          + "".join(f'<li>{img(f"assets/images/sites/{k}.webp", 620)}<h4>{n}</h4><p>{d}</p></li>' for k, n, d in (
              ("how-india-lives", "How India Lives", "This site has state maps of health, work and schooling."),
              ("policydhara", "PolicyDhara", "This site lists new policy documents and bills."),
              ("impactlex", "ImpactLex", "This is a glossary of development terms."))) + "</ul>")

    disc = first("the number of Dev Discourses readings", ("premium.html", "index.html", "products.html", "transparency.html"), r"([\d,]+)\+? Dev Discourses", r"Development Discourses[^.]{0,80}?([\d,]{3,})")
    cases = first("the number of case studies", ("premium.html", "index.html", "catalog.html"), r"(\d+) case studies from \d+ countries")
    lex = len([t for t in json.loads(read("impactlex/data/seed-snapshot.json"))["terms"] if t.get("status") != "rejected"])
    pick = {k: v for k, v in DIVES.items() if k in dives}
    if len(pick) != len(DIVES):
        stop("a Deep Dive named in the brochure is gone: " + ", ".join(set(DIVES) - set(pick)))
    shelf9 = [("Reading companions", f"These cover {C['reading-companions']} books and papers chapter by chapter, with related evidence from South Asia."),
              ("Deep Dives", f"These are {C['deep-dives']} annotated reading lists with {readings:,} readings in all. Each list is about one question."),
              ("Dev Discourses", f"This library has more than {disc} papers, books and reports. Each entry says whether it is free to read."),
              ("Dev Case Studies", f"There are {cases} case studies of development programmes, each with its references."),
              ("ImpactLex", f"The glossary explains {lex} development terms. Each entry says whether an editor has reviewed it."),
              ("Timelines", f"There are {words(C['timelines'])} timelines, on subjects such as Indian welfare policy and the measurement of results."),
              ("Handouts", f"There are {C['handouts']} sheets to print for teaching, training or reference."),
              ("Field Radio", f"There are {words(C['field-radio'])} short audio notes on monitoring, evaluation and practice, with transcripts.")]
    posters = next((v for k, v in C.items() if "poster" in k), None)
    if posters:
        shelf9.append(("Posters", f"There are {posters} posters on asking and answering research questions, free to download."))
    p9 = (head("Reading Room", "The Reading Room has companions to books and papers, reading lists, case studies and handouts. All of it is free.")
          + rows(shelf9, "rw tall")
          + "<h3 class='bar'>Six of the Deep Dives</h3><ul class='dv'>" + "".join(f"<li><h4>{e(dives[k]['title'])}</h4><p>{e(d.format(n=dives[k]['reading_count']))}</p></li>" for k, d in pick.items()) + "</ul>")

    laws = [("Foreign contributions", "This guide covers FCRA registration, the designated bank account and how the money may be spent."),
            ("Company giving (CSR)", "This guide covers the two per cent duty, Schedule VII and what a company may ask of a partner."),
            ("Workplace harassment", "This guide covers Internal Committees and the time limits under the POSH Act."),
            ("Child protection", "This guide covers the duty to report under POCSO, and the Juvenile Justice Act."),
            ("Disability", "This guide covers what the RPwD Act asks of employers and of public buildings."),
            ("Right to information", "This guide covers how to file an application and how to appeal."),
            ("Running an NGO", "This guide covers the choice of legal form, tax registration and yearly filings."),
            ("Land and forests", "This guide covers land acquisition, consent and the Forest Rights Act.")]
    if len(laws) != C["law-guides"]:
        stop("the law guides changed")
    sessions = [("Team workshops", "A workshop takes three days and covers one subject. The standard price is " + first("the workshop price", ("workshops.html",), r"Standard\s+(₹[\d,]+)\s+for up to") + " for a group of up to six people."),
                ("Coaching", "One-to-one sessions cover careers, research design and data. The price is on a sliding scale."),
                ("Community", "The WhatsApp group for practitioners is free to join.")]
    if (ROOT / "dojos.html").exists():
        sessions.insert(0, ("Dojos", "Practice sessions last 90 minutes and are held in Delhi, Bangalore and online. Each one costs " + first("the dojo price", ("dojos.html",), r"[Pp]er session (₹ ?[\d,]+)", r"(₹ ?[\d,]+) per person") + " a person."))
    p10 = (head("Law, teaching and practice", "This page lists the law guides, the teaching materials and the sessions you can book.")
           + "<h3 class='bar'>Guides to Indian law for the social sector</h3>" + rows(laws, "rw c2")
           + f'<p class="nt">The guides come with a list of {judgments} court judgments that affect NGOs, state programmes and the people they serve. They explain the law and do not replace legal advice.</p>'
           + "<h3 class='bar'>Materials for teachers and trainers</h3>"
           + rows([("Facilitator Kits", f"There are {words(C['facilitator-kits'])} session plans of 45 minutes for up to 30 people. You can download, edit and run them."),
                   ("Teach with ImpactMojo", "This page matches the courses to syllabi and explains how to run them in a classroom."),
                   ("LMS Export", "This tool packages a course for Moodle, Canvas or Blackboard in the SCORM or Common Cartridge format."),
                   ("Gradebook", "This tool turns a folder of student work into one marks file on your own computer.")])
           + "<h3 class='bar'>Sessions you can book</h3>" + rows(sessions))

    plans = [("Learner", "Free", ["All the courses, reading and data", "Free Studio and the Game Library", "Two modules of every Practice Pack", "Certificates for completed courses"]),
             ("Practitioner", f"₹{price['Practitioner']} a month", [f"All {C['practice-packs']} Practice Packs in full", "Export from the Research Question and ToR Builders", "A public page for your certificates", "The moderated Discord server"]),
             ("Professional", f"₹{price['Professional']} a month", ["Everything in Practitioner", "Export from the other Pro Studio tools", "The Advisory Board without your own key", "Priority for coaching requests"]),
             ("Team", f"₹{price['Team Plan']} a person a month", ["Professional for every member", "A dashboard of completion and scores", "Learning paths for your team", "GST invoices on request"])]
    shelf = [("notes-pubpol", "Course notes", r"Course notes (₹[\d,]+) each"), ("logframe", "Templates", r"Templates (₹[\d,]+) each"), ("survey-design-workbook", "Workbooks and decks", r"Workbooks and decks (₹[\d,]+) each"),
             ("rti-annotated", "Annotated laws", r"Annotated laws (₹[\d,]+) each"), ("poster-mel-stats", "Posters and refreshers", r"Refreshers, posters and checklists (₹[\d,]+ to ₹[\d,]+)")]
    goods = "".join(f'<li>{img(f"assets/images/products/{k}.webp", 420)}<h4>{n}</h4><p>{first("the price of " + n, ("products.html",), rx)}</p></li>' for k, n, rx in shelf)
    p11 = (head("What is sold", "Membership plans and printable files are sold, and the income pays for the free material. A file is bought once and is yours to keep.")
           + "<h3 class='bar'>Membership</h3><ul class='pln'>" + "".join(f"<li><h4>{n}</h4><b>{p}</b><ul>{''.join(f'<li>{e(x)}</li>' for x in l)}</ul></li>" for n, p, l in plans) + "</ul>"
           + f"<h3 class='bar'>Files to buy</h3><ul class='shelf'>{goods}</ul>"
           + "<h3 class='bar'>South Asia Research Workbooks</h3>"
           + f'<div class="two t"><p>Six workbooks teach how to draw findings from programme data. An exercise gives you a wage register, a survey table or a budget and asks what it shows. You write down your reading and compare it with a worked answer.</p><p>Each workbook costs {first("the workbook price", ("products.html",), r"Research workbooks (₹[0-9,]+) each")}, and there are lower prices for a set of three and for all six. You can download a free sample and try some exercises in the browser at workbooks.impactmojo.in.</p></div>'
           + "<h3 class='bar'>How to pay</h3>"
           + rows([("In India", "Pay by UPI and enter the payment reference in the form beside the product or plan."),
                   ("From other countries", "Write to hello@impactmojo.in and pay in US dollars by PayPal or Wise.")]))

    p12 = (PLANES.format("pc") + '<h2>How to start</h2><p class="sub">You can open a course, a tool or an explorer without an account.</p>'
           + f'<div class="ct">{qr_code()}<div><b>www.impactmojo.in</b><p>hello@impactmojo.in</p></div></div>'
           + '<div class="two t"><div><h3>Languages</h3><p>Pages can be read in Hindi, Tamil, Bengali, Marathi or Telugu from the language menu. Most translations are made by machine, so please check the English before you quote one.</p></div>'
           "<div><h3>Reading settings</h3><p>Every page has light and dark colours and a reading font for dyslexia. Courses can be saved and read without a connection.</p></div>"
           "<div><h3>Using the material</h3><p>The content is released under CC BY-NC-ND 4.0. You may share it unchanged and free of charge, with credit to ImpactMojo. Please write to us if you need to do more than that.</p></div>"
           "<div><h3>Corrections</h3><p>If a figure or a law looks out of date, please write to hello@impactmojo.in and tell us.</p></div></div>"
           + f'<p class="dt">The contents are as of {as_of}.</p>')

    pages = "".join(pg(i + 1, b, c) for i, (b, c) in enumerate([(cover, "wash cover"), (p2, ""), (p3, ""), (p4, ""), (p5, ""), (p6, ""), (p7, ""), (p8, ""), (p9, ""), (p10, ""), (p11, ""), (p12, "wash last")]))
    if re.search("\u2014|\u2013", pages):
        stop("a dash reached the brochure")
    css = "".join(f"@font-face{{font-family:{fam};font-weight:{w};src:url(data:font/woff2;base64,{font(f)}){r}}}\n" for fam, w, f, r in (
        ("AM", "400", "amaranth-400.woff2", ""), ("AM", "700", "amaranth-700.woff2", ""),
        ("IN", "100 900", "inter-var.woff2", ""), ("IN", "100 900", "inter-var-ext.woff2", ";unicode-range:U+20A0-20CF")))
    css += (HERE / "style.css").read_text()
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f"<title>ImpactMojo: courses, tools and data for development work</title><style>{css}</style></head><body>{pages}</body></html>")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--html"]
    if len(args) != 1:
        sys.exit(__doc__)
    out = Path(args[0]).resolve()
    out.mkdir(parents=True, exist_ok=True)
    (out / "brochure.html").write_text(build(), encoding="utf-8")
    print(f"wrote {out / 'brochure.html'}")
    if "--html" not in sys.argv:
        sys.exit(subprocess.run(["node", str(HERE / "render.mjs"), str(out)]).returncode)
