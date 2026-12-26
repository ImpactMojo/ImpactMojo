"""The sections of about.html after the first: Transparency, Known Issues,
Community, Partnerships, Contribute and Support Us. Each was a page of its own
until December 2026, and its old address redirects to its section (_redirects)."""

# People we taught away from the site: the founder's own teaching and ImpactMojo
# work that did not run on it. The founder's count, all time, given on 26
# December 2026. js/live-stats.js holds the same figure; the build compares them.
TAUGHT = 852
BASE = 13000        # public_stats_baseline.practitioners_reached, a rounded estimate to 30 April 2026
SINCE = 115         # accounts opened after that date, when this page was last built; live in the browser

PANELS = [("about", "About"), ("transparency", "Transparency"), ("impact", "Impact"), ("known-issues", "Known Issues"), ("community", "Community"),
          ("partnerships", "Partnerships"), ("contribute", "Contribute"), ("support", "Support Us"), ("contact", "Contact")]

USER = '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.523 21.99H4.488c-1.503 0-2.663-1.134-2.466-2.624l.114-.869c.207-1.2 1.305-1.955 2.497-2.214L11.928 15h.144l7.295 1.283c1.212.28 2.29.993 2.497 2.214l.114.88c.197 1.49-.963 2.623-2.466 2.623zM17 7A5 5 0 1 1 7 7a5 5 0 0 1 10 0"/>'


def indian(n):
    s = str(n)
    if len(s) <= 3:
        return s
    head, tail = s[:-3], s[-3:]
    parts = []
    while len(head) > 2:
        parts.insert(0, head[-2:])
        head = head[:-2]
    return ",".join(([head] if head else []) + parts + [tail])


def crowd(groups):
    """One figure for each hundred people, in the colour of the group they belong to."""
    out = ""
    for cls, n in groups:
        out += "".join('<svg class="%s" viewBox="0 0 24 24"><use href="#ab-user"/></svg>' % cls for _ in range(n))
    return out


def transparency(n):
    total = BASE + SINCE + TAUGHT
    people = crowd([("p1", round(BASE / 100)), ("p2", round(SINCE / 100)), ("p3", round(TAUGHT / 100))])
    uses = [("Courses", 120700, "c1", "Development Economics, Econometrics, Economics and Qualitative Methods were used most."),
            ("Free Studio and other tools", 43880, "c2", "The code converter, the Theory of Change Workbench and the cost-effectiveness studio were used most."),
            ("Games", 35400, "c3", "The Public Good Game, Prisoner&rsquo;s Dilemma and Commons Crisis were played most.")]
    top = max(u[1] for u in uses) ** .5
    bubbles = "".join('<li><span class="ab-bub %s" style="--d:%.3f"><b>%s</b></span><h4>%s</h4><p>%s</p></li>' % (c, v ** .5 / top, indian(v), t, d) for t, v, c, d in uses)
    return """<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="ab-user" viewBox="0 0 24 24">%s</symbol></svg>
<h2 id="tr-h">Transparency</h2>
<p class="ab-lead">How many people we reach and how we know, where our money comes from, and what you can hold us to.</p>

<section class="ab-reach" aria-labelledby="tr-r"><div><h3 id="tr-r"><span class="ab-total" data-live-stat="people_reached_total">%s</span> people reached so far</h3>
<ul class="ab-key"><li class="p1"><b>13,000</b> used the site up to 30 April 2026. This is a rounded estimate from enrolment records, forms and visitor counts.</li>
<li class="p2"><b data-live-stat="since_april">%s</b> have opened an account since then. This is an exact count.</li>
<li class="p3"><b>%s</b> were taught by us away from the site, through the founder&rsquo;s own teaching and other ImpactMojo work. This is our own count. Someone who also used the site would be counted twice.</li></ul></div>
<div class="ab-crowd" role="img" aria-label="A crowd of figures, one for every hundred people: 130 used the site up to April 2026, 1 has opened an account since, and 9 were taught away from the site.">%s</div>
<p class="ab-note">Each figure is about 100 people.</p></section>

<section aria-labelledby="tr-l"><h3 id="tr-l">What the records show</h3>
<dl class="ab-facts"><div><dt data-live-stat="registered_learners">135</dt><dd>people have an account. You need one only to save progress or get a certificate, so most readers do not.</dd></div>
<div><dt data-live-stat="active_learners_30d">19</dt><dd>of them signed in and used the site in the last 30 days.</dd></div>
<div><dt data-live-stat="courses_completed_total">731</dt><dd>courses have been finished.</dd></div> <!-- count-ignore -->
<div><dt data-live-stat="certificates_issued_total">472</dt><dd>certificates have been issued. Anyone can <a href="/verify-certificate.html">check one</a>.</dd></div>
<div><dt data-live-stat="learning_hours_total">13,086</dt><dd>hours of learning, estimated. Nobody was timed: we took the 727 courses finished up to April 2026 and counted 18 hours for each, the middle value of the times our course pages gave.</dd></div></dl></section> <!-- count-ignore -->

<section aria-labelledby="tr-u"><h3 id="tr-u">What people used, up to April 2026</h3>
<p class="ab-p">These are uses. Someone who took three courses is counted three times, so the figures cannot be added up into people. They are estimates, rounded to the nearest hundred for each item.</p>
<ul class="ab-bubs">%s</ul></section>

<section aria-labelledby="tr-m"><h3 id="tr-m">Where the money comes from</h3>
<div class="ab-money"><div><h4>Free, and staying free</h4><p>All %s flagship courses, %s short courses in the 101 Series, the games, case challenges, Free Studio, handouts, reading companions and data pages. You do not need to pay or sign in to use them.</p></div>
<div><h4>What people pay for</h4><p><a href="/premium.html">Plans</a> with the Pro Studio tools and Practice Packs, <a href="/products.html">course notes and kits</a>, <a href="/workshops.html">team workshops</a>, <a href="/coaching.html">coaching</a>, and contributions through <a href="#support">Support Us</a>. PinPoint Ventures sponsors the site.</p></div>
<div><h4>What we will not do</h4><p>We do not sell anyone&rsquo;s data, and we do not carry third-party advertising.</p></div></div></section>

<section aria-labelledby="tr-a"><h3 id="tr-a">What you can hold us to</h3>
<ul class="ab-hold"><li><b>Access.</b> We aim for the WCAG 2.1 AA standard: the site should work with a keyboard, a screen reader and a small phone, in light and dark. Some older pages and embedded material fall short. The <a href="/accessibility.html">accessibility statement</a> lists what we know about and how to report a barrier.</li>
<li><b>Language.</b> Courses can be read in Hindi, Tamil, Bengali, Marathi and Telugu as well as English. The translations are made by machine.</li>
<li><b>Mistakes.</b> Every correction goes on the <a href="#known-issues">Known Issues</a> board.</li>
<li><b>Openness.</b> Content is under CC BY-NC-ND 4.0 and the code is under MIT, on <a href="https://github.com/ImpactMojo/ImpactMojo" target="_blank" rel="noopener">GitHub</a>.</li>
<li><b>Your rights.</b> Read our <a href="/privacy-policy.html">privacy policy</a>, <a href="/data-protection.html">data protection</a>, <a href="/terms-of-service.html">terms</a>, <a href="/refund-policy.html">refunds</a>, <a href="/ai-policy.html">AI policy</a> and <a href="/disclaimer.html">disclaimer</a>, or <a href="/grievance.html">raise a grievance</a>.</li></ul></section>
""" % (USER, indian(total), SINCE, TAUGHT, people, bubbles, n["flagship-courses"], n["foundational-courses"])


IMPACT = """<h2 id="im-h">Impact</h2>
<p class="ab-lead">What learners have done at work with what they learned here. If something changed because of a course or a tool, we would like to hear about it.</p>
<section aria-labelledby="im-s"><h3 id="im-s">Stories from learners</h3>
<div id="im-list" role="status"><p class="ab-p">Loading</p></div>
<p class="ab-p">You can also read <a href="/testimonials.html">what learners say about the courses</a>, or see <a href="#transparency">how many people we reach</a>.</p>
<noscript><p class="ab-p">The stories need JavaScript to load.</p></noscript></section>

<section class="ab-form" id="share-impact" aria-labelledby="im-f"><div><h3 id="im-f">Tell us what changed</h3>
<p class="ab-p">A small change counts, such as a better question in a survey or a budget that added up. Say what you did and what happened after.</p>
<p class="ab-p">You decide whether other people can see your story. Your name is not shown with it, and you can delete it at any time. Please leave out anything that would identify the people you work with.</p></div>
<div><p class="ab-p" id="im-gate">You need a free account to add a story, so that only you can change or delete it.<br><a class="btn" href="/login.html">Log in to share</a></p>
<form id="im-form" hidden>
<label for="imTitle">What changed, in one line</label><input id="imTitle" name="title" type="text" maxlength="200" required>
<label for="imKind">What kind of change was it?</label><select id="imKind" name="kind"><option value="program_improved">A programme improved</option><option value="policy_change">A policy or practice changed</option><option value="funding_secured">Funding was secured</option><option value="people_reached">More people were reached</option><option value="other">Something else</option></select>
<label for="imWhat">What happened?</label><textarea id="imWhat" name="what" rows="5" required></textarea>
<details><summary>Add details (optional)</summary>
<label for="imCourse">Course or tool it came from</label><input id="imCourse" name="course" type="text" maxlength="120">
<label for="imPeople">Number of people reached</label><input id="imPeople" name="people" type="number" min="0" step="1">
<label for="imPlace">Place</label><input id="imPlace" name="place" type="text" maxlength="120">
<label for="imDate">When it happened</label><input id="imDate" name="date" type="date"></details>
<label class="ab-tick"><input type="checkbox" name="public"> Show this story to everyone on this page</label>
<button class="btn" type="submit">Save the story</button><p class="ab-sent" role="status"></p></form></div></section>

<section id="im-mine" aria-labelledby="im-y" hidden><h3 id="im-y">Your stories</h3><ul class="im-rows"></ul></section>
"""

ISSUES = """<h2 id="ki-h">Known Issues</h2>
<p class="ab-lead">What is not working as it should, what we are fixing, and what we have fixed. If something looks wrong to you, please tell us. We are grateful for every report.</p>
<div class="kb-bar"><div class="kb-chips" role="group" aria-label="Show one part of the site"></div><a class="btn" href="#report">Report a problem</a></div>
<p class="kb-said" role="status"></p>
<div class="kb" aria-label="Issue board">
<section class="kb-col" data-col="new"><h3>Reported <span></span></h3><div class="kb-list"><p class="kb-wait">Loading</p></div></section>
<section class="kb-col" data-col="doing"><h3>Being fixed <span></span></h3><div class="kb-list"><p class="kb-wait">Loading</p></div></section>
<section class="kb-col" data-col="done"><h3>Fixed this month <span></span></h3><div class="kb-list"><p class="kb-wait">Loading</p></div></section>
<section class="kb-col" data-col="old"><h3>Fixed earlier <span></span></h3><div class="kb-list"><p class="kb-wait">Loading</p></div></section></div>
<noscript><p class="ab-p">The board needs JavaScript. The same list is on <a href="https://github.com/ImpactMojo/ImpactMojo/issues?q=label%3Abug">GitHub</a>.</p></noscript>

<section class="ab-form" id="report" aria-labelledby="ki-r"><div><h3 id="ki-r">Report a problem</h3>
<p class="ab-p">Tell us which page you were on, what you expected and what you saw. We read every report. A confirmed problem goes on the board, and if you leave an email address we write to you when it is fixed.</p>
<p class="ab-p">If you use GitHub, you can <a href="https://github.com/ImpactMojo/ImpactMojo/issues/new" target="_blank" rel="noopener">open an issue</a> there. If you have found a security problem, please <a href="#contact">write to us privately</a> first. To ask for something new, see the <a href="/roadmap.html">Roadmap</a>. To check whether the site is down, see <a href="/status.html">System Status</a>.</p></div>
<form name="bug-report" method="POST" data-netlify="true" netlify-honeypot="bot-field" data-send data-thanks="Thank you. We have your report."><input type="hidden" name="form-name" value="bug-report">
<p hidden><label>Leave this empty: <input name="bot-field"></label></p>
<label for="kiPage">Page or feature</label><input id="kiPage" name="page" type="text" required>
<label for="kiWhat">What you expected, and what you saw</label><textarea id="kiWhat" name="what" rows="4" required></textarea>
<label for="kiEnv">Device and browser (optional)</label><input id="kiEnv" name="environment" type="text" placeholder="Android phone, Chrome">
<label for="kiEmail">Your email address (optional)</label><input id="kiEmail" name="email" type="email" autocomplete="email">
<button class="btn" type="submit">Send the report</button><p class="ab-sent" role="status"></p></form></section>
"""

COMMUNITY = """<h2 id="co-h">Community</h2>
<p class="ab-lead">Development work can be lonely when you are the only evaluator in the office. These are places to ask a question, hear how others handled it and practise with company.</p>
<div class="co-pair"><a class="co-big wa" href="https://forms.gle/vJaHFd7QcMe4JVF19" target="_blank" rel="noopener">%s<b>WhatsApp learning community</b><span>Practitioners and researchers across South Asia share resources and ask each other about problems from the field. It is free. You fill in a short form and we send you the link.</span><i>Ask to join</i></a>
<a class="co-big rr" href="https://varna.substack.com/subscribe" target="_blank" rel="noopener">%s<b>Research Rundown</b><span>A free newsletter that explains new development research, data releases and policy, for people who will use them at work.</span><i>Subscribe on Substack</i></a></div>
<section aria-labelledby="co-m"><h3 id="co-m">Ways to take part</h3>
<ul class="co-rows"><li><a href="/events.html">Webinars</a><span>Ten free clinics that run when people ask for them, with 10 seats each. Bring something you are working on.</span></li>
<li><a href="/dojos.html">Dojos</a><span>Short practice sessions you can do alone or with colleagues. You put together your own list.</span></li>
<li><a href="/build-circles.html">Build Circles</a><span>Four weeks in a small group, building an AI workflow for a real M&amp;E problem. Your &#8377;1,000 deposit comes back when you show what you made.</span></li>
<li><a href="/field-radio.html">Field Radio</a><span>Short voice notes on practice, with transcripts. You can send in your own.</span></li>
<li><a href="https://discord.gg/M3ZCmUe7ab" target="_blank" rel="noopener">Discord</a><span>For people who build with our open-source code or with AI tools.</span></li>
<li><a href="https://github.com/ImpactMojo/ImpactMojo" target="_blank" rel="noopener">GitHub</a><span>The code behind the site. You can suggest a change or send one.</span></li></ul></section>
<section aria-labelledby="co-t"><h3 id="co-t">Working with us directly</h3>
<ul class="co-rows"><li><a href="/workshops.html">Team Workshops</a><span>Three days on one subject for a team of up to six people.</span></li>
<li><a href="/coaching.html">Coaching</a><span>An hour with a development economist or an education specialist, on your own work.</span></li></ul></section>
<section class="co-rules" aria-labelledby="co-g"><h3 id="co-g">How we treat each other</h3>
<ul><li><b>Be kind.</b> People join at every stage of their career.</li><li><b>Share what you know.</b> A question you ask is often one somebody else has.</li><li><b>Stay on the work.</b> Keep to subjects that matter for development practice.</li><li><b>Do not sell.</b> Please do not post promotions or unrelated links.</li></ul></section>
"""

PARTNERS = """<h2 id="pa-h">Partnerships</h2>
<p class="ab-lead">We work with a small number of organisations. This is who they are and what each partnership is.</p>
<ul class="pa-list"><li><div><h3><a href="https://www.populi.co.in" target="_blank" rel="noopener">Populi</a></h3><p>Research and MEL advisory partner</p></div>
<div><p>Populi describes itself as &ldquo;a development advisory firm that partners with foundations, donors, and mission-driven organisations to strengthen the effectiveness of social impact initiatives.&rdquo; Its services include MEL frameworks, monitoring systems, impact and process evaluations, needs assessments and evidence reviews.</p>
<p>We do capacity building work for Populi, and we recommend them for full research projects.</p></div></li>
<li><div><h3><a href="https://indiai.org/" target="_blank" rel="noopener">India Institute</a></h3><p>Thought advocacy and measurement partner</p></div>
<div><p>India Institute is an independent research think tank, established in 2010. It says it &ldquo;conducts rigorous social science research in education, critical thinking, and social equity, and translates evidence into policy that expands dignity, choice, and opportunity for individuals across India.&rdquo; Its measurement programme covers five validated instruments on discrimination, mobility, social capital, mental health and casteist attitudes, and a Misinformation Susceptibility Index.</p>
<p>We do capacity building work for them, and we recommend them for work on measurement tools and their validation.</p></div></li>
<li><div><h3><a href="https://www.pinpointventures.in" target="_blank" rel="noopener">PinPoint Ventures</a></h3><p>Sponsor and partner</p></div>
<div><p>PinPoint Ventures helps us keep development education free across South Asia.</p></div></li></ul>
<section class="ab-form" aria-labelledby="pa-e"><div><h3 id="pa-e">Propose a partnership</h3>
<p class="ab-p">Tell us who you are and what you have in mind.</p>
<p class="ab-p">If you want to list our courses on your own site, the <a href="/api-docs.html">Partner API</a> gives you the catalogue. You do not need a key. Content is under CC BY-NC-ND 4.0, so please credit ImpactMojo, do not sell it and do not change it.</p></div>
<form name="partner-inquiry" method="POST" data-netlify="true" netlify-honeypot="bot-field" data-send data-thanks="Thank you. We have your message and will write back."><input type="hidden" name="form-name" value="partner-inquiry">
<p hidden><label>Leave this empty: <input name="bot-field"></label></p>
<label for="pt-name">Your name</label><input type="text" id="pt-name" name="name" autocomplete="name" required>
<label for="pt-email">Your email address</label><input type="email" id="pt-email" name="email" autocomplete="email" required>
<label for="pt-org">Organisation</label><input type="text" id="pt-org" name="organization" autocomplete="organization" required>
<label for="pt-interest">What are you interested in?</label><select id="pt-interest" name="interest" required><option value="">Choose one</option><option value="partnership">Partnership</option><option value="sponsorship">Sponsorship</option><option value="both">Both</option><option value="other">Something else</option></select>
<label for="pt-message">Details (optional)</label><textarea id="pt-message" name="message" rows="4"></textarea>
<button class="btn" type="submit">Send</button><p class="ab-sent" role="status"></p></form></section>
"""

FORMATS = [("Handout", "One printable page on a concept, a method or a checklist people reach for.", "Smallest"),
           ("Reading companion", "The ideas and arguments of one important book, and how to question them.", ""),
           ("Investigation", "One public claim, followed to the public data, with a chart and a verdict.", ""),
           ("Deep Dive", "The best sources on one live question, in the order to read them, with notes.", ""),
           ("Free Studio tool", "You design the logic of a tool that helps people do something. We help to build it.", ""),
           ("101 course", "About 100 slides that introduce one topic from the start.", ""),
           ("Flagship course", "Ten to fifteen modules on a subject you know very well.", "Largest")]
TYPES = ["Flagship course", "101 course", "Deep Dive", "Investigation", "Free Studio tool", "Reading companion", "Handout", "Something else / not sure"]
TRACKS = ["MEL &amp; Data", "Gender &amp; Social", "Policy &amp; Economics", "Health", "Climate", "Research Methods", "Communication", "Other"]


def contribute():
    steps = "".join('<li style="--n:%d"><h3>%s</h3><p>%s</p></li>' % (i, a, b) for i, (a, b, c) in enumerate(FORMATS))
    return """<h2 id="cn-h">Contribute</h2>
<p class="ab-lead">If you have done the work, you can help teach it. We publish under your name, with editorial support, and learners read it free.</p>
<p class="ab-p">These are the formats, from the smallest piece of work to the largest. If you are not sure which one fits, send the idea and we will help you place it.</p>
<ol class="cn-stairs">%s</ol>
<section aria-labelledby="cn-w"><h3 id="cn-w">What happens after you write to us</h3>
<ol class="cn-steps"><li><b>We read it.</b> We check the idea for accuracy and fit, and reply within two weeks. You do not need a finished draft.</li><li><b>We work on it together.</b> If we go ahead, an editor helps you put it into our format.</li><li><b>It goes live.</b> It is free for learners, under CC BY-NC-ND, with your name on it.</li></ol>
<p class="ab-p">We look for people with real experience in development or a related field, evidence behind the claims, and examples from South Asia where they help.</p></section>
<section class="ab-form" aria-labelledby="cn-f"><div><h3 id="cn-f">Tell us your idea</h3><p class="ab-p">A few lines are enough to start. Fields marked optional can wait.</p></div>
<form name="course-contribution" method="POST" data-netlify="true" netlify-honeypot="bot-field" data-send data-thanks="Thank you. We have your idea and will reply within two weeks."><input type="hidden" name="form-name" value="course-contribution">
<p hidden><label>Leave this empty: <input name="bot-field"></label></p>
<label for="c_type">What would you like to make?</label><select id="c_type" name="contribution_type" required><option value="">Choose a format</option>%s</select>
<label for="c_title">Title of your idea</label><input type="text" id="c_title" name="course_title" required>
<label for="c_outline">What would it cover? A rough list is fine.</label><textarea id="c_outline" name="module_outline" rows="4" required></textarea>
<label for="c_name">Your name</label><input type="text" id="c_name" name="name" autocomplete="name" required>
<label for="c_email">Your email address</label><input type="email" id="c_email" name="email" autocomplete="email" required>
<label for="c_bio">Your experience with this subject</label><textarea id="c_bio" name="bio" rows="3" required></textarea>
<details><summary>More about it (optional)</summary>
<label for="c_affiliation">Where you work, and your role</label><input type="text" id="c_affiliation" name="affiliation">
<label for="c_track">Track</label><select id="c_track" name="track">%s</select>
<label for="c_level">Level</label><select id="c_level" name="level"><option>Intro</option><option>Core</option><option>Advanced</option></select>
<label for="c_audience">Who it is for</label><input type="text" id="c_audience" name="target_audience">
<label for="c_links">Links to your work</label><textarea id="c_links" name="work_links" rows="2"></textarea></details>
<label class="ab-tick"><input type="checkbox" name="license_agreement" value="agreed" required> I agree to publish under CC BY-NC-ND, with my name on it.</label>
<button class="btn" type="submit">Send your idea</button><p class="ab-sent" role="status"></p></form></section>
""" % (steps, "".join("<option>%s</option>" % t for t in TYPES), "".join('<option value="%s">%s</option>' % (t, t) for t in TRACKS))


SUPPORT = """<h2 id="su-h">Support Us</h2>
<p class="ab-lead">The courses, games, Free Studio and readings are free. If they have helped you, please pay what you think is fair.</p>
<div class="su-pay"><p>UPI ID</p><p><code id="supportUpiId">impactmojo@ibl</code> <button type="button" id="s-copy">Copy</button></p><p role="status" id="s-copy-status"></p></div>
<section class="ab-form" aria-labelledby="su-t"><div><h3 id="su-t">A thank you from us</h3><p class="ab-p">Send your details after you pay. The next page has five downloads:</p>
<ul class="su-five"><li><b>250 Reflective Questions</b> for development practitioners</li><li><b>Data Visualization Checklist</b> for charts and graphs</li><li><b>Dev Econ and Econometrics Cheatsheet</b> with the formulas and concepts</li><li><b>Ethics and Consent Mini-Guide</b> for research</li><li><b>MEL Indicator Snap-Pack</b> of indicators you can use as they are</li></ul></div>
<form id="supportForm" name="support" method="POST" data-netlify="true" netlify-honeypot="bot-field" enctype="multipart/form-data" action="/SupportGifts/thankyou.html"><input type="hidden" name="form-name" value="support">
<p hidden><label>Leave this empty: <input name="bot-field"></label></p>
<label for="supportName">Your name</label><input type="text" id="supportName" name="name" autocomplete="name" required>
<label for="supportEmail">Your email address, in case a download does not work</label><input type="email" id="supportEmail" name="email" autocomplete="email" required>
<label for="supportAmount">Amount (optional)</label><input type="text" id="supportAmount" name="amount" inputmode="numeric">
<label for="supportScreenshot">Payment screenshot (optional)</label><input type="file" id="supportScreenshot" name="screenshot" accept="image/*">
<label for="supportMessage">Message (optional)</label><textarea id="supportMessage" name="message" rows="3"></textarea>
<button class="btn" type="submit">Send, and get the downloads</button></form></section>
"""


def icon(d):
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none">%s</svg>' % d
