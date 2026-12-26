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
the tool's own page, the Pro Studio samples from data/pro-studio-samples.json. The
build stops when a game, Studio or Pro tool is on disk and not in the words, or
the other way round. So when a Studio stops asking for a plan, rerunning this
takes its name out of the sentence about export on both Studio pages.

The pictures in assets/images/landing/games/ are drawn by
scripts/landing/sims/render.mjs, 2:1, from the scene each game shows
(js/game-art-<scene>.js); a new game needs a line there and in SIM_FIT.
The decision at the top of Games/index.html uses the numbers in
Games/commons-crisis-game.html, and the build stops if they change there.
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
from sargam import tile  # noqa: E402
from pro_studio import body as pro_studio_body  # noqa: E402

e = lambda s: html.escape(str(s), quote=True)
read = lambda p: (ROOT / p).read_text(encoding="utf-8")
COUNTS = json.loads(read("data/counts.json"))
LATE = []  # totals in counts.json that no longer match; the build writes the page and --check fails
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


def total(key, n):
    if COUNTS[key] != n:
        LATE.append("counts.json says %s is %d and there are %d" % (key, COUNTS[key], n))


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


def page(path, name, title, desc, og, body, scripts=(), inline="", css=()):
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
          ("/css/fonts.css", "/css/site-chrome.css", "/css/landing.css", "/css/landing-games.css", *css)),
        '</head>', '<body class="lp">', '<a href="#main-content" class="skip-link">Skip to content</a>',
        '<main class="page" id="main-content">', body, '</main>',
        *(['<script>%s</script>' % inline] if inline else []),
        *('<script src="%s"></script>' % stamped(s) for s in js),
        *('<script src="%s" defer></script>' % stamped(s) for s in ("/js/translate-sarvam.js", "/js/site-chrome.js", "/js/planes.js")),
        '</body>', '</html>', ''])
    return share().apply(path, text)


# ---------- simulations ----------
def why_simulations():
    h, say, found, chart, bars, unit, src, how = T.WHY_SIM
    top = max(v for _, v in bars)
    drawn = "".join('<li><span>%s</span><i style="width:%.0f%%"></i><b>%.2f</b></li>' % (n, 100 * v / top, v) for n, v in bars)
    return ('<section class="why" aria-labelledby="why"><div class="why-say"><h2 id="why">%s</h2><p>%s</p><p>%s</p></div>'
            '<figure class="gain"><figcaption>%s</figcaption><ul>%s</ul><p class="note">%s %s</p></figure>'
            '<ul class="how">%s</ul></section>'
            % (h, say, found, chart, drawn, unit, src,
               "".join('<li>%s<div><b>%s</b><p>%s</p></div></li>' % (tile(i, c), n, t) for (i, n, t), c in zip(how, ("blue", "violet", "sky")))))


def why_library():
    h, say, pick, kinds, src = T.WHY_LIB
    return ('<section class="why lib" aria-labelledby="why"><div class="why-say"><h2 id="why">%s</h2><p>%s</p><p class="note">%s</p></div>'
            '<div class="versus"><p>%s</p><div>%s</div></div></section>'
            % (h, say, src, pick,
               "".join('<section class="t-%s">%s<h3>%s</h3><p class="job">%s</p><p>%s</p><p>%s</p></section>' % (c, tile(i, c), n, j, t, w)
                       for (i, n, j, t, w), c in zip(kinds, ("blue", "violet")))))


def simulations():
    disk = {p.stem for p in (ROOT / "Games").glob("*.html")} - {"index"}
    used = [k for _, l in T.SIM_GROUPS for k in l]
    need(disk == set(T.SIMS) == set(used) == set(T.SIM_FIT) and len(used) == len(disk),
         "Games/ and the words disagree: %s" % sorted(disk ^ set(T.SIMS) | set(T.SIMS) ^ set(used) | set(T.SIMS) ^ set(T.SIM_FIT)))
    need(len(disk) == COUNTS["game-simulations"], "counts.json game-simulations is not %d" % len(disk))
    need(all(set(f[2].split()) <= {k for k, _ in T.SIM_SUBJECTS} for f in T.SIM_FIT.values()), "a game has an unknown subject")
    rules = read("Games/commons-crisis-game.html")
    for r in ("var TOTAL_ROUNDS = 12;", "var MAX_RESOURCE = 1000;", "var REGEN_RATE = 0.10;", "var MAX_EXTRACTION = 100;",
              "MAX_EXTRACTION * (0.7 + Math.random() * 0.2)", "MAX_EXTRACTION * (0.4 + Math.random() * 0.1)",
              "sustainablePerPerson * (0.7 + Math.random() * 0.3)", "var karthikBase = 30;"):
        need(r in rules, "Commons Crisis no longer has %r, so the season on Games/index.html is out of date" % r)

    def row(k):
        q, n = T.SIMS[k]
        length, mins, subj, two, room = T.SIM_FIT[k]
        return ('<li data-k="%s" data-t="%d" data-s="%s" data-r="%s" data-2="%s" data-c="%s"><a href="/Games/%s.html"><b>%s</b><span>%s</span></a></li>'
                % (k, mins, subj, e(length), e(two), e(room), k, e(q), e(n)))
    lists = []
    for i, (name, keys) in enumerate(T.SIM_GROUPS):
        tag = "ol" if i == 0 else "ul"
        note = ('<p>Everyone gains if all cooperate, and each player gains more by not cooperating. '
                'Play these in order: two players, then five, then nations, then a sea that can run out.</p>') if i == 0 else ""
        lists.append('<section><h3>%s</h3>%s<%s>\n%s\n</%s></section>' % (e(name), note, tag, "\n".join(row(k) for k in keys), tag))
    first = T.SIM_GROUPS[0][1][0]
    q, n = T.SIMS[first]
    length, mins, _, _, room = T.SIM_FIT[first]
    opt = lambda l: "".join('<option value="%s">%s</option>' % o for o in l)
    take = "".join('<button type="button" data-n="%d">%s</button>' % (v, t) for v, t in ((0, "None"), (30, "30 fish"), (60, "60 fish"), (100, "100 fish")))
    body = f"""<section class="hero sea"><div class="sea-say"><h1>Simulations</h1>
<p class="lede">{Words(len(disk))} games that put you in charge and let you live with the result. Play one alone in a few minutes, or put it on a projector and argue about it with a class.</p>
<div class="turn" id="turn"><p class="ques" id="ques">Five families share one sea with 1,000 fish in it. The number left in the water grows by a tenth each season. How many does your family take?</p>
<div class="takes" role="group" aria-labelledby="ques" hidden>{take}</div>
<p class="told" id="told" role="status"></p>
<p class="go"><a class="btn" href="/Games/commons-crisis-game.html">Play all twelve seasons</a><button type="button" class="next" id="later" hidden>See season twelve</button></p></div></div>
<div class="sea-view" data-scene="commons"><noscript><img src="/assets/images/landing/games/commons-crisis-game.webp" width="960" height="480" alt="Five fishing boats with their nets in a shared sea."></noscript></div></section>
{why_simulations()}
<h2>Find one to play</h2>
<form class="wish" id="wish" hidden><label>I have <select id="wt"><option value="">any amount of time</option><option value="10">about 10 minutes</option><option value="20">about 20 minutes</option></select></label> <label>to play <select id="ww"><option value="1">on my own</option><option value="2">with one other person</option><option value="c" selected>with a class and one screen</option></select></label> <label>and talk about <select id="ws"><option value="">anything</option>{opt(T.SIM_SUBJECTS)}</select></label></form>
<div class="play-one"><div class="big-one" id="one"><a class="view" id="oneView" href="/Games/{first}.html" tabindex="-1" aria-hidden="true"><img id="oneImg" src="/assets/images/landing/games/{first}.webp" width="960" height="480" alt="" loading="lazy"></a>
<div class="tell"><div><h3 id="oneName">{e(n)}</h3><p class="ques" id="oneQ">{e(q)}</p></div><div><p id="oneTip">{e(room)}</p><p class="note" id="oneLen">{e(length)}, about {mins} minutes. Free, without an account.</p>
<p class="go"><a class="btn" id="oneGo" href="/Games/{first}.html">Play</a><button type="button" class="next" id="another" hidden>Show me another</button></p></div></div></div>
<div class="all-of"><p class="cnt" id="fits" role="status"></p><div class="cols">
{chr(10).join(lists)}</div></div></div>
<p class="cont wide">For something shorter, the <a href="/game-library.html">Game Library</a> has {COUNTS["games"] - len(disk)} puzzles.</p>"""
    d = ("%s games you play in the browser, each built around one idea from economics or development practice. "
         "You make the choices and watch the consequences." % Words(len(disk)))
    return page("Games/index.html", "Simulations", "Simulations | ImpactMojo", d, ("Simulations | ImpactMojo", d), body,
                ("/js/game-art.js", "/js/game-art-commons.js", "/js/simulations.js"), css=("/css/game-art.css",))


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
{why_library()}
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


def studios_are_free():
    """The page says that every Free Studio tool exports free, so none may ask for a plan."""
    for _, _, tools in T.STUDIO:
        for _, name, key, _ in tools:
            plan = gate("Labs/%s-lab.html" % key if key[0] != "/" else key[1:])
            need(not plan, "%s asks for the %s plan, and Free Studio says exporting is free" % (name, plan))


def free_studio():
    disk = {p.name[:-len("-lab.html")] for p in (ROOT / "Labs").glob("*-lab.html")}
    tools = [t for _, _, l in T.STUDIO for t in l]
    labs = [k for _, _, k, _ in tools if k[0] != "/"]
    need(set(labs) == disk and len(labs) == len(disk), "Labs/ and the words disagree: %s" % sorted(disk ^ set(labs)))
    total("labs", len(tools))
    need({k for _, _, k, _ in tools if k[0] == "/"} == {"/premium-tools/%s.html" % f for f in T.FREE_PAGES}, "the free pages disagree")
    studios_are_free()
    index = {x["url"]: x["description"] for x in json.loads(read("data/search-index.json"))}

    need(len(T.SHEETS) == len(T.STUDIO), "each stage of Free Studio needs its sheet")

    def row(made, name, key, icon, tone):
        url = key if key[0] == "/" else "/Labs/%s-lab.html" % key
        need(url in index, "%s is not in data/search-index.json" % url)
        return ('<li data-s="%s"><a href="%s">%s<span><b>%s</b>%s</span></a></li>' % (e(index[url]), url, tile(icon, tone), e(made), e(name)))
    slug = lambda s: "stage-" + s.lower()
    groups = "\n".join('''<section class="stage" id="%s"><div class="sheet-on t-%s"><div class="sheet">%s</div><p>%s</p></div>
<div class="stage-in"><h3>%s</h3><p class="note">%s</p><ul class="kit">\n%s\n</ul></div></section>'''
                       % (slug(short), tone, sheet, e(say), e(n), e(d), "\n".join(row(*x, tone) for x in l))
                       for (n, d, l), (_, tone, short, sheet, say) in zip(T.STUDIO, T.SHEETS))
    ways = "".join('<li><a href="#%s">%s<b>%s</b></a></li>' % (slug(short), tile(icon, tone), e(n))
                   for (n, _, _), (icon, tone, short, _, _) in zip(T.STUDIO, T.SHEETS))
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
<h2>What have you been asked for?</h2>
<ul class="ways">{ways}</ul>
<div class="find"><label for="labSearch">Find a tool</label><input id="labSearch" type="search" placeholder="budget, gender, survey"></div>
<p class="cnt" id="labFound" role="status"></p>
<div class="one-prog" id="oneProg"><h2>One programme, all seven stages</h2>
<p>In 2006 the state of Bihar began giving every girl who enrolled in Class 9 the money for a bicycle. Beside each set of tools is that programme as it looks at that stage of the work.</p>
<p class="note">The facts are from {e(T.SHEETS_SOURCE)}. <a href="https://doi.org/10.1257/app.20160004">Read the paper</a>.</p></div>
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
var q=d.getElementById('labSearch'),out=d.getElementById('labFound'),G=[].slice.call(d.querySelectorAll('.stage')),P=d.getElementById('oneProg');
q.addEventListener('input',function(){var v=q.value.trim().toLowerCase(),n=0;G.forEach(function(s){var c=0;
[].forEach.call(s.querySelectorAll('li[data-s]'),function(li){var ok=!v||(li.textContent+' '+li.dataset.s).toLowerCase().indexOf(v)>-1;li.hidden=!ok;if(ok)c++});
s.hidden=!c;s.classList.toggle('found',!!v);n+=c});P.hidden=!!v;out.textContent=v?(n?n+' found':'Nothing found. Try a shorter word.'):''})})();'''


# ---------- pro studio ----------
def pro_studio():
    """The samples are what the tools returned to pro_studio_samples.mjs; pro_studio.py draws them."""
    price = plans()
    disk = {p.stem for p in (ROOT / "premium-tools").glob("*.html")} - {"index"}
    listed = set(T.PRO) | set(T.FREE_PAGES)
    need(disk == listed, "premium-tools/ and the words disagree: %s" % sorted(disk ^ listed))
    need([k for _, _, l in T.PRO_JOBS for k in l] == list(T.PRO), "PRO_JOBS and PRO list different tools")
    total("premium-tools", len(T.PRO))
    need(not any(gate("premium-tools/%s.html" % f) for f in T.FREE_PAGES), "a tool described as free asks for a plan")
    plan = {k: gate("premium-tools/%s.html" % k) for k in T.PRO}
    need(set(plan.values()) == {"Practitioner", "Professional"}, "a Pro Studio tool has an unexpected plan: %s" % plan)
    d = ("%s browser tools for research and evaluation: terms of reference, research questions, transcription, interview coding, "
         "code conversion and decisions. Free to try, with downloads on a paid plan." % Words(len(T.PRO)))
    return page("premium-tools/index.html", "Pro Studio", "Pro Studio: tools for research & evaluation | ImpactMojo", d,
                ("ImpactMojo Pro Studio", "Write terms of reference, analyse interviews and prepare research in your browser. Free to try, with downloads on a paid plan."),
                pro_studio_body(plan, price), css=("/css/pro-studio.css",))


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
    if LATE and "--check" in sys.argv:
        sys.exit("FAIL - " + "; ".join(LATE))
    for x in LATE:
        print("NOTE - " + x)
    if "--check" in sys.argv and stale:
        sys.exit("FAIL - stale: %s\nRun python3 scripts/landing/build_games_studios.py" % ", ".join(stale))
    print("PASS - %d pages %s" % (len(PAGES), "current" if "--check" in sys.argv else "written (%d changed)" % len(stale)))


if __name__ == "__main__":
    main()
