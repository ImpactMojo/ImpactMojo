#!/usr/bin/env python3
"""Write the ImpactMojo brochure: one A4 sheet, printed on both sides, folded in three.

Every count comes from data/counts.json or is counted in the site's own files
at build time. The PDF is downloads/impactmojo-brochure.pdf in Supabase Storage,
and /brochure in _redirects points at it. After a count changes, build and print
it again and upload it over the old file, because nothing compares the two.

Usage:
  python3 scripts/brochure/build.py OUT_DIR    write OUT_DIR/brochure.html
  node scripts/brochure/render.mjs OUT_DIR     print it to OUT_DIR/impactmojo-brochure.pdf
"""
import base64
import html
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "scripts" / "landing")]
import motifs  # noqa: E402
from qr import ROWS  # noqa: E402

C = json.loads((ROOT / "data/counts.json").read_text())

# Flagship courses by folder, with a title short enough for a 23 mm column.
COURSES = [
    ("devecon", "Understanding Development"),
    ("pubpol", "Public Policy"),
    ("pubchoice", "Public Choice"),
    ("livelihoods", "Livelihoods in India"),
    ("mel", "The Evidence Question"),
    ("nothing-about-us", "Nothing About Us Without Us"),
    ("causal", "Causal Inference"),
    ("dataviz", "Seeing Data"),
    ("powerBI", "Power BI for Practitioners"),
    ("devai", "AI for Impact"),
    ("gender", "Gender Studies"),
    ("sel", "Social-Emotional Skills"),
    ("law", "Constitution and Law"),
    ("poa", "Politics of Aspiration"),
    ("media", "Media for Development"),
    ("gandhi", "Gandhian Thought"),
    ("social-movements", "Social Movements"),
    ("intervention", "Designing What Works"),
    ("esg", "ESG in Practice"),
    ("llms", "Language Models"),
    ("gender-mel", "Gender-Sensitive MEL"),
    ("social-protection", "Social Protection"),
    ("nvc-rj", "Nonviolence in Practice"),
]
NAVY = "#142847"
EYE = '''<g fill="none" stroke-width="13"><path d="M-93 0C-60 -42 -30 -62 0 -62C30 -62 62 -40 93 0C62 40 30 62 0 62C-30 62 -60 42 -93 0Z" stroke="#fff" stroke-linejoin="round"/><g stroke-width="13.9"><path d="M-66 -31C-42 -52 -20 -62 0 -62" stroke="#0dc2b8"/><path d="M66 31C42 52 20 62 0 62" stroke="#0dc2b8"/></g></g><path d="M-74 0C-58 -20 -40 -34 -20 -38C-46 -18 -46 18 -20 38C-40 34 -58 20 -74 0Z" fill="#0f8b8d"/><path d="M74 0C58 -20 40 -34 20 -38C46 -18 46 18 20 38C40 34 58 20 74 0Z" fill="#25d46f"/><circle r="25" fill="none" stroke="#fff" stroke-width="14"/>'''
JOBS = [
    ("Plan a survey", "The Fieldwork Planner works out days, budget and calendar. The Sampling Design Studio works out how many people to ask.", "Free Studio"),
    ("Write a logframe", "Build it box by box in the LogFrame Builder, then check each indicator against what you can collect.", "Free Studio"),
    ("Judge an evaluation", "Learn what a comparison has to show before anyone can say the programme caused the change.", "Causal Inference, a flagship course"),
    ("Quote a figure for your district", "Schools, nutrition, work and more, each with its source.", "Data Room"),
    ("Know what the law asks of you", "FCRA, CSR, the POSH Act, data protection and land, in plain English.", "Law guides"),
    ("Train your team", "Slides to teach from, worksheets to print and case challenges to argue over.", "101 Series, Handouts, Challenges"),
]


def stop(msg):
    sys.exit("FAIL - " + msg)


def font(name):
    return base64.b64encode((ROOT / "assets/fonts" / name).read_bytes()).decode()


def qr_code():
    n = len(ROWS)
    d = "".join(f"M{x} {y}h1v1h-1z" for y, r in enumerate(ROWS) for x, c in enumerate(r) if c == "1")
    return (f'<svg class="qr" viewBox="-4 -4 {n + 8} {n + 8}"><rect x="-4" y="-4" width="{n + 8}" height="{n + 8}" fill="#fff"/>'
            f'<path fill="{NAVY}" shape-rendering="crispEdges" d="{d}"/></svg>')


def courses():
    if len(COURSES) != C["flagship-courses"]:
        stop(f"{len(COURSES)} flagship courses are named here and data/counts.json says {C['flagship-courses']}")
    for k, _ in COURSES:
        if not (ROOT / "courses" / k).is_dir():
            stop(f"courses/{k} does not exist")
    return "".join(f"<li>{motifs.svg(k)}<span>{html.escape(t)}</span></li>" for k, t in COURSES)


def hours():
    """The range of hours the course pages give for themselves."""
    found = []
    for k, _ in COURSES:
        p = ROOT / "courses" / k / ("powerbi.html" if k == "powerBI" else "index.html")
        m = p.exists() and re.search(r"About (\d+) hours", re.sub(r"<[^>]+>", "", p.read_text()))
        if m:
            found.append(int(m[1]))
    if len(found) * 2 <= len(COURSES):
        stop("most course pages no longer give their hours")
    return f"{min(found)} to {max(found)}"


def neet_strip():
    """Women aged 15 to 29 not in work, study or training, one dot a state."""
    rows = json.loads((ROOT / "data/neet-india.json").read_text())["rates"]["usual"]["Rural+Urban"]["Female"]
    v = {k: r[1] for k, r in rows.items() if k != "all India"}
    india = rows["all India"][1]
    lo, hi = min(v, key=v.get), max(v, key=v.get)
    x_of = lambda n: 4 + n / 60 * 78
    placed = []
    for k, n in sorted(v.items(), key=lambda z: z[1]):
        x, y, s = x_of(n), 0, 0
        while any((x - a) ** 2 + (y - b) ** 2 < 2.9 ** 2 for a, b, _ in placed):
            s += 1
            y = ((s + 1) // 2) * .75 * (1 if s % 2 else -1)
        placed.append((x, y, k))
    dots = "".join(f'<circle cx="{x:.2f}" cy="{14 + y:.2f}" r="1.25" fill="{"#c2410c" if k in (lo, hi) else "#7f95ae"}"/>'
                   for x, y, k in placed)
    ends = "".join(f'<text x="{x_of(v[k]):.2f}" y="28.5" text-anchor="middle" style="fill:#a53408">{html.escape(k)} {v[k]:.0f}%</text>'
                   for k in (lo, hi))
    top = min(y for _, y, _ in placed) + 14 - 1.25
    return (f'<svg class="st" viewBox="0 {top - 5:.2f} 86 {35 - top:.2f}">{dots}<path d="M{x_of(india):.2f} {top - 1:.2f}V24" stroke="{NAVY}" stroke-width=".45"/>'
            f'<text x="{x_of(india):.2f}" y="{top - 2:.2f}" text-anchor="middle">India {india:.0f}%</text>{ends}</svg>')


def cal():
    """March 2027 in the Fieldwork Planner; 1 March is a Monday."""
    page = (ROOT / "Labs/fieldwork-planner-lab.html").read_text()
    holidays = {int(d) for d in re.findall(r"\['2027-03-(\d\d)','[^']+',1,1\]", page)}
    if not holidays:
        stop("no March 2027 holidays found in the Fieldwork Planner")
    s = ""
    for d in range(1, 29):
        col, row = (d - 1) % 7, (d - 1) // 7
        hol, work = d in holidays, 4 <= d <= 20 and col != 6
        fill = "#c2410c" if hol else "#0f7f80" if work else "#fff"
        s += (f'<rect x="{col * 12.2:.1f}" y="{row * 8.6:.1f}" width="11.2" height="7.6" fill="{fill}"/>'
              f'<text x="{col * 12.2 + 1.6:.1f}" y="{row * 8.6 + 4.9:.1f}" fill="{"#fff" if hol or work else "#5b6b80"}">{d}</text>')
    return f'<svg class="cal" viewBox="0 0 84.4 33.4">{s}</svg>'


def build():
    AS_OF = " ".join(re.search(r"^## v.*?([A-Z][a-z]+) \d{1,2}, (\d{4})", (ROOT / "docs/changelog.md").read_text(), re.M).groups())
    CODE = len([p for p in (ROOT / "code").glob("*.html") if p.name != "index.html"])
    JUDGMENTS = len(json.loads((ROOT / "data/judgments.json").read_text())["judgments"])
    HOURS = hours()
    m = re.search(r"Practitioner[^₹]{0,40}(₹[\d,]+)/month", re.sub(r"<[^>]+>", " ", (ROOT / "premium.html").read_text()))
    PRICE = m[1] if m else stop("premium.html no longer states the Practitioner price")
    cov = f'<svg class="big" viewBox="-104 -74 208 148">{EYE}</svg>'
    qr, cg, strip, JOB = qr_code(), courses(), neet_strip, JOBS
    O=f'''<section class="pg out"><div class="pn flap"><h2>What do you have to do this week?</h2><ul class="jobs">{''.join(f'<li><h3>{a}</h3><p>{b}</p><small>{c}</small></li>' for a,b,c in JOB)}</ul></div>
<div class="pn back"><div><h2>Free to use</h2><p>Every course, the reading, the data and the Free Studio. You can start without an account. A free one keeps your place.</p><h2>If you need more</h2><p>Membership starts at {PRICE} a month. It adds full Practice Packs, exports from the paid tools and a public page for your certificates. Course notes, templates and teaching kits are sold one at a time.</p><h2>In your language</h2><p>Read any page in Hindi, Tamil, Bengali, Marathi or Telugu from the language menu. Most of it is machine translated, so check the English before you quote it.</p></div><div class="ct">{qr}<p><b>www.impactmojo.in</b><br>hello@impactmojo.in</p></div><p class="dt">Contents as of {AS_OF}. New work is added every month.</p></div>
<div class="pn cover">{cov}<div class="ctx"><h1>Learn a method, find a tool, look up the data</h1><p>Free courses, tools and data for people who work in development in South Asia</p></div><p class="wm">IMPACT<b>M</b>OJO</p></div></section>'''
    N=f'''<section class="pg in"><div class="pn l"><h2><b>Learn</b> a method</h2><p class="ld">{C["flagship-courses"]} flagship courses, most of them {HOURS} hours, at your own pace.</p><ul class="cg">{cg}</ul><div class="two"><p><b>{C["foundational-courses"]}</b>short 101 courses, a hundred slides each, from budgets to child rights</p><p><b>{CODE}</b>Code School courses in R, Python, SQL, Stata, QGIS and other software</p></div></div>
<div class="pn t"><h2><b>Find</b> a tool</h2><p class="ld">{C["labs"]} Free Studio tools that end in something you can use.</p><div class="fig"><p class="cl">March 2027</p>{cal()}<p><b>Fieldwork Planner.</b> Give it your sample and your team. It finds the working days, steps round Sundays, festivals and the rains, and adds up the cost in rupees.</p></div><ul class="ls"><li><b>Theory of Change, LogFrame, MEL</b>Set out what you expect to change and how you will know.</li><li><b>Sampling, survey design, ethics</b>Decide who to ask, what to ask and what they are owed.</li><li><b>Budget, risk, stakeholders, advocacy</b>Prepare for the parts a proposal leaves out.</li><li><b>{C["law-guides"]} law guides and a docket of {JUDGMENTS} judgments</b>See the rule, the section and the steps to take.</li><li><b>{C["games"]} games and simulations</b>Try a decision before you have to make it.</li></ul></div>
<div class="pn d"><h2><b>Look up</b> the data</h2><p class="ld">The Data Room holds {C["data-explorers"]} explorers. Find your state or district and see where each figure comes from.</p><div class="fig w"><p class="q">Women aged 15 to 29 who are not working, studying or training</p>{strip()}<small>One dot for each state and union territory. Periodic Labour Force Survey, 2025.</small></div><ul class="ls"><li><b>Dataverse</b>{C["dataverse"]} places to find data, papers and software.</li><li><b>Reading companions</b>{C["reading-companions"]} books and papers, chapter by chapter, set beside South Asian evidence.</li><li><b>Deep Dives</b>{C["deep-dives"]} guided reading lists on hard questions, such as why toilets are built and not used.</li><li><b>Handouts</b>{C["handouts"]} sheets to print for a session.</li></ul></div></section>'''
    css = "".join(
        f"@font-face{{font-family:{fam};font-weight:{w};src:url(data:font/woff2;base64,{font(f)}){r}}}\n"
        for fam, w, f, r in (("SS", "200 900", "source-serif-4-var.woff2", ""), ("IN", "100 900", "inter-var.woff2", ""),
                             ("IN", "100 900", "inter-var-ext.woff2", ";unicode-range:U+20A0-20CF")))
    css += (HERE / "style.css").read_text()
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f"<title>ImpactMojo: courses, tools and data for development work</title><style>{css}</style></head><body>{O}{N}</body></html>")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    (out / "brochure.html").write_text(build())
    print(f"wrote {out / 'brochure.html'}")
