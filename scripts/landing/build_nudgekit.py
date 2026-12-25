#!/usr/bin/env python3
"""Write bct-repository.html (NudgeKit) from data/bct-repository.json.

Run it after changing the JSON, this file or css/nudgekit.css. `--check` fails
when the page is stale. The seven reasons, the techniques placed under each and
the lead study of each are this file's own choices; every figure comes from the
`studies` block of the JSON, which cites the paper it was read from."""
import json
import sys

from tool_shell import ROOT, e, finish, page, words

D = json.loads((ROOT / "data" / "bct-repository.json").read_text(encoding="utf-8"))
CATS = D["categories"]
ALL = [t for c in CATS for t in c["techniques"]]
T = {t["id"]: t for t in ALL}
S = D["studies"]
SECTORS = sorted({x for t in ALL for x in t["sectors"]})
WITH = [t for t in ALL if t["studies"]]
V1 = [t for t in ALL if t["bctt"]]
OWN = [t for t in ALL if t["addition"]]
RATE = {"Improved the outcome": "up", "Mixed results": "mix", "No effect found": "no"}
DIR = {"improved": ("up", "Improved the outcome"), "mixed": ("mix", "Mixed results"), "none": ("no", "No effect found")}
MICHIE = "https://doi.org/10.1007/s12160-013-9486-6"

# key, reason, (who, what, when), lead study, chart title, bars, scale top, unit, techniques
WHY = [
    ("know", "They do not know how to do it",
     ("Mothers of newborn babies in Dhaka", "give the baby only breast milk", "at every feed, day and night"),
     "haider2000", "Mothers breastfeeding exclusively at five months",
     (("No visits", 6, 0), ("Home visits from trained local mothers", 70, 1)), 100, "%",
     ("018", "020", "041", "030", "112", "043")),
    ("cost", "It costs them money, time or a journey",
     ("Parents of children aged 1 to 3 in rural Rajasthan", "bring the child to be vaccinated", "every month until the course is complete"),
     "banerjee2010", "Children aged 1 to 3 who were fully immunised",
     (("Usual service", 6, 0), ("A reliable camp every month", 18, 0), ("The same camp, with a small gift of lentils", 39, 1)), 50, "%",
     ("049", "114", "138", "064", "120", "118")),
    ("forget", "They mean to, and put it off or forget",
     ("Men at high risk of type 2 diabetes in south India", "eat differently and move more", "every day"),
     "ramachandran2013", "Men who developed diabetes",
     (("Advice once, at the start", 27, 0), ("Advice, then frequent text messages", 18, 1)), 50, "%",
     ("117", "033", "139", "111", "110", "165")),
    ("people", "People around them disapprove, or do otherwise",
     ("Parents in rural West Bengal", "plan for a daughter’s schooling and work as they would for a son’s", "while she is aged 11 to 15"),
     "beaman2012", "How far the gap in hopes for boys and girls closed where a woman led the village council",
     (("Among parents", 20, 1), ("Among adolescents", 32, 1)), 50, "%",
     ("066", "102", "103", "082", "177", "196")),
    ("matter", "They do not feel that it matters",
     ("Families in villages of Chittoor district", "wash their hands with soap", "after using the toilet and before eating"),
     "biran2014", "Handwashing with soap at key moments, six months on",
     (("No campaign", 6, 0), ("A campaign that worked on emotions", 37, 1)), 50, "%",
     ("026", "014", "024", "181", "092", "046")),
    ("service", "The service is unreliable or treats them badly",
     ("Teachers in small rural schools", "open the school and teach", "every working day"),
     "duflo2012", "Teacher absence, compared with schools that carried on as before",
     (("Percentage points fewer absences where attendance was recorded by camera and pay followed it", 21, 1),), 50, "",
     ("012", "184", "152", "083", "084", "144")),
    ("habit", "It is a habit, and stopping is hard",
     ("Men in Goa who drink at a harmful level", "cut down on alcohol", "within three months"),
     "nadkarni2017", "Men no longer drinking at a harmful level after three months",
     (("Usual care at the health centre", 26, 0), ("Usual care and a lay counsellor", 36, 1)), 50, "%",
     ("185", "192", "038", "119", "039", "042")),
]
START = "cost"


def rate(t):
    if not t["evidenceLevel"]:
        return '<span class="rt none">No study listed</span>'
    return '<span class="rt %s">%s</span>' % (RATE[t["evidenceLevel"]], t["evidenceLevel"])


def number(t):
    if t["bctt"]:
        return '<span class="no">v1 number %s</span>' % t["bctt"]["number"]
    return '<span class="no own">ImpactMojo’s own</span>'


def place(k):
    p = S[k]["place"]
    low = ("Rural", "Three", "Informal", "Low-income", "Primary", "Schools", "Slum", "Squatter", "Urban", "Villages", "Employees")
    p = p[0].lower() + p[1:] if p.startswith(low) else p
    return e(("among " if p.startswith(("employees", "slum residents", "229")) else "in ") + p)


def cite(k):
    s = S[k]
    return '<a href="https://doi.org/%s" target="_blank" rel="noopener">%s</a>' % (e(s["doi"]), e(s["cite"]))


def bars(title, rows, top, unit):
    out = ['<figure class="nk-fig"><figcaption>%s</figcaption><dl>' % e(title)]
    for label, v, hot in rows:
        out.append('<div%s><dt>%s</dt><dd><i style="--w:%.1f%%"></i><b>%s%s</b></dd></div>'
                   % (' class="hot"' if hot else "", e(label), 100 * v / top, v, unit))
    return "".join(out) + "</dl></figure>"


def panel(w):
    key, why, sent, lead, title, rows, top, unit, ids = w
    s = S[lead]
    items = []
    for i in ids:
        t = T["BCT" + i]
        items.append('<li><label><input type="checkbox" value="%s"%s><span><b>%s</b> %s<span class="d">%s</span></span></label>'
                     '<a href="#%s" aria-label="Read more about %s">Read more</a></li>'
                     % (t["id"], " checked" if key == START and i in ("049",) else "", e(t["name"]), rate(t), e(t["definition"].rstrip(".")) + ".", t["id"], e(t["name"])))
    return ('<section class="nk-out" id="why-%s"><div class="nk-hot">%s<p>%s <span>%s, %s.</span></p></div>'
            '<h3>Techniques to consider</h3><ul class="nk-try">%s</ul></section>'
            % (key, bars(title, rows, top, unit), e(s["result"]), cite(lead), place(lead), "".join(items)))


def stage():
    w0 = next(w for w in WHY if w[0] == START)
    radios = "".join('<label><input type="radio" name="why" value="%s"%s data-s="%s"><span>%s</span></label>'
                     % (w[0], " checked" if w[0] == START else "", e(json.dumps(w[2], ensure_ascii=False)), e(w[1])) for w in WHY)
    f = "".join('<label class="nk-f"><span>%s</span><textarea rows="1" name="%s" spellcheck="true">%s</textarea></label>'
                % (lab, n, e(v)) for lab, n, v in zip(("Who", "does what", "and when"), ("who", "what", "when"), w0[2]))
    return ('<form class="nk" id="nk" onsubmit="return false"><div class="nk-in">'
            '<fieldset class="nk-say"><legend>The behaviour you want to see</legend>%s</fieldset>'
            '<fieldset class="nk-why"><legend>What stands in the way</legend>%s</fieldset><p><button class="btn" type="submit">See your plan</button></p></div>'
            '<div class="nk-outs">%s</div></form>' % (f, radios, "".join(panel(w) for w in WHY)))


def field(n, label):
    """A hundred children, n of them filled."""
    dots = "".join('<circle cx="%d" cy="%d" r="7"%s/>' % (10 + 20 * (i % 20), 10 + 20 * (i // 20), ' class="f"' if i < n else "") for i in range(100))
    return ('<li><b>%d%%</b><svg viewBox="0 0 400 100" role="img" aria-label="%d of every 100 children fully immunised">%s</svg><span>%s</span></li>'
            % (n, n, dots, e(label)))


def worked():
    return ('<section class="nk-case" id="example"><h2>One example, worked through</h2>'
            '<div class="nk-steps"><div><h3>The behaviour</h3><p>In rural Rajasthan, parents of children aged 1 to 3 bring the child to be vaccinated until the course is complete.</p></div>'
            '<div><h3>What stood in the way</h3><p>The service could not be relied on. Even where it could, most children did not finish the course.</p></div>'
            '<div><h3>What was tried</h3><p>Some villages got a reliable immunisation camp every month. Others got the same camp and a small gift: raw lentils, and metal plates when the course was complete. In the list below this is <a href="#BCT049">%s</a>, number 10.1 in the published taxonomy.</p></div></div>'
            '<ol class="nk-kids">%s</ol>'
            '<p class="nk-from">Children aged 1 to 3 who were fully immunised about 18 months later, in 134 villages assigned at random to one of the three. Each immunisation cost US$56 to deliver at the camps without gifts and US$28 at the camps with them. %s.</p></section>'
            % (e(T["BCT049"]["name"].lower()), field(6, "Usual service") + field(18, "A reliable camp every month") + field(39, "The same camp, with lentils and plates"), cite("banerjee2010")))


def plan():
    return ('<section class="nk-plan" id="plan" aria-labelledby="plan-h"><h2 id="plan-h" tabindex="-1">Your plan</h2>'
            '<div class="nk-sheet"><dl id="plan-out">'
            '<div><dt>The behaviour</dt><dd id="p-say">Parents of children aged 1 to 3 in rural Rajasthan bring the child to be vaccinated every month until the course is complete.</dd></div>'
            '<div><dt>What stands in the way</dt><dd id="p-why">It costs them money, time or a journey.</dd></div>'
            '<div><dt>What we will try</dt><dd id="p-do">%s</dd></div>'
            '<div><dt>How we will know</dt><dd><textarea id="p-know" rows="2" aria-label="How we will know">Count how many people do it, in places that get the programme and in similar places that do not.</textarea></dd></div></dl>'
            '<p class="go"><button class="btn" type="button" id="copy">Copy the plan</button><span id="copied" role="status"></span></p></div></section>'
            % e(T["BCT049"]["name"]))


def studies():
    n = {k: sum(s["direction"] == k for s in S.values()) for k in DIR}
    order = ("improved", "mixed", "none")
    strip = "".join('<i class="%s"></i>' % DIR[k][0] for k in order for _ in range(n[k]))
    groups = {}
    for k, s in S.items():
        groups.setdefault(s["sector"], []).append((k, s))
    rows = []
    for g in sorted(groups, key=lambda g: (-len(groups[g]), g)):
        li = []
        for k, s in sorted(groups[g], key=lambda x: (order.index(x[1]["direction"]), x[1]["cite"])):
            used = ", ".join('<a href="#%s">%s</a>' % (t["id"], e(t["name"])) for t in WITH if k in t["studies"])
            li.append('<li id="study-%s"><p class="w"><span class="rt %s">%s</span>%s</p><div><p>%s</p><p class="r">%s</p><p class="c">%s. %s. Listed under %s.</p></div></li>'
                      % (k, *DIR[s["direction"]], e(s["place"]), e(s["tested"]), e(s["result"]), cite(k), e(s["design"]), used))
        rows.append('<details class="toc"><summary><h3>%s</h3><span>%d %s</span></summary><ul class="nk-st">%s</ul></details>'
                    % (e(g), len(li), "study" if len(li) == 1 else "studies", "".join(li)))
    return ('<h2 id="studies">What happened when these were tried in South Asia</h2>'
            '<p class="note">%d studies are listed. In %d the outcome improved, in %d the results were mixed and in %d there was no effect. Most tested several techniques together, so a good result belongs to the whole programme.</p>'
            '<div class="nk-strip" role="img" aria-label="%d improved, %d mixed, %d no effect">%s</div><p class="nk-key"><span class="rt up">Improved the outcome</span><span class="rt mix">Mixed results</span><span class="rt no">No effect found</span></p><div class="nk-rows">%s</div>'
            % (len(S), n["improved"], n["mixed"], n["none"], n["improved"], n["mixed"], n["none"], strip, "".join(rows)))


def entry(t):
    b = ['<p class="def">%s.</p>' % e(t["definition"].rstrip("."))]
    b.append('<h5>For example</h5><p>%s.</p>' % e(t["example"].rstrip(".")))
    if t["southAsianContext"]:
        b.append('<h5>In South Asia</h5><p>%s</p>' % e(t["southAsianContext"]))
    b.append('<h5>When you use it</h5><ul>%s</ul>' % "".join("<li>%s</li>" % e(x) for x in t["implementationTips"]))
    if t["studies"]:
        b.append('<h5>What studies found</h5><ul class="sts">%s</ul>' % "".join(
            '<li><span class="rt %s">%s</span> %s %s, %s.</li>' % (*DIR[S[k]["direction"]], e(S[k]["result"]), cite(k), place(k)) for k in t["studies"]))
    if t["bctt"]:
        b.append('<p class="num">Number %s in the published taxonomy, where it is called “%s”.</p>' % (t["bctt"]["number"], e(t["bctt"]["name"])))
    else:
        b.append('<p class="num">This entry is ImpactMojo’s own and is not in the published taxonomy.</p>')
    rel = [x for x in t["relatedTechniques"] if x in T]
    if rel:
        b.append('<p class="num">See also %s.</p>' % ", ".join('<a href="#%s">%s</a>' % (x, e(T[x]["name"])) for x in rel))
    return ('<details class="tq" id="%s" data-s="%s" data-e="%d" data-v="%d"><summary><b>%s</b>%s%s</summary><div class="bd">%s</div></details>'
            % (t["id"], e("|".join(t["sectors"])), bool(t["studies"]), bool(t["bctt"]), e(t["name"]), number(t), rate(t) if t["studies"] else "", "".join(b)))


def catalogue():
    opts = "".join('<option>%s</option>' % e(s) for s in SECTORS)
    cats = "".join('<details class="toc cat" id="%s"><summary><h3>%s</h3><span>%d</span></summary>%s</details>'
                   % (c["id"], e(c["name"]), len(c["techniques"]), "".join(entry(t) for t in c["techniques"])) for c in CATS)
    return ('<h2 id="all">All %d techniques</h2>'
            '<p class="note">%d of them correspond to a technique in the Behavior Change Technique Taxonomy (v1), which has 93, and carry its number. <a href="%s" target="_blank" rel="noopener">Michie and others, 2013, Annals of Behavioral Medicine</a> is the paper to cite, with that number. The other %d are ImpactMojo’s own additions, on subjects such as community action, phones, livelihoods and government services, and have no number to cite. A technique shows a result only where a listed study supports it.</p>'
            '<div class="find nk-find"><label for="q">Search</label><input id="q" type="search" autocomplete="off" placeholder="A word such as reminder, soap or savings">'
            '<label for="sec">Sector</label><select id="sec"><option value="">Any sector</option>%s</select>'
            '<label class="ck"><input type="checkbox" id="hs"> With a study</label><label class="ck"><input type="checkbox" id="hv"> In the published taxonomy</label>'
            '<button type="button" id="csv">Download as a spreadsheet</button></div><p class="cnt" id="cnt" role="status">%d techniques in %d groups</p><div class="nk-rows">%s</div>'
            % (len(ALL), len(V1), MICHIE, len(OWN), opts, len(ALL), len(CATS), cats))


JS = r"""
(function(){
var $=function(i){return document.getElementById(i)},f=$('nk'),own=false;
var ta=['who','what','when'].map(function(n){return f.elements[n]});
function fit(x){x.style.height='auto';x.style.height=x.scrollHeight+'px'}
function why(){return f.querySelector('input[name=why]:checked')}
function plan(){
 var v=ta.map(function(x){return x.value.trim()}).filter(Boolean).join(' ');
 $('p-say').textContent=v?v.replace(/\.?$/,'.'):'Write the behaviour in the three lines above.';
 $('p-why').textContent=why().parentNode.textContent.trim()+'.';
 var c=[].map.call(f.querySelectorAll('.nk-try input:checked'),function(x){return x.closest('label').querySelector('b').textContent});
 $('p-do').textContent=c.length?c.join(', '):'Tick one or two techniques above.';
}
ta.forEach(function(x){fit(x);x.addEventListener('input',function(){own=true;fit(x);plan()})});
var kn=$('p-know');fit(kn);kn.addEventListener('input',function(){fit(kn)});
addEventListener('resize',function(){ta.forEach(fit);fit(kn)});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){ta.forEach(fit)});
f.addEventListener('change',function(ev){
 if(ev.target.name==='why'&&!own){var s=JSON.parse(ev.target.dataset.s);ta.forEach(function(x,i){x.value=s[i];fit(x)})}
 plan();
});
f.addEventListener('submit',function(ev){ev.preventDefault();$('plan').scrollIntoView();$('plan-h').focus({preventScroll:true})});
$('copy').addEventListener('click',function(){
 var t=[].map.call(document.querySelectorAll('#plan-out>div'),function(d){var a=d.querySelector('textarea');return d.querySelector('dt').textContent+': '+(a?a.value:d.querySelector('dd').textContent)}).join('\n');
 var ok=function(){$('copied').textContent='Copied.'},no=function(){$('copied').textContent='Your browser did not allow copying. Select the text above and copy it.'};
 if(navigator.clipboard)navigator.clipboard.writeText(t).then(ok,no);else no();
});
var tq=[].slice.call(document.querySelectorAll('.tq')),cat=[].slice.call(document.querySelectorAll('.cat'));
var txt=tq.map(function(d){return d.textContent.toLowerCase()});
function filter(){
 var q=$('q').value.trim().toLowerCase().split(/\s+/).filter(Boolean),s=$('sec').value,n=0,on=q.length||s||$('hs').checked||$('hv').checked;
 tq.forEach(function(d,i){
  var ok=q.every(function(w){return txt[i].indexOf(w)>-1})&&(!s||d.dataset.s.split('|').indexOf(s)>-1)&&(!$('hs').checked||d.dataset.e==='1')&&(!$('hv').checked||d.dataset.v==='1');
  d.hidden=!ok;if(ok)n++;
 });
 cat.forEach(function(c){var k=c.querySelectorAll('.tq:not([hidden])').length;c.hidden=!k;c.open=!!on;c.querySelector('summary span').textContent=k});
 $('cnt').textContent=n?n+(n===1?' technique':' techniques')+(on?' match':' in '+cat.length+' groups'):'No technique matches. Try a shorter word or another sector.';
}
['q','sec','hs','hv'].forEach(function(i){$(i).addEventListener('input',filter)});
$('csv').addEventListener('click',function(){
 fetch('/data/bct-repository.json').then(function(r){return r.json()}).then(function(d){
  var c=function(x){return '"'+String(x).replace(/"/g,'""')+'"'},o=[['id','name','group','published number','published name','definition','sectors','result','studies'].map(c).join(',')];
  d.categories.forEach(function(g){g.techniques.forEach(function(t){
   if($(t.id).hidden)return;
   o.push([t.id,t.name,g.name,t.bctt?t.bctt.number:'',t.bctt?t.bctt.name:'ImpactMojo addition',t.definition,t.sectors.join('; '),t.evidenceLevel,t.studies.map(function(k){return d.studies[k].cite+' https://doi.org/'+d.studies[k].doi}).join('; ')].map(c).join(','));
  })});
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+o.join('\r\n')],{type:'text/csv'}));a.download='nudgekit-techniques.csv';a.click();
 }).catch(function(){$('cnt').textContent='The file could not be loaded. Check the connection and try again.'});
});
function go(){
 var h=location.hash.slice(1),d=h&&$(h);if(!d)return;
 if(d.hidden){$('q').value='';$('sec').value='';$('hs').checked=$('hv').checked=false;filter()}
 for(var p=d;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 d.scrollIntoView();
}
addEventListener('hashchange',go);go();plan();
})();
"""


def main():
    for w in WHY:
        assert w[3] in S and all("BCT" + i in T for i in w[8]), w[0]
    body = "\n".join([
        '<header class="hero nk-hero"><div><h1>NudgeKit</h1>'
        '<p class="lede">Write down the behaviour you want to see, work out what stands in the way, then choose a technique that fits. The list holds %d techniques, and %d of them come with the result of a study in South Asia.</p></div>'
        % (len(ALL), len(WITH)), stage(), '</header>', worked(), plan(), studies(), catalogue()])
    desc = ("Write down the behaviour you want to change, find what stands in the way and choose from %d techniques. "
            "%d carry results from studies in South Asia." % (len(ALL), len(WITH)))
    text = page("bct-repository.html", "NudgeKit", "NudgeKit: Behaviour change techniques | ImpactMojo", desc,
                "NudgeKit: Behaviour change techniques | ImpactMojo", "/css/nudgekit.css", body, JS)
    finish("bct-repository.html", text, "%d techniques, %d with a study, %d from the published taxonomy, %d studies" % (len(ALL), len(WITH), len(V1), len(S)))


if __name__ == "__main__":
    main()
