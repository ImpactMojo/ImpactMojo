#!/usr/bin/env python3
"""Write accessibility.html, the accessibility statement.

    python3 scripts/landing/build_accessibility.py          # write
    python3 scripts/landing/build_accessibility.py --check  # exit 1 if stale

The number of pages with known contrast failures is read from
tests/a11y-baseline.json, so it falls when the baseline does. Change UPDATED
when the wording changes. The form is the bug-report form on about.html.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import COUNTS, ROOT, page, read, stamp, unstamp  # noqa: E402

OUT = ROOT / "accessibility.html"
UPDATED = "26 December 2026"


def main_html():
    faint = json.loads(read("tests/a11y-baseline.json"))
    if any(r != ["color-contrast"] or v != "dark-1280" for x in faint.values() for v, r in x.items()):
        raise SystemExit("FAIL - tests/a11y-baseline.json now holds other kinds of failure; add them to the statement")
    known = ("<li><b>Handouts in dark mode.</b> On %d older handouts some text is too faint in the dark theme. The light theme and the printed page are fine.</li>\n" % len(faint)) if faint else ""
    return """<div class="hero ac-hero"><h1>Accessibility Statement</h1>
<p>A free site is no use to someone who cannot read it, hear it or move through it. This page lets you set the site up for yourself, says what works and what does not, and gives you a way to tell us.</p></div>

<section class="ac-try" aria-labelledby="ac-t"><div><h2 id="ac-t">Set it up for yourself</h2>
<p class="ac-p">Try a setting here. It changes the whole site and stays on for your next visit on this device.</p>
<div class="ac-size" role="group" aria-label="Text size"><button type="button" data-a11y-text="0" aria-pressed="true">Normal text</button><button type="button" data-a11y-text="1" aria-pressed="false">Larger</button><button type="button" data-a11y-text="2" aria-pressed="false">Largest</button></div>
<div class="ac-set"><button type="button" data-ac-font aria-pressed="false">Dyslexia-friendly font</button><button type="button" data-a11y="spacing" aria-pressed="false">Wider spacing</button><button type="button" data-a11y="links" aria-pressed="false">Underline every link</button><button type="button" data-a11y="motion" aria-pressed="false">Less motion</button><button type="button" data-a11y="focus" aria-pressed="false">Stronger focus outline</button></div>
<p class="ac-p">The same settings are under the Aa button at the top of every page, beside the light and dark themes.</p></div>
<div class="ac-sample"><h3>A paragraph to test on</h3>
<p>The survey team reached the village at eight in the morning. Twelve of the forty houses on the list were locked, because the families had left for the harvest. The <a href="/101-courses/data-lit.html">field supervisor</a> had to decide whether to come back in the evening or to pick twelve other houses, and only one of those choices keeps the sample honest.</p>
<p class="ac-why"><b>Does the font help?</b> The spacing has the better evidence. Zorzi and colleagues (<cite>PNAS</cite>, 2012) found that extra letter spacing raised reading speed and halved errors in children with dyslexia. Kuster and colleagues (<cite>Annals of Dyslexia</cite>, 2018) found no gain from a dyslexia typeface over Arial. We offer both because some readers prefer the font. It covers the Latin script only.</p></div></section>

<div class="ac-two"><section aria-labelledby="ac-w"><h2 id="ac-w">What works</h2>
<ul><li><b>Keyboard.</b> On an ordinary page you can reach every link, button and form field, and see where you are.</li>
<li><b>Screen reader.</b> Pages have headings, regions and labelled fields that can be announced and jumped between.</li>
<li><b>Low vision.</b> Text meets the 4.5 to 1 contrast ratio in the light and dark themes, except where listed here. The main pages can be read at 200%% zoom.</li>
<li><b>Colour.</b> A link inside a sentence is underlined, so you do not need colour to find it.</li>
<li><b>Hearing.</b> Every Field Radio clip has a transcript.</li>
<li><b>Movement.</b> Decoration stops if your device asks for reduced motion.</li>
<li><b>Language.</b> The main pages can be read in Hindi, Tamil, Bengali, Marathi and Telugu. The translations are made by machine.</li></ul></section>
<section aria-labelledby="ac-n"><h2 id="ac-n">What does not work yet</h2>
<ul>%s<li><b>101 course slides.</b> These are harder to follow in order with a screen reader than a plain page.</li>
<li><b>Games and tools.</b> Some of the %d games and %d Free Studio tools use dragging, timers or drawn charts. We give a keyboard or text alternative where we can, and some still have none.</li>
<li><b>The guided tour.</b> It comes from another provider, so we cannot change how it behaves. You can skip it and miss nothing.</li>
<li><b>What a machine cannot see.</b> Automatic checks miss confusing reading order, unclear wording and poor picture descriptions. We depend on readers to tell us.</li></ul></section></div>

<section class="ac-std" aria-labelledby="ac-s"><h2 id="ac-s">Where we stand</h2>
<dl><div><dt>Our target</dt><dd><a href="https://www.w3.org/TR/WCAG21/" target="_blank" rel="noopener">WCAG 2.1</a>, level AA. India&rsquo;s <a href="https://www.accessibility.gov.in/" target="_blank" rel="noopener">accessibility standards</a> are made under sections 40 and 46 of the Rights of Persons with Disabilities Act, 2016.</dd></div>
<div><dt>Our status</dt><dd>Partially conformant. Most pages meet the target in automatic checks, and the exceptions are listed above.</dd></div>
<div><dt>What this covers</dt><dd>Every page on impactmojo.in. It does not cover other sites we link to.</dd></div>
<div><dt>How we check</dt><dd>Every page is checked each day, in the light theme at phone width and the dark theme at desktop width. New pages and changes are checked before they go live. We also go through pages by keyboard. You can read more in <a href="/blog/making-accessible-websites.html">what it takes to make an accessible website</a>.</dd></div>
<div><dt>Last updated</dt><dd>%s</dd></div></dl></section>

<section class="ab-form" id="report" aria-labelledby="ac-r"><div><h2 id="ac-r">Tell us what got in your way</h2>
<p class="ac-p">We treat this as a high-priority fault. We aim to reply within two working days, and to send you a fix or a clear plan within two weeks if it stops you from using the site.</p>
<p class="ac-p">You can also write to <a href="mailto:hello@impactmojo.in?subject=Accessibility">hello@impactmojo.in</a>. If our answer does not settle it, you can <a href="/grievance.html">raise a grievance</a>. What we have fixed is on the <a href="/about.html#known-issues">Known Issues</a> board.</p></div>
<form name="bug-report" method="POST" data-netlify="true" netlify-honeypot="bot-field" data-send data-thanks="Thank you. We have your report."><input type="hidden" name="form-name" value="bug-report"><input type="hidden" name="area" value="Accessibility">
<p hidden><label>Leave this empty: <input name="bot-field"></label></p>
<label for="acPage">Which page?</label><input id="acPage" name="page" type="text" required>
<label for="acWhat">What were you trying to do, and what happened?</label><textarea id="acWhat" name="what" rows="4" required></textarea>
<label for="acEnv">Browser and screen reader or other aid (optional)</label><input id="acEnv" name="environment" type="text">
<label for="acEmail">Your email address, if you want a reply</label><input id="acEmail" name="email" type="email" autocomplete="email">
<button class="btn" type="submit">Send</button><p class="ab-sent" role="status"></p></form></section>
""" % (known, COUNTS["games"], COUNTS["labs"], UPDATED)


SCRIPT = """function syncFont() {
  document.querySelector('[data-ac-font]').setAttribute('aria-pressed', String(document.documentElement.classList.contains('im-dyslexic')));
}
syncFont();
/* These buttons press the matching ones in the Aa panel, which keeps the setting. */
document.querySelector('.ac-try').addEventListener('click', function (e) {
  var b = e.target.closest('button'), q;
  if (!b) return;
  if (b.hasAttribute('data-ac-font')) q = '[data-im-dys]';
  else if (b.hasAttribute('data-a11y')) q = '[data-a11y="' + b.dataset.a11y + '"]';
  else q = '[data-a11y-text="' + b.dataset.a11yText + '"]';
  var t = document.querySelector('.im-sc-setpanel ' + q);
  if (t) t.click();
  syncFont();
});
"""


def build():
    old, about = read("accessibility.html"), unstamp(read("about.html"))
    share = r"<!-- share:start -->.*?<!-- share:end -->"
    head = re.sub(share, lambda m: re.search(share, old, re.S).group(0), about, flags=re.S)
    head = re.sub(r"<title>.*?</title>", "<title>Accessibility Statement | ImpactMojo</title>", head)
    head = re.sub(r'\s*<script type="application/ld\+json">.*?</script>', "", head, flags=re.S)
    return stamp(page(head, main_html(), SCRIPT).replace("</body>", '<script src="/js/config.js" defer></script>\n<script src="/js/form-submit.js" defer></script>\n<script src="/js/about.js" defer></script>\n</body>'))


if __name__ == "__main__":
    new = build()
    if "--check" in sys.argv:
        if OUT.read_text(encoding="utf-8") != new:
            sys.exit("FAIL - accessibility.html is stale: run python3 scripts/landing/build_accessibility.py")
        print("PASS - accessibility.html")
    else:
        OUT.write_text(new, encoding="utf-8")
        print("written")
