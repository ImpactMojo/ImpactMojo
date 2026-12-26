"""Handouts: five uses, the list of sheets by subject, and pictures of the printed pages."""
import os
import re

from .lib import E, ROOT, fail, img, js, load, plain, printed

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


# The two sheets that stand for each use, front one first.
FANS = {
    "Session notes": ("Instrumental variables, DiD, RDD and panel methods", "Monitoring and evaluation terms that get confused"),
    "Problem set": ("Cross-tables, correlation and group comparisons", "Measuring poverty and inequality"),
    "Worksheet": ("Research design worksheet", "Local application worksheet"),
    "Checklist": ("Common econometrics mistakes and how to check for them", "Statistical assumptions checklist"),
    "Cheat sheet": ("Econometrics formula sheet", "Choosing a two-variable test"),
}


def name_of(h):
    return re.sub(r"\.html$", "", os.path.basename(h["file"])).lower().replace("_", "-")


def fan(rows, kind):
    out = []
    for title in FANS[kind]:
        h = next((x for x in rows if plain(x["title"]) == title and x["kind"] == kind), None)
        if not h:
            fail(f"scripts/landing/rooms/handouts.py: FANS names a {kind.lower()} that is not listed: {title}")
        out.append(printed("handouts", name_of(h) + "-large", h["file"], h.get("shows", 1), 480, 679))
    return out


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
        pic = printed("handouts", name_of(h), h["file"], h.get("shows", 1), 288, 407)
        pics.append(pic)
        if h["topic"] != last:
            last = h["topic"]
            items.append(f'<li class="hs" data-ht="{E(last)}">{E(last)}</li>')
        time = f", about {h['minutes']} minutes" if h["minutes"] else ""
        url = "/" + h["file"].replace(" ", "%20")
        items.append(f'<li data-t="{E(h["topic"])}" data-k="{E(h["kind"])}" data-tr="{slug}"><a class="pl" href="{E(url)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">{img(pic, "pp", 288, 407)}</a>'
                     f'<div><a href="{E(url)}" target="_blank" rel="noopener">{E(plain(h["title"]))}</a><p>{E(plain(h["does"]))}</p><small>{E(h["kind"])}{time}</small></div>'
                     f'<label><input type="checkbox" data-i="{n}" aria-label="Add {E(plain(h["title"]))} to print"></label></li>')
    many = lambda k: sum(h["kind"] == k for h in rows)
    fans = {k: fan(rows, k) for _, k, _ in USES}
    pics += [p for f in fans.values() for p in f]
    uses = "".join(f'<li><button type="button" data-hk="{k}" aria-pressed="false"><span class="fan">{"".join(img(p, "pp", 480, 679, lazy=False) for p in reversed(fans[k]))}</span><b>{t}</b>'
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
