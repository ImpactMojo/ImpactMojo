#!/usr/bin/env python3
"""Put the four group packs of the dojos and the AI Build Circle on sale.

    python3 scripts/landing/build_dojo_packs.py [--check]

Writes, from PACKS below: the buy pages under products/, the cards on
products.html between the group-packs markers, the rows in data/search-index.json
and the FILES lines in the order handler. The packs themselves are not in this
public repository. They are in the private `products` bucket.
"""
import importlib.util
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts" / "landing"))
import common  # noqa: E402

PRICE = "2,499"
LIVE = "5,000"
TEMPLATE = ROOT / "products" / "evidence-strength-rating" / "index.html"

DOJO_IN = [
    "A 75-minute script for the host, with a timer and the exact questions to ask",
    "A case to decide on, with the facts and figures in it",
    "Eight role cards, each with a fact nobody else in the room has",
    "A decision sheet to fill in and a scoring sheet out of 10",
    "Answer notes to open after the group has decided, with the sums and the sources",
    "What usually goes wrong, and what the host can say when it does",
    "A sheet for using it on a programme of your own, four weeks later",
]
PACKS = [
    dict(slug="dojo-will-it-work-here", mod="will-it-work-here", title="Will it work here? Group pack",
         line="Decide whether a programme that worked elsewhere will work in your district.",
         h="Practise the decision before you have to make it",
         p=["A state wants learning camps in every government school in one district by July. The camps have worked in Bihar and failed in Uttarakhand. Your group advises the secretary on whether to adopt them, adapt them, find out first or leave them.",
            "Each person holds a card with one fact the others do not know, such as how many schools the five supervisors can reach. The decision changes as the facts come out, which is what happens in a real meeting."],
         inside=DOJO_IN, tags=["external validity", "adaptation", "learning camps"]),
    dict(slug="dojo-what-else-could-explain-it", mod="what-else-could-explain-it", title="What else could explain it? Group pack",
         line="Test a claim about cause before it goes into a speech or a budget.",
         h="Find the other explanation while there is time",
         p=["A survey finds that more children in private schools can read. The education secretary wants to announce that private schools teach better, and to pay for 10,000 children to move. Your group decides what can be said and what should be tested first.",
            "After you decide, you open the result of a real study in Andhra Pradesh that tested the same idea with a lottery."],
         inside=DOJO_IN, tags=["causal claims", "selection", "school vouchers"]),
    dict(slug="dojo-is-it-worth-the-money", mod="is-it-worth-the-money", title="Is it worth the money? Group pack",
         line="Compare two programmes on what they cost and what they change.",
         h="Do the sums together, then argue about them",
         p=["A district has ₹1.4 crore for one year and 400 schools. Tutors or computers? Both improved test scores in a study in Mumbai and Vadodara, and one cost several times more than the other. Your group works out the cost of each result with the district's own prices.",
            "The prices in the case are dummy figures. The study results are real, and the answer notes show every sum."],
         inside=DOJO_IN, tags=["cost effectiveness", "costing", "budget"]),
    dict(slug="build-circle-is-this-a-job-for-ai", mod="is-this-a-job-for-ai", title="Is this a job for AI? Group pack",
         line="Four meetings that take one office job from an idea to a tested tool.",
         h="Build one small thing, and test it on somebody else",
         p=["Your group picks one job from its own work, such as shortening field notes. Over three weeks you write the instruction, test it on 30 real examples, give it to another pair to break, and decide whether to use it.",
            "Nobody needs to write code. Any assistant your office already allows will do, and names and phone numbers stay out of it."],
         inside=["Agendas for four meetings of an hour, week 0 to week 3",
                 "A job sheet that asks who checks the answer and who is hurt if it is wrong",
                 "An instruction sheet, with a filled example",
                 "A test sheet for 30 examples, with the range each score could mean",
                 "A tester's form for the pair that tries to break the tool",
                 "A one-page rule sheet for the office wall",
                 "What usually goes wrong, week by week"], tags=["AI", "build circle", "testing"]),
]


def fname(p):
    return "ImpactMojo-Group-Pack-" + p["mod"] + ".zip"


def page(p):
    t = TEMPLATE.read_text(encoding="utf-8")
    old = "Evidence Strength Rating Guide"
    t = re.sub(r"<title>.*?</title>", f"<title>{p['title']}: ₹{PRICE} | ImpactMojo</title>", t, flags=re.S)
    url = f"https://www.impactmojo.in/products/{p['slug']}/"
    desc = f"{p['line']} A pack for up to eight people who run the session themselves. ₹{PRICE} for the group."
    share = f"""<!-- share:start -->
<link rel="canonical" href="{url}">
<meta name="description" content="{desc}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="ImpactMojo">
<meta property="og:title" content="{p['title']} | ImpactMojo">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<!-- share:end -->"""
    t = re.sub(r"<!-- share:start -->.*?<!-- share:end -->", lambda m: share, t, flags=re.S)
    t = t.replace("/assets/images/products/evidence-strength-rating.webp", f"/assets/images/products/{p['slug']}.webp")
    t = t.replace("upi-evidence-strength-rating-199.png", f"upi-{p['slug']}-2499.png")
    t = t.replace(old, p["title"])
    t = t.replace("₹199", f"₹{PRICE}")
    a = t.index('<span class="eyebrow">')
    b = t.index("<!--cover--><aside")
    circle = p["slug"].startswith("build-circle")
    top = f"""<span class="eyebrow">Group pack · web page and PDF</span>
<h1 class="title">{p['title']}</h1>
<p class="lede">{p['line']}</p>
<div class="buybar"><span class="price">₹{PRICE}</span><a class="btn buy" href="#buy">Buy now →</a><a class="btn ghost" href="/dojos/{p['mod']}.html">Try the free module</a></div>
<p class="note">One payment for a group of up to eight people, which is ₹312 each. Your group runs it, on a date you choose.</p>
<p class="note im-prod-sep" style="margin:.3rem 0 .8rem">Group packs are sold separately. They are not part of Membership or the Evaluation Essentials Kit.</p>
"""
    t = t[:a] + top + t[b:]
    a = t.index('<section class="blk letter">')
    b = t.index('<section class="blk" id="buy">')
    when = ("Meet four times over three weeks, for an hour each time." if circle else "Meet once, for 75 minutes, in a room or on a call.")
    mid = f"""<section class="blk letter"><h2>{p['h']}</h2>{''.join('<p>' + x + '</p>' for x in p['p'])}</section>
<section class="blk"><h2>What's inside</h2><ul class="checklist">{''.join('<li>' + x + '</li>' for x in p['inside'])}</ul></section>
<section class="blk"><h2>How your group uses it</h2><ol class="steps">
<li>Everybody does the <a style="text-decoration:underline" href="/dojos/{p['mod']}.html">free module</a> first, alone.</li>
<li>One person hosts. The host reads the script aloud and keeps time, and does not have to be an expert.</li>
<li>{when}</li>
<li>If you want somebody to look over what you decided, a live hour with a facilitator is ₹{LIVE} for the group. Write to <a style="text-decoration:underline" href="mailto:hello@impactmojo.in">hello@impactmojo.in</a>.</li></ol></section>
<section class="blk" id="sample"><h2>Sample</h2><p class="note" style="margin-bottom:.7rem">The first two pages of the pack. Your copy has no watermark.</p>
<p><a class="btn ghost" href="/downloads/samples/ImpactMojo-Group-Pack-{p['mod']}-SAMPLE.pdf" download>Download the sample (PDF)</a></p></section>
"""
    t = t[:a] + mid + t[b:]
    t = t.replace("email your clean, editable file", "email your pack")
    a = t.index('<section class="blk"><div class="upsell">')
    b = t.index('<section class="blk faq">')
    t = t[:a] + t[b:]
    faq = [("What do I receive?", "A ZIP file with two copies of the same pack: a web page you can fill in on a phone or laptop, and a PDF to print. The web page opens without the internet and keeps what you type on that device."),
           ("How many people can use it?", "One group of four to eight people. Buy it again for a second group."),
           ("Does somebody from ImpactMojo run the session?", f"No. Your group runs it. A live hour afterwards is a separate ₹{LIVE}."),
           ("How fast is delivery?", "Within 24 hours of confirming payment, usually much sooner.")]
    a = t.index('<section class="blk faq">')
    b = t.index("</main>")
    t = t[:a] + '<section class="blk faq"><h2>Questions</h2>\n' + "".join(f"<details><summary>{q}</summary><p>{x}</p></details>" for q, x in faq) + "</section>\n" + t[b:]
    return t


def social():
    sp = importlib.util.spec_from_file_location("bst", ROOT / "scripts" / "build-social-tags.py")
    m = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(m)
    return m


def cards():
    out = ['<!-- group-packs:start -->', '        <h2 class="anchor" id="group-packs">Group packs</h2>',
           '        <p class="im-gp-note">Four to eight people, one host and a case to decide. Your group runs it on a date you choose. Everybody starts with a <a style="text-decoration:underline" href="/dojos.html">free module</a>.</p>',
           '        <div class="dl-grid">']
    for p in PACKS:
        out.append(f'            <div class="dl"><div class="mk"><img src="/assets/images/products/{p["slug"]}.webp?v=7" width="420" height="560" alt="" loading="lazy" decoding="async"></div><h3>{p["title"]}</h3><p>{p["line"]}</p><div class="dlmeta">For a group, <b>₹{PRICE}</b></div><a class="dlbtn" href="/products/{p["slug"]}/" aria-label="Look inside: {p["title"]}">Look inside</a></div>')
    return "\n".join(out + ["        </div>", "<!-- group-packs:end -->"])


def main():
    check = "--check" in sys.argv
    stale = []

    def put(path, text):
        path = ROOT / path
        old = path.read_text(encoding="utf-8") if path.exists() else ""
        if common.unstamp(old) != common.unstamp(text):
            stale.append(str(path.relative_to(ROOT)))
            if not check:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(text, encoding="utf-8")

    soc = social()
    for p in PACKS:
        rel = f"products/{p['slug']}/index.html"
        put(rel, soc.apply(rel, page(p)))
    s = (ROOT / "products.html").read_text(encoding="utf-8")
    if "<!-- group-packs:start -->" in s:
        s = re.sub(r"<!-- group-packs:start -->.*?<!-- group-packs:end -->", lambda m: cards(), s, flags=re.S)
    else:
        s = s.replace('<h2 class="anchor">For organisations and teachers</h2>', cards() + '\n        <h2 class="anchor">For organisations and teachers</h2>', 1)
    put("products.html", s)
    f = ROOT / "data" / "search-index.json"
    raw = f.read_text(encoding="utf-8")
    d = json.loads(raw)
    urls = {f"/products/{p['slug']}/" for p in PACKS} | {f"/dojos/{p['mod']}.html" for p in PACKS}
    d2 = [r for r in d if r.get("url") not in urls] + [
        dict(id="PROD-" + p["slug"].upper(), title=p["title"], description=f"{p['line']} A pack for a group of up to eight who run the session themselves. ₹{PRICE} for the group.",
             type="product", category="Group packs", url=f"/products/{p['slug']}/",
             tags=["dojo", "group", "practice", "paid"] + p["tags"], price="₹" + PRICE) for p in PACKS] + [
        dict(id="DOJO-" + p["mod"].upper(), title=p["title"].replace(" Group pack", ""), description=f"{p['line']} A free module to do alone in about half an hour.",
             type="dojo", category="Dojos", url=f"/dojos/{p['mod']}.html", tags=["dojo", "free", "practice"] + p["tags"]) for p in PACKS]
    if sorted(map(json.dumps, d)) != sorted(map(json.dumps, d2)):
        put("data/search-index.json", json.dumps(d2, ensure_ascii=False, indent=2) + "\n")
    h = (ROOT / "netlify/functions/submission-created.mjs").read_text(encoding="utf-8")
    for p in PACKS:
        ln = f'  "{p["title"]}": "{fname(p)}",\n'
        if ln not in h:
            h = h.replace("const FILES = {\n", "const FILES = {\n" + ln, 1)
    put("netlify/functions/submission-created.mjs", h)
    if check and stale:
        sys.exit("FAIL: run python3 scripts/landing/build_dojo_packs.py; stale: " + ", ".join(stale))
    print(f"PASS: {len(PACKS)} group packs" + ("" if check else f", {len(stale)} files written"))


main()
