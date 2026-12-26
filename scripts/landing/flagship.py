"""courses/index.html. Titles, hours, modules and outcomes are read from each
course's own page; the order, the grouping and the four starting points are here."""
import json
import re

import motifs
from common import COUNTS, ROOT, esc, one, page, read, text, words

GROUPS = [
    ("Economics and public policy", "devecon pubpol pubchoice livelihoods social-protection esg"),
    ("Evidence and data", "mel causal gender-mel dataviz powerBI devai llms"),
    ("Gender, disability and learning", "gender nothing-about-us sel"),
    ("Law, politics and movements", "law poa social-movements gandhi"),
    ("Programme practice", "intervention media nvc-rj"),
]
PATHS = [
    ("I run a programme", [
        ("intervention", "This course studies programmes that worked for large populations, and why they lasted."),
        ("mel", "You write a theory of change for your own programme and choose indicators you can collect."),
        ("social-protection", "It explains which government benefits the families you work with are already owed."),
        ("nvc-rj", "It teaches ways to handle disagreement among staff, partners and communities.")]),
    ("I measure results", [
        ("mel", "This course covers the questions and indicators that come before a choice of method."),
        ("causal", "It sets out what a comparison must satisfy before a change can be credited to a programme."),
        ("gender-mel", "It adds measures of who makes decisions to the count of who attended."),
        ("dataviz", "It shows how to put a result in a chart that readers can follow.")]),
    ("I work on policy or law", [
        ("pubpol", "This course explains how the Indian state is organised and how money moves through it."),
        ("law", "It covers the constitutional rights and the judgments that bind the state."),
        ("social-protection", "It applies policy and law to welfare schemes, one entitlement at a time."),
        ("pubchoice", "It asks why sensible rules can still produce bad results.")]),
    ("I work on gender and rights", [
        ("gender", "This course begins with feminist theory, read in the authors' own texts."),
        ("law", "It shows which rights a court will enforce."),
        ("nothing-about-us", "It applies a rights approach to disability."),
        ("gender-mel", "It helps you check whether your own work has changed who holds power.")]),
]
# Two courses count an opening and a closing section that carry no number.
UNNUMBERED = {"livelihoods": ("Framing the Field", "Synthesis & Tensions")}


def courses():
    titles = {x["url"].lower(): x["title"] for x in json.loads(read("data/search-index.json")) if x["type"] == "course"}
    out = {}
    for d in sorted(p.name for p in (ROOT / "courses").iterdir() if p.is_dir()):
        f = "index.html" if (ROOT / "courses" / d / "index.html").exists() else "powerbi.html"
        s = read("courses/%s/%s" % (d, f))
        url = "/courses/%s/%s" % (d, "" if f == "index.html" else f)
        title = text(one(r'id="ch-title">(.*?)</h1>', s, "the title of " + d))
        # A course page may print only the first half of its name.
        longer = titles.get(url.lower(), "")
        if longer.startswith(title + ":"):
            title = longer
        facts = [text(x) for x in re.findall(r"<li>(.*?)</li>", one(r'class="ch-meta"[^>]*>(.*?)</ul>', s, "facts of " + d), re.S)]
        can = one(r'class="ch-can">.*?<ul>(.*?)</ul>', s, "outcomes of " + d)
        mods = [text(x) for x in re.findall(r'class="ch-mt">(.*?)</span>', s)]
        if d in UNNUMBERED:
            a, b = UNNUMBERED[d]
            assert esc(a) in s and esc(b) in s, d
            mods = [a] + mods + [b]
        n = int(re.match(r"\d+", facts[0])[0])
        assert "modules" in facts[0] and len(mods) in (n, n + ("capstone" in facts[0])), (d, facts[0], len(mods))
        hours = [int(re.search(r"\d+", x)[0]) for x in facts if "hours" in x]
        out[d] = dict(url=url, title=title, lede=text(one(r'class="ch-lede">(.*?)</p>', s, "lede of " + d)),
                      size=facts[0], n=n, hours=hours[0] if hours else None, mods=mods,
                      out=[text(x) for x in re.findall(r"<li>(.*?)</li>", can, re.S)],
                      lex=(ROOT / "courses" / d / "lexicon.html").exists() and "/courses/%s/lexicon.html" % d)
    return out


def split(title):
    a, _, b = title.partition(": ")
    return a, b


def question():
    """One question from the gender-sensitive MEL course, with its answers."""
    s = read("courses/gender-mel/index.html")
    q = next(x for x in s.split('<div class="quiz-question"')[1:] if "52 per cent of its participants" in x)
    stem = text(re.sub(r'<span class="question-(?:number|type)">.*?</span>', "", one(r'class="question-text">(.*?)</div>', q, "the question")))
    opts = [text(x) for x in re.findall(r"<label[^>]*>(.*?)</label>", q, re.S)]
    right = "abcd".index(one(r'data-correct="(\w)"', q, "the answer"))
    return stem, opts, right


def build(head):
    C = courses()
    listed = [k for _, l in GROUPS for k in l.split()]
    if sorted(listed) != sorted(C) or len(C) != COUNTS["flagship-courses"]:
        raise SystemExit("FAIL - flagship groups and the courses/ folder differ: %s" % sorted(set(listed) ^ set(C)))
    known = [v["hours"] for v in C.values() if v["hours"]]
    assert min(known) == 12 and max(known) == 24, "the opening says 12 to 24 hours"

    def path(i, steps):
        items = "".join(
            '<li><a href="%s"><span class="pic">%s</span><b>%s</b><span class="why">%s</span><small>About %d hours</small></a></li>'
            % (C[k]["url"], motifs.svg(k), esc(split(C[k]["title"])[0]), esc(why), C[k]["hours"]) for k, why in steps)
        return ('<div class="path" id="path%d"%s><p class="sum">%s courses, about %d hours in all. Take them in this order, '
                'or start at the one you need.</p><ol>%s</ol></div>'
                % (i, " hidden" if i else "", words(len(steps)).capitalize(), sum(C[k]["hours"] for k, _ in steps), items))

    def row(k):
        v = C[k]
        name, rest = split(v["title"])
        size = v["size"] + (", about %d hours" % v["hours"] if v["hours"] else "")
        return ('<details class="row" id="course-%s" data-k="%s"><summary><span class="pic">%s</span><span class="tx"><b>%s</b>%s'
                '<span class="oc">%s</span><small>%s</small></span></summary><div class="more"><div><h4>You will also be able to</h4>'
                '<ul>%s</ul><p class="go"><a class="btn" href="%s">Start the course</a>%s</p></div><div><h4>Modules</h4>'
                '<ol class="mods">%s</ol></div></div></details>\n'
                % (k.lower(), esc(v["lede"]), motifs.svg(k), esc(name), "<i>%s</i>" % esc(rest) if rest else "", esc(v["out"][0]),
                   esc(size), "".join("<li>%s</li>" % esc(o) for o in v["out"][1:]), v["url"],
                   '<a href="%s">Lexicon</a>' % v["lex"] if v["lex"] else "",
                   "".join("<li>%s</li>" % esc(m) for m in v["mods"])))

    stem, opts, right = question()
    n = len(C)
    main = """<section class="hero two"><div><h1>Flagship Courses</h1><p class="lede">%s free courses for people who design, run, fund and question development programmes in South Asia. Most take between 12 and 24 hours, at your own pace.</p>
<p class="cont" id="continue" hidden><b></b> <span></span> <a href="/courses/">Continue</a></p></div>
<form class="ask" data-right="%d"><p class="from">A question from %s</p><fieldset><legend>%s</legend>%s</fieldset><p class="ans" role="status"></p></form></section>
<h2>Where do you want to start?</h2><div class="picks" role="group" aria-label="Choose a starting point">%s</div>
%s
<h2>All %d flagship courses</h2><p class="note">Open a course to see its modules. Each one ends with a set of questions that marks itself.</p>
<p class="find"><label for="find">Find a course</label><input id="find" type="search" placeholder="budget, disability, dashboard" autocomplete="off"><label for="subject">Subject</label><select id="subject"><option value="">Any subject</option>%s</select></p><p class="cnt" role="status"></p>
%s""" % (
        words(n).capitalize(), right, esc(C["gender-mel"]["title"]), esc(stem),
        "".join('<label><input type="radio" name="q">%s</label>' % esc(o) for o in opts),
        "".join('<button type="button" aria-pressed="%s" aria-controls="path%d" data-path="%d">%s</button>'
                % ("false" if i else "true", i, i, esc(p[0])) for i, p in enumerate(PATHS)),
        "\n".join(path(i, p[1]) for i, p in enumerate(PATHS)), n,
        "".join("<option>%s</option>" % esc(g) for g, _ in GROUPS),
        "\n".join('<section class="grp"><h3>%s</h3><div>%s</div></section>' % (esc(g), "".join(row(k) for k in l.split())) for g, l in GROUPS))
    return page(head, main, SCRIPT)


SCRIPT = r"""(function () {
  var d = document;
  function all(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }

  // The four starting points.
  var picks = all('[data-path]'), paths = all('.path');
  picks.forEach(function (b, i) {
    b.addEventListener('click', function () {
      picks.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      paths.forEach(function (p, j) { p.hidden = j !== i; });
    });
  });

  // The question marks itself.
  var ask = d.querySelector('.ask'), labels = all('label', ask), right = +ask.dataset.right;
  ask.addEventListener('submit', function (e) { e.preventDefault(); });
  ask.addEventListener('change', function () {
    labels.forEach(function (l, i) {
      l.className = i === right ? 'y' : l.firstChild.checked ? 'n' : '';
    });
    ask.querySelector('.ans').textContent = labels[right].firstChild.checked
      ? 'Yes. The count tells you who came, and the course starts from there.'
      : 'No. The ' + ['first', 'second', 'third', 'fourth'][right] + ' answer, in bold green, is the right one.';
  });

  // Search and subject.
  var q = d.getElementById('find'), subject = d.getElementById('subject'), count = d.querySelector('.cnt');
  function norm(s) { return s.toLowerCase().replace(/&/g, ' and ').replace(/\s+/g, ' ').trim(); }
  var groups = all('.grp').map(function (g) {
    return { el: g, name: g.querySelector('h3').textContent, rows: all('.row', g).map(function (r) {
      return { el: r, text: norm(r.textContent + ' ' + r.dataset.k) };
    }) };
  });
  function go() {
    var v = norm(q.value).split(' '), s = subject.value, n = 0;
    groups.forEach(function (g) {
      var c = 0;
      g.rows.forEach(function (r) {
        var ok = (!s || s === g.name) && v.every(function (w) { return r.text.indexOf(w) > -1; });
        r.el.hidden = !ok;
        if (ok) c++;
      });
      g.el.hidden = !c;
      n += c;
    });
    count.textContent = q.value.trim() || s ? (n ? n + ' found' : 'Nothing found. Try a shorter word.') : '';
  }
  q.addEventListener('input', go);
  subject.addEventListener('change', go);
  if (q.value || subject.value) go();

  // A returning reader sees the course they last worked on.
  try {
    var pre = 'impactmojo_course_progress_', best = null;
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (key.indexOf(pre)) continue;
      var row = d.getElementById('course-' + key.slice(pre.length).toLowerCase()), p = null;
      try { p = JSON.parse(localStorage.getItem(key)); } catch (e) {}
      if (!row || !p || !p.completed || !p.completed.length || !(p.totalModules > p.completed.length)) continue;
      if (!best || String(p.updatedAt || '') > String(best.p.updatedAt || '')) best = { row: row, p: p };
    }
    if (best) {
      var box = d.getElementById('continue');
      box.querySelector('b').textContent = 'You have started ' + best.row.querySelector('b').textContent + '.';
      box.querySelector('span').textContent = best.p.completed.length + ' of ' + best.p.totalModules + ' module checks passed.';
      box.querySelector('a').href = best.row.querySelector('.btn').getAttribute('href');
      box.hidden = false;
    }
  } catch (e) {}
})();
"""
