"""Handouts: five uses, the list of sheets by subject, and the drawn sheets."""
import os
import re

from .lib import E, ROOT, art, fail, img, js, load, plain

# Folder of a sheet, and the address other pages use for it (handouts.html#...).
TRACKS = {
    "Data and Technology Track": ("data-technology", "Data and technology"),
    "Gender Equity and Inclusion Track": ("gender-equity-inclusion", "Gender, equity and inclusion"),
    "Policy and Economics Track": ("policy-economics", "Policy and economics"),
    "Monitoring Evaluation and Learning Track": ("monitoring-evaluation-learning", "Monitoring, evaluation and learning"),
    "Philosophy Law and Governance Track": ("philosophy-law-governance", "Philosophy, law and governance"),
    "Health Communication and Wellbeing Track": ("health-communication-wellbeing", "Health, communication and wellbeing"),
    "Education and Pedagogy": ("education-pedagogy", "Education and pedagogy"),
    "Thematic Areas": ("thematic-areas", "Thematic areas"),
    "Cross Cutting Resources": ("cross-cutting", "Cross-cutting resources"),
    "Quick Reference Cards": ("quick-reference", "Quick reference cards"),
}
USES = [("Running a session tomorrow", "Session notes", "Notes and discussion questions"),
        ("Practising on your own", "Problem set", "Questions to work through"),
        ("Planning a study or programme", "Worksheet", "Blank forms to fill in and keep"),
        ("Checking work before it goes out", "Checklist", "Things to tick off"),
        ("Something to pin above the desk", "Cheat sheet", "Formulas, tests and terms on a page")]

# Files that open in a program rather than print from the browser.
FILES = [
    ("Data analysis workbook", "Handouts/Data and Technology Track/Data Analysis - Examples and Templates/data-analysis-workbook.xlsx", "Excel or LibreOffice",
     "Averages, histograms, correlation, regression, t, F and ANOVA tests, smoothing, a human development index and attributable risk, each worked out by live formulas on published South Asian data. Change the yellow cells and read what the answer means. The last tab is an analysis plan to fill in.", ""),
    ("Research design checklists", "Handouts/Monitoring Evaluation and Learning Track/Research Design - Resources/Research Design Checklists.docx", "Word",
     "What to report from a study, item by item, starting with randomised trials.", ""),
    ("An introduction to public health", "Handouts/Thematic Areas/Health and Wellbeing/An Introduction to Public Health by CDC/An Introduction to Public Health.pptx", "PowerPoint",
     "52 slides to teach from.", 'Source: US Centers for Disease Control and Prevention, <a href="https://www.cdc.gov/training/publichealth101/public-health.html">Public Health 101</a>, where the slides are free. CDC does not endorse ImpactMojo.'),
]
ELSEWHERE = [
    ("Calculating the human development indices", "https://hdr.undp.org/sites/default/files/2026_HDR/HDR26_calculating_indices.xlsx", "UNDP's own spreadsheet for the 2026 report"),
    ("Data analysis plan guide", "https://nceph.anu.edu.au/files/Data_Analysis_Plan_Guide_20131125_0.pdf", "a longer guide from the Australian National University"),
    ("Understanding attributable risk", "https://secure-media.collegeboard.org/digitalServices/pdf/yes/4297_MODULE_17_pp1-92.pdf", "a full lesson from the College Board"),
]


def files():
    rows = []
    for title, path, opens, does, credit in FILES:
        if not (ROOT / path).exists():
            fail(f"scripts/landing/rooms/handouts.py lists a file that is not there: {path}")
        size = (ROOT / path).stat().st_size
        size = f"{size / 1e6:.1f} MB" if size > 999999 else f"{size / 1000:.0f} KB"
        rows.append(f'<li><h3><a href="/{E(path.replace(" ", "%20"))}" download>{title}</a></h3><p>{does}</p>'
                    + (f"<p>{credit}</p>" if credit else "") + f"<small>Opens in {opens}, {size}</small></li>")
    out = "".join(f'<li><a href="{u}" target="_blank" rel="noopener">{t}</a>, {w}</li>' for t, u, w in ELSEWHERE)
    return (f'<section class="hf" id="files"><h2>Files to open on a computer</h2><ul class="hfl">{"".join(rows)}</ul>'
            f'<h3>On other sites</h3><ul class="hfo">{out}</ul></section>')


def body(kind):
    r = lambda x, y, w, h, f="#d8d3c5": f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}"/>'
    b = lambda x, y, w, h: f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="#8c8a82"/>'
    if kind == "Worksheet":
        return "".join(b(14, 58 + i * 34, 92, 26) + r(14, 52 + i * 34, 30 + i * 9, 3) for i in range(3))
    if kind == "Checklist":
        return "".join(b(14, 50 + i * 14, 8, 8) + r(28, 53 + i * 14, 50 + (i * 37) % 28, 3)
                       + (f'<path d="M15.5 {54 + i * 14}l2.5 3l4 -7" stroke="#075985" stroke-width="2" fill="none"/>' if i < 3 else "")
                       for i in range(7))
    if kind == "Cheat sheet":
        return "".join(b(14 + (i % 2) * 48, 50 + (i // 2) * 32, 44, 28) + r(18 + (i % 2) * 48, 55 + (i // 2) * 32, 22, 3, "#075985")
                       + r(18 + (i % 2) * 48, 62 + (i // 2) * 32, 34, 2.5) + r(18 + (i % 2) * 48, 68 + (i // 2) * 32, 28, 2.5) for i in range(6))
    if kind == "Problem set":
        return "".join(f'<text x="14" y="{60 + i * 32}" font-size="11" font-weight="700" fill="#075985">{i + 1}</text>'
                       + r(28, 53 + i * 32, 74, 3) + r(28, 60 + i * 32, 56, 3)
                       + f'<path d="M28 {72 + i * 32}H104" stroke="#8c8a82" stroke-dasharray="2 2"/>' for i in range(3))
    if kind == "Session notes":
        return "".join(r(14, 50 + i * 7, 92 if i % 5 != 4 else 52, 2.6) for i in range(14))
    if kind == "Facts at a glance":
        return "".join(r(14 + i * 13, 140 - q, 9, q, "#075985" if i == 4 else "#d8d3c5") for i, q in enumerate((30, 46, 38, 62, 80, 54, 70)))
    fail(f"data/handouts-cards.json: no sheet is drawn for the kind {kind!r}")


def sheet(title, kind):
    lines = [""]
    for w in title.split():
        if len(lines[-1]) + len(w) > 17 and lines[-1]:
            lines.append("")
        lines[-1] = (lines[-1] + " " + w).strip()
    text = "".join(f'<text x="14" y="{20 + i * 11}" font-size="9.5" font-weight="700" fill="#16181b">{E(x)}</text>' for i, x in enumerate(lines[:3]))
    return (f'<svg viewBox="0 0 120 160"><rect width="120" height="160" fill="#fffdf8"/>{text}'
            f'<path d="M14 44H106" stroke="#16181b" stroke-width="1.5"/>{body(kind)}</svg>')


def build():
    src = load("data/handouts-cards.json")
    rows = src["handouts"]
    disk = {str(p.relative_to(ROOT)) for p in (ROOT / "Handouts").rglob("*.html")}
    listed = {h["file"] for h in rows}
    if disk != listed or len(rows) != len(listed):
        fail("data/handouts-cards.json and Handouts/ disagree about: " + ", ".join(sorted(disk ^ listed) or ["a sheet listed twice"]))
    want = load("data/counts.json")["handouts"]
    if len(rows) != want:
        fail(f"data/counts.json says {want} handouts and there are {len(rows)}")
    topics = src["topics"]
    rows = sorted(rows, key=lambda h: topics.index(h["topic"]))
    pics, items, last, open_tracks = [], [], None, set()
    for n, h in enumerate(rows):
        folder = h["file"].split("/")[1]
        if folder not in TRACKS:
            fail(f"{h['file']}: no track address for the folder {folder!r}")
        slug = TRACKS[folder][0]
        pic = art("handouts", re.sub(r"\.html$", "", os.path.basename(h["file"])).lower().replace("_", "-"), sheet(plain(h["title"]), h["kind"]), 240, 320)
        pics.append(pic)
        if h["topic"] != last:
            last = h["topic"]
            items.append(f'<li class="hs" data-ht="{E(last)}">{E(last)}</li>')
        time = f", about {h['minutes']} minutes" if h["minutes"] else ""
        url = "/" + h["file"].replace(" ", "%20")
        items.append(f'<li data-t="{E(h["topic"])}" data-k="{E(h["kind"])}" data-tr="{slug}">{img(pic, "pp", 58, 77)}'
                     f'<div><a href="{E(url)}" target="_blank" rel="noopener">{E(plain(h["title"]))}</a><p>{E(plain(h["does"]))}</p><small>{E(h["kind"])}{time}</small></div>'
                     f'<label><input type="checkbox" data-i="{n}" aria-label="Add {E(plain(h["title"]))} to print"></label></li>')
    many = lambda k: sum(h["kind"] == k for h in rows)
    first = lambda k: next(p for h, p in zip(rows, pics) if h["kind"] == k)
    uses = "".join(f'<li><button type="button" data-hk="{k}" aria-pressed="false"><span class="fan">{img(first(k), "pp", 240, 320, lazy=False)}</span><b>{t}</b>'
                   f'<small>{d}, {many(k)} sheets</small></button></li>' for t, k, d in USES)
    chips = "".join(f'<button type="button" data-hs="{E(t)}" aria-pressed="false">{E(t)}</button>' for t in topics)
    main = f"""<div class="hero slim"><h1>Handouts</h1>
<p class="lede">{len(rows)} free sheets to print, fill in and pass round. Choose what you need the paper for, then tick the ones you want and print them together. There is also a <a href="#files">data analysis workbook</a> for Excel.</p></div>
<ul class="uses">{uses}</ul>
<div class="find"><label for="hq">Find a handout</label><input id="hq" type="search" placeholder="Try regression, RTI or stunting" autocomplete="off"></div>
<div class="chips" role="group" aria-label="Choose a subject"><button type="button" data-hs="" aria-pressed="true">All subjects</button>{chips}</div>
<p class="cnt"><span id="hcnt" aria-live="polite">{len(rows)} sheets</span> <button type="button" class="lnk" id="hall" hidden>Show all the sheets</button></p>
<ul class="hl" id="hl">
{chr(10).join(items)}
</ul>
{files()}
<div class="tray" id="tray" hidden><span id="trn" aria-live="polite"></span><button type="button" class="btn" id="trp">Open them to print</button><button type="button" class="lnk" id="trx">Clear</button><div id="trl"></div></div>"""
    return main, js("handouts.js", TRACKS={v[0]: v[1] for v in TRACKS.values()}), pics
