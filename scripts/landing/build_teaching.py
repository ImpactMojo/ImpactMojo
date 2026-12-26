#!/usr/bin/env python3
"""Write the two pages for people who teach with the site:

    teach.html                    what to put in front of a class, the LMS chooser,
                                  marking, and the request form
    facilitator-kits/index.html   each kit's file beside the session it becomes

    python3 scripts/landing/build_teaching.py           # write
    python3 scripts/landing/build_teaching.py --check   # fail if a page is stale

Counts come from data/counts.json. The steps, the quizzes and the file text on
the kits page are read from facilitator-kits/*.md, so an edited kit needs this
run again. How each learning system imports a course repeats lms-export.html:
change both. The kits are sized for the free plan of Workshopy (45 minutes, 30
participants), read on workshopy.io on 26 December 2026. The heads of both pages
are kept from the page on disk.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common  # noqa: E402
from common import COUNTS, ROOT, esc, page, read, unstamp, words  # noqa: E402
from sargam import tile  # noqa: E402

common.OWN_CSS = "/css/landing-teach.css"
W = lambda n: words(n)[0].upper() + words(n)[1:]


def need(ok, why):
    if not ok:
        sys.exit("FAIL - " + why)


# ---------- teach.html ----------
# (name, format on lms-export.html, file, how to bring it in, what you can see)
SYSTEMS = [
    ("Moodle", "scorm12", "SCORM 1.2", "Turn editing on, add an activity, choose SCORM package and upload the file.",
     "Moodle records who finished."),
    ("Canvas", "scorm12", "SCORM 1.2", "Open Settings, choose Import Course Content, pick SCORM package and upload the file.",
     "Canvas records who finished."),
    ("Blackboard", "scorm12", "SCORM 1.2", "Choose Build Content, then Content Package (SCORM), and upload the file.",
     "Blackboard records who finished."),
    ("Google Classroom", "web", "One HTML file", "Put the file in Drive and post it as material. Classroom does not read SCORM.",
     "Classroom shows the post. It cannot record who finished the course."),
    ("No system", "web", "One HTML file", "Email it, copy it to a pen drive, or open it on the classroom computer.",
     "There is no record of who finished, so ask for a piece of work instead."),
]
# (icon, tone, title, what it is for in a class, address)
PIECES = [
    ("Monitor_play", "blue", "{foundational-courses} slide decks", "Present them from the browser with the arrow keys or a tap. Each opens with the questions it answers.", "/101-courses/"),
    ("Book", "violet", "{flagship-courses} flagship courses", "Set one as the reading for a term. Each ends with six questions that mark themselves and explain the answer.", "/courses/"),
    ("Dashboard_customize", "sky", "{game-simulations} simulations", "Put one on the projector and take a show of hands before each round.", "/Games/"),
    ("Briefcase", "slate", "{labs} Free Studio tools", "The assignment is a real document: a logframe, a sampling plan, a policy brief.", "/Labs/"),
    ("Clipboard_check", "blue", "{challenges} case challenges", "A case with documents to read and a scoring guide to mark against.", "/challenges.html"),
    ("Article", "violet", "{handouts} handouts", "Print them for the class. They are free to copy.", "/handouts.html"),
]
WAYS = [
    ("A term", "One module a week, and a piece of work at the end.",
     [("Weeks 1 to 12", 12, "blue", "one module of a flagship course each week"), ("Last week", 2, "violet", "the self-check, then a logframe or a brief to mark")]),
    ("A training day", "A game, a deck, then work on their own programme.",
     [("Morning", 3, "sky", "a simulation, to get the argument started"), ("Midday", 5, "blue", "a 101 deck"), ("Afternoon", 6, "violet", "a Free Studio tool, on their own project")]),
    ("A team at work", "A flagship course together, at the pace of a working week.",
     [("Every fortnight", 10, "blue", "a module each, then an hour to talk about it"), ("To finish", 4, "violet", "one case challenge, answered as a team")]),
]


def teach():
    old = read("teach.html")
    form = common.one(r'(<form name="instructor-kit".*?</form>)', old, "the kit request form")
    form = re.sub(r' style="[^"]*"', "", form).replace('<p><label>Don', '<p hidden><label>Don').replace("&rarr;", "").replace("Request my kit </", "Request my kit</")
    need('data-netlify="true"' in form and 'name="bot-field"' in form, "the form lost its Netlify attributes")
    lms = read("lms-export.html")
    for name, fmt, *_ in SYSTEMS:
        need('value="%s"' % fmt in lms, "lms-export.html has no format %s" % fmt)
        need(name == "No system" or "<h3>%s</h3>" % name in lms, "lms-export.html does not cover %s" % name)
    fill = lambda s: re.sub(r"\{([a-z-]+)\}", lambda m: str(COUNTS[m.group(1)]), s)
    tabs = "".join('<button type="button" data-i="%d" aria-pressed="%s">%s</button>' % (i, "true" if not i else "false", n)
                   for i, (n, *_) in enumerate(SYSTEMS))
    how = "".join('''<div class="sys" data-i="%d"%s><h3>%s</h3><ol><li><b>Take the file</b><span>%s, built from the course as it is today.</span></li>
<li><b>Bring it in</b><span>%s</span></li><li><b>See who finished</b><span>%s</span></li></ol>
<p class="go"><a class="btn" href="/lms-export.html?format=%s">Build a package%s</a></p></div>'''
                  % (i, "", n, f, h, s, fmt, "" if n == "No system" else " for " + n) for i, (n, fmt, f, h, s) in enumerate(SYSTEMS))
    pieces = "".join('<li><a href="%s">%s<span><b>%s</b>%s</span></a></li>' % (u, tile(i, t), fill(n), d) for i, t, n, d, u in PIECES)
    ways = "".join('<li><h3>%s</h3><p>%s</p><div class="strip">%s</div></li>'
                   % (n, d, "".join('<div class="t-%s" style="flex:%d"><b>%s</b><span>%s</span></div>' % (c, w, a, b) for a, w, c, b in parts))
                   for n, d, parts in WAYS)
    body = f'''<section class="hero two"><div><h1>Teach with ImpactMojo</h1>
<p class="lede">Slide decks to present, courses to assign, games to argue over and work you can mark, on development in South Asia. It is free, and students do not need an account.</p>
<p class="go"><a class="btn" href="#lms">Put a course in your LMS</a><a class="next" href="#kit">Ask for a plan for your course</a></p></div>
<div class="desk" aria-hidden="true"><div class="scr"><b>Why do poor countries stay poor?</b><i></i><i></i><i></i></div><ul>{"".join("<li>%s</li>" % tile(i, t) for i, t in (("User_alt_3", "sky"), ("User_alt_3", "violet"), ("User_alt_3", "blue"), ("User_alt_3", "sky"), ("User_alt_3", "violet")))}</ul></div></section>

<section class="lms" id="lms"><div class="lms-say"><h2>Put any course inside your own system</h2>
<p>All {COUNTS["courses"]} courses can be downloaded as a file that Moodle, Canvas or Blackboard will import. After that they run without the internet, and your system keeps the record of who finished.</p>
<div class="pick" id="pick" role="group" aria-label="Where do you teach?" hidden>{tabs}</div></div>
<div class="systems" id="systems">{how}</div></section>

<section class="marks"><div class="pile" aria-hidden="true"><i>student-04.json</i><i>student-11.json</i><i>student-23.json</i></div>
<div class="book"><table><caption>An example</caption><thead><tr><th scope="col">Student</th><th scope="col">Studio</th><th scope="col">Handed in</th><th scope="col">Score</th></tr></thead>
<tbody><tr><td>Student 04</td><td>LogFrame Builder</td><td>2 March</td><td></td></tr><tr><td>Student 11</td><td>LogFrame Builder</td><td>3 March</td><td></td></tr><tr><td>Student 23</td><td>LogFrame Builder</td><td>3 March</td><td></td></tr></tbody></table></div>
<div><h2>A folder of files becomes one mark sheet</h2>
<p>In the <a href="/Labs/logframe-builder-lab.html">LogFrame Builder</a>, students put their name on their work and send you the file. Drop all the files on the <a href="/gradebook.html">Gradebook</a> page and take back one table, ready for scores. Student work stays on your computer.</p></div></section>

<h2>What you can put in front of a class</h2>
<ul class="pieces">{pieces}</ul>

<h2>Three ways to run it</h2>
<ul class="ways">{ways}</ul>

<div class="pair"><a class="call t-violet" href="/facilitator-kits/">{tile("Terminal", "violet")}<span><b>Run a 45-minute workshop tomorrow</b>{W(COUNTS["facilitator-kits"])} sessions you can edit like a letter and run live, with everyone on their own phone.</span></a>
<a class="call t-sky" href="/teaching-principles.html">{tile("Verified", "sky")}<span><b>How we teach</b>Twenty-four rules the courses are written by, and where a contested subject made us bend them.</span></a></div>

<section class="terms"><h2>What you may do with it</h2><ul>
<li>{tile("Check_circle", "blue")}<div><b>Use all of it in your teaching</b><p>Add one line of credit: Content from ImpactMojo, impactmojo.in.</p></div></li>
<li>{tile("Rupee", "violet")}<div><b>Charge for your time</b><p>You can be paid to teach with it. You cannot sell the material itself.</p></div></li>
<li>{tile("Edit_detailed", "sky")}<div><b>Ask before you change or translate it</b><p>The licence is CC BY-NC-ND 4.0. <a href="/about.html#contact">Write to us</a> and we will usually say yes.</p></div></li></ul></section>

<section class="ask" id="kit"><div><h2>Tell us what you teach</h2>
<p>We will send back a plan: which course, deck, tools, games and cases fit your syllabus, week by week. It is free. We read each request ourselves and reply within five working days.</p>
<p class="note">Training a team instead? See <a href="/workshops.html">Team Workshops</a>.</p></div>
<div>{form}
<div id="instructorKitSuccess" class="done" hidden><p><b>Thank you. We have your request.</b></p><p>The plan takes up to five working days and comes from hello@impactmojo.in, so look in your spam folder if it is late.</p></div></div></section>'''
    head = old
    d = ("Free slide decks, courses, games, assignments and marking for people who teach development in South Asia. "
         "Download any course for Moodle, Canvas or Blackboard.")
    out = page(head, body)
    out = out.replace("</body>", '''<script src="/js/teach.js"></script>
<script src="/js/vendor/supabase-js-2.114.0.js"></script>
<script src="/js/config.js"></script>
<script src="/js/form-submit.js"></script>
</body>''')
    return common.stamp(out)


# ---------- facilitator kits ----------
# file, its question, what people do, where it comes from
KITS = [
    ("gender-mel-denominators", "The denominator decides", "What is this a fraction of?",
     "Two people quote the same government table and disagree by nearly a factor of two. The room does the arithmetic on India's Time Use Survey 2024, then each person writes the denominator beside one of their own indicators.",
     "/courses/gender-mel/", "Gender-Sensitive MEL"),
    ("theory-of-change-assumptions", "The assumption you didn't write down", "What would you see if this were failing?",
     "The weakest part of most theories of change is an arrow that everyone believes and nobody has stated. People find their own weakest arrow, then write down how their programme could do harm.",
     "/Labs/toc-lab.html", "the Theory of Change Studio"),
    ("indicators-beyond-the-headcount", "Indicators beyond the headcount", "Can this tell us whether to stop?",
     "People sort their own indicators into delivery, reach and change, and count the piles. Then each writes one change indicator that could embarrass them.",
     "/courses/mel/", "MEL for Development"),
    ("what-an-attribution-claim-carries", "What an attribution claim can carry", "Compared with what?",
     "Three sentences about the same data, each claiming more than the last. People grade a real claim from their own reports on a ladder of four levels, then rewrite it at the level their design supports.",
     "/courses/causal/", "Causal Inference for Development"),
    ("what-your-dataset-refuses-to-count", "What your dataset refuses to count", "Who could not appear here?",
     "Every column was an argument settled before you got the file. People find the leftover category in their own data, work out who is missing, and trace one proxy back to the thing it stands for.",
     "/101-courses/data-feminism.html", "Data Feminism 101"),
    ("the-question-that-can-do-harm", "The question that can do harm", "What happens to her if the household finds out?",
     "For teams that collect data on violence, debt, caste, status or health. It covers the WHO safety rules that shape the sample, and why falling disclosure is the wrong thing to aim for.",
     "/courses/gender-mel/", "Gender-Sensitive MEL, Module 8"),
]


def parse(stem):
    """A kit as Workshopy reads it: '# ' starts a step and '#[quiz]' a quiz."""
    steps = []
    for line in read("facilitator-kits/%s.md" % stem).strip().split("\n"):
        m = re.match(r"#(\[quiz\])? (.*)", line)
        if m:
            steps.append({"t": m.group(2).strip(), "q": bool(m.group(1)), "md": line})
        else:
            need(steps, "%s.md does not start with a heading" % stem)
            steps[-1]["md"] += "\n" + line
    for s in steps:
        s["md"] = s["md"].strip()
    return steps


def kits():
    old = read("facilitator-kits/index.html")
    disk = {p.stem for p in (ROOT / "facilitator-kits").glob("*.md")}
    need(disk == {k[0] for k in KITS}, "facilitator-kits/ and KITS disagree: %s" % sorted(disk ^ {k[0] for k in KITS}))
    data, rows, tabs = [], [], []
    for i, (stem, name, asks, what, url, source) in enumerate(KITS):
        steps = parse(stem)
        qs = sum(len(re.findall(r"^## ", s["md"], re.M)) for s in steps)
        data.append({"f": stem + ".md", "n": name, "s": steps})
        tabs.append('<button type="button" data-i="%d" aria-pressed="%s"><b>%s</b><span>%s</span></button>'
                    % (i, "true" if i == 0 else "false", esc(name), esc(asks)))
        rows.append('<li><h3>%s</h3><p class="asks">%s</p><p>%s</p><p class="go"><a class="btn" href="/facilitator-kits/%s.md" download>Download the file</a></p>'
                    '<p class="who-line">%d steps &middot; %d questions &middot; from <a href="%s">%s</a></p></li>'
                    % (esc(name), esc(asks), esc(what), stem, len(steps), qs, url, esc(source)))
    first = data[0]
    n = len(KITS)
    steps4 = [("File_download", "blue", "Take the file", "It is plain text. Open it in any editor and change the examples, the timing or the quiz answers."),
              ("File_upload", "violet", "Import it", "Make a free account on <a href=\"https://workshopy.io/\" rel=\"noopener\">Workshopy</a>, create a workshop and import the file. Each heading becomes a step."),
              ("Smart_phone", "sky", "Run it", "People join with a code from any phone, without an account. They press done or stuck, and you see who needs you."),
              ("Inventory", "slate", "Keep it", "Export the file again with your changes. You can also skip the software and read it aloud from a page.")]
    body = f'''<section class="hero"><h1>Facilitator Kits</h1>
<p class="lede">{W(n)} workshops of 45 minutes that you can run yourself for up to 30 people. Each one is a plain text file. Change a word in the file and you have changed the workshop.</p></section>

<section class="bench" id="bench" aria-labelledby="try"><h2 id="try">See a file become a session</h2>
<div class="tabs" id="tabs" role="group" aria-label="Choose a kit" hidden>{"".join(tabs)}</div>
<div class="panes"><div class="pane file"><p class="bar"><i></i><i></i><i></i><span id="fname">{first["f"]}</span></p><pre id="ftext" tabindex="0" aria-label="The text of the file">{esc(chr(10).join(s["md"] + chr(10) for s in first["s"][:3]))}</pre></div>
<div class="pane phone"><p class="bar"><b>What people see</b><span id="where" role="status">Step 1 of {len(first["s"])}</span></p>
<ol class="dots" id="dots" aria-hidden="true"></ol><div class="scr" id="scr"></div>
<p class="act"><button type="button" class="btn" id="doneBtn" hidden>Done</button><button type="button" class="next" id="stuckBtn" hidden>Stuck</button><button type="button" class="back" id="backBtn" hidden>Back</button></p></div>
<div class="pane room" id="room" hidden><p class="bar"><b>What you see</b><span>An illustration</span></p><ul id="people" aria-hidden="true"></ul><p id="roomSay" role="status"></p></div></div>
<noscript><p class="note">The preview needs JavaScript, which is switched off in this browser. The files below work without it.</p></noscript>
<script type="application/json" id="kitData">{json.dumps(data, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script></section>

<h2>How to run one</h2>
<ol class="four">{"".join("<li>%s<div><b>%s</b><p>%s</p></div></li>" % (tile(i, t), a, b) for i, t, a, b in steps4)}</ol>

<h2>The {words(n)} kits</h2>
<ul class="kits">{"".join(rows)}</ul>

<section class="before"><div class="t-violet"><h3>Read the course first</h3><p>A kit tells you what to put in front of a room and when. It cannot tell you what to say when somebody disagrees, and these sessions are written so that somebody will.</p></div>
<div class="t-sky"><h3>Want us in the room?</h3><p><a href="/workshops.html">Team Workshops</a> last three days, are run by us and include mentoring afterwards. They are paid, on a sliding scale.</p></div>
<div class="t-blue"><h3>Yours to change</h3><p>Use the kits as you like, including for paid work and without a credit. If you improve one, <a href="/about.html#contact">tell us</a>.</p></div></section>'''
    out = page(old, body)
    return common.stamp(out.replace("</body>", '<script src="/js/facilitator-kits.js"></script>\n</body>'))


def main():
    check = "--check" in sys.argv
    stale = 0
    for rel, make in (("teach.html", teach), ("facilitator-kits/index.html", kits)):
        new, now = make(), read(rel)
        if unstamp(new) != unstamp(now):
            stale += 1
            if check:
                print("stale: " + rel)
            else:
                (ROOT / rel).write_text(new, encoding="utf-8")
    if check and stale:
        sys.exit("FAIL - run python3 scripts/landing/build_teaching.py")
    print("PASS - teach.html and the facilitator kits page (%d changed)" % stale)


if __name__ == "__main__":
    main()
