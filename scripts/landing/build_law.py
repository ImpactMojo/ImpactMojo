#!/usr/bin/env python3
"""Write the two front pages of the law section:

    law-guides/index.html                    the nine guides, dates, situations
    law-guides/development-law-docket.html   the judgments, drawn by js/law-docket.js

    python3 scripts/landing/build_law.py           # write
    python3 scripts/landing/build_law.py --check   # fail if a page is stale

The counts, the courts, the spread by decade and every case named here are read
from data/judgments.json, and the build stops on a case that is not in it. The
words about each law repeat the guide they link to: when a guide changes, read
SITUATIONS, DATES, GUIDES and CHANGED against it. The heads of both pages (title,
share tags) are kept from the page on disk. The guides themselves are not
written here.
"""
import collections
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common  # noqa: E402
from common import ROOT, esc, page, read, unstamp, words  # noqa: E402
from law_text import CHANGED, CLOCK, DATES, GUIDES, QUESTIONS, NEPAL_ON, SITUATIONS, STOOD_ON, THREADS, TOPICS  # noqa: E402
from sargam import tile  # noqa: E402

common.OWN_CSS = "/css/landing-law.css"
CASES = json.loads(read("data/judgments.json"))["judgments"]
BY = {c["id"]: c for c in CASES}
N = len(CASES)
DOCKET = "/law-guides/development-law-docket.html"
PERIODS = [("before 1980", 1947, 1979), ("1980s", 1980, 1989), ("1990s", 1990, 1999), ("2000s", 2000, 2009),
           ("2010s", 2010, 2019), ("2020s", 2020, 2029)]
WORDS = {"good-law": "Still good law", "codified": "Now in statute", "modified": "Later modified",
         "partly-overruled": "Partly overruled", "overruled": "Overruled", "under-reference": "Before a larger bench"}


def need(ok, why):
    if not ok:
        sys.exit("FAIL - " + why)


def guide(stem):
    need((ROOT / "law-guides" / (stem + ".html")).exists(), "no guide called " + stem)
    return "/law-guides/%s.html" % stem


def case(i):
    need(i in BY, "%s is not in data/judgments.json" % i)
    return BY[i]


def spread():
    return [(n, sum(a <= c["year"] <= b for c in CASES)) for n, a, b in PERIODS]


def index():
    clock = "".join('<li><a href="%s"><b>%s</b><span>%s</span><i style="--d:%d" aria-hidden="true"></i></a></li>'
                    % (guide(g), esc(t), esc(w), d) for t, w, g, d in CLOCK)
    sits = "\n".join('<details class="sit"><summary>%s<b>%s</b></summary><div><p>%s</p><p><a class="btn" href="%s#checklist">%s</a></p></div></details>'
                     % (tile(ic, tone), esc(q), a, guide(g), esc(l)) for q, a, g, l, ic, tone in SITUATIONS)

    def leaf(d, t, g):
        y, m, dd = d.split("-")
        mon = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()[int(m) - 1]
        return ('<li data-date="%s"><a href="%s"><time datetime="%s"><i>%s %s</i><b>%d</b></time><span>%s</span></a></li>'
                % (d, guide(g), d, mon, y, int(dd), esc(t)))
    dates = "".join(leaf(*x) for x in DATES)
    guides = "".join('<li><a href="%s"><span class="fig t-%s"><b>%s</b><i>%s</i></span><span class="gt"><b>%s</b>%s</span></a></li>'
                     % (guide(g), tone, esc(f), esc(fw), esc(n), esc(d)) for g, n, d, f, fw, tone in GUIDES)
    changed = "".join('<li><b>%s</b><span>%s <a href="%s">Read the guide</a></span></li>' % (esc(d), esc(t), guide(g))
                      for d, t, g in CHANGED)
    mx = max(n for _, n in spread())
    bars = "".join('<li><span>%s</span><i style="--w:%.3f"></i><b>%d</b></li>' % (n[0].upper() + n[1:], k / mx, k) for n, k in spread())
    asks = "".join('<li><a href="%s#%s">%s<span><b>%s</b>%s, %d</span></a></li>'
                   % (DOCKET, i, tile(ic, "sky"), esc(q), esc(case(i)["case"]), case(i)["year"]) for q, i, ic, _ in QUESTIONS[:3])
    body = f'''<section class="hero"><h1>Laws for the Social Sector</h1>
<p class="lede">What the law asks of an organisation that does development work, with the steps to take and the dates to keep. {words(len(GUIDES) - 1).capitalize()} guides cover India, as the law stood on {STOOD_ON}, and one covers Nepal, as it stood on {NEPAL_ON}.</p>
<p class="note">Have a lawyer or chartered accountant confirm anything you act on.</p>
<figure class="clock"><figcaption>How long the law in India allows</figcaption><ul>{clock}</ul></figure></section>
<h2 id="what-has-happened">What has happened?</h2>
<p class="note">Pick one to see what the law asks of you first.</p>
<div class="sits">
{sits}
</div>
<h2 id="dates">Dates coming up in India</h2>
<ol class="leaves" id="lgDates">{dates}</ol>
<h2 id="guides">The {words(len(GUIDES))} guides</h2>
<ul class="guides">{guides}</ul>
<p class="note">Data protection has a course of its own, <a href="/101-courses/data-protection-dpdp.html">Data Protection and DPDP 101</a>.</p>
<section class="court" id="docket"><div><h2>What the courts have said</h2>
<p>The Development Law Docket holds {N} judgments that changed what organisations, governments and rights-holders can do. Each entry says what the court held, what changed and whether the ruling still stands.</p>
<ul class="asks">{asks}</ul>
<p><a class="btn" href="{DOCKET}">Search all {N} judgments</a></p></div>
<figure><figcaption>Judgments in the docket, by the decade they were decided</figcaption><ul class="decades">{bars}</ul></figure></section>
<h2 id="changed">What changed recently</h2>
<ol class="changed">{changed}</ol>
<h2>Learn more on ImpactMojo</h2>
<ul class="next">
<li><a href="/101-courses/safeguarding-psea.html">{tile("Shield_verified", "blue")}<span><b>Safeguarding and PSEA 101</b>The organisation's side of POSH and child protection</span></a></li>
<li><a href="/101-courses/fundraising-basics.html">{tile("Wallet", "violet")}<span><b>Fundraising Basics 101</b>Spreading funding across foreign, CSR and domestic sources</span></a></li>
<li><a href="/Labs/policy-advocacy-lab.html">{tile("Chat_text", "sky")}<span><b>Policy Advocacy Lab</b>Planning a campaign that uses RTI and the courts</span></a></li>
<li><a href="/about.html?topic=LawGuide#contact">{tile("Help", "slate")}<span><b>Which law should we cover next?</b>Labour codes, data protection, or something your team keeps running into</span></a></li>
</ul>'''
    js = '''(function(){
  var today=new Date(Date.now()+330*60000).toISOString().slice(0,10), shown=0;
  document.querySelectorAll('#lgDates li').forEach(function(li){
    var ok=li.dataset.date>=today&&shown<6; li.hidden=!ok; if(ok)shown++;
  });
})();
'''
    return body, js


def docket():
    for name, _, themes in TOPICS:
        need(any(set(c["themes"]) & set(themes) for c in CASES), "no judgment under " + name)
    topics = "".join('<button type="button" data-t="%s" data-k="%s" aria-pressed="false">%s<b>%s</b><span>%d</span></button>'
                     % (esc(n), " ".join(th), tile(ic, "blue"), esc(n), sum(bool(set(c["themes"]) & set(th)) for c in CASES))
                     for n, ic, th in TOPICS)
    asks = "".join('<li><a href="#%s">%s<span><b>%s</b>%s<small>%s, %d</small></span></a></li>'
                   % (i, tile(ic, ("sky", "violet", "blue")[k % 3]), esc(q), esc(a), esc(case(i)["case"]), case(i)["year"])
                   for k, (q, i, ic, a) in enumerate(QUESTIONS))
    threads = []
    for title, intro, steps in THREADS:
        ys = [case(i)["year"] for i, _ in steps]
        need(ys == sorted(ys), "the steps of '%s' are out of order" % title)
        li = "".join('<li class="%s"><a href="#%s"><b>%d</b><i aria-hidden="true"></i><span>%s</span><small>%s%s</small></a></li>'
                     % ("ok" if case(i)["status"] in ("good-law", "codified") else "ch", i, case(i)["year"], esc(t), esc(case(i)["case"]),
                        "" if case(i)["status"] == "good-law" else ". " + WORDS[case(i)["status"]]) for i, t in steps)
        threads.append('<section class="thread"><h3>%s</h3><p>%s</p><ol style="--n:%d">%s</ol></section>' % (esc(title), esc(intro), len(steps), li))
    recent = sum(c["year"] >= 2010 for c in CASES)
    courts = collections.Counter("High Courts" if "High Court" in c["court"] else c["court"] for c in CASES)
    sc, hc = courts["Supreme Court of India"], courts["High Courts"]
    buttons = "".join('<button type="button" data-a="%d" data-b="%d" aria-pressed="false"><b>%s</b><span>%d</span></button>'
                      % (a, b, n[0].upper() + n[1:], k) for (n, a, b), (_, k) in zip(PERIODS, spread()))
    body = f'''<section class="hero"><p class="im-back"><a href="/law-guides/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>All law guides</a></p>
<h1>Development Law Docket</h1>
<p class="lede">{N} Indian judgments that changed what development organisations, state programmes and rights-holders can do. Open one to see what the court held, what changed in practice and whether the ruling still stands.</p>
<figure class="years" id="years"><figcaption>Each block is one judgment, in the year it was decided <span><i class="k"></i>still good law, or now in statute</span> <span><i class="k ch"></i>later changed or overruled</span></figcaption>
<div id="yearChart"></div><div class="periods" id="periods" role="group" aria-label="Period">{buttons}</div></figure></section>
<h2>Start with a question</h2>
<ul class="asks wide">{asks}</ul>
<h2>How one question moved through the courts</h2>
<p class="note">A ruling rarely settles a matter alone. These are the judgments that built, narrowed or replaced each other. Blue marks a ruling that still stands and amber one that was later changed.</p>
{"".join(threads)}
<h2 id="all">Find a judgment</h2>
<input class="q" id="q" type="search" placeholder="Search a case, a law or a word" aria-label="Search judgments">
<div class="topics" id="topics" role="group" aria-label="Topic">{topics}</div>
<details class="adv"><summary>More filters</summary><div>
<label>Does it still stand?<select id="status"><option value="">Any status</option></select></label>
<label>Court<select id="court"><option value="">All courts</option></select></label>
<label>Every theme<select id="theme"><option value="">All themes</option></select></label>
<label>Stage<select id="proceeding"><option value="">Any stage</option><option value="decided">Decided</option><option value="continuing-mandamus">The court is still supervising it</option><option value="live">Pending</option><option value="recalled">Recalled</option></select></label>
<label>What it is about<select id="layer"><option value="">Everything</option><option value="A">How organisations operate</option><option value="B">People's rights and public programmes</option></select></label>
<label>Weight<select id="scope"><option value="">All judgments</option><option value="landmark">Leading cases only</option></select></label>
</div></details>
<div class="bar"><p id="count" aria-live="polite"></p><button class="lk" id="clear" type="button" hidden>Clear filters</button>
<label for="order">Order <select id="order"><option value="new">Newest first</option><option value="old">Oldest first</option></select></label></div>
<div class="list" id="list"></div>
<p id="empty" hidden>No judgment matches. Try a shorter word, or clear the filters.</p>
<button class="more-btn" id="more" type="button" hidden>Show more</button>
<noscript><p>The list needs JavaScript. Each <a href="/law-guides/">law guide</a> carries the judgments on its own law.</p></noscript>
<section class="rely" id="reading"><h2>Before you rely on a judgment</h2><div>
<p>These are summaries for orientation and they are not legal advice. Read the linked judgment itself. A later bench can narrow a ruling, a statute can replace it and a larger bench can reopen it, so check the status and the date.</p>
<p>The judgments were chosen for what they changed in practice, from every decade since 1950: {N - recent} were decided before 2010 and {recent} since. Newer laws bring newer cases, and orders in matters the courts are still supervising are included. The number of blocks in a decade shows how many were chosen and says nothing about how active the courts were.</p>
<p>{sc} are from the Supreme Court and {hc} from High Courts, so High Court rulings are thinly covered. A few come from the National Green Tribunal and a State consumer commission. District court decisions are left out, because they bind only the parties before them.</p>
</div></section>'''
    return body, ""


def main():
    check = "--check" in sys.argv
    stale = []
    for rel, make, extra in (("law-guides/index.html", index, ""), ("law-guides/development-law-docket.html", docket, "/js/law-docket.js")):
        old = read(rel)
        head = re.sub(r'\s*<link rel="stylesheet" href="/(?:law-guides/lg-shared|css/landing-law)\.css[^>]*>', "", old.split("</head>")[0])
        body, js = make()
        new = page(head, body, js)
        if extra:
            new = common.stamp(new.replace("</main>\n", '</main>\n<script src="%s" defer></script>\n' % extra, 1))
        if unstamp(new) != unstamp(old):
            stale.append(rel)
            if not check:
                (ROOT / rel).write_text(new, encoding="utf-8")
    if check and stale:
        sys.exit("FAIL - stale: %s. Run python3 scripts/landing/build_law.py" % ", ".join(stale))
    print("PASS - the law front pages carry %d guides and %d judgments%s" % (len(GUIDES), N, "" if check else " (%d changed)" % len(stale)))


if __name__ == "__main__":
    main()
