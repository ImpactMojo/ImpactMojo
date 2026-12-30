#!/usr/bin/env python3
"""Write faq.html: the questions, their search and the FAQPage data a search engine reads.

    python3 scripts/landing/build_faq.py          # write
    python3 scripts/landing/build_faq.py --check  # exit 1 if stale

The answers are here and nowhere else, so the page and its structured data cannot disagree. Counts come
from data/counts.json. The shorter answers shown in site search are data/faq.json: when a price or a rule
changes, change both.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import COUNTS as C, ROOT, page, read, stamp, text, unstamp  # noqa: E402

OUT = ROOT / "faq.html"
TERMS = len(json.loads(read("impactlex/data/seed-snapshot.json"))["terms"])
MAIL = '<a href="mailto:hello@impactmojo.in">hello@impactmojo.in</a>'

FAQ = [
    ("start", "Getting Started", [
        ("What is ImpactMojo?", f"A free place to learn and work on development in South Asia. It has courses, slide decks, games, working tools, public data and reading guides for people in NGOs, research, government and universities."),
        ("Where should I start?", "If you are new, take the <a href='/index.html#quiz'>six-question quiz</a> on the homepage, which suggests a track. If you know the topic, pick a deck from the <a href='/101-courses/'>101 Series</a> for the essentials in one sitting, or a <a href='/courses/'>flagship course</a> to study it properly."),
        ("How do I find something on the site?", "Press / or Ctrl+K (Command+K on a Mac), or use the search button at the top. It looks through courses, tools, data, reading and field notes together. The <a href='/sitemap.html'>sitemap</a> lists every section."),
        ("How much is there?", f"{C['flagship-courses']} flagship courses, {C['foundational-courses']} short courses, {C['labs']} Free Studio tools, {C['games']} games, {C['reading-companions']} reading companions, {C['deep-dives']} Deep Dives, {C['handouts']} handouts, {C['data-explorers']} data explorers and a directory of {C['dataverse']} data sources."),
        ("Do I need an account?", "No. You can read and use nearly everything without one, and your progress stays in that browser. A free account keeps your progress, bookmarks and notes on every device, and is how you earn a certificate."),
    ]),
    ("courses", "Courses", [
        ("Are the courses really free?", "Yes, all of them, and they will stay free. Plans, course notes, kits, workshops and coaching are paid, and they pay for the rest."),
        ("What is the difference between a flagship course and the 101 Series?", f"A flagship course has several modules with quizzes, and most have a glossary and an AI study companion. A 101 course is one deck of about a hundred slides on one topic. The {C['foundational-courses']} decks do not track progress or give a certificate."),
        ("Which languages can I use?", "The courses are written in English. The language button at the top turns the main pages into Hindi, Tamil, Bengali, Telugu or Marathi. A machine makes those translations, so check a term before you quote it."),
        ("Can I study without a connection?", "Yes. A page you have opened stays available offline, and a flagship course can be downloaded in full. Add the site to your phone's home screen and it opens like an app."),
        ("Can I teach with it?", f"Yes. <a href='/teach.html'>Teach with ImpactMojo</a> has course packages for Moodle, Canvas and Blackboard, a gradebook, {C['facilitator-kits']} facilitator kits and matches to syllabi, all free. The <a href='/products.html#organisations'>teaching kits</a> are paid: each is built around 500 multiple-choice questions with answers, and is priced for your institution."),
    ]),
    ("certificates", "Certificates", [
        ("Do I get a certificate?", "Yes, free, for each flagship course in which you pass the quiz in every module. You need an account, and the certificate appears there."),
        ("How does an employer check it?", "Every certificate has its own number. Anyone can enter it on the <a href='/verify-certificate.html'>verification page</a>."),
        ("What is an assessed credential?", "A certificate that somebody has marked your work. You finish a track, send in a final piece of work, and pay ₹2,499 for the review and the credential. There are four tracks: MEL, Data &amp; Technology, Policy &amp; Economics, and AI for M&amp;E. If you have already finished the free courses, you can <a href='/credential-upgrade.html'>add only the credential</a>."),
        ("Are the certificates accredited?", "No. ImpactMojo does not give degrees. A certificate records that you finished a course or, for a credential, that your work passed review."),
    ]),
    ("tools", "Tools and Data", [
        ("What is in Free Studio?", f"{C['labs']} tools that help you make something, such as a logframe, a sampling plan or a survey budget. They are free and so is exporting from them. See <a href='/Labs/'>Free Studio</a>."),
        ("What is in Pro Studio?", "Seven tools. Five are builders you can use free and pay to export from: the Research Question Builder, the ToR Builder, the AI Strategy Canvas, the Statistical Code Converter and the Qualitative Insights Lab. Two more run on their own terms: VaniScribe, which turns recordings into text, and the AI Advisory Board, which you can try with your own AI key. See <a href='/premium-tools/'>Pro Studio</a>."),
        ("What are Practice Packs?", f"{C['practice-packs']} sets of guided exercises, about three hours each, that end in a finished document such as a terms of reference or a questionnaire. The first two modules of each are free. See <a href='/practice-packs/'>Practice Packs</a>."),
        ("Where do the figures come from?", "Each data explorer and chart names its source and its year. The <a href='/dataverse.html'>Dataverse</a> points to the sources themselves. If a figure looks wrong, <a href='/about.html#known-issues'>tell us</a> and we will check it against the source."),
        ("Can I quote ImpactLex?", f"<a href='/impactlex/'>ImpactLex</a> explains {TERMS} terms in plain language. Each entry shows whether an editor has reviewed it and whether it cites a source. Look at both before you quote it."),
        ("Do teaching examples use real data?", "Some do, and name the source. Others use dummy data made for practice, and say so."),
    ]),
    ("plans", "Plans and Payment", [
        ("What does each plan add?", f"<b>Learner</b> is free and covers the courses, games, Free Studio, reading and data. <b>Practitioner</b> (₹399 a month or ₹3,990 a year) opens all {C['practice-packs']} Practice Packs, export from the Research Question and ToR builders, and a public portfolio. <b>Professional</b> (₹999 a month or ₹9,990 a year) adds export from the other three builders, more tools and priority for coaching. <b>Team</b> (₹1,499 a person each month) gives everyone Professional, with a dashboard and learning paths. <a href='/premium.html'>Compare the plans</a>."),
        ("How do I pay?", "By UPI, straight to us. Pay, then fill the short form on the <a href='/premium.html#payment'>plans page</a> with your payment reference. We check each payment by hand and open the plan within 24 hours. If your organisation cannot use UPI, ask us for an invoice."),
        ("I bought a file. When will it come?", f"We check the payment, look at the file and email it to you. If it has not come in a day, write to {MAIL} with your payment reference."),
        ("Can I get a refund?", "It depends on what you bought. A yearly plan can be refunded in part within 30 days. A file is refunded in full before we send it, and at any time if it is wrong or faulty. Workshops and coaching depend on the notice you give. The <a href='/refund-policy.html'>refund policy</a> has the details."),
        ("What if I cannot afford it?", "Coaching and team workshops have a sliding scale: say what works for your budget when you book. Everything on the Learner plan is free."),
    ]),
    ("people", "Working With Us", [
        ("Do you run workshops for teams?", "Yes. A team workshop costs ₹12,000, or ₹15,000 for an advanced one, for up to six people. See <a href='/workshops.html'>team workshops</a>."),
        ("What are Build Circles?", "Four weeks with six to ten people, in which each of you builds a working AI workflow for a real evaluation problem. You leave a deposit of ₹1,000 and get it back when you show your work. See <a href='/build-circles.html'>Build Circles</a>."),
        ("How do I join the community?", "There is a free WhatsApp group, and a Discord server for people on a paid plan. Ask to join from the <a href='/about.html#community'>community section</a>. The Research Rundown newsletter is free on Substack."),
        ("Can I contribute?", "Yes. You can suggest a course, send a field note, correct a mistake or work on the code. The <a href='/about.html#contribute'>contribute section</a> explains how."),
    ]),
    ("rights", "Your Data and Our Content", [
        ("What do you do with my data?", "We keep what your account needs and we do not sell it. You can export it from your account and ask us to delete it. The <a href='/privacy-policy.html'>privacy policy</a> names every company that handles it for us, and <a href='/data-protection.html'>data protection</a> sets out your rights under Indian law."),
        ("Can I use the material in my own training?", "Yes, with credit, if you do not change it or sell it. You may be paid for your time when you teach with it. The licence is CC BY-NC-ND 4.0, and the <a href='/terms-of-service.html'>terms</a> explain it. Write to us for anything else."),
        ("Can I share a template I bought?", "You can send the document you made with it to your donors, clients and partners. Please do not pass on the blank file."),
        ("Is the site accessible?", "Partly. It aims at WCAG 2.1 AA, and most pages meet it. The <a href='/accessibility.html'>accessibility statement</a> lists what does not work yet and lets you change the text size, spacing and font."),
        ("How do I make a complaint?", "Use the <a href='/grievance.html'>grievance page</a>. We acknowledge a complaint within 48 hours."),
    ]),
]


def slug(q):
    return re.sub(r"[^a-z0-9]+", "-", q.lower()).strip("-")


def main_html():
    total = sum(len(qs) for _, _, qs in FAQ)
    nav = "".join(f'<li><a href="#{i}">{t}</a></li>' for i, t, _ in FAQ)
    secs = "\n".join(
        f'<section id="{i}" aria-labelledby="{i}-h"><h2 id="{i}-h">{t}</h2>\n'
        + "\n".join(f'<details id="{slug(q)}"{" open" if k == 0 else ""}><summary><h3>{q}</h3></summary><p>{a.replace(chr(39) + ">", chr(34) + ">").replace("href=" + chr(39), "href=" + chr(34))}</p></details>' for k, (q, a) in enumerate(qs))
        + "</section>" for i, t, qs in FAQ)
    return f"""<div class="hero"><h1>Frequently Asked Questions</h1>
<p>Answers on courses, certificates, plans, payment and your data.</p></div>
<div class="fq">
<div class="fq-side"><label for="fqq">Search the answers</label><input id="fqq" type="search" autocomplete="off">
<p class="fq-n" role="status"></p>
<nav aria-label="Subjects"><ul>{nav}</ul></nav>
<p class="fq-ask"><b>Not answered here?</b> Write to {MAIL}, or use the <a href="/about.html#contact">contact form</a>.</p></div>
<div class="fq-list">
{secs}
<p class="fq-none" hidden>Nothing matches. Try a shorter word, or write to {MAIL}.</p></div></div>
"""


SCRIPT = """(function () {
  var q = document.getElementById('fqq'), n = document.querySelector('.fq-n'), none = document.querySelector('.fq-none');
  var ds = [].slice.call(document.querySelectorAll('.fq-list details')), ss = [].slice.call(document.querySelectorAll('.fq-list section'));
  q.addEventListener('input', function () {
    var w = q.value.toLowerCase().split(/\\s+/).filter(Boolean), c = 0;
    ds.forEach(function (d) {
      var t = d.textContent.toLowerCase(), ok = w.every(function (x) { return t.indexOf(x) > -1; });
      d.hidden = !ok; d.open = w.length ? ok : !d.previousElementSibling.matches('details'); if (ok) c++;
    });
    ss.forEach(function (s) { s.hidden = !s.querySelector('details:not([hidden])'); });
    none.hidden = c > 0;
    n.textContent = w.length ? c + (c === 1 ? ' answer' : ' answers') : '';
  });
  function go() {
    var d = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); }
  }
  addEventListener('hashchange', go); go();
})();
"""


def build():
    old, about = read("faq.html"), unstamp(read("accessibility.html"))
    share = r"<!-- share:start -->.*?<!-- share:end -->"
    head = re.sub(share, lambda m: re.search(share, old, re.S).group(0), about, flags=re.S)
    head = re.sub(r"<title>.*?</title>", "<title>Frequently Asked Questions | ImpactMojo</title>", head)
    head = head.replace("/css/about.css", "/css/faq.css")
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": text(q), "acceptedAnswer": {"@type": "Answer", "text": text(a)}} for _, _, qs in FAQ for q, a in qs]}
    head = head.replace("</head>", '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + "</script>\n</head>", 1)
    return stamp(page(head, main_html(), SCRIPT))


if __name__ == "__main__":
    new = build()
    if "--check" in sys.argv:
        if OUT.read_text(encoding="utf-8") != new:
            sys.exit("FAIL - faq.html is stale: run python3 scripts/landing/build_faq.py")
        print("PASS - faq.html")
    else:
        OUT.write_text(new, encoding="utf-8")
        print("written")
