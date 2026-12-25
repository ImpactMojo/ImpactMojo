#!/usr/bin/env python3
"""Write the ImpactMojo brochure: a twelve-page A4 booklet.

Names, prices, hours, counts and tools are read from the site's own pages and
data when this runs, through the modules in scripts/landing/. The PDF is
downloads/impactmojo-brochure.pdf in Supabase Storage, and /brochure in
_redirects points at it. After a count, a course or a price changes, build and
print it again and upload it over the old file, because nothing compares the two.

Usage:
  python3 scripts/brochure/build.py OUT_DIR    write OUT_DIR/brochure.html
  node scripts/brochure/render.mjs OUT_DIR     print it to OUT_DIR/impactmojo-brochure.pdf
"""
import base64
import html
import io
import json
import re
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


MORE_DIVES = ("politics-of-targeting", "ai-and-development")


def build():
    flag = flagship.courses()
    if len(flag) != C["flagship-courses"]:
        stop("the flagship courses and data/counts.json disagree")
    hours = [c["hours"] for c in flag.values() if c["hours"]]
    prem, prod = plain("premium.html"), plain("products.html")
    price = {k: find(k + r"\b[^₹]{0,110}₹ ?([\d,]+) ?/(?:month|user)", prem, k + " price") for k in ("Practitioner", "Professional", "Team Plan")}
    dive_n, readings = 0, 0
    dives = json.loads(read("data/deep-dives.json"))["deep_dives"]
    readings = sum(d["reading_count"] for d in dives)
    judgments = len(json.loads(read("data/judgments.json"))["judgments"])
    code = len([p for p in (ROOT / "code").glob("*.html") if p.name != "index.html"])
    if code != sum(len(l.split()) for _, _, l in codeschool.GROUPS):
        stop("the Code School courses changed")
    P = packs.packs()
    studio_n = sum(len(t) for _, _, t in gst.STUDIO)
    if studio_n != C["labs"]:
        stop(f"{studio_n} Free Studio tools are listed and data/counts.json says {C['labs']}")
    decks = {d["slug"]: html.unescape(d["title"]) for d in json.loads(read("data/decks.json"))["decks"]}
    if len(decks) != C["foundational-courses"]:
        stop("the 101 decks and data/counts.json disagree")
    as_of = " ".join(re.search(r"^## v.*?([A-Z][a-z]+) \d{1,2}, (\d{4})", read("docs/changelog.md"), re.M).groups())

    def pg(n, body, cls=""):
        foot = f'<footer><span>ImpactMojo</span><span>www.impactmojo.in</span><span>{n}</span></footer>' if 1 < n < 12 else ""
        return f'<section class="pg {cls}" id="p{n}">{body}{foot}</section>'

    fan = "".join(img(f"assets/images/products/notes-{k}.webp", 520, f"f{i}") for i, k in enumerate(("gender", "causal", "mel", "devecon", "law")))
    cover = (PLANES.format("pc") + '<p class="wm">ImpactMojo</p><h1>Learn a method, <span class="hl">find a tool</span>, look up the data</h1>'
             '<p class="sub">Free courses, tools and data for people who work in development in South Asia</p>' + f'<div class="fan">{fan}</div>')

    jobs = [("Plan a survey", "The Fieldwork Planner works out days, budget and calendar. The Sampling Design Studio works out how many people to ask.", 6),
            ("Write a logframe", "Build it one row at a time in the LogFrame Builder, then check each indicator against what you can collect.", 6),
            ("Judge an evaluation", "Learn what a comparison has to show before anyone can say the programme caused the change.", 4),
            ("Quote a figure for your state", "Schools, nutrition, work, prisons and air, each with its source beside it.", 8),
            ("Know what the law asks of you", "FCRA, CSR, the POSH Act, child protection and land, in plain English.", 10),
            ("Train your team", "Slides to teach from, sheets to print, and simulations a room can play together.", 10)]
    p2 = (head("What do you have to do this week?", "ImpactMojo is a library of courses, tools and data for development work. Start with the job in front of you.")
          + '<ul class="jobs">' + "".join(f"<li><h3>{a}</h3><p>{b}</p><small>Page {n}</small></li>" for a, b, n in jobs) + "</ul>"
          + "<h3 class='bar'>What is inside</h3>"
          + nums([(C["flagship-courses"], "flagship courses"), (C["foundational-courses"], "short 101 courses"), (C["labs"], "Free Studio tools"), (C["games"], "games and simulations"),
                  (C["data-explorers"], "data explorers"), (C["reading-companions"], "reading companions"), (C["handouts"], "handouts to print"), (C["law-guides"], "law guides")])
          + '<div class="two t"><div><h3>Who it is for</h3><p>Programme staff in NGOs, researchers, evaluators, teachers, students, and people in government and foundations who have to read what the others write. The examples come from India, Bangladesh, Nepal, Pakistan and Sri Lanka.</p></div>'
          "<div><h3>What it costs</h3><p>The courses, the reading, the data and the Free Studio are free, and most of it opens without an account. A free account keeps your place. Page 11 sets out what is sold.</p></div></div>")

    def course(k):
        c = flag[k]
        size = c["size"].replace(" and a capstone", ", capstone") + (f", {c['hours']} hours" if c["hours"] else "")
        return f'<li>{motifs.svg(k)}<div><h4>{e(c["title"])}</h4><p>{e(c["lede"])}</p><small>{size}</small></div></li>'

    def group(names):
        return "".join(f"<h3 class='bar'>{e(g)}</h3><ul class='cs{" three" if len(l.split()) == 3 else ""}'>{''.join(course(k) for k in l.split())}</ul>" for g, l in flagship.GROUPS if g in names)
    G = [g for g, _ in flagship.GROUPS]
    p3 = head("Flagship courses", f"{C['flagship-courses']} full courses with South Asian cases. Most take {min(hours)} to {max(hours)} hours, at your own pace.") + group(G[:1] + [g for g, l in flagship.GROUPS if len(l.split()) == 3])
    p4 = group([g for g, l in flagship.GROUPS[1:] if len(l.split()) != 3]) + ('<p class="nb">Finish a course while you are signed in and you earn a free completion certificate, kept on your account page. Most courses have an AI study companion that answers questions from the course text.</p>')

    tr = "".join(f"<div><h3>{e(name)}</h3><p>{e(', '.join(sorted(re.sub(r' 101$', '', decks[s]) for s in slugs.split())))}</p></div>" for _, name, slugs in series101.TRACKS)
    p5 = (head("Short courses", "When you have an hour and a meeting to prepare for.")
          + f"<h3 class='bar'>The 101 series: {C['foundational-courses']} courses, a hundred slides each</h3><div class='tr'>{tr}</div>"
          + f"<h3 class='bar'>Code School: {code} courses in the software your office uses</h3>"
          + rows([(a, b) for a, b in (("In your browser", "R, Python, SQL, pandas, the tidyverse, survey data and Shiny, with code that runs in the page"),
                                      ("On your computer", "Excel, Google Sheets, Power BI, Stata, SPSS, jamovi, JASP, OpenRefine, QGIS, Git and Quarto"),
                                      ("On a phone in the field", "KoboToolbox and ODK forms"))])
          + f"<h3 class='bar'>Practice Packs: {len(P)} packs that each end in a document</h3>"
          + f'<div class="two t"><p>A pack has four modules and ends with something you can hand over: {e(packs.DOCS["logframe-building"].lower())}, {e(packs.DOCS["survey-instrument"].lower())}, {e(packs.DOCS["programme-costing"].lower())}, or {e(packs.DOCS["donor-reporting"].lower())}.</p>'
          f'<p>The first two modules of every pack are free. There are also {C["challenges"]} case challenges, each a real decision with an awkward set of facts, to work through alone or argue over as a team.</p></div>')

    st = "".join(f"<div><h3>{e(g)}</h3><ul>{''.join(f'<li><b>{e(n)}</b> {e(w)}</li>' for w, n, _ in t)}</ul></div>" for g, _, t in gst.STUDIO)
    p6 = head("Free Studio", f"{C['labs']} tools that each end in something you can use: a logframe, a sample size, a budget, a brief. Your work stays in your browser and exporting is free.") + f'<div class="stu">{st}</div>'

    shots = ("commons-crisis-game", "gender-equity-game", "public-health-game", "counterfactual-game",
             "climate-action-game", "real-middle-india", "prisoners-dilemma-game", "digital-ethics-game")
    sims = "".join(f'<li>{img(f"assets/images/landing/games/{k}.webp", 760)}<h4>{e(gst.SIMS[k][1])}</h4><p>{e(gst.SIMS[k][0])}</p></li>' for k in shots)
    notes = json.loads(read("premium-tools/field-notes-data/notes.json"))
    fill = {"recipes": words(len(json.loads(read("data/viz-cookbook.json")))), "notes": words(len(notes if isinstance(notes, list) else notes["notes"]))}
    fill = {k: x[0].upper() + x[1:] for k, x in fill.items()}
    pro = [(v[0], v[1].format(**fill)) for v in gst.PRO.values()]
    p7 = (f'<div class="two sp"><div><h3>The Fieldwork Planner, in March 2027</h3><p>Give it your sample and your team. It finds the working days, steps round Sundays, festivals and the rains, and adds up the cost in rupees. Blue days are for fieldwork and the orange ones are holidays.</p></div>{cal()}</div>'
          + f"<h3 class='bar'>Pro Studio: {C['premium-tools']} tools for research work</h3>" + rows(pro, "rw c2")
          + f"<h3 class='bar'>Simulations and games: {C['games']} to play</h3><p class='nt'>{C['game-simulations']} simulations put you in the decision before you have to make it at work. The rest are quick puzzles for revision or the start of a session.</p>"
          + f'<ul class="sims">{sims}</ul>')

    ex = [x["title"] for x in SEARCH if x["type"] == "explorer"]
    names = {"NFHS": "Health and nutrition", "NEET": "Young people out of work and study", "MGNREGA": "Rural work guarantee", "Union Budget": "The Union Budget",
             "CSR Explorer": "Company giving (CSR)", "Prisons": "Prisons and undertrials", "Air Quality": "Air quality", "Caste Lists": "Caste lists since 1931",
             "District Lineage": "How districts split", "Travel Survey": "Travel to work and school", "Energy": "Energy", "Election": "Election turnout",
             "NAS": "What children learn (NAS)", "Data Centres": "Data centres", "Scheme Tracker": "Schemes and their audits", "Case Outcomes": "What happens after an FIR"}
    for k in names:
        if not any(t.startswith(k) or k in t for t in ex):
            stop(f"no explorer is called {k} any more")
    p8 = (head("Data Room", f"{C['data-explorers']} explorers. Find your state or district, and see where each figure comes from.")
          + f'<div class="fig"><h3>Women aged 15 to 29 who are not working, studying or training</h3>{neet_strip()}<small>One dot for each state and union territory of India. Periodic Labour Force Survey, 2025, from the NEET Explorer.</small></div>'
          + "<h3 class='bar'>What you can look up</h3><ul class='tags'>" + "".join(f"<li>{e(n)}</li>" for n in names.values()) + "</ul>"
          + "<h3 class='bar'>Finding other people's data</h3>"
          + rows([("Dataverse", f"{C['dataverse']} places to find data, papers and software, with South Asia first, sorted by subject and by what each one lets you do."),
                  ("By the numbers", f"{C['by-the-numbers']} cards, each one figure worth knowing, with its source and what it leaves out."),
                  ("Data Notes", f"{C['data-notes']} short pieces on what a survey asked, how it asked, and what that does to the answer.")])
          + "<h3 class='bar'>Our other sites</h3><ul class='sites'>"
          + "".join(f'<li>{img(f"assets/images/sites/{k}.webp", 620)}<h4>{n}</h4><p>{d}</p></li>' for k, n, d in (
              ("how-india-lives", "How India Lives", "State maps of health, work and schooling"),
              ("policydhara", "PolicyDhara", "New policy documents, bills and evidence"),
              ("impactlex", "ImpactLex", "A glossary of development terms"))) + "</ul>")

    disc = find(r"([\d,]+\+?) Dev Discourses", prem.replace("|", " "), "the number of Dev Discourses readings") if re.search(r"[\d,]+\+? Dev Discourses", prem) else stop("premium.html no longer counts Dev Discourses")
    cases = find(r"(\d+) case studies from \d+ countries", prem, "the number of case studies")
    lex = find(r"ImpactLex glossary \((\d+) terms\)", prem, "the number of ImpactLex terms")
    top = sorted(dives, key=lambda d: -d["reading_count"])
    pick = [d for d in dives if d["id"] in ("farm-animal-welfare-india", "the-stunting-puzzle", "randomista-economics", "measuring-empowerment", *MORE_DIVES)]
    p9 = (head("Reading Room", "For the book you meant to read, and the one your funder keeps quoting.")
          + rows([("Reading companions", f"{C['reading-companions']} books and papers, chapter by chapter, set beside South Asian evidence."),
                  ("Deep Dives", f"{C['deep-dives']} annotated reading lists on hard questions, with {readings:,} readings between them and a note on why each one is there."),
                  ("Dev Discourses", f"{disc} papers, books and reports, sorted by topic, with a mark for what is free to read."),
                  ("Dev Case Studies", f"{cases} programmes from across the Global South, each with its citations."),
                  ("ImpactLex", f"{lex} development terms in plain words. Each entry says how it was written and whether an editor has reviewed it."),
                  ("Timelines", f"{C['timelines']} histories to scroll through, from Indian welfare policy to how we came to measure results."),
                  ("Handouts", f"{C['handouts']} sheets to print, for a session, a training or your own desk."),
                  ("Field Radio", f"{C['field-radio']} short audio notes on monitoring, evaluation and practice, with transcripts.")], "rw tall")
          + "<h3 class='bar'>Six Deep Dives to start with</h3><ul class='dv'>" + "".join(f"<li><h4>{e(d['title'])}</h4><p>{e(d['tagline'])}</p><small>{d['reading_count']} readings</small></li>" for d in pick) + "</ul>")
    if len(pick) != 6:
        stop("a Deep Dive named in the brochure is gone")

    laws = [("Foreign contributions", "FCRA registration, the designated account and what the money may be spent on."), ("CSR", "The two per cent duty, Schedule VII and what a company may ask of you."),
            ("Workplace harassment", "Internal Committees and time limits under the POSH Act."), ("Child protection", "The duty to report under POCSO, and the Juvenile Justice Act."),
            ("Disability", "What the RPwD Act asks of an employer and of a public building."), ("Right to information", "How to file an application, and the appeals after it."),
            ("Running an NGO", "Trust, society or Section 8 company, then tax and yearly filings."), ("Land and forests", "Acquisition, consent and the Forest Rights Act.")]
    if len(laws) != C["law-guides"]:
        stop("the law guides changed")
    p10 = (head("Law, teaching and practice", "For the compliance question on Monday and the session you are running on Thursday.")
           + f"<h3 class='bar'>{C['law-guides']} guides to Indian law for the social sector</h3>" + rows(laws, "rw c2")
           + f'<p class="nt">Beside the guides is a docket of {judgments} judgments that changed what organisations, state programmes and rights-holders can do. The guides explain the law. They do not replace advice on your own case.</p>'
           + "<h3 class='bar'>If you teach</h3>"
           + rows([("Facilitator Kits", f"{C['facilitator-kits']} ready sessions of 45 minutes for up to 30 people. Download, edit and run them."),
                   ("Teach with ImpactMojo", "Courses matched to syllabi, with notes on running them in a classroom."),
                   ("LMS Export", "Any course as a SCORM or Common Cartridge package for Moodle, Canvas or Blackboard."),
                   ("Gradebook", "A folder of student work from the Studios turned into one marks file, on your own computer.")])
           + "<h3 class='bar'>If you want people in the room</h3>"
           + rows([("Dojos", "Practice sessions of 90 minutes in Delhi, Bangalore or online, " + find(r"Per session (₹[\d,]+)", plain("dojos.html"), "the dojo price") + " a person."),
                   ("Team workshops", "Three days on one subject, from " + find(r"Standard workshop (₹[\d,]+)", plain("workshops.html"), "the workshop price") + " for a cohort of up to six people."),
                   ("Coaching", "One conversation on your career, your research design or your data, on a sliding scale."),
                   ("Community", "A WhatsApp group for practitioners, free to join.")]))

    plans = [("Learner", "Free", ["All the courses, reading and data", "Free Studio and the Game Library", "Two modules of every Practice Pack", "Certificates for the courses you finish"]),
             ("Practitioner", f"₹{price['Practitioner']} a month", ["All 18 Practice Packs in full", "Export from the Research Question and ToR Builders", "A public page for your certificates", "The moderated Discord server"]),
             ("Professional", f"₹{price['Professional']} a month", ["Everything in Practitioner", "Export from the other Pro Studio tools", "The Advisory Board without your own key", "Priority for coaching requests"]),
             ("Team", f"₹{price['Team Plan']} a person a month", ["Professional for everyone", "A dashboard of completion and scores", "Learning paths made for your team", "GST invoices on request"])]
    if C["practice-packs"] != 18:
        plans[1][2][0] = f"All {C['practice-packs']} Practice Packs in full"
    shelf = [("notes-pubpol", "Course notes", r"Course notes (₹[\d,]+) each"), ("logframe", "Templates", r"Templates (₹[\d,]+) each"), ("survey-design-workbook", "Workbooks and decks", r"Workbooks and decks (₹[\d,]+) each"),
             ("rti-annotated", "Annotated laws", r"Annotated laws (₹[\d,]+) each"), ("poster-mel-stats", "Posters and refreshers", r"Refreshers, posters and checklists (₹[\d,]+ to ₹[\d,]+)")]
    goods = "".join(f'<li>{img(f"assets/images/products/{k}.webp", 420)}<h4>{n}</h4><p>{find(rx, prod, n)}</p></li>' for k, n, rx in shelf)
    p11 = (head("What is sold", "Selling these keeps the rest free. You buy a file once and it is yours.")
           + "<h3 class='bar'>Membership</h3><ul class='pln'>" + "".join(f"<li><h4>{n}</h4><b>{p}</b><ul>{''.join(f'<li>{e(x)}</li>' for x in l)}</ul></li>" for n, p, l in plans) + "</ul>"
           + f"<h3 class='bar'>Things to keep and use</h3><ul class='shelf'>{goods}</ul>"
           + "<h3 class='bar'>South Asia Research Workbooks</h3>"
           + f'<div class="two t"><p>Six workbooks for turning programme data into findings you can defend. You are handed a wage register, a survey table or a budget, you write down what it lets you say, and then you compare your reading with a worked answer.</p><p>They cost {find(r"Research workbooks (₹[0-9,]+) each", prod, "the workbook price")} each, with a price for three and for all six. Each has a free sample and exercises in the browser at workbooks.impactmojo.in.</p></div>'
           + "<h3 class='bar'>How to buy</h3>"
           + rows([("In India", "Pay by UPI and send the reference on the form beside the product or plan."),
                   ("From elsewhere", "Write to hello@impactmojo.in and pay in US dollars by PayPal or Wise.")]))

    p12 = (PLANES.format("pc") + '<h2>Start with one thing</h2><p class="sub">Open a course, a tool or a figure. You can begin without an account.</p>'
           + f'<div class="ct">{qr_code()}<div><b>www.impactmojo.in</b><p>hello@impactmojo.in</p></div></div>'
           + '<div class="two t"><div><h3>In your language</h3><p>Read any page in Hindi, Tamil, Bengali, Marathi or Telugu from the language menu. Most of it is machine translated, so check the English before you quote it.</p></div>'
           "<div><h3>On your terms</h3><p>Every page has light and dark colours and a reading font for dyslexia. Courses can be saved to read without a connection.</p></div>"
           "<div><h3>Using the material</h3><p>Content is released under CC BY-NC-ND 4.0. Share it with credit to ImpactMojo, free of charge and unchanged. Write to us if you need more than that.</p></div>"
           "<div><h3>Tell us what is wrong</h3><p>The site lists its known problems and the date each was fixed. If a figure or a law looks out of date, write and say so.</p></div></div>"
           + f'<p class="dt">Contents as of {as_of}. New work is added every month.</p>')

    pages = "".join(pg(i + 1, b, c) for i, (b, c) in enumerate([(cover, "wash cover"), (p2, ""), (p3, ""), (p4, ""), (p5, ""), (p6, ""), (p7, ""), (p8, ""), (p9, ""), (p10, ""), (p11, ""), (p12, "wash last")]))
    css = "".join(f"@font-face{{font-family:{fam};font-weight:{w};src:url(data:font/woff2;base64,{font(f)}){r}}}\n" for fam, w, f, r in (
        ("AM", "400", "amaranth-400.woff2", ""), ("AM", "700", "amaranth-700.woff2", ""),
        ("IN", "100 900", "inter-var.woff2", ""), ("IN", "100 900", "inter-var-ext.woff2", ";unicode-range:U+20A0-20CF")))
    css += (HERE / "style.css").read_text()
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f"<title>ImpactMojo: courses, tools and data for development work</title><style>{css}</style></head><body>{pages}</body></html>")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    (out / "brochure.html").write_text(build())
    print(f"wrote {out / 'brochure.html'}")
