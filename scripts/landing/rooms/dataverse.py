"""The Dataverse: search, a map of subjects, the entries, three picks and book search."""
import re
from pathlib import Path

from . import subjects
from .lib import E, ROOT, fail, js, load

FIRST = 25  # entries written into the page; the rest are drawn from data/dataverse.json
TYPES = {"dataset": "Dataset", "tool": "Tool", "platform": "Platform", "api": "API", "mcp-server": "MCP server",
         "resource": "Resource", "skill": "Skill", "portal": "Portal", "research": "Research"}
GUIDES = [
    ("Using APIs", "An API sends you live figures when a program asks for them. Use one to bring indicators, survey data or statistics straight into your analysis.",
     ["Read the documentation for the addresses it offers and its limits", "Register for a key if one is needed (most are free for research)",
      "Ask for the data from Python (<code>requests</code>), R (<code>httr</code>) or <code>curl</code>", "Read the JSON or XML it returns into your own files"]),
    ("Using MCP servers", "An MCP (Model Context Protocol) server lets an AI assistant such as Claude read a live data source.",
     ["Install the server with <code>npm</code> or <code>pip</code>", "Add its settings to Claude Desktop or to your editor",
      "Ask your question in ordinary words", "Check the figures it brings back against the source"]),
    ("Using datasets", "A dataset is a file you download and work on offline. It suits papers, baselines and large studies.",
     ["Download it as CSV, Excel or another format on offer", "Read the codebook or data dictionary for what each variable means",
      "Load it into Stata, R, Python (pandas) or Excel", "Cite the source in anything you publish"]),
    ("Using tools", "A tool is software for working with data: drawing charts, building surveys, cleaning files or changing their format. Most run in a browser.",
     ["Open the link", "Upload your file or paste your data in", "Change, chart or export it", "Save the result as a picture, a PDF or a data file"]),
    ("Using platforms", "A platform is a website where you search for data and take what you need, much as you would in a library.",
     ["Search the catalogue for your subject", "Make a free account if it asks for one", "Narrow by country, year, indicator or theme", "Download the data, report or chart"]),
    ("Using resources", "A resource is reference material: a guide to a method, a framework, a classification or a collection.",
     ["Look by category for the guide you need", "Read the method guide before you start a study or an evaluation",
      "Use a framework to give your analysis or programme design its structure", "Keep the ones you will come back to"]),
]


def entry(x):
    tags = "".join(f'<button type="button" class="tag" data-h="{t}" aria-pressed="false">#{t}</button>' for t in x["tags"][:5])
    paid = "" if x["free"] else '<span class="paid">Paid</span>'
    return (f'<li><a class="t" href="{E(x["url"])}" target="_blank" rel="noopener noreferrer">{E(x["name"])}</a><p class="d">{E(x["about"])}</p>'
            f'<div class="m"><span>{E(x["source"])}</span>{paid}{tags}<button type="button" class="tag more" data-id="{E(x["id"])}" aria-label="Details of {E(x["name"])}">Details</button></div></li>'
            # Another catalogue's own number of datasets is not this site's count.
            + ("<!-- count-ignore -->" if re.search(r"\d\+? datasets", x["about"]) else ""))


def build():
    items, graph, near, map_file = subjects.build()
    total = len(items)
    if total != load("data/counts.json")["dataverse"]:
        fail(f"data/counts.json says {load('data/counts.json')['dataverse']} Dataverse entries and data/dataverse.json holds {total}")
    unknown = {i["type"] for c in load("data/dataverse.json")["categories"] for i in c["items"]} - set(TYPES)
    if unknown:
        fail(f"data/dataverse.json uses a type this page has no word for: {sorted(unknown)}")
    at = {n["tag"]: n for n in graph["nodes"]}
    lines = "".join(f'<line data-a="{a}" data-b="{b}" x1="{at[a]["x"]}" y1="{at[a]["y"]}" x2="{at[b]["x"]}" y2="{at[b]["y"]}" stroke-width="{min(6, .6 + v * .28):.1f}"/>'
                    for a, b, v in graph["links"])
    dots = "".join(f'<g class="nd g-{n["group"]}" data-h="{n["tag"]}" role="button" tabindex="0" aria-pressed="false" aria-label="{n["tag"]}, {n["n"]} entries">'
                   f'<circle cx="{n["x"]}" cy="{n["y"]}" r="{n["r"]}"/></g>' for n in graph["nodes"])
    names = "".join(f'<text class="nl" data-n="{n["tag"]}" x="{n["x"]}" y="{n["y"] + n["r"] + 13:.1f}" text-anchor="middle">{n["tag"]}</text>' for n in graph["nodes"])
    svg = (f'<svg class="graph" viewBox="0 0 {graph["width"]} {graph["height"]}" role="group" aria-label="Map of subjects. Pick one to filter the list.">'
           f'{lines}{dots}<g aria-hidden="true" class="nls">{names}</g></svg>')
    tags = "".join(f'<div class="tg"><h3>{name}</h3><p>' + "".join(
        f'<button type="button" class="tag" data-h="{n["tag"]}" aria-pressed="false">#{n["tag"]}<small>{n["n"]}</small></button>'
        for n in sorted((n for n in graph["nodes"] if n["group"] == g), key=lambda n: (-n["n"], n["tag"]))) + "</p></div>"
        for g, name in subjects.GROUPS.items())
    guides = "".join(f"<section><h3>{t}</h3><p>{p}</p><ul>{''.join(f'<li>{s}</li>' for s in steps)}</ul></section>" for t, p, steps in GUIDES)
    finder = (Path(__file__).parent / "book-finder.tmpl").read_text(encoding="utf-8").strip()
    main = f"""<div class="hero slim"><h1>The Dataverse</h1>
<p class="lede">{total} places to find data, papers and tools for development work. Search, pick a hashtag, or follow the lines from one subject to the next.</p>
<div class="dvs"><label for="dq">Search</label><input id="dq" type="search" placeholder="Try nutrition, village boundaries, budgets" autocomplete="off">
<div class="chips" role="group" aria-label="What you need"><button type="button" data-kd="" aria-pressed="true">Everything</button><button type="button" data-kd="data" aria-pressed="false">Data</button><button type="button" data-kd="tool" aria-pressed="false">Software</button><button type="button" data-kd="read" aria-pressed="false">Guides and libraries</button></div></div></div>
<div class="viewsw chips" role="group" aria-label="How to browse"><button type="button" data-vw="map" aria-pressed="true">Map of subjects</button><button type="button" data-vw="tags" aria-pressed="false">Hashtag list</button></div>
<div id="vmap">{svg}<p class="cap">A bigger circle has more entries. A line joins two subjects that share entries, and a thicker line means more of them. Pick one circle, then a second to narrow it.</p></div>
<details class="mtags" id="vtags" hidden><summary>Choose from {len(at)} hashtags</summary>{tags}</details>
<div class="picked" id="picked" hidden></div>
<details class="narrow"><summary>More ways to narrow the list</summary><div class="find">
<select id="dcat" aria-label="Category"><option value="">All categories</option></select>
<select id="dtype" aria-label="Type"><option value="">All types</option></select>
<select id="dsort" aria-label="Sort"><option value="">South Asia first</option><option value="new">Newest first</option><option value="az">A to Z</option></select>
<label class="tick"><input type="checkbox" id="dfree"> Free only</label></div></details>
<p class="cnt"><span id="dcnt" aria-live="polite">{total} entries, South Asia first</span> <button type="button" class="lnk" id="dclear" hidden>Clear</button></p>
<ul class="ents" id="ents">
{chr(10).join(entry(x) for x in items[:FIRST])}
</ul>
<p><button type="button" class="btn" id="dmore">Show more</button></p>
<section id="spotlight" hidden><h2>Three to try today</h2><ul class="lines trio" id="spotlightGrid"></ul>
<p class="go"><a class="btn" href="/dataverse-rubrics.html">Competency and learning rubrics</a><span>16 development-sector competencies, each with criteria at four levels. Assess yourself and export the result.</span></p></section>
{finder}
<details class="guides"><summary>How each type of resource works</summary><div class="gset">{guides}</div></details>
<dialog id="dd" aria-labelledby="ddt"><div class="ddin"><p class="kick" id="ddk"></p><h2 id="ddt"></h2><p id="ddd"></p><dl id="ddl"></dl>
<div class="go"><a class="btn" id="ddv" target="_blank" rel="noopener noreferrer" href="/dataverse.html">Visit</a><button type="button" class="lnk" id="ddx">Close</button></div></div></dialog>"""
    names_ = [n["tag"] for n in graph["nodes"]]
    index = {t: i for i, t in enumerate(names_)}
    data = [[x["id"], x["kind"], [index[t] for t in x["tags"]]] for x in items]
    rubrics = (ROOT / "dataverse-rubrics.html").read_text(encoding="utf-8")
    if not re.search(r"\b16\b", rubrics):
        fail("dataverse-rubrics.html no longer says 16 competencies; correct the line on the Dataverse page")
    return main, js("dataverse.js", TAGS=names_, LIST=data, NEAR=near, TYPES=TYPES), map_file
