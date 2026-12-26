"""The body of premium-tools/index.html: each tool as what goes in and what comes out.

The words are in games_studios_text.py. Every sample is read from
data/pro-studio-samples.json, which pro_studio_samples.mjs writes by running the
tools. build_games_studios.py calls body()."""
import html
import json
import re
from pathlib import Path

import games_studios_text as T

ROOT = Path(__file__).resolve().parents[2]
S = json.loads((ROOT / "data/pro-studio-samples.json").read_text(encoding="utf-8"))
e = lambda s: html.escape(str(s), quote=True)


def part(doc, name):
    """The lines of one numbered section of the terms of reference the tool wrote."""
    m = re.search(r"\d+\. %s\n+(.*?)(?=\n+\d+\. |\Z)" % re.escape(name), doc, re.S)
    if not m:
        raise SystemExit("FAIL - the ToR sample has no section called " + name)
    return [x for x in m[1].split("\n") if x.strip()]


def fields(rows):
    return "<dl>%s</dl>" % "".join("<div><dt>%s</dt><dd>%s</dd></div>" % (e(a), e(b)) for a, b in rows)


def tor():
    s = S["tor"]
    li = lambda n: "".join("<li>%s</li>" % e(x) for x in part(s["document"], n))
    return (fields([("Title", s["title"]), ("Background", s["background"]), ("Where", s["geography"]), ("Who takes part", s["population"]), ("Starts", s["start"]), ("Final report", s["end"])]),
            '<div class="ps-doc"><b class="t">%s</b><b>2. Purpose</b><p>%s</p><b>5. Key Questions</b><ul>%s</ul><b>7. Methodology</b><p>%s.</p><b>8. Deliverables &amp; Timeline</b><ul>%s</ul></div>'
            % (e(s["title"]), e(part(s["document"], "Purpose")[0]), li("Key Questions"), e(", ".join(part(s["document"], "Methodology")[:3])),
               "".join("<li>%s</li>" % e(x) for x in part(s["document"], "Deliverables & Timeline")[:5])))


def rq():
    s = S["rq"]
    return ('<p class="ps-say">“%s”</p>%s' % (e(s["topic"]), fields([("Population", s["p"]), ("Intervention", s["i"]), ("Comparison", s["c"]), ("Outcome", s["o"])])),
            '<p class="ps-big">%s</p>' % e(s["question"]))


MODES = [("translate", "English"), ("transcribe", "Hindi script"), ("codemix", "Hindi and English scripts"), ("translit", "Hindi in English letters")]


def audio():
    s = S["audio"]
    wave = "".join('<rect x="%d" y="%d" width="5" height="%d" rx="2.5"/>' % (i * 9, 40 - h, 2 * h)
                   for i, h in enumerate([(7 + (i * 37 % 29)) * (1 if i % 11 else .3) for i in range(58)]) for h in [int(h)])
    pick = "".join('<label><input type="radio" name="mode" value="%s"%s><span>%s</span></label>' % (k, " checked" if not i else "", e(n)) for i, (k, n) in enumerate(MODES))
    text = "".join('<p class="ps-big m-%s"%s>%s</p>' % (k, ' lang="hi"' if k != "translate" and k != "translit" else "", e(s[k])) for k, _ in MODES)
    return ('<svg class="ps-wave" viewBox="0 0 520 80" role="img" aria-label="A sound recording">%s</svg><p class="ps-say">“%s”</p>' % (wave, e(s["said"])),
            '<fieldset class="ps-mode"><legend>Write it down in</legend>%s</fieldset>%s' % (pick, text))


def interview():
    s = S["interview"]
    names, count = [], {}
    for p in s["passages"]:
        names += [p["code"]] if p["code"] not in names else []
        count[p["code"]] = count.get(p["code"], 0) + 1
    # The tool's own frequency list has to agree with the passages.
    for n in names:
        if "%s %d" % (n, count[n]) not in s["counts"]:
            raise SystemExit("FAIL - the coded interview and the tool's counts disagree on " + n)
    out, at = "", 0
    for p in sorted(s["passages"], key=lambda p: p["start"]):
        out += e(s["text"][at:p["start"]]) + '<mark class="c%d">%s</mark>' % (names.index(p["code"]), e(s["text"][p["start"]:p["end"]]))
        at = p["end"]
    out += e(s["text"][at:])
    bars = "".join('<li class="c%d"><span>%s</span><i style="--n:%d"></i><b>%d</b></li>' % (i, e(n), count[n], count[n]) for i, n in enumerate(names))
    return '<p class="ps-talk">%s</p>' % e(s["text"]), '<p class="ps-talk">%s</p><ul class="ps-bars">%s</ul>' % (out, bars)


def code():
    s = S["code"]
    one = lambda lang, t: '<p class="ps-lang">%s</p><pre tabindex="0"><code>%s</code></pre>' % (lang, e(t.strip()))
    return one("R", s["from"]), one("Python", s["to"])


# One sentence from each adviser's turn in the panel printed on the tool's page.
BOARD = [("Development Economist", "the cost-effectiveness case rests on whether trained participants actually earn more afterwards."),
         ("Field Practitioner", "Frame it as cost reimbursement and the dependency risk drops sharply."),
         ("Behavioural Scientist", "Pairing it with a completion certificate and a graduation ritual shifts that interpretation."),
         ("Critic / Equity Lens", "Ask who is structurally unable to attend before optimising the payment for those who already can.")]


def board():
    t = S["board"]
    ask = re.search(r"Dilemma: (.+)", t)[1]
    for who, line in BOARD:
        if line not in t or who not in t:
            raise SystemExit("FAIL - the panel on the AI Advisory Board page has changed: " + who)
    return '<p class="ps-say">“%s”</p>' % e(ask), '<ul class="ps-board">%s</ul>' % "".join(
        '<li><b>%s</b><p>%s</p></li>' % (e(w), e("… " + l if l[0].islower() else l)) for w, l in BOARD)


def canvas():
    s = S["canvas"]
    dots = "".join('<li><span>%s</span><span class="d" role="img" aria-label="%d out of 5">%s</span></li>'
                   % (e(n), v, "".join('<i%s></i>' % (' class="on"' if i < v else "") for i in range(5))) for n, v in s["scores"])
    return (fields([("Idea", s["name"].replace(" (dummy example)", "")), ("Problem", s["problem"].replace("This is a dummy example. ", "")), ("Without AI", s["non_ai"]), ("Risks", s["risks"])]),
            '<p class="ps-score"><b>%d</b> out of 30</p><p class="ps-verdict">%s</p><ul class="ps-dots">%s</ul>' % (s["total"], e(s["verdict"]), dots))


DRAW = {"tor-builder": tor, "rq-builder": rq, "vaniscribe": audio, "qual-insights-lab": interview, "code-converter-pro": code,
        "advisory-board-pro": board, "ai-canvas-pro": canvas}


def tool(k, plan):
    name, line, free, adds = T.PRO[k]
    into, out = DRAW[k]()
    return ('<article class="ps-tool" id="%s"><header><h3><a href="/premium-tools/%s.html">%s</a></h3><p>%s</p></header>'
            '<div class="ps-io"><section class="ps-in"><h4>What goes in</h4>%s</section><section class="ps-out k-%s"><h4>What comes out</h4>%s</section></div>'
            '<div class="ps-foot"><p><b>Free</b> %s</p><p><b>With %s</b> %s</p><a class="btn" href="/premium-tools/%s.html">Open %s</a></div></article>'
            % (k, k, e(name), e(line), into, k.split("-")[0], out, e(free), plan, e(adds), k, e(name)))


def body(plan, price):
    jobs = "".join('<h2 id="%s">%s</h2>%s' % (i, e(n), "".join(tool(k, plan[k]) for k in ks)) for i, n, ks in T.PRO_JOBS)
    nav = "".join('<a href="#%s"><b>%s</b><span>%s</span></a>' % (i, e(n), e(" and ".join(T.PRO[k][0] for k in ks))) for i, n, ks in T.PRO_JOBS)
    join = lambda l: ", ".join(l[:-1]) + " and " + l[-1]
    names = lambda p: join([T.PRO[k][0] for k in T.PRO if plan[k] == p])
    return ('<header class="hero ps-hero"><div><h1>Pro Studio</h1><p class="lede">%s</p></div><nav class="ps-jobs" aria-label="Jobs">%s</nav></header>%s'
            '<p class="note ps-note">The people, programmes and figures in these samples are dummy examples. Your own work stays in your browser. The two AI tools that need a key, VaniScribe and AI Advisory Board, send what you give them to the AI company.</p>'
            '<h2 id="plans">Plans</h2><div class="ps-plans"><section><h3>Practitioner</h3><p class="p"><b>₹%s</b> a month</p><p>Adds downloads in %s.</p></section>'
            '<section><h3>Professional</h3><p class="p"><b>₹%s</b> a month</p><p>Includes everything in Practitioner, and adds what the plan gives you in %s.</p></section></div>'
            '<p class="go"><a class="btn" href="/premium.html">Compare the plans</a></p>'
            '<p class="note">The Chart Selector, the DevData practice datasets and the Visualization Cookbook are free in full in <a href="/Labs/">Free Studio</a>.</p>'
            % (e(T.PRO_LEDE), nav, jobs, price["Practitioner"], names("Practitioner"), price["Professional"], names("Professional")))
