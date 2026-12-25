#!/usr/bin/env python3
"""Write four section pages from the site's own data:

    Games/index.html          Simulations
    game-library.html         Game Library (played by js/game-library.js)
    Labs/index.html           Free Studio
    premium-tools/index.html  Pro Studio

    python3 scripts/landing/build_games_studios.py           # write
    python3 scripts/landing/build_games_studios.py --check   # fail if a page is stale

The words are in games_studios_text.py. Everything countable is read: puzzles
from data/puzzles.json, totals from data/counts.json, plan prices from
premium.html (and compared with js/premium.js), the plan each tool needs from
the tool's own page, the example budget from the ToR Builder's example. The
build stops when a game, Studio or Pro tool is on disk and not in the words, or
the other way round. So when a Studio stops asking for a plan, rerunning this
takes its name out of the sentence about export on both Studio pages.

The pictures in assets/images/landing/games/ and pro/ are screenshots of the
games' own artwork and of the tools with their examples loaded, 2:1 and 16:10.
A new game needs one, named after its file.
"""
import hashlib
import html
import importlib.util
import json
import math
import random
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import games_studios_text as T  # noqa: E402

e = lambda s: html.escape(str(s), quote=True)
read = lambda p: (ROOT / p).read_text(encoding="utf-8")
COUNTS = json.loads(read("data/counts.json"))
ONES = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen "
        "sixteen seventeen eighteen nineteen").split()
TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split()


def need(ok, why):
    if not ok:
        sys.exit("FAIL - " + why)


def words(n):
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("-" + ONES[n % 10] if n % 10 else "")
    need(n < 1000, "no words for %d" % n)
    return ONES[n // 100] + " hundred" + (" and " + words(n % 100) if n % 100 else "")


Words = lambda n: words(n)[0].upper() + words(n)[1:]


def rupees(n):
    s = str(int(round(n)))
    head, tail = s[:-3], s[-3:]
    while len(head) > 2:
        tail, head = head[-2:] + "," + tail, head[:-2]
    return (head + "," if head else "") + tail


def picture(rel, cls="shot"):
    b = (ROOT / rel).read_bytes()[:30]
    need(b[:4] == b"RIFF" and b[8:12] == b"WEBP", rel + " is not a WebP picture")
    if b[12:16] == b"VP8X":
        w, h = (int.from_bytes(b[i:i + 3], "little") + 1 for i in (24, 27))
    elif b[12:16] == b"VP8 ":
        w, h = (v & 0x3FFF for v in struct.unpack("<HH", b[26:30]))
    else:
        v = int.from_bytes(b[21:25], "little")
        w, h = (v & 0x3FFF) + 1, (v >> 14 & 0x3FFF) + 1
    return '<span class="%s"><img src="/%s" width="%d" height="%d" alt="" loading="lazy"></span>' % (cls, rel, w, h)


def stamped(ref):
    return "%s?v=%s" % (ref, hashlib.md5((ROOT / ref[1:]).read_bytes()).hexdigest()[:8])


# ---------- the frame every page shares ----------
GTAG = ("window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());"
        "gtag('consent','default',{analytics_storage:(function(){try{var v=localStorage.getItem('im-analytics-consent');"
        "if(v==='granted'||v==='denied')return v;if(localStorage.getItem('cookieConsent')==='true')return 'granted'}"
        "catch(e){}return 'denied'})(),ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});"
        "gtag('config','G-JRCMEB9TBW');")


def share():
    spec = importlib.util.spec_from_file_location("bst", ROOT / "scripts" / "build-social-tags.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def page(path, name, title, desc, og, body, scripts=(), inline=""):
    js = ["/js/theme.js", *scripts]
    text = "\n".join([
        '<!DOCTYPE html>', '<html lang="en">', '<head>', '<meta charset="UTF-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
        '<title>%s</title>' % e(title),
        '<meta name="description" content="%s">' % e(desc),
        '<meta property="og:title" content="%s">' % e(og[0]),
        '<meta property="og:description" content="%s">' % e(og[1]),
        '<meta name="im-page" content="%s">' % e(name),
        '<meta name="robots" content="index, follow">', '',
        '<script async src="%s"></script>' % stamped("/js/ga-load.js"),
        '<script>%s</script>' % GTAG,
        '<link href="/assets/images/favicon.png" rel="icon" type="image/png">',
        '<link href="/assets/images/apple-touch-icon.png" rel="apple-touch-icon">',
        *('<link rel="stylesheet" href="%s">' % stamped(c) for c in
          ("/css/fonts.css", "/css/site-chrome.css", "/css/landing.css", "/css/landing-games.css")),
        '</head>', '<body class="lp">', '<a href="#main-content" class="skip-link">Skip to content</a>',
        '<main class="page" id="main-content">', body, '</main>',
        *(['<script>%s</script>' % inline] if inline else []),
        *('<script src="%s"></script>' % stamped(s) for s in js),
        *('<script src="%s" defer></script>' % stamped(s) for s in ("/js/translate-sarvam.js", "/js/site-chrome.js")),
        '</body>', '</html>', ''])
    return share().apply(path, text)


# ---------- simulations ----------
def simulations():
    disk = {p.stem for p in (ROOT / "Games").glob("*.html")} - {"index"}
    used = [k for _, l in T.SIM_GROUPS for k in l]
    need(disk == set(T.SIMS) == set(used) and len(used) == len(disk),
         "Games/ and the words disagree: %s" % sorted(disk ^ set(T.SIMS) | set(T.SIMS) ^ set(used)))
    need(len(disk) == COUNTS["game-simulations"], "counts.json game-simulations is not %d" % len(disk))

    def card(k):
        q, n = T.SIMS[k]
        return ('<li><a href="/Games/%s.html">%s<b>%s</b><span>%s</span></a></li>'
                % (k, picture("assets/images/landing/games/%s.webp" % k, "art"), e(q), e(n)))
    out = ['<section class="hero"><h1>Simulations</h1>',
           '<p class="lede">%s games that put you in charge and let you live with the result. Play one alone in a few '
           'minutes, or put it on a projector and argue about it with a class.</p>' % Words(len(disk)),
           '<p class="note">They are free and open without an account. For something shorter, the '
           '<a href="/game-library.html">Game Library</a> has %d puzzles.</p></section>'
           % (COUNTS["games"] - len(disk))]
    for i, (name, keys) in enumerate(T.SIM_GROUPS):
        tag, cls = ("ol", "gal four") if i == 0 else ("ul", "gal")
        out.append('<h2>%s</h2>' % e(name))
        if i == 0:
            out.append('<p class="note">Everyone gains if all cooperate, and each player gains more by not cooperating. '
                       'Play these in order: two players, then five, then nations, then a sea that can run out.</p>')
        out.append('<%s class="%s">\n%s\n</%s>' % (tag, cls, "\n".join(card(k) for k in keys), tag))
    d = ("%s games you play in the browser, each built around one idea from economics or development practice. "
         "You make the choices and watch the consequences." % Words(len(disk)))
    return page("Games/index.html", "Simulations", "Simulations | ImpactMojo", d, ("Simulations | ImpactMojo", d), "\n".join(out))


# ---------- game library ----------
KINDS = [("crossword", "Crossword"), ("quiz", "Quiz"), ("wordsearch", "Word Search"), ("matching", "Matching"),
         ("cloze", "Fill-in"), ("categorize", "Sort"), ("sequence", "Sequence"), ("simulation", "Simulation")]


def tier(d):
    return {"easy": "easy", "beginner": "easy", "advanced": "advanced"}.get(d.lower(), "medium")


def library():
    data = json.loads(read("data/puzzles.json"))
    games, label = data["puzzles"], dict(KINDS)
    ids = [g["id"] for g in games]
    need(len(set(ids)) == len(ids), "a puzzle id is repeated")
    need(all(g["type"] in label and g["track"] in data["tracks"] for g in games), "a puzzle has an unknown type or track")
    sims = [g for g in games if g["type"] == "simulation"]
    puz = [g for g in games if g["type"] != "simulation"]
    need(len(games) == COUNTS["games"] and {g["url"] for g in sims} == {"/Games/%s.html" % k for k in T.SIMS},
         "data/puzzles.json, counts.json and Games/ disagree")

    def row(g):
        find = " ".join([g.get("course", ""), g.get("blurb", ""), data["tracks"][g["track"]]["name"]])
        return ('<li class="deck" id="%s" data-kind="%s" data-level="%s" data-s="%s"><a href="%s"><b>%s</b><span>%s, %s</span></a></li>'
                % (e(g["id"]), g["type"], tier(g["difficulty"]), e(find), e(g.get("url", "#" + g["id"])), e(g["title"]),
                   label[g["type"]], e(g["difficulty"].lower())))

    def toc(key, name, rows, first):
        return ('<details class="toc" id="track-%s"%s><summary><h3>%s</h3><span>%d</span></summary><ul>\n%s\n</ul></details>'
                % (key, " open" if first else "", e(name), len(rows), "\n".join(row(g) for g in rows)))
    groups = [(k, t["name"], [g for g in puz if g["track"] == k]) for k, t in data["tracks"].items()]
    lists = [toc(k, n, r, i == 0) for i, (k, n, r) in enumerate(groups) if r] + [toc("simulations", "Simulations", sims, False)]

    today = []
    for g in puz:
        if g["type"] == "sequence":
            n = len(g["items"])
            mix = list(range(n))
            rng = random.Random(g["id"])
            while any(i == v for i, v in enumerate(mix)):
                rng.shuffle(mix)
            today.append({"id": g["id"], "title": g["title"], "q": g["prompt"], "right": g["items"], "mix": mix, "count": words(n)})
    t = today[0]
    items = "".join('<li><span>%s</span></li>' % e(t["right"][i]) for i in t["mix"])
    opts = lambda first, l: '<option value="">%s</option>' % first + "".join('<option value="%s">%s</option>' % o for o in l)
    body = f'''<section class="hero two"><div><h1>Game Library</h1>
<p class="lede">{Words(len(puz))} short puzzles on the words and ideas of development work. Good for the first ten minutes of a class, or the last ten of a train journey.</p>
<p class="note">The {len(sims)} longer <a href="/Games/">simulations</a> have a page of their own.</p>
<p class="note" id="progressLabel" hidden></p>
<noscript><p class="note">The puzzles need JavaScript, which is switched off in this browser. The simulations are separate pages.</p></noscript></div>
<div class="today" id="today"><p class="from">Today's puzzle: <span id="todayTitle">{e(t["title"])}</span></p><p class="q">{e(t["q"])}</p><ol class="ord">{items}</ol><p class="go"><button type="button" class="btn" id="todayCheck">Check the order</button><span role="status" class="ans"></span></p></div></section>
<script type="application/json" id="todaySet">{json.dumps(today, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>
<h2>Pick a subject</h2>
<div class="find"><label for="gameSearch">Find a puzzle</label><input id="gameSearch" type="search" placeholder="gender, budget, survey"><label for="gameKind">Kind</label><select id="gameKind">{opts("Any kind", KINDS)}</select><label for="gameLevel">Level</label><select id="gameLevel">{opts("Any level", [("easy", "Easy"), ("medium", "Medium"), ("advanced", "Advanced")])}</select></div>
<p class="cnt" id="found" role="status"></p>
{chr(10).join(lists)}
<dialog class="overlay" id="overlay" aria-labelledby="overlayTitle"><div class="overlay-bar"><button type="button" class="btn" id="backBtn">Back to the library</button><div><h2 id="overlayTitle">Puzzle</h2><p class="sub" id="overlaySub"></p></div></div><div class="play-area" id="playArea"></div></dialog>'''
    d = ("Free crosswords, quizzes, word searches and other short puzzles on development economics, gender, evaluation, "
         "public health and climate. They open in the browser without an account.")
    return page("game-library.html", "Game Library", "Game Library: Crosswords, Quizzes & Word Searches | ImpactMojo", d,
                ("ImpactMojo Game Library", "Free crosswords, quizzes and word searches for development practitioners and students."), body,
                ("/js/game-library.js", "/js/vendor/supabase-js-2.114.0.js", "/js/state-manager.js", "/js/config.js", "/js/auth.js"))


# ---------- plans ----------
def plans():
    """Plan name to monthly price, from the plan cards on premium.html."""
    cards = re.findall(r'<div class="tname">([^<]+)</div>.*?<span class="amt[^"]*">([^<]+)</span>', read("premium.html"), re.S)
    out = dict(cards)
    need({"Practitioner", "Professional"} <= set(out), "premium.html has no Practitioner or Professional price")
    js = read("js/premium.js")
    for n in ("Practitioner", "Professional"):
        need("'%s': '₹%s/month'" % (n.lower(), out[n]) in js, "%s costs ₹%s on premium.html and not in js/premium.js" % (n, out[n]))
    return out


def gate(path):
    """The plan a tool's own page asks for before it exports, or None."""
    found = set(re.findall(r"""(?:has(?:Tier)?Access\(|TOOL_TIER\s*=\s*)['"](\w+)['"]""", read(path)))
    need(len(found) < 2, "%s names more than one plan: %s" % (path, sorted(found)))
    return found.pop().capitalize() if found else None


# The owner made these four free to export on 25 December 2026. Until the change
# to the tools is in, their pages still ask for a plan, and a build says so. Empty
# this set once it is: after that, any Free Studio tool that asks for one fails.
UNLOCKING = {"rct-readiness", "disability-inclusive-mel", "sampling-design", "urban-boundaries"}


def studios_are_free():
    """The page says that every Free Studio tool exports free, so none may ask for a plan."""
    for _, _, tools in T.STUDIO:
        for _, name, key in tools:
            plan = gate("Labs/%s-lab.html" % key if key[0] != "/" else key[1:])
            need(not plan or key in UNLOCKING, "%s asks for the %s plan, and Free Studio says exporting is free" % (name, plan))
            if plan:
                print("WARNING - %s still asks for the %s plan, and Free Studio says exporting is free" % (name, plan))


def free_studio():
    disk = {p.name[:-len("-lab.html")] for p in (ROOT / "Labs").glob("*-lab.html")}
    tools = [t for _, _, l in T.STUDIO for t in l]
    labs = [k for _, _, k in tools if k[0] != "/"]
    need(set(labs) == disk and len(labs) == len(disk), "Labs/ and the words disagree: %s" % sorted(disk ^ set(labs)))
    need(len(disk) == COUNTS["labs"], "counts.json labs is not %d" % len(disk))
    need({k for _, _, k in tools if k[0] == "/"} == {"/premium-tools/%s.html" % f for f in T.FREE_PAGES}, "the free pages disagree")
    studios_are_free()
    index = {x["url"]: x["description"] for x in json.loads(read("data/search-index.json"))}

    def row(made, name, key):
        url = key if key[0] == "/" else "/Labs/%s-lab.html" % key
        need(url in index, "%s is not in data/search-index.json" % url)
        return ('<li data-s="%s"><a href="%s"><b>%s</b><span>%s</span></a></li>' % (e(index[url]), url, e(made), e(name)))
    groups = "\n".join('<section class="grp" data-g="%d"><h3>%s<small>%s</small></h3><ul class="made">\n%s\n</ul></section>'
                       % (i, e(n), e(d), "\n".join(row(*t) for t in l)) for i, (n, d, l) in enumerate(T.STUDIO))
    base = 1.96 ** 2 * .25 / .05 ** 2
    first = math.ceil(base * 1.45 / .8)
    opt = lambda l, on: "".join('<option value="%s"%s>%s</option>' % (v, " selected" if v == on else "", t) for v, t in l)
    body = f'''<section class="hero two"><div><h1>Free Studio</h1>
<p class="lede">{Words(len(tools))} tools that help you make the thing you were asked for: a logframe, a questionnaire, a budget, a proposal. You bring your own programme, and leave with a draft.</p>
<p class="note">Every one opens in the browser without an account, and exporting your work is free.</p></div>
<form class="calc" id="calc"><p class="from">Try one now: how many people should we interview?</p><p class="big"><output id="ss">{first}</output> <span>interviews to attempt</span></p>
<label for="cm">How close must the answer be?</label><select id="cm">{opt([(3, "Within 3 percentage points"), (5, "Within 5 percentage points"), (7, "Within 7 percentage points"), (10, "Within 10 percentage points")], 5)}</select>
<label for="cc">How will you find people?</label><select id="cc">{opt([(1, "Names drawn from one full list"), (10, "10 people in each chosen village"), (20, "20 people in each chosen village"), (30, "30 people in each chosen village")], 10)}</select>
<label for="cr">How many will answer?</label><select id="cr">{opt([(1, "Everyone"), (.9, "9 in 10"), (.8, "8 in 10"), (.7, "7 in 10")], .8)}</select>
<p class="cap" id="sw" role="status">A simple draw needs {math.ceil(base)}. Neighbours give similar answers, so 10 to a village multiplies that by 1.45. Dividing by the share who answer gives the total. For one percentage, at 95% confidence, with a cluster correlation of 0.05.</p><p class="go"><a class="btn" href="/Labs/sampling-design-lab.html">Work it out for your survey</a></p></form></section>
<h2>What do you need to make?</h2>
<div class="find"><label for="labSearch">Find a tool</label><input id="labSearch" type="search" placeholder="budget, gender, survey"><label for="labGroup">Stage</label><select id="labGroup"><option value="">Any stage</option>{"".join('<option value="%d">%s</option>' % (i, e(g[0])) for i, g in enumerate(T.STUDIO))}</select></div>
<p class="cnt" id="labFound" role="status"></p>
{groups}
<p class="cont wide"><a href="/premium-tools/">Pro Studio</a> has {words(len(T.PRO))} more, for writing terms of reference, coding interviews and transcribing recordings.</p>'''
    d = ("Browser tools for development practitioners: theories of change, logframes, MEL plans, sample sizes, questionnaires, "
         "budgets, policy briefs and proposals. They open without an account and save your work in your browser. "
         "Exporting is free too.")
    return page("Labs/index.html", "Free Studio", "Free Studio: tools for development practice | ImpactMojo", d,
                ("Free Studio: tools for development practice", "Make a logframe, a questionnaire, a budget or a proposal in your browser, without an account."),
                body, inline=STUDIO_JS)


STUDIO_JS = r'''(function(){var d=document,f=d.getElementById('calc'),I=function(n){return n.toLocaleString('en-IN')};
f.addEventListener('submit',function(e){e.preventDefault()});
f.addEventListener('change',function(){var m=+f.cm.value/100,k=+f.cc.value,r=+f.cr.value,df=1+(k-1)*.05,base=1.96*1.96*.25/(m*m);
d.getElementById('ss').textContent=I(Math.ceil(base*df/r));
d.getElementById('sw').textContent='A simple draw needs '+I(Math.ceil(base))+'. '+(k>1?'Neighbours give similar answers, so '+k+' to a village multiplies that by '+(Math.round(df*100)/100)+'. ':'')+(r<1?'Dividing by the share who answer gives the total. ':'')+'For one percentage, at 95% confidence, with a cluster correlation of 0.05.'});
var q=d.getElementById('labSearch'),g=d.getElementById('labGroup'),out=d.getElementById('labFound'),G=[].slice.call(d.querySelectorAll('.grp'));
function go(){var v=q.value.trim().toLowerCase(),n=0;G.forEach(function(s){var c=0,on=!g.value||s.dataset.g===g.value;
[].forEach.call(s.querySelectorAll('li'),function(li){var ok=on&&(!v||(li.textContent+' '+li.dataset.s).toLowerCase().indexOf(v)>-1);li.hidden=!ok;if(ok)c++});s.hidden=!c;n+=c});
out.textContent=v||g.value?(n?n+' found':'Nothing found. Try a shorter word or any stage.'):''}
q.addEventListener('input',go);g.addEventListener('change',go)})();'''


# ---------- pro studio ----------
def example_budget():
    src = read("premium-tools/tor-builder.html")
    body = src[src.index("function loadExample()"):]
    body = body[:body.index("\n}")]
    rows = [(n.replace("&", "and"), int(d), int(r)) for n, d, r in re.findall(r"addCostRow\('([^']+)',(\d+),(\d+)\)", body)]
    pct = int(re.search(r"\('contingency'\)\.value='(\d+)'", body)[1])
    need(rows and "Bihar" in body and "midline" in body.lower(), "the ToR Builder's example has changed: reread the budget caption")
    return rows, pct


def pro_studio():
    price = plans()
    disk = {p.stem for p in (ROOT / "premium-tools").glob("*.html")} - {"index"}
    need(disk == set(T.PRO) | set(T.FREE_PAGES), "premium-tools/ and the words disagree: %s" % sorted(disk ^ (set(T.PRO) | set(T.FREE_PAGES))))
    need(len(disk) == COUNTS["premium-tools"], "counts.json premium-tools is not %d" % len(disk))
    need(not any(gate("premium-tools/%s.html" % f) for f in T.FREE_PAGES), "a tool described as free asks for a plan")
    plan = {k: gate("premium-tools/%s.html" % k) for k in T.PRO}
    need(all(plan.values()), "a Pro tool no longer asks for a plan: %s" % [k for k, v in plan.items() if not v])
    notes = json.loads(read("premium-tools/field-notes-data/notes.json"))
    notes = notes if isinstance(notes, list) else notes["notes"]
    note = next(n["text"] for n in notes if n["text"].startswith("Went back to a village"))
    topic = "I want to understand how cash transfers affect school enrollment in rural India"
    need(topic in read("premium-tools/rq-builder.html"), "the Research Question Builder's example has changed")
    say = {"rq-builder": topic, "field-notes": note.split(". ")[0] + "."}
    fill = {"recipes": Words(len(json.loads(read("data/viz-cookbook.json")))), "notes": Words(len(notes))}

    def tool(k, paid="With the plan"):
        name, line, free, adds = T.PRO[k]
        if k in say:
            pic = '<span class="shot say"><q>%s</q></span>' % e(say[k])
        elif k == "viz-cookbook":
            pic = picture("assets/images/cookbook/jmp-water-ladder-distribution.webp", "shot whole")
        else:
            pic = picture("assets/images/landing/pro/%s.webp" % k)
        return ('<li><a href="/premium-tools/%s.html">%s<b>%s</b></a><p>%s</p><dl><dt>Free</dt><dd>%s</dd><dt>%s</dt><dd>%s</dd></dl></li>'
                % (k, pic, e(name), e(line.format(**fill)), e(free), paid, e(adds)))
    on = lambda p: [k for k in T.PRO if plan[k] == p and k not in T.OWN_KEY]
    prac, prof = on("Practitioner"), on("Professional")
    own = {plan[k] for k in T.OWN_KEY}
    need(len(prac) + len(prof) + len(T.OWN_KEY) == len(T.PRO) and own == {"Professional"}, "a tool has an unexpected plan: %s" % plan)
    grid = lambda ks, **kw: '<ul class="tools">\n%s\n</ul>' % "\n".join(tool(k, **kw) for k in ks)
    rows, pct = example_budget()
    sub = sum(d * r for _, d, r in rows)
    tr = "".join("<tr><td>%s</td><td>%d</td><td>%s</td></tr>" % (e(n), d, rupees(d * r)) for n, d, r in rows)
    body = f'''<section class="hero two"><div><h1>Pro Studio</h1>
<p class="lede">{Words(len(T.PRO))} tools for the parts of the job that go out under your name. Build in any of them for free. With {words(len(prac) + len(prof))} of them, you need a plan when you want to take the finished work with you.</p>
<p class="note">Practitioner is ₹{price["Practitioner"]} a month and Professional is ₹{price["Professional"]} a month. Professional includes everything in Practitioner. <a href="/premium.html">Compare the plans</a></p></div>
<div class="cell"><p class="from">From the example in ToR Builder: a midline evaluation in four districts of Bihar</p><table><thead><tr><th scope="col">Indicative budget</th><th scope="col">Days</th><th scope="col">Cost, ₹</th></tr></thead><tbody>{tr}<tr><td>Contingency, {pct}%</td><td></td><td>{rupees(sub * pct / 100)}</td></tr></tbody><tfoot><tr><th scope="row">Total</th><td></td><td><b>{rupees(sub * (100 + pct) / 100)}</b></td></tr></tfoot></table><p class="cap">The programme and the rates are made up. Change the days or the rate and the total follows.</p></div></section>
<h2>Practitioner, ₹{price["Practitioner"]} a month</h2>
{grid(prac)}
<h2>Professional, ₹{price["Professional"]} a month</h2>
{grid(prof)}
<h2>Free with your own AI key</h2>
<p class="note">The AI company charges you directly for what you use.</p>
{grid(T.OWN_KEY, paid="With Professional")}
<p class="cont wide">Everything in <a href="/Labs/">Free Studio</a> is free, including the Chart Selector and the DevData practice datasets.</p>'''
    d = ("%s browser tools for research and evaluation: terms of reference, research questions, interview coding, chart recipes, "
         "code conversion and transcription. Free to use, with export on a paid plan." % Words(len(T.PRO)))
    return page("premium-tools/index.html", "Pro Studio", "Pro Studio: tools for research & evaluation | ImpactMojo", d,
                ("ImpactMojo Pro Studio", "Professional in-browser tools for research and evaluation: free to use, with export on a paid plan."), body)


PAGES = {"Games/index.html": simulations, "game-library.html": library, "Labs/index.html": free_studio,
         "premium-tools/index.html": pro_studio}


def main():
    stale = []
    for path, make in PAGES.items():
        text = make()
        if text != read(path):
            stale.append(path)
            if "--check" not in sys.argv:
                (ROOT / path).write_text(text, encoding="utf-8")
    if "--check" in sys.argv and stale:
        sys.exit("FAIL - stale: %s\nRun python3 scripts/landing/build_games_studios.py" % ", ".join(stale))
    print("PASS - %d pages %s" % (len(PAGES), "current" if "--check" in sys.argv else "written (%d changed)" % len(stale)))


if __name__ == "__main__":
    main()
