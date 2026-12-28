#!/usr/bin/env python3
"""Write about.html: About, Transparency, Impact, Known Issues, Community, Partnerships,
Contribute, Support Us and Contact, each a section with its own address (#name).
css/about.css and js/about.js show one section at a time; without JavaScript they
follow one another. The text of all but the first and last is in about_panels.py.

    python3 scripts/landing/build_about.py           # write it
    python3 scripts/landing/build_about.py --check   # fail if it is stale (CI)

Counts come from data/counts.json, learners' words from data/testimonials.json,
and each country's figure from its page in by-the-numbers/: the strings in
FIGURES must appear on that page, so a figure corrected there fails here until
this file says the same. The corrections are entries in data/fix-history.json.
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
import common  # noqa: E402
import about_panels as ap  # noqa: E402
from common import esc, page, read, unstamp  # noqa: E402

common.OWN_CSS = "/css/about.css"
OUT = "about.html"

# key, name, column and row on the tile map, page, big figure, what it is, who counted,
# where to look (label, address), what it leaves out, strings that must be on the page
FIGURES = [
    ("af", "Afghanistan", "1/1", "afghanistan-maternal-risk", "1 in 40", "is the lifetime risk that a 15-year-old girl in Afghanistan will die from a cause linked to pregnancy. In Sri Lanka it is 1 in 3,132.",
     "World Bank, from WHO, UNICEF and UNFPA estimates for 2023", ("Series SH.MMR.RISK", "https://data.worldbank.org/indicator/SH.MMR.RISK"),
     "It is a modelled estimate. Few births and deaths in Afghanistan are registered.", ["1 in 40", "1 in 3,132", "modelled estimates", "SH.MMR.RISK"]),
    ("pk", "Pakistan", "1/2", "pakistan-out-of-school", "21.4 million", "children and adolescents of school age in Pakistan were out of school in 2025. That is 30 in every 100.",
     "UNESCO Institute for Statistics", ("Series OFST.1T3.CP", "https://databrowser.uis.unesco.org/"),
     "A child who is enrolled and rarely attends is not counted.", ["21.4 million", "30 in every 100", "enrolled and rarely attends is not counted", "OFST.1T3.CP"]),
    ("in", "India", "2/2/4/4", "women-online", "64%", "of women aged 15 to 49 in India have used the internet. In 2019-21 it was a third.",
     "International Institute for Population Sciences, NFHS-6 (2023-24)", ("NFHS-6 India fact sheet", "https://rchiips.org/nfhs/"),
     "A woman who has used it once is counted. The survey does not say how often, or on whose phone.", ["64%", "a third", "how often, or on whose phone", "NFHS-6 (2023-24)"]),
    ("np", "Nepal", "3/1", "nepal-labour-permits", "2,170 a day", "is the average number of permits to work abroad that Nepal gave its people in the year to 16 July 2026.",
     "Department of Foreign Employment, Government of Nepal", ("Report on the final approved list, 2082/83", "https://dofe.gov.np/content/278/annual-labor-sanction-statement--economic-year-2082-083/"),
     "A person approved twice in the year is counted twice, and work in India is not in the list.", ["2,170 a day", "16 July 2026", "approved twice in the year is counted twice", "India does not appear in the list"]),
    ("bt", "Bhutan", "4/1", "bhutan-forest", "70%", "of Bhutan&rsquo;s land was under forest in 2024. In India it was 24%.",
     "World Bank, from country reports to the FAO", ("Series AG.LND.FRST.ZS", "https://data.worldbank.org/indicator/AG.LND.FRST.ZS"),
     "It says nothing about how healthy the forest is, and plantations count.", ["70%", "24%", "nothing about how healthy the forest is", "includes plantations"]),
    ("bd", "Bangladesh", "4/2", "bangladesh-care-hours", "5.9 hours", "a day is what women in Bangladesh spend on unpaid housework and care. Men spend 0.8.",
     "Bangladesh Bureau of Statistics, Time Use Survey 2021", ("Report, table 3.8", "https://data.unwomen.org/publications/bangladesh-time-use-survey-2021"),
     "The average includes people who did none on the day they were asked about.", ["5.9 hours", "Men spend 0.8", "people who did none on the day they were asked about", "Table 3.8"]),
    ("lk", "Sri Lanka", "3/4", "sri-lanka-interest", "Rs 80", "of every Rs 100 that Sri Lanka&rsquo;s government collected in 2023 went on interest on its debts.",
     "World Bank, from the IMF", ("Series GC.XPN.INTP.RV.ZS", "https://data.worldbank.org/indicator/GC.XPN.INTP.RV.ZS"),
     "Only interest is counted. Repaying the loans comes on top of it.", ["Rs 80", "every Rs 100", "Only interest is counted", "GC.XPN.INTP.RV.ZS"]),
    ("mv", "Maldives", "1/4", "maldives-women-parliament", "3 of 93", "members elected to the parliament of the Maldives in 2024 are women.",
     "Inter-Parliamentary Union, Parline database", ("People&rsquo;s Majlis of the Maldives", "https://data.ipu.org/parliament/MV/MV-LC01/"),
     "It counts members at the start of the term. Later resignations and by-elections are not in it.", ["3 of 93", "start of the term", "resignations and by-elections"]),
]

FIXES = [  # issue, date, where, what it said, what it says now
    (1214, "12 October 2026", "Gender and Development 101", "71% of married women in India take part in three household decisions.", "88.7%, which is the NFHS-5 figure.", ["71%", "88.7%"]),
    (1216, "12 October 2026", "Election Explorer", "India has 195 crore electors. We had added a total row as if it were a state.", "97.6 crore, which gives the published turnout of 65.79%.", ["195 crore", "97.6 crore", "65.79%"]),
    (1205, "12 October 2026", "Public finance and labour decks", "Eighteen of our own summaries were printed as quotations from named economists.", "They have lost the quotation marks and are labelled as our summary.", ["Eighteen summaries", "Our summary"]),
]

# The learners' own words, and our English for the ones in other languages.
SAID = [("Priya M.", ""),
        ("Mohd. Imran", "Even after ten years in the field I could not see the mistakes in a survey design. Now I can."),
        ("Ananya D.", "I had not seen a course on qualitative methods this simple and well organised before. The part on making an interview guide was directly useful in my work."),
        ("Kavitha S.", "This course helped me directly in my work. It was very useful that all the examples were set in India.")]
WHO = {"Mohd. Imran": "District coordinator, a rural development organisation", "Ananya D.": "Research assistant, a development research organisation",
       "Kavitha S.": "Volunteer, a community research organisation"}

TOPICS = [("General Inquiry", "A general question"), ("Course Question", "A course"), ("Coaching/Workshop Inquiry", "Coaching or a workshop"),
          ("Partnership Opportunity", "Partnership or sponsorship"), ("Technical Issue", "Something is broken"), ("Feedback", "Feedback or a correction"),
          ("Content Contribution", "Writing something for the site"), ("Media/Press", "Press"), ("Other", "Something else")]


def words_of(path):
    s = read(path)
    s = s[s.index("<main"):s.index("</main>")]
    s = re.sub(r"<(script|style|svg)[\s\S]*?</\1>", "", s)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s)))


def build():
    n = json.loads(read("data/counts.json"))
    bad = []
    for f in FIGURES:
        t = words_of("by-the-numbers/%s.html" % f[3])
        bad += ["by-the-numbers/%s.html no longer says %r" % (f[3], w) for w in f[9] if w.lower() not in t.lower()]
    hist = {x["issue"]: x["title"] + " " + x["detail"] for x in json.loads(read("data/fix-history.json"))["entries"] if x.get("issue")}
    for f in FIXES:
        bad += ["fix #%s no longer says %r" % (f[0], w) for w in f[5] if w not in hist.get(f[0], "")]
    people = {t["name"]: t for t in json.loads(read("data/testimonials.json"))["testimonials"]}
    if bad:
        raise SystemExit("FAIL\n  " + "\n  ".join(bad))

    tiles = "".join('<button type="button" class="t-%s" data-c="%s" aria-pressed="%s">%s</button>' % (f[0], f[0], "true" if f[0] == "bd" else "false", f[1]) for f in FIGURES)
    cards = "".join('<div class="ab-fig" id="fig-%s"%s><p class="ab-n">%s</p><p class="ab-w">%s</p><dl><dt>Who counted</dt><dd>%s</dd><dt>Look it up</dt><dd><a href="%s" target="_blank" rel="noopener">%s</a></dd>'
                    '<dt>What to watch for</dt><dd>%s</dd></dl><p><a href="/by-the-numbers/%s.html">See the picture and the working</a></p></div>'
                    % (f[0], "" if f[0] == "bd" else " data-off", f[4], f[5], f[6], f[7][1], f[7][0], f[8], f[3]) for f in FIGURES)
    fixes = "".join('<li><p class="ab-where">%s, corrected %s</p><p class="was"><span>It said</span> %s</p><p class="now"><span>It now says</span> %s</p></li>' % (f[2], f[1], f[3], f[4]) for f in FIXES)

    def a(href, key, what):
        return '<a href="%s"><b>%s</b> %s</a>' % (href, n[key], what)
    free = ("%s and %s, each a full set of slides you can read or teach from. %s and %s that let you try a decision before it costs anything. %s that produce a real document, from a logframe to a sampling plan. "
            "%s and %s for reading, %s for the days you have to look something up, %s on official data and links to %s from other publishers."
            % (a("/courses/", "flagship-courses", "flagship courses"), a("/101-courses/", "foundational-courses", "101 courses"),
               a("/Games/", "games", "games"), a("/challenges.html", "challenges", "case challenges"), a("/Labs/", "labs", "Free Studio tools"),
               a("/BookSummaries/", "reading-companions", "reading companions"), a("/DeepDives/", "deep-dives", "Deep Dives"),
               a("/law-guides/", "law-guides", "law guides"), a("/explorers.html", "data-explorers", "data explorers"), a("/dataverse.html", "dataverse", "datasets and tools")))
    said = ""
    for name, en in SAID:
        t = people[name]
        said += '<figure><blockquote%s>%s</blockquote>%s<figcaption>%s, %s, on <a href="%s">%s</a></figcaption></figure>' % (
            "" if t["lang"] == "en" else ' lang="%s" translate="no"' % t["lang"], esc(t["quote"]),
            '<p class="en">In English: %s</p>' % en if en else "", esc(name), esc(WHO.get(name, t["role"])), t["courseUrl"], esc(t["course"]))
    topics = "".join('<option value="%s">%s</option>' % t for t in TOPICS)

    nav = "".join('<a href="#%s">%s</a>' % p for p in ap.PANELS)
    def panel(key, body):
        return '<div class="ab-panel" id="%s" tabindex="-1">\n%s</div>\n' % (key, body)
    community = ap.COMMUNITY % (ap.icon('<path stroke="currentColor" stroke-linejoin="round" stroke-width="1.5" d="M19 16h-2.525a.99.99 0 0 0-.775.375l-2.925 3.65c-.4.5-1.162.5-1.562 0l-2.925-3.65A.99.99 0 0 0 7.512 16H5c-1.662 0-3-1.338-3-3V6c0-1.662 1.338-3 3-3h14c1.663 0 3 1.338 3 3v7c0 1.662-1.337 3-3 3Z"/>'),
                                ap.icon('<path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="m5 7.06 6.87 5.89c.07.06.19.06.26 0L19 7.06M3.2 4h17.6c.66 0 1.2.54 1.2 1.2v12.4c0 1.32-1.08 2.4-2.4 2.4H4.4C3.08 20 2 18.92 2 17.6V5.2C2 4.54 2.54 4 3.2 4"/>'))
    if "OFF_SITE = %d;" % ap.TAUGHT not in read("js/live-stats.js"):
        raise SystemExit("FAIL - js/live-stats.js and about_panels.TAUGHT give different figures for people taught off the site")
    middle = "".join(panel(k, b) for k, b in [("transparency", ap.transparency(n)), ("impact", ap.IMPACT), ("known-issues", ap.ISSUES), ("community", community),
                                              ("partnerships", ap.PARTNERS), ("contribute", ap.contribute()), ("support", ap.SUPPORT)])
    first = """<div class="hero ab-hero"><div class="ab-in"><h1>About ImpactMojo</h1>
<p class="lede">ImpactMojo teaches people who work in development in South Asia: programme staff, evaluators, researchers, teachers and students. The courses, tools and data are free. The people who write them have done the work they teach.</p>
<p class="go"><a class="btn" href="/brochure">Read the brochure (PDF)</a><a href="/walkthrough.html">See the site in slides</a><a href="#contact">Write to us</a></p></div>
<a class="ab-cover" href="/brochure"><img src="/assets/images/brochure-cover.webp" width="560" height="791" alt="Cover of the ImpactMojo brochure: free courses, tools and data for development work in South Asia"><span>Brochure, 12 pages</span></a></div>

<section class="ab-check" id="check" aria-labelledby="ab-ch"><h2 id="ab-ch">Check us before you trust us</h2>
<p class="ab-p">Pick a country. You get one figure we publish about it, who counted it, the table it came from and what to watch for. Every figure in our data pages is set out this way.</p>
<div class="ab-tool"><div class="ab-map" role="group" aria-label="Countries of South Asia">%s</div><div class="ab-figs" aria-live="polite">%s</div></div></section>

<section class="ab-fix" aria-labelledby="ab-fx"><h2 id="ab-fx">When we are wrong, we say so</h2>
<p class="ab-p">In October 2026 we checked about 400 claims on our 40 most-visited pages against their primary sources. These are three of the errors. The rest are on the <a href="#known-issues">Known Issues</a> board, with the date each was fixed.</p>
<ol>%s</ol></section>

<section class="ab-free" aria-labelledby="ab-fr"><h2 id="ab-fr">What you get for free</h2>
<p class="ab-big">%s</p>
<p class="ab-p">You can use all of it in a class. <a href="/teach.html">Teach with ImpactMojo</a> matches courses to syllabi, <a href="/lms-export.html">LMS Export</a> packs a course for Moodle or Canvas, and <a href="/gradebook.html">Gradebook</a> collects students&rsquo; work without uploading it. Pages can be read in English, Hindi, Tamil, Bengali, Telugu and Marathi. The translations are made by machine, so check a term against the English page before you quote it.</p></section>

<section class="ab-how" id="how-we-teach" aria-labelledby="ab-ht"><h2 id="ab-ht">How we teach</h2>
<p class="ab-p">The courses follow 24 rules. Most come from Adam Boxer&rsquo;s <em>Teaching Secondary Science</em> (2021), which was written for schools. About two-thirds of its advice works unchanged for adults studying development. We adapted the rest, and we say which part we do not follow. <a href="/teaching-principles.html">Read all 24 rules</a>.</p>
<dl><div><dt>You need no background</dt><dd>A course does not expect economics or statistics from you. A new term is explained where it first appears.</dd></div>
<div><dt>You make something</dt><dd>The studios ask for a finished piece of work, such as a logframe, a sampling plan or a policy brief.</dd></div>
<div><dt>The examples are from here</dt><dd>Cases, laws and data come from South Asia, so you can compare them with the place you work in.</dd></div></dl></section>

<section class="ab-pay" aria-labelledby="ab-py"><h2 id="ab-py">Who pays for it</h2>
<div><p class="ab-big">The core courses, tools and data stay free for good. There is no third-party advertising, and we do not sell your data.</p>
<p class="ab-p">The money comes from people and organisations who buy something extra: <a href="/premium.html">a plan with the seven Pro Studio tools</a>, <a href="/products.html">course notes and kits</a>, <a href="/coaching.html">coaching</a> and <a href="/workshops.html">team workshops</a>. PinPoint Ventures sponsors the site. If you would like to give, <a href="#support">you can do it here</a>. What we do with money and data is set out under <a href="#transparency">Transparency</a>.</p></div></section>

<section class="ab-who" id="team" aria-labelledby="ab-wh"><h2 id="ab-wh">Who we are</h2>
<ul><li><img src="/assets/images/varna-photo.jpg" width="260" height="367" alt="" loading="lazy"><div><h3>Dr. Varna Sri Raman</h3><p class="role">Founder, learning design and impact</p><p>Development economist (PhD) who works on measuring social impact, gender studies and development research across South Asia. Leads curriculum and course design.</p></div></li>
<li><img src="/assets/images/team/vandana.jpeg" width="422" height="596" alt="" loading="lazy"><div><h3>Vandana Soni</h3><p class="role">Co-founder, head of learning programmes</p><p>Education and development professional (15+ years) in early literacy, learning assessment and programme design for schools across India. Designs the learning programmes and coaching.</p></div></li>
<li><div><h3>Vignesh</h3><p class="role">Honorary Technical Lead</p><p>Gives technical support and keeps the learning tools running.</p></div></li></ul>
<p class="ab-p">We work with Populi on research and MEL advice, and with India Institute on measurement. <a href="#partnerships">What each partnership is, and how to propose one</a>.</p></section>

<section class="ab-said" aria-labelledby="ab-sd"><h2 id="ab-sd">What learners told us</h2><div>%s</div></section>
""" % (tiles, cards, fixes, free, said)
    contact = """<section class="ab-contact" aria-labelledby="ab-ct"><div><h2 id="ab-ct">Write to us</h2>
<p class="ab-p">We usually reply within one or two working days. If you have found a mistake, please send the page and the figure, and we will correct it or explain it.</p>
<p class="ab-mail"><a href="mailto:hello@impactmojo.in">hello@impactmojo.in</a></p>
<p class="ab-soc">We are also on <a href="https://www.linkedin.com/company/learn-impactmojo/" target="_blank" rel="noopener">LinkedIn</a>, <a href="https://www.instagram.com/impactmojo" target="_blank" rel="noopener">Instagram</a>, <a href="https://twitter.com/impactmojo" target="_blank" rel="noopener">X</a>, <a href="https://www.facebook.com/impactmojo" target="_blank" rel="noopener">Facebook</a> and <a href="https://github.com/ImpactMojo/ImpactMojo" target="_blank" rel="noopener">GitHub</a>. The newsletter is on <a href="https://varna.substack.com" target="_blank" rel="noopener">Substack</a>.</p></div>
<form name="contact" id="contactForm" method="POST" data-netlify="true" netlify-honeypot="bot-field"><input type="hidden" name="form-name" value="contact">
<p hidden><label>Leave this empty: <input name="bot-field"></label></p>
<label for="name">Your name</label><input type="text" id="name" name="name" autocomplete="name" required>
<label for="email">Your email address</label><input type="email" id="email" name="email" autocomplete="email" required>
<label for="subject">What is it about?</label><select id="subject" name="subject" required><option value="">Choose one</option>%s</select>
<label for="message">Your message</label><textarea id="message" name="message" rows="6" required></textarea>
<button type="submit" class="btn">Send</button><p id="contactSaid" role="status"></p></form></section>
""" % topics
    return '<nav class="ab-nav" aria-label="About ImpactMojo">%s</nav>\n' % nav + panel("about", first) + middle + panel("contact", contact)


def main():
    new = page(read(OUT), build()).replace("</body>", '<script src="/js/config.js" defer></script>\n<script src="/js/live-stats.js" defer></script>\n<script src="/js/form-submit.js" defer></script>\n<script src="/js/about.js" defer></script>\n<script src="/js/about-impact.js" defer></script>\n</body>')
    new = common.stamp(new)
    if "--check" in sys.argv:
        if unstamp(new) != unstamp(read(OUT)):
            raise SystemExit("FAIL - about.html is stale. Run python3 scripts/landing/build_about.py")
        print("PASS - about.html matches its sources")
    else:
        (ROOT / OUT).write_text(new, encoding="utf-8")
        print("written")


main()
