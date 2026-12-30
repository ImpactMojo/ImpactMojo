#!/usr/bin/env python3
"""Write dojos.html, the Dojos page, from data/dojos.json.

    python3 scripts/landing/build_dojos.py           # write
    python3 scripts/landing/build_dojos.py --check   # fail if the page is stale or the sessions do not add up

The page is a tray of jigsaw pieces, one per session. A person lifts pieces out
and locks them into their own practice list; js/dojos.js cuts the shapes, adds
up the time and the money and fills the form. Without a script the pieces are a
plain list and the form still sends.

The course testimonials in data/testimonials.json are about online courses, so
they are not shown here. No cohort dates are known: do not write that one is running.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common  # noqa: E402
import sargam  # noqa: E402
from common import ROOT, esc, page, read, unstamp, words  # noqa: E402

common.OWN_CSS = "/css/dojos.css"
OUT = "dojos.html"


def icon(name):
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">%s</svg>' % sargam.ICONS[name]


def rupees(n):
    s = str(n)
    return "&#8377;" + (s if len(s) < 4 else s[:-3] + "," + s[-3:])


def load():
    d = json.loads(read("data/dojos.json"))
    ids = [s["id"] for s in d["series"]]
    codes = [c for c, _, _ in d["sessions"]]
    if len(set(codes)) != len(codes) or any(c[:3].lower() not in ids for c in codes):
        raise SystemExit("FAIL - a session code is repeated or belongs to no series")
    if sum(m for _, m, _ in d["format"]) != d["minutes"]:
        raise SystemExit("FAIL - the parts of a session do not add to %d minutes" % d["minutes"])
    for name, picks in d["sets"]:
        if any(c not in codes for c in picks.split()):
            raise SystemExit("FAIL - the set '%s' names a session that does not exist" % name)
    return d


def build():
    d = load()
    n, price = len(d["sessions"]), rupees(d["price"])
    row = [r for r in json.loads(read("data/justice-india.json"))["series"]["occupancy"]["rows"] if r["state_ut"] == "Total (All India)"][0]
    jailed = row["inmate_population___total"]
    tabs = '<button type="button" data-s="all" aria-pressed="true">All %d</button>' % n + "".join(
        '<button type="button" class="%s" data-s="%s" aria-pressed="false">%s%s</button>' % (s["id"], s["id"], icon(s["icon"]), esc(s["short"])) for s in d["series"])
    pieces = "\n".join(
        '<li><button type="button" class="pc %s" data-c="%s" data-do="%s" aria-pressed="false"><span>%s</span></button></li>' % (c[:3].lower(), c, esc(do), esc(name))
        for c, name, do in d["sessions"])
    sets = "".join('<button type="button" data-set="%s">%s</button>' % (p, esc(t)) for t, p in d["sets"])
    bar = "".join('<li style="--m:%d" class="%s"><b>%d min</b><strong>%s</strong><span>%s</span></li>' % (m, "do" if m > 15 else "", m, esc(t), esc(x)) for t, m, x in d["format"])
    who = "".join('<li class="%s">%s<div><h3>%s</h3><p>%s</p><button type="button" data-show="%s">See its %s pieces</button></div></li>' % (
        s["id"], icon(s["icon"]), esc(s["name"]), esc(s["for"]), s["id"], words(sum(1 for c, _, _ in d["sessions"] if c[:3].lower() == s["id"]))) for s in d["series"])
    return ("""<header class="hero">
<h1>Dojos</h1>
<p class="lede">A dojo is a room where you practise. Each session takes one skill and ninety minutes, and you spend half of that using the skill on your own work. Choose the pieces you need and build your own list.</p>
</header>
<section class="dj" id="board" aria-labelledby="dj-h">
<div class="dj-top"><h2 id="dj-h">Build your practice list</h2>
<div class="dj-sets" role="group" aria-label="Start from a set"><span>Start from a set</span>%s</div></div>
<div class="dj-tabs" role="group" aria-label="Show one series">%s</div>
<div class="dj-in">
<div class="dj-tray"><ul class="pcs" id="tray">
%s
</ul><p class="dj-say" id="say">Press a piece to put it on your list. Press it again to put it back.</p></div>
<div class="dj-mine" id="mine"><h3>Your list</h3>
<ul class="pcs" id="own"></ul>
<p class="dj-none" id="none">Nothing here yet. Pick a piece from the tray, or start from a set.</p>
<dl class="dj-sum"><div><dt>Sessions</dt><dd id="t-n">0</dd></div><div><dt>Time</dt><dd id="t-h">0 h</dd></div><div><dt>Cost</dt><dd id="t-r">&#8377;0</dd></div></dl>
<div class="dj-go"><a class="btn" href="#ask">Ask for these sessions</a><button type="button" id="copy">Copy a link to this list</button><button type="button" id="print">Print it</button><button type="button" id="clear">Start again</button></div>
</div></div>
</section>
<section class="dj-who dj-free" aria-labelledby="dj-freeh">
<h2 id="dj-freeh">Start with a free module</h2>
<p class="note">Do one alone in about half an hour. Then, if you like, take the group pack and run the session with your own team on a date you choose.</p>
<ul>
<li class="s02">@ICON<div><h3><a href="/dojos/will-it-work-here.html">Will it work here?</a></h3><p>Decide whether a programme that worked somewhere else will work in your district.</p></div></li>
<li class="s02">@ICON<div><h3><a href="/dojos/what-else-could-explain-it.html">What else could explain it?</a></h3><p>Test a claim about cause before you repeat it.</p></div></li>
<li class="s02">@ICON<div><h3><a href="/dojos/is-it-worth-the-money.html">Is it worth the money?</a></h3><p>Set what a programme costs beside what it changes.</p></div></li>
</ul>
<p class="note">A <a href="/products.html#group-packs">group pack</a> is &#8377;2,499 for up to eight people. For AI at work, there is <a href="/dojos/is-this-a-job-for-ai.html">Is this a job for AI?</a></p>
</section>
<section class="dj-90" aria-labelledby="dj-90h">
<h2 id="dj-90h">Where the ninety minutes go</h2>
<ol>%s</ol>
<div class="dj-taste">
<div><h3>Try a minute of Fermi Estimation</h3>
<p>How many people were in India&rsquo;s prisons on the last day of 2024? You probably do not know. Start from something you do know, about 145 crore people, and decide what share of them it could be.</p>
<label for="fermi">One person in every <output id="f-n" for="fermi">10,000</output></label>
<input type="range" id="fermi" min="1" max="6" step="0.05" value="4">
<p class="f-is">That makes <b id="f-t">1,45,000</b> people.</p>
<button type="button" class="btn" id="f-go">Check my estimate</button></div>
<div class="f-out" id="f-out" data-v="%d" role="status"><p>In the session you would break the number down further, compare your route with somebody else&rsquo;s, and then do it for a figure in your own programme.</p></div>
</div>
</section>
<section class="dj-who" aria-labelledby="dj-whoh">
<h2 id="dj-whoh">%s series</h2>
<p class="note">You can take one session, a whole series, or a mix from all of them. Every series opens with an orientation that sets the ground rules.</p>
<ul>%s</ul>
</section>
<section class="dj-ask" id="ask" aria-labelledby="dj-askh">
<div class="dj-list"><h2 id="dj-askh">Ask for your sessions</h2>
<p>Send us your list and we will write to you when a group opens for something on it. A group can meet in Delhi, in Bangalore or online.</p>
<ol id="list"></ol>
<p class="dj-pay"><b>%s</b> a person for each session, paid before it starts. You do not have to commit to more than one. If that is more than you can pay, tell us what would work and we will talk about it.</p>
<figure><blockquote>Applied rationality is very much something you learn by doing, and it works best when taught in a structured environment that makes the default action to practice things.</blockquote><figcaption>Neel Nanda, Cambridge EA Rationality Workshops</figcaption></figure></div>
<form name="dojo-interest" method="POST" id="interestForm" data-netlify="true" netlify-honeypot="bot-field">
<p hidden><label>Leave this empty: <input name="bot-field"></label></p>
<label for="name">Your name</label><input type="text" id="name" name="name" autocomplete="name" required>
<label for="email">Email</label><input type="email" id="email" name="email" autocomplete="email" required>
<label for="org">Organisation <small>optional</small></label><input type="text" id="org" name="organization" autocomplete="organization">
<label for="location">Where would you join?</label><select id="location" name="location" required><option value="">Choose one</option><option>Delhi</option><option>Bangalore</option><option>Online</option></select>
<label for="dojoBudget">What could you pay for a session? <small>only if %s is too much</small></label><input type="text" id="dojoBudget" name="sliding_scale_budget">
<label for="skills">Sessions you want</label><textarea id="skills" name="selected_skills" rows="3" placeholder="Pick pieces above, or type them here"></textarea>
<button type="submit" class="btn">Send my list</button>
<p class="note">Coming as a team, or want a session run for your office? Write to <a href="mailto:hello@impactmojo.in">hello@impactmojo.in</a>.</p>
</form>
</section>
<a class="dj-bar" id="bar" href="#mine" hidden></a>""" % (sets, tabs, pieces, bar, jailed, words(len(d["series"])).capitalize(), who, price, price)).replace("@ICON", icon(next(x["icon"] for x in d["series"] if x["id"] == "s02")))


def main():
    new = page(read(OUT), build()).replace("</body>", '<script src="/js/dojos.js" defer></script>\n</body>')
    new = common.stamp(new)
    if "--check" in sys.argv:
        if unstamp(new) != unstamp(read(OUT)):
            raise SystemExit("FAIL - %s is stale. Run scripts/landing/build_dojos.py" % OUT)
        print("PASS - the Dojos page matches data/dojos.json")
    else:
        (ROOT / OUT).write_text(new, encoding="utf-8")
        print("written")


main()
