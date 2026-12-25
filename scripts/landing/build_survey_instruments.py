#!/usr/bin/env python3
"""Write survey-instruments.html from data/survey-instruments.json.

Run it after changing the JSON, this file or css/survey-instruments.css.
`--check` fails when the page is stale. In the JSON, `boxes` is the number of
questions to draw (0 when the source gives none) and `days` the recall period
(0 when there is none). An empty `licence` or `languages` means none was found
on the page or paper that was opened."""
import json
import math

from tool_shell import ROOT, e, finish, page

D = json.loads((ROOT / "data" / "survey-instruments.json").read_text(encoding="utf-8"))
ALL = D["instruments"]
NEEDS = [(n["id"], n["label"], [i for i in ALL if i["need"] == n["id"]]) for n in D["needs"]]
V = {"tested": ("up", "Tested"), "used": ("mix", "Used, no test found"), "not found": ("no", "No test found")}
START = "mood"
assert all(x for _, _, x in NEEDS) and len({i["id"] for i in ALL}) == len(ALL)


def short(name):
    """The abbreviation in brackets, when the name has one."""
    if name.endswith(")"):
        full, ab = name[:-1].rsplit(" (", 1)
        return ab, full
    return name, ""


def boxes(n):
    if not n:
        return ""
    return '<span class="bx" aria-hidden="true">%s</span>' % ("<i></i>" * n)


def recall(d):
    if not d:
        return ""
    return '<span class="tl" aria-hidden="true"><i style="width:%.0f%%"></i></span>' % (100 * math.log(d + 1) / math.log(366))


def verdict(i):
    c, t = V[i["southAsia"]["verdict"]]
    w = i["southAsia"]["where"]
    return '<span class="rt %s">%s</span>%s' % (c, t, "<br>" + e(w) if w else "")


def row(i):
    ab, full = short(i["name"])
    return ('<tr><th scope="row"><a href="#%s">%s</a>%s<span class="m">%s</span></th>'
            '<td data-h="Length">%s%s</td><td data-h="Asks about">%s%s</td><td data-h="South Asian languages">%s</td>'
            '<td data-h="Licence">%s</td><td data-h="Tested in South Asia">%s</td></tr>'
            % (i["id"], e(ab), '<span class="f">%s</span>' % e(full) if full else "", e(i["measures"]), boxes(i["boxes"]), e(i["items"]),
               recall(i["days"]), e(i["recall"]), e(i["languages"] or "None found"), e(i["licence"] or "None found"), verdict(i)))


def panel(k, label, xs):
    return ('<section class="cmp" id="need-%s"><div class="tb" tabindex="0" role="region" aria-label="%s"><table><caption>%s</caption>'
            '<thead><tr><th scope="col">Instrument</th><th scope="col">Length</th><th scope="col">Asks about</th><th scope="col">South Asian languages</th>'
            '<th scope="col">Licence</th><th scope="col">Tested in South Asia</th></tr></thead><tbody>%s</tbody></table></div></section>'
            % (k, e(label), e(label), "".join(row(i) for i in xs)))


def stage():
    radios = "".join('<label><input type="radio" name="need" value="%s"%s><span>%s</span></label>'
                     % (k, " checked" if k == START else "", e(q)) for k, q, _ in NEEDS)
    return ('<header class="hero si-hero"><div><h1>Survey Instrument Library</h1><p class="lede">Choose what you want to measure and compare the scales other researchers '
            'have already tested, by length, recall period, languages, licence and whether each has been tested in South Asia.</p></div>'
            '<div class="si-ask"><fieldset><legend>What do you want to measure?</legend><div class="si-nd">%s</div></fieldset>%s</div></header>'
            % (radios, "".join(panel(*n) for n in NEEDS)))


BEFORE = (
    "A scale validated elsewhere is a starting point. Check whether a validation exists for your language and population, and whether its cut-off scores were set there or borrowed.",
    "Translate forward and back, reconcile the two with a bilingual reviewer, then run cognitive interviews with a handful of respondents before the pilot.",
    "Keep the recall period exactly as published. Changing “the last two weeks” to “the last month” changes the instrument.",
    "Several mental health scales ask about self-harm. Agree a referral route and train enumerators on it before the first interview.",
    "Read the licence on the official page. Where this page says none was found, write to the authors before you field the scale.",
)


def before():
    return ('<h2>Before you field any of these</h2><ol class="bf">%s</ol>'
            '<p class="note">To write your own questions, use the <a href="/practice-packs/survey-instrument/">Designing a Survey Instrument</a> Practice Pack and the '
            '<a href="/Labs/survey-design-lab.html">Survey Design Lab</a>.</p>' % "".join("<li>%s</li>" % x for x in BEFORE))


def doi(d, text):
    return '<a href="https://doi.org/%s" target="_blank" rel="noopener">%s</a>' % (e(d), text)


def entry(i):
    s = i["southAsia"]
    f = "".join("<li>%s %s.</li>" % (e(x["finding"]), doi(x["doi"], e(x["cite"]))) for x in s["studies"])
    if s["note"]:
        f = "<li>%s</li>" % e(s["note"]) + f
    if not f:
        f = "<li>We did not find a study that tests it in South Asia.</li>"
    src = e(i["cite"])
    if i.get("doi"):
        src += " " + doi(i["doi"], "doi:" + e(i["doi"]))
    if i.get("url"):
        src += ' <a href="%s" target="_blank" rel="noopener">%s</a>' % (e(i["url"]), e(i["src"]))
    c, t = V[s["verdict"]]
    return ('<details class="in" id="%s"><summary><b>%s</b><span class="q">%s</span><span class="rt %s">%s</span></summary><div class="bd">'
            '<p class="def">%s</p><dl><div><dt>Recall period</dt><dd>%s</dd></div><div><dt>What goes wrong</dt><dd>%s</dd></div>'
            '<div><dt>In South Asia</dt><dd><ul>%s</ul></dd></div><div><dt>South Asian languages</dt><dd>%s</dd></div>'
            '<div><dt>Licence</dt><dd>%s</dd></div><div><dt>Source to cite</dt><dd>%s</dd></div></dl></div></details>'
            % (i["id"], e(i["name"]), e(i["items"]), c, t, e(i["measures"]), e(i["recall"]), e(i["care"]), f,
               e(i["languages"] or "None found."), e(i["licenceText"] or (i["licence"] and i["licence"] + ".") or "We did not find licence terms on the source we opened."), src))


def every():
    n = {k: sum(i["southAsia"]["verdict"] == k for i in ALL) for k in V}
    return ('<h2>All %d instruments</h2><p class="note">%d have been tested in South Asia in a study listed here, %d have been used there without a test we could find, '
            'and for %d we found neither.</p><div class="find"><label for="q">Search</label><input id="q" type="search" autocomplete="off" placeholder="A name, topic or author">'
            '<button type="button" id="csv">Download as a spreadsheet</button></div><p class="cnt" id="cnt" role="status"></p>%s'
            % (len(ALL), n["tested"], n["used"], n["not found"],
               "".join('<div class="grp2"><h3>%s</h3><div>%s</div></div>' % (e(q), "".join(entry(i) for i in xs)) for _, q, xs in NEEDS)))


JS = """(function(){
var $=function(i){return document.getElementById(i)},all=[].slice.call(document.querySelectorAll('.in')),q=$('q');
function filter(){var t=q.value.trim().toLowerCase(),n=0;
 all.forEach(function(d){var ok=!t||(d.textContent+' '+d.closest('.grp2').firstElementChild.textContent).toLowerCase().indexOf(t)>-1;d.hidden=!ok;if(ok)n++});
 document.querySelectorAll('.grp2').forEach(function(g){g.hidden=!g.querySelector('.in:not([hidden])')});
 $('cnt').textContent=t?(n?n+(n===1?' instrument':' instruments'):'Nothing matches that search. Try a shorter word.'):''}
q.addEventListener('input',filter);
function go(){var d=$(decodeURIComponent(location.hash.slice(1)));if(d&&d.classList.contains('in')){if(q.value){q.value='';filter()}d.open=true;d.scrollIntoView();d.querySelector('summary').focus({preventScroll:true})}}
addEventListener('hashchange',go);go();
document.addEventListener('click',function(e){var a=e.target.closest('.cmp th a');if(a&&a.hash===location.hash){e.preventDefault();go()}});
$('csv').addEventListener('click',function(){fetch('/data/survey-instruments.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
 var c=function(x){return '"'+String(x||'').replace(/"/g,'""')+'"'},need={};d.needs.forEach(function(n){need[n.id]=n.label});
 var o=[['name','measures','length','recall period','South Asian languages','licence','tested in South Asia','where','what goes wrong','source','doi'].map(c).join(',')];
 d.instruments.forEach(function(i){o.push([i.name,need[i.need],i.items,i.recall,i.languages,i.licence,i.southAsia.verdict,i.southAsia.where,i.care,i.cite,i.doi].map(c).join(','))});
 var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\\ufeff'+o.join('\\r\\n')],{type:'text/csv'}));a.download='survey-instruments.csv';a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},2000)
}).catch(function(){$('cnt').textContent='The file did not load. Check your connection and try again.'})});
})();"""

if __name__ == "__main__":
    css = "/css/survey-instruments.css"
    text = page("survey-instruments.html", "Survey Instrument Library", "Survey Instrument Library | ImpactMojo",
                "Compare %d tested survey scales on mental health, food, water, women’s say in decisions, children, work and poverty, and see which have been tested in South Asia." % len(ALL),
                "Survey Instrument Library", css, stage() + before() + every(), JS)
    finish("survey-instruments.html", text, "%d instruments under %d questions" % (len(ALL), len(NEEDS)))
