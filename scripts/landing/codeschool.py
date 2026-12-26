"""code/index.html. Course names and lines come from scripts/code-studio/specs/;
the grouping by what the reader has to work with is here. build-code-studio.py
calls build() for the landing page, so either script writes the same file."""
import re
import sqlite3
import csv

from common import ROOT, esc, page, read, words

GROUPS = [
    ("Nothing but a browser", "R, Python and SQL run inside the page.", "r_python tidyverse pandas sql survey-data shiny caste_lists"),
    ("Excel, Google Sheets or Power BI", "What most offices already have.", "spreadsheets powerbi"),
    ("Stata or SPSS", "For those with a licence.", "stata spss"),
    ("Free software you can install", "No licence fee for any of these.", "jamovi_jasp openrefine open_data_editor qgis git_quarto"),
    ("A phone or tablet for fieldwork", "Build the form before you travel.", "kobo_odk"),
]
QUERY = """SELECT district,
       COUNT(*) AS households,
       ROUND(100.0 * AVG(has_toilet = 'Yes'), 1)
         AS pct_toilet
FROM households
GROUP BY district
ORDER BY pct_toilet;"""


def run_query():
    """Run the query on the course's own practice table."""
    with open(ROOT / "code/data/households.csv", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE households (district TEXT, has_toilet TEXT)")
    db.executemany("INSERT INTO households VALUES (?, ?)", [(r["district"], r["has_toilet"]) for r in rows])
    return db.execute(QUERY).fetchall()


def build(head, pages):
    P = {p["slug"].replace("-", "_"): p for p in pages}
    listed = [s.replace("-", "_") for _, _, l in GROUPS for s in l.split()]
    if sorted(listed) != sorted(P):
        raise SystemExit("FAIL - give each Code School course one group in scripts/landing/codeschool.py: %s"
                         % sorted(set(listed) ^ set(P)))
    live = [s for s, p in P.items() if p["kind"] == "runnable"]
    assert sorted(live) == sorted(s.replace("-", "_") for s in GROUPS[0][2].split()), "the first group is the courses that run in the page"
    assert "AVG(has_toilet = 'Yes'), 1)" in read("scripts/code-studio/specs/sql.py"), "the query is in the SQL course"
    rows = run_query()
    sql = re.sub(r"\b(SELECT|COUNT|AS|ROUND|AVG|FROM|GROUP BY|ORDER BY)\b", r"<b>\1</b>", esc(QUERY))
    main = """<section class="hero two"><div><h1>Code School</h1><p class="lede">Learn R, Python, SQL and the software your office already uses, on data that looks like yours: households, districts, survey weights and names spelt five ways.</p><p class="note">%s free courses. %s run the code inside the page, so there is nothing to install.</p></div>
<div class="cell"><p class="from">From <a href="/code/sql.html">%s</a></p><pre tabindex="0" role="region" aria-label="SQL query"><code>%s</code></pre><table><thead><tr><th scope="col">district</th><th scope="col">households</th><th scope="col">pct_toilet</th></tr></thead><tbody>%s</tbody></table><p class="cap">First 4 of %d rows. Dummy practice data for the course.</p></div></section>
<h2>What do you have to work with?</h2><p class="note">In the first group you write code and run it in the page. The first time you press Run there is one download, and it stays loaded while the page is open. The other courses write out every command and step for you to follow in the software itself. All the practice data is dummy data, so nothing in it describes a real person.</p>
%s""" % (
        words(len(P)).capitalize(), words(len(live)).capitalize(), esc(P["sql"]["title"]), sql,
        "".join("<tr><td>%s</td><td>%d</td><td>%.1f</td></tr>" % r for r in rows[:4]), len(rows),
        "\n".join('<section class="grp"><h3>%s<small>%s</small></h3><ul class="lines">%s</ul></section>' % (
            esc(n), esc(sub), "".join('<li><a href="/code/%s.html"><b>%s</b><span>%s</span></a></li>'
                                      % (P[s.replace("-", "_")]["slug"], esc(P[s.replace("-", "_")]["title"]), P[s.replace("-", "_")]["card"])
                                      for s in l.split())) for n, sub, l in GROUPS))
    return page(head, main)
