"""101-courses/index.html. Titles, descriptions and features come from
data/decks.json; the subjects and the ten tasks are here."""
import json
import re

from common import COUNTS, ROOT, esc, one, page, read, text, words

TRACKS = [
    ("mel", "MEL and research",
     "community-dev eng-dev logframe-101 mel-basics qual-methods research-ethics toc-workbench "
     "impact-eval mixed-methods survey-design systematic-reviews academic-writing sem "
     "development-finance qda-software research-methods causal-inference programme-design "
     "participatory-methods"),
    ("data", "Data and technology",
     "genai-practitioners data-protection-dpdp bi-analysis data-lit data-viz econometrics-101 "
     "time-series stats-without-code eda-hhs irt-basics multivariate-basics obs2insight quant-methods "
     "digital-rights-ai"),
    ("policy", "Policy and economics",
     "disaster-heat agri-food cost-effectiveness decolonize-dev dev-economics climate-essentials "
     "inequality-basics fundraising-basics dev-architecture public-finance-budgeting "
     "work-labour-livelihoods advocacy-basics pol-economy public-policy-101 aid-philanthropy "
     "education-policy"),
    ("gender", "Gender, equity and inclusion",
     "safeguarding-psea disability-inclusion data-feminism social-margins wee-studies "
     "feminist-research gender-mainstreaming gender-dev caste-studies inclusive-education"),
    ("law", "Philosophy, law and governance",
     "urban-governance csr-esg brsr-reporting digital-ethics env-justice ind-constitution "
     "post-truth-101 human-rights child-rights governance-accountability"),
    ("health", "Health, communication and wellbeing",
     "wash care-economy-101 edu-pedagogy pub-health-basics sel-basics SRHR-basics visual-eth "
     "bcc-comms child-development maternal-health mental-health nutrition social-determinants-health "
     "fln media-comms"),
]
TASKS = [
    ("Write a logframe", "logframe-101"), ("Design a questionnaire", "survey-design"),
    ("Run interviews or group discussions", "qual-methods"), ("Read an impact evaluation", "impact-eval"),
    ("Work out what a result cost", "cost-effectiveness"), ("Make a chart people understand", "data-viz"),
    ("Write to a funder", "fundraising-basics"), ("Handle personal data lawfully", "data-protection-dpdp"),
    ("Protect people from harm by staff", "safeguarding-psea"), ("Read a government budget", "public-finance-budgeting"),
]
KINDS = [("charts", "With charts"), ("exercise", "With an exercise to do"), ("glossary", "With a glossary")]
# Read from the slides themselves. The marks kept in data/decks.json until December
# 2026 gave charts to 11 courses and drills to 15 that had none.
HEADING = re.compile(r'class="(?:section-label|slide-title[^"]*|section-title[^"]*)"[^>]*>([^<]*)<')
MARKS = {"exercise": re.compile(r"^exercise|worked exercise|self-check|test yourself|\bdrill$", re.I),
         "glossary": re.compile(r"glossary|key terms|terms used", re.I)}
PICS = [("mel-basics", 28, "MEL Basics", "A slide titled What makes a good indicator, with a definition, the SMART criteria and what every indicator must specify"),
        ("maternal-health", 22, "Maternal Health", "A slide titled The path from complication to outcome, with three delays drawn as boxes: deciding to seek, reaching care and receiving care"),
        ("climate-essentials", 25, "Climate Essentials", "A slide titled Food systems: one-quarter of all emissions, with four figures on food and climate")]


def build(head):
    decks = {d["slug"]: dict(d, title=text(d["title"]), desc=text(d["desc"])) for d in json.loads(read("data/decks.json"))["decks"]}
    listed = [s for _, _, l in TRACKS for s in l.split()]
    if sorted(listed) != sorted(decks) or len(decks) != COUNTS["foundational-courses"]:
        raise SystemExit("FAIL - give each 101 course one subject in scripts/landing/series101.py: %s"
                         % sorted(set(listed) ^ set(decks)))
    mean = sum(d["slides"] for d in decks.values()) / len(decks)
    assert 95 < mean < 105, "the opening says about 100 slides"
    slide = one(r'(<div class="slide" id="s28">.*?)<div class="slide" id="s29">', read("101-courses/mel-basics.html"), "slide 28 of MEL Basics")
    assert "What makes a good indicator" in slide, "the picture shows slide 28 of MEL Basics"
    for u, n, _, alt in PICS[1:]:
        assert alt.split("titled ")[1].split(", with")[0] in text(read("101-courses/%s.html" % u)), "the picture of %s shows an old slide" % u
    price = re.search(r"^PRICE = (\d+)", read("scripts/course-notes/build-101-shop.py"), re.M)[1]

    def name(d):
        return re.sub(r"\s*101$", "", d["title"])

    def item(s):
        d, deck = decks[s], read(decks[s]["url"][1:])
        heads = [text(h).strip() for h in HEADING.findall(deck)]
        found = {k: any(r.search(h) for h in heads) for k, r in MARKS.items()}
        found["charts"] = "<canvas" in deck
        also = "".join('<a href="/101-courses/%s/%s.html" aria-label="%s: %s">%s</a>' % (folder, s, label, esc(name(d)), label)
                       for folder, label in (("poster", "Outline"), ("practice", "Practice"))
                       if (ROOT / "101-courses" / folder / (s + ".html")).exists())
        has = " ".join(k for k, _ in KINDS if found[k])
        return ('<li class="deck"%s><a href="%s"><b>%s</b><span>%s</span></a>%s</li>\n'
                % (' data-has="%s"' % has if has else "", d["url"], esc(name(d)), esc(d["desc"]),
                   '<div class="also">%s</div>' % also if also else ""))

    main = """<section class="hero two"><div><h1>The 101 Series</h1><p class="lede">%s short courses, each a deck of about 100 slides. Take one before a meeting, a field visit or a new job, and come back to it when you need the definition again.</p><p class="note">Free to read, with no login. <a href="/products/notes-101/">Printable course notes</a> cost ₹%s a course.</p></div><div class="slides">%s</div></section>
<h2>What do you have to do this week?</h2><ul class="tasks">%s</ul>
<h2>All %d, by subject</h2><p class="find"><label for="courseSearch">Find a course</label><input id="courseSearch" type="search" placeholder="water, budget, caste" autocomplete="off"><label for="kind">Show</label><select id="kind"><option value="">Every course</option>%s</select></p><p class="cnt" id="filterStatus" role="status"></p>
<div id="courseGrid">
%s
</div>
<p class="cont wide">To learn R, Python, SQL, Stata or QGIS, go to <a href="/code/">Code School</a>. For a longer course in modules, see the <a href="/courses/">flagship courses</a>.</p>""" % (
        words(len(decks)).capitalize(), price,
        "".join('<figure class="slide"><img src="/assets/images/landing/slide-%s-%d.webp" width="900" height="488" alt="%s"><figcaption>Slide %d of <a href="/101-courses/%s.html">%s</a></figcaption></figure>'
                % (u, n, a, n, u, t) for u, n, t, a in PICS),
        "".join('<li><a href="%s"><b>%s</b><span>%s</span></a></li>' % (decks[s]["url"], esc(t), esc(name(decks[s]))) for t, s in TASKS),
        len(decks), "".join('<option value="%s">%s</option>' % k for k in KINDS),
        "\n".join('<details class="toc" id="track-%s"%s><summary><h3>%s</h3><span>%d</span></summary><ul>%s</ul></details>'
                  % (i, "" if k else " open", esc(t), len(l.split()), "".join(item(s) for s in l.split()))
                  for k, (i, t, l) in enumerate(TRACKS)))
    return page(head, main, SCRIPT)


SCRIPT = r"""(function () {
  var d = document, q = d.getElementById('courseSearch'), kind = d.getElementById('kind'), status = d.getElementById('filterStatus');
  function all(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  function norm(s) { return s.toLowerCase().replace(/&/g, ' and ').replace(/\s+/g, ' ').trim(); }
  var on = false, tracks = all('.toc').map(function (t) {
    return { el: t, was: t.open, n: t.querySelector('summary span'), total: t.querySelector('summary span').textContent,
      items: all('.deck', t).map(function (x) {
        var a = x.querySelector('a');
        return { el: x, text: norm(a.textContent + ' ' + a.getAttribute('href').replace(/[\/\-.]/g, ' ')), has: ' ' + (x.dataset.has || '') + ' ' };
      }) };
  });
  function go() {
    var v = norm(q.value), k = kind.value, now = !!(v || k), sum = 0;
    if (now && !on) tracks.forEach(function (t) { t.was = t.el.open; });
    tracks.forEach(function (t) {
      var c = 0;
      t.items.forEach(function (x) {
        var ok = (!k || x.has.indexOf(' ' + k + ' ') > -1) && v.split(' ').every(function (w) { return x.text.indexOf(w) > -1; });
        x.el.hidden = !ok;
        if (ok) c++;
      });
      sum += c;
      t.el.hidden = now && !c;
      if (now) t.el.open = true; else if (on) t.el.open = t.was;
      t.n.textContent = now ? c : t.total;
    });
    on = now;
    status.textContent = now ? (sum ? sum + ' found' : 'Nothing found. Try a shorter word.') : '';
    if (now) {
      var b = d.createElement('button');
      b.type = 'button'; b.className = 'clr'; b.textContent = 'Clear';
      b.onclick = function () { q.value = ''; kind.value = ''; go(); q.focus(); };
      status.appendChild(b);
    }
  }
  q.addEventListener('input', go);
  kind.addEventListener('change', go);
  if (q.value || kind.value) go();
  function openHash() {
    var t = /^#track-[a-z]+$/.test(location.hash) && d.querySelector(location.hash);
    if (t) { t.open = true; t.scrollIntoView(); }
  }
  window.addEventListener('hashchange', openHash);
  openHash();
})();
"""
