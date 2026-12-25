#!/usr/bin/env python3
"""Write the What's new page and the roadmap page.

updates.html   from docs/changelog.md (the "For Learners" notes),
               data/search-index.json and data/site-notes.json
roadmap.html   from data/roadmap.json, with counts from data/counts.json

Only the part between <!-- landing:start --> and <!-- landing:end --> is
written. Each plan in data/roadmap.json names a phrase of docs/roadmap.md, and
the build stops if the phrase is no longer in the section that lists plans, or,
for something finished, if no dated source records it.

Usage:
  python3 scripts/landing/build_updates.py           write both pages
  python3 scripts/landing/build_updates.py --check   fail if either is stale
"""
import datetime
import html
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "scripts" / "brochure")]
import motifs  # noqa: E402
import roadmap_art  # noqa: E402
import updates_items  # noqa: E402

START, END = "<!-- landing:start -->", "<!-- landing:end -->"
KINDS = updates_items.KINDS
CLS = {k: f"f{i + 1}" for i, k in enumerate(KINDS)}
MONTHS = ("January February March April May June July August September "
          "October November December").split()
CHART_MONTHS = 12


def e(s):
    return html.escape(str(s), quote=True)


def href(u):
    return e(u.replace(" ", "%20"))


def month_name(m):
    return MONTHS[int(m[5:]) - 1]


# ---------------------------------------------------------------- What's new
def calendar_picture():
    """March 2027 as the Fieldwork Planner draws it: work days, Id-ul-Fitr and Holi."""
    page = (ROOT / "Labs/fieldwork-planner-lab.html").read_text()
    s = ('<svg viewBox="0 0 400 260" aria-hidden="true" focusable="false"><rect width="400" height="260" fill="#e8efe9"/>'
         '<text x="24" y="42" font-size="22" font-weight="700" fill="#16181b">March 2027</text>')
    off = datetime.date(2027, 3, 1).weekday()
    holidays = [int(d) for d in re.findall(r"\['2027-03-(\d\d)','[^']+',1,1\]", page)]
    if not holidays:
        sys.exit("FAIL - no March 2027 holidays found in the Fieldwork Planner")
    for d in range(1, 32):
        k = off + d - 1
        x, y = 24 + (k % 7) * 51, 58 + (k // 7) * 38
        hol = d in holidays
        work = 4 <= d <= 20 and k % 7 != 6
        fill = "#c2410c" if hol else "#1f5c4a" if work else "#fffdf8"
        ink = "#fffdf8" if hol or work else "#5b616b"
        s += (f'<rect x="{x}" y="{y}" width="46" height="33" fill="{fill}"/>'
              f'<text x="{x + 8}" y="{y + 21}" font-size="14" fill="{ink}">{d}</text>')
    return s + "</svg>"


def leads():
    llms = motifs.svg("llms").replace('viewBox="0 0 100 100"',
                                      'viewBox="0 12 100 76" preserveAspectRatio="xMidYMid slice" focusable="false"')
    return [
        ("Visualization Cookbook", "Pick a chart by the question you are asking, see it drawn, then copy the recipe.",
         "/premium-tools/viz-cookbook.html",
         '<img src="/assets/images/cookbook/cost-per-beneficiary-by-sector.webp" alt="" width="693" height="516">'),
        ("Fieldwork Planner Studio",
         "Enter your sample and team. It works out the days, the budget in rupees and a 2027 calendar that steps round "
         "festivals and the rains.", "/Labs/fieldwork-planner-lab.html", calendar_picture()),
        ("Language Models for Development Research",
         "A flagship course on labelling and searching text with language models in a way a referee will accept.",
         "/courses/llms/", llms),
    ]


def chart(groups, months):
    months = months[-CHART_MONTHS:]
    cw, per = 58, 4
    rows = -(-max(len(groups[m]) for m in months) // per)
    h = rows * 12 + 30
    dots = ""
    for i, m in enumerate(months):
        for j, x in enumerate(sorted(groups[m], key=lambda x: KINDS.index(x["kind"]))):
            dots += (f'<circle class="{CLS[x["kind"]]}" cx="{i * cw + 11 + (j % per) * 12}" '
                     f'cy="{h - 30 - (j // per) * 12}" r="4.7"/>')
        dots += f'<text x="{i * cw + 29}" y="{h - 8}" text-anchor="middle">{month_name(m)[:3]}</text>'
    label = ", ".join(f"{month_name(m)} {len(groups[m])}" for m in months)
    return f'<svg class="mc" viewBox="0 0 {len(months) * cw} {h}" role="img" aria-label="Additions by month: {label}">{dots}</svg>'


def item(x):
    c = CLS[x["kind"]]
    return (f'<li data-f="{e(x["kind"])}" data-d="{x["date"]}"><i class="{c}"></i><div><small>{e(x["type"])}</small>'
            f'<a href="{href(x["url"])}">{e(x["title"])}</a><p>{e(x["desc"])}</p></div></li>')


def note(n):
    text = e(n["desc"])
    if n.get("points"):
        text += f' {e(n["more"])}: {e("; ".join(n["points"]))}.'
    elif n.get("more"):
        text += " " + e(n["more"])
    also = "".join(f' <a class="also" href="{href(u)}">{e(t)}</a>.' for u, t in n.get("also", []))
    dot = f'<i class="{CLS[n["kind"]]}"></i>' if n["kind"] else "<i></i>"
    return (f'<li data-f="{e(n["kind"])}">{dot}<div><a href="{href(n["url"])}">{e(n["title"])}</a>'
            f"<p>{text}{also}</p></div></li>")


def plural(n, one, many):
    return f"{n} {one if n == 1 else many}"


def updates_page():
    items, notes = updates_items.items(), updates_items.notes()
    by_url = {x["url"]: x for x in items}
    kept = []
    for n in notes:
        # The same page in the same month: one entry, with the fuller note.
        x = by_url.get(n["url"])
        if x and n["month"] == x["date"][:7]:
            x["desc"] = (n["desc"] + " " + n.get("more", "")).strip()
        else:
            kept.append(n)
    groups = {}
    for x in items:
        groups.setdefault(x["date"][:7], []).append(x)
    months = sorted(groups)
    notes_by = {}
    for n in kept:
        notes_by.setdefault(n["month"], []).append(n)
    stray = [m for m in notes_by if m and m not in groups]
    if stray:
        sys.exit(f"FAIL - data/site-notes.json has notes for {stray}, a month with no additions")
    urls = {x["url"] for x in items}
    for t, _, u, _ in leads():
        if u not in urls:
            sys.exit(f"FAIL - {t} is shown at the top of What's new and is not in the dated entries")
    lead = "".join(
        f'<article><a href="{href(u)}" tabindex="-1" aria-hidden="true" class="shot-l">{p}</a>'
        f'<h2><a href="{href(u)}">{e(t)}</a></h2><p>{e(d)}</p></article>' for t, d, u, p in leads())
    chips = ('<button type="button" data-f="" aria-pressed="true">Everything</button>'
             + "".join(f'<button type="button" data-f="{k}" aria-pressed="false"><i class="{CLS[k]}"></i>{k}</button>' for k in KINDS))
    body = ""
    for i, m in enumerate(reversed(months)):
        extra = notes_by.get(m, [])
        also = (f'<div class="also-in"><h3>Also in {month_name(m)}</h3><ul class="its">{"".join(map(note, extra))}</ul></div>'
                if extra else "")
        body += (f'<details class="mon"{" open" if i < 2 else ""}><summary><h2>{month_name(m)} {m[:4]}</h2>'
                 f'<span>{len(groups[m])} added</span></summary><ul class="its">{"".join(map(item, groups[m]))}</ul>{also}</details>\n')
    older = notes_by.get(None, [])
    body += (f'<details class="mon"><summary><h2>Also on the site</h2><span>{plural(len(older), "entry", "entries")}</span></summary>'
             f'<ul class="its">{"".join(map(note, older))}</ul></details>\n')
    return f'''<div class="hero" id="whats-new"><h1>What’s new</h1><p class="lede">{len(items)} things added since {month_name(months[0])} that you can open today. Choose a kind to see only those.</p></div>
<div class="since" id="since" hidden><p><b>Since you were last here, on <span id="since-day"></span>:</b> <span id="since-n"></span>. <button type="button" class="lnk" id="since-btn">Show only those</button></p></div>
<div class="leads">{lead}</div>
<section class="band"><div class="chips" role="group" aria-label="Choose a kind" hidden>{chips}</div><p class="cap">One dot for each addition.</p>{chart(groups, months)}</section>
<p class="cnt" id="cnt" aria-live="polite"></p>
{body}<p class="after" id="roadmap">Want to know what is coming? <a href="/roadmap.html">What comes next</a> lists our plans, and you can tell us which ones you need. Looking for corrections? The <a href="/known-issues.html">Known issues</a> page lists what readers reported and when it was put right.</p>'''


# ------------------------------------------------------------------- roadmap
def roadmap_page():
    data = json.loads((ROOT / "data/roadmap.json").read_text())
    counts = json.loads((ROOT / "data/counts.json").read_text())
    counts["instruments"] = len(re.findall(r'^\s*\{id:"', (ROOT / "survey-instruments.html").read_text(), re.M))
    doc = (ROOT / "docs/roadmap.md").read_text()
    log = (ROOT / "docs/changelog.md").read_text()
    shipped = doc[doc.index("## Recently Shipped"):doc.index("## Planned")]
    planned = doc[doc.index("## Planned"):doc.index("## Release history")]

    def fill(s):
        return e(re.sub(r"\{([\w-]+)\}", lambda m: str(counts[m[1]]), s))

    stages = ""
    for title, sub, rows in data["stages"]:
        lis = ""
        for art, t, d, who, source in rows:
            if source not in planned:
                sys.exit(f'FAIL - "{t}" is on the roadmap page, and "{source}" is not in the Planned section of docs/roadmap.md')
            lis += (f'<li><span class="rp">{roadmap_art.P[art]}</span><div><h3>{e(t)}</h3><p>{fill(d)}</p>'
                    f'<small>For {e(who)}</small></div><button type="button" class="want" aria-pressed="false" '
                    f'data-w="{e(t)}" aria-label="I need this: {e(t)}" hidden>I need this</button></li>')
        stages += (f'<section class="stage"><div class="sh"><h2>{e(title)}</h2><p>{e(sub)}</p></div>'
                   f'<ol class="rm">{lis}</ol></section>\n')
    done = ""
    for t, d, u, source in data["done"]:
        if source not in shipped and source not in log:
            sys.exit(f'FAIL - "{t}" is listed as finished, and "{source}" is in neither docs/roadmap.md nor docs/changelog.md')
        done += f'<li><a href="{href(u)}">{e(t)}</a><p>{fill(d)}</p></li>'
    return f'''<div class="hero"><h1>What comes next</h1><p class="lede">What we plan to add and what you will be able to do with it. Mark the ones you need, and tell us what you are working on.</p></div>
{stages}<section class="stage"><div class="sh"><h2>Asked for, now here</h2><p>These were on this list, and you can use them today.</p></div><ul class="done">{done}</ul></section>
<section class="stage" id="tell"><div class="sh"><h2>Something missing?</h2><p>Say what you were trying to do. That helps more than the name of a feature.</p></div>
<form class="tell" id="tell-form" name="roadmap-request" method="POST" data-netlify="true" netlify-honeypot="bot-field">
<input type="hidden" name="form-name" value="roadmap-request">
<p hidden><label>Leave this empty: <input name="bot-field"></label></p>
<input type="hidden" name="wants" id="wants" value="">
<p id="marked">Nothing marked yet. You can still write to us.</p>
<label for="tt">What are you trying to do?</label>
<textarea id="tt" name="message" rows="4" required placeholder="For example: I train 40 field staff who read Marathi, and I need material they can listen to."></textarea>
<label for="te">Your email, if you want a reply</label>
<input id="te" name="email" type="email" autocomplete="email">
<button class="btn" type="submit" id="send">Send</button>
<p id="sent" role="status" tabindex="-1"></p>
</form></section>
<div class="tray" id="tray" hidden><span id="tray-n" aria-live="polite"></span><a class="btn" href="#tell" id="tray-go">Send these to us</a><button type="button" class="lnk" id="tray-x">Clear</button></div>'''


PAGES = [("updates.html", updates_page), ("roadmap.html", roadmap_page)]


def main():
    stale = []
    for name, make in PAGES:
        path = ROOT / name
        page = path.read_text()
        a, b = page.index(START) + len(START), page.index(END)
        new = page[:a] + "\n" + make() + "\n" + page[b:]
        if new != page:
            stale.append(name)
            if "--check" not in sys.argv:
                path.write_text(new)
    if "--check" in sys.argv:
        if stale:
            sys.exit("FAIL - out of date: " + ", ".join(stale) + "\nRun: python3 scripts/landing/build_updates.py")
        print("PASS - updates.html and roadmap.html match their sources")
    else:
        print("wrote " + (", ".join(stale) or "nothing, both pages were current"))


if __name__ == "__main__":
    main()
