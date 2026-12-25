#!/usr/bin/env python3
"""Write premium-tools/viz-cookbook.html from data/viz-cookbook.json.

The recipes come from the DevData Practice repository (docs/charts.html), whose
tests run every one. Until 25 December 2026 this page held its own older copy,
and 34 of the 63 raised an error (#1510). The pictures in
assets/images/cookbook/ are drawn by running each recipe on the datasets at
their default size and seed. When a recipe changes there, change it here and
draw its picture again.

--check fails when the page is stale, or a recipe has no picture, a repeated id,
or a picture whose size differs from the one recorded.
"""
import html
import json
import pathlib
import re
import struct
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = ROOT / 'premium-tools' / 'viz-cookbook.html'
DATA = ROOT / 'data' / 'viz-cookbook.json'
PICS = ROOT / 'assets' / 'images' / 'cookbook'
e = html.escape

QUESTIONS = [('compare', 'How do groups compare?'), ('relate', 'Are two things related?'),
             ('compose', 'What is it made of?'), ('trend', 'How does it change over time?'),
             ('distribute', 'How is it spread out?')]
CHARTS = {'bar': 'Bar', 'histogram': 'Histogram', 'box': 'Box plot', 'scatter': 'Scatter', 'line': 'Line',
          'heatmap': 'Heatmap', 'stacked_bar': 'Stacked bar', 'violin': 'Violin', 'lollipop': 'Lollipop',
          'density': 'Density', 'paired_bar': 'Paired bar', 'area': 'Area'}
SETS = {'labor_market': 'Labour market', 'wash': 'Water and sanitation', 'rct_experiment': 'Randomised trial',
        'girls_education': "Girls' education", 'irt_assessment': 'Test items', 'ngo_finance': 'NGO finance',
        'targeting': 'Poverty targeting', 'behaviour_change': 'Behaviour change',
        'field_survey_quality': 'Survey quality', 'cost_effectiveness': 'Cost-effectiveness',
        'social_emotional_learning': 'Social-emotional learning', 'health_nutrition': 'Health and nutrition',
        'trade_markets': 'Trade and markets', 'advocacy_rights': 'Advocacy and rights'}
GUIDE = [
    ('Bar', 'You are comparing up to about 15 categories on one measure.', 'Start the axis at zero. Turn the bars sideways when the labels are long.'),
    ('Histogram', 'You want to see the shape of one variable: its skew, its outliers, whether it has two peaks.', 'Try several bin widths. Too few hide the shape and too many show noise.'),
    ('Box plot', 'You are comparing the spread of 3 to 12 groups.', 'Say in the caption what the box and the line mean. Many readers have never been told.'),
    ('Scatter', 'You are looking at how two measured variables move together.', 'Make the points see-through once there are thousands of them.'),
    ('Line', 'The horizontal axis has a natural order, usually time.', 'Keep to four or five lines, and label each at its end.'),
    ('Heatmap', 'You have two sets of categories and a number in every cell.', 'Keep each side under about 20 items. Use a two-colour scale for correlations.'),
    ('Stacked bar', 'You are showing shares of a whole, with five parts or fewer.', 'Put the part that matters at the base, where it can be compared.'),
    ('Violin', 'The groups have unusual shapes, such as two peaks.', 'Avoid it for groups under about 30, where the smooth curve is mostly guesswork.'),
    ('Lollipop', 'You are ranking many items, or showing the gap to a target.', 'It is a bar chart with less ink, so the zero rule still holds.'),
    ('Table', 'You have five rows or fewer, or the reader needs the exact figures.', 'Line up the decimals and shade the row you are talking about.'),
]


def name(key):
    return SETS.get(key, key.replace('_', ' ').capitalize())


def webp_size(path):
    b = path.read_bytes()[:30]
    if b[12:16] == b'VP8 ':
        return [n & 0x3fff for n in struct.unpack('<HH', b[26:30])]
    if b[12:16] == b'VP8X':
        return [int.from_bytes(b[24:27], 'little') + 1, int.from_bytes(b[27:30], 'little') + 1]
    n = int.from_bytes(b[21:25], 'little')
    return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]


CSS = '''
*{box-sizing:border-box}
:root{--c-bg:#FFFFFF;--c-ink:#0F172A;--c-soft:#475569;--c-line:#CBD5E1;--c-hair:#E2E8F0;--c-link:#075985;--c-fill:#0369A1;--c-code:#F1F5F9;--c-mark:#E0F2FE}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--c-bg:#0F172A;--c-ink:#F1F5F9;--c-soft:#B6C2D1;--c-line:#475569;--c-hair:#334155;--c-link:#7DD3FC;--c-code:#1E293B;--c-mark:#0C4A6E}}
html[data-theme="dark"],html.dark{--c-bg:#0F172A;--c-ink:#F1F5F9;--c-soft:#B6C2D1;--c-line:#475569;--c-hair:#334155;--c-link:#7DD3FC;--c-code:#1E293B;--c-mark:#0C4A6E}
body{margin:0;background:var(--c-bg);color:var(--c-ink);font:400 16px/1.6 'Inter',system-ui,sans-serif}
.ck{max-width:1200px;margin:0 auto;padding:28px 20px 64px}
.ck h1{font:700 clamp(30px,4.4vw,44px)/1.12 'Amaranth','Inter',sans-serif;margin:0 0 10px}
.ck h2{font:700 24px/1.25 'Amaranth','Inter',sans-serif;margin:0 0 6px}
.ck-lede{max-width:62ch;font-size:18px;margin:0 0 8px}
.ck-note{max-width:70ch;color:var(--c-soft);font-size:15px;margin:0}
.ck a{color:var(--c-link)}
.ck-find{border-top:2px solid var(--c-ink);margin-top:28px;padding-top:16px}
.ck-qs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px;padding:0;border:0}
.ck-qs legend{font-weight:600;margin-bottom:8px;padding:0}
.ck-qs button{font:500 15px/1.2 'Inter',sans-serif;color:var(--c-ink);background:none;border:1px solid var(--c-line);border-radius:4px;padding:10px 12px;min-height:42px;cursor:pointer}
.ck-qs button[aria-pressed="true"]{background:var(--c-fill);border-color:var(--c-fill);color:#fff}
.ck-row{display:grid;grid-template-columns:1.4fr 1fr 1fr auto;gap:10px 14px;align-items:end}
.ck-row label{display:block;font-size:14px;color:var(--c-soft)}
.ck-row input,.ck-row select{display:block;width:100%;margin-top:4px;min-height:44px;padding:8px 10px;font:400 16px 'Inter',sans-serif;color:var(--c-ink);background:var(--c-bg);border:1px solid var(--c-line);border-radius:4px}
.ck-count{font-size:15px;color:var(--c-soft);margin:0;padding-bottom:10px;white-space:nowrap}
.ck-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:34px 26px;list-style:none;margin:24px 0 0;padding:0}
.ck-item[hidden],.ck-none[hidden]{display:none}
.ck-item button{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
.ck-pic{display:block;background:#fff;border:1px solid var(--c-hair);aspect-ratio:4/3;padding:10px}
.ck-pic img{display:block;width:100%;height:100%;object-fit:contain}
.ck-item button:hover .ck-pic{border-color:var(--c-fill)}
.ck-t{display:block;font:600 17px/1.35 'Inter',sans-serif;margin:12px 0 4px}
.ck-item button:hover .ck-t{text-decoration:underline}
.ck-s{display:block;font-size:15px;line-height:1.5;color:var(--c-soft)}
.ck-m{display:block;font-size:14px;color:var(--c-soft);margin-top:8px}
.ck-more{display:block;margin:32px auto 0;font:600 16px/1.2 'Inter',sans-serif;color:#fff;background:var(--c-fill);border:0;border-radius:4px;padding:14px 22px;min-height:48px;cursor:pointer}.ck-more[hidden]{display:none}
.ck :focus-visible,.ck-dlg :focus-visible{outline:3px solid #38BDF8;outline-offset:3px}
.ck-guide{border-top:2px solid var(--c-ink);margin-top:56px;padding-top:18px}
.ck-guide dl{margin:18px 0 0}
.ck-guide dl div{display:grid;grid-template-columns:130px 1fr 1fr;gap:4px 24px;border-top:1px solid var(--c-hair);padding:12px 0}
.ck-guide dt{font-weight:600}.ck-guide dd{margin:0;font-size:15px}
.ck-dlg{width:min(1080px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);padding:0;border:1px solid var(--c-line);border-radius:6px;background:var(--c-bg);color:var(--c-ink);overflow:auto}
.ck-dlg::backdrop{background:rgba(15,23,42,.7)}
.ck-top{position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:12px;background:var(--c-bg);border-bottom:1px solid var(--c-hair);padding:12px 20px}
.ck-top h2{font:700 20px/1.3 'Amaranth','Inter',sans-serif;margin:0}
.ck-dlg .ck-b{font:600 15px/1.2 'Inter',sans-serif;min-height:42px;padding:9px 14px;border-radius:4px;border:1px solid var(--c-line);background:none;color:var(--c-ink);cursor:pointer;flex:none}
.ck-dlg .ck-copy{background:var(--c-fill);border-color:var(--c-fill);color:#fff}
.ck-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:24px;padding:20px}
.ck-two>div{min-width:0}
.ck-two img{display:block;width:100%;height:auto;background:#fff;border:1px solid var(--c-hair);padding:10px}
.ck-two h3{font:600 15px/1.4 'Inter',sans-serif;margin:16px 0 2px}.ck-two p{margin:0;font-size:15px}
.ck-two code{font:400 13.5px/1.6 ui-monospace,'JetBrains Mono',monospace}
.ck-two pre{margin:0 0 12px;padding:14px;background:var(--c-code);overflow:auto;max-height:52vh;border-radius:4px}
@media (max-width:900px){.ck-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.ck-row{grid-template-columns:1fr 1fr}.ck-row .ck-w{grid-column:1/-1}.ck-count{padding:0;grid-column:1/-1}.ck-two{grid-template-columns:minmax(0,1fr)}}
@media (max-width:560px){.ck{padding:20px 16px 48px}.ck-lede{font-size:17px}.ck-grid{grid-template-columns:minmax(0,1fr);gap:30px}.ck-qs button{padding:9px 10px;font-size:14.5px}.ck-guide dl div{grid-template-columns:1fr}.ck-two{padding:14px}.ck-top{padding:10px 14px}}
'''

JS = r'''
(function(){
  var items=[].slice.call(document.querySelectorAll('.ck-item')),q='',$=function(i){return document.getElementById(i)};
  var s=$('ckSearch'),d=$('ckSet'),c=$('ckChart'),count=$('ckCount'),none=$('ckNone'),dlg=$('ckDialog'),data=null,open=null,all=false,more=$('ckMore');
  function draw(){
    var t=s.value.toLowerCase().trim(),n=0;
    items.forEach(function(x){
      var ok=(!q||x.dataset.q===q)&&(!d.value||x.dataset.d===d.value)&&(!c.value||x.dataset.c===c.value)&&(!t||x.textContent.toLowerCase().indexOf(t)>=0||x.dataset.k.indexOf(t)>=0);
      if(ok)n++;x.hidden=!ok||(!all&&!q&&!t&&!d.value&&!c.value&&n>12);
    });
    more.hidden=all||!!(q||t||d.value||c.value);
    count.textContent=n+' of '+items.length+' charts';none.hidden=n>0;
  }
  [].forEach.call(document.querySelectorAll('.ck-qs button'),function(b){b.addEventListener('click',function(){
    q=b.dataset.v;[].forEach.call(document.querySelectorAll('.ck-qs button'),function(o){o.setAttribute('aria-pressed',o===b)});draw();});});
  more.addEventListener('click',function(){all=true;draw();items[12].querySelector('button').focus()});
  s.addEventListener('input',draw);d.addEventListener('change',draw);c.addEventListener('change',draw);
  function get(){return data?Promise.resolve(data):fetch('/data/viz-cookbook.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){data=j;return j})}
  function show(id){
    var li=document.getElementById(id);if(!li||!li.classList.contains('ck-item'))return;
    get().then(function(j){
      var r=j.filter(function(x){return x.id===id})[0];if(!r)return;open=r;
      $('ckName').textContent=r.title;var im=$('ckImg');im.src=li.querySelector('img').getAttribute('src');im.alt=r.title;im.width=r.size[0];im.height=r.size[1];
      $('ckShows').textContent=r.shows;$('ckTip').textContent=r.tip;$('ckCols').textContent=r.columns.join(', ');$('ckFile').textContent=r.dataset+'.csv';
      $('ckCode').textContent=code(r);$('ckCopy').firstChild.textContent='Copy the code';
      if(!dlg.open)dlg.showModal();dlg.scrollTop=0;history.replaceState(null,'','#'+id);
    }).catch(function(){location.hash='';count.textContent='The code did not load. Check your connection and try again.'});
  }
  function code(r){return 'import pandas as pd\nimport numpy as np\nimport seaborn as sns\nimport matplotlib.pyplot as plt\n\n'+r.code}
  items.forEach(function(x){x.querySelector('button').addEventListener('click',function(){show(x.id)})});
  $('ckClose').addEventListener('click',function(){dlg.close()});
  dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});
  dlg.addEventListener('close',function(){history.replaceState(null,'',location.pathname+location.search)});
  $('ckCopy').addEventListener('click',function(){
    if(!open)return;
    if(!window.TOOL_PREMIUM)dlg.close(); // a modal dialog would sit on top of the plan notice
    if(!requirePremium())return;
    var b=this;navigator.clipboard.writeText(code(open)).then(function(){b.firstChild.textContent='Copied'});
  });
  if(location.hash)show(location.hash.slice(1));
  window.addEventListener('hashchange',function(){if(location.hash)show(location.hash.slice(1))});
  draw();
})();
'''


def card(r):
    return (f'<li class="ck-item" id="{r["id"]}" data-q="{r["question"]}" data-d="{r["dataset"]}" data-c="{r["chart"]}" '
            f'data-k="{e(" ".join(r["columns"]).lower())}"><button type="button" aria-haspopup="dialog">'
            f'<span class="ck-pic"><img src="/assets/images/cookbook/{r["id"]}.webp" alt="" width="{r["size"][0]}" height="{r["size"][1]}" loading="lazy" decoding="async"></span>'
            f'<span class="ck-t">{e(r["title"])}</span><span class="ck-s">{e(r["shows"])}</span>'
            f'<span class="ck-m">{CHARTS[r["chart"]]}, {e(name(r["dataset"]))}</span></button></li>')


def body(R):
    sets = sorted({r['dataset'] for r in R}, key=name)
    charts = sorted({r['chart'] for r in R}, key=CHARTS.get)
    qs = '<button type="button" data-v="" aria-pressed="true">Show all</button>' + ''.join(
        f'<button type="button" data-v="{k}" aria-pressed="false">{e(v)}</button>' for k, v in QUESTIONS)
    guide = ''.join(f'<div><dt>{a}</dt><dd>{b}</dd><dd>{c}</dd></div>' for a, b, c in GUIDE)
    return f'''<main class="ck" id="main">
<h1>Visualization Cookbook</h1>
<p class="ck-lede">{len(R)} charts for survey and programme data, each with the Python that draws it. Find the one that answers your question, then change the column names to yours.</p>
<p class="ck-note">The data in the pictures is simulated and comes from <a href="/premium-tools/devdata-practice.html">DevData Practice</a>, so you can run every recipe before you try it on your own survey. Reading the recipes and the code is free. The copy button is part of the <a href="/premium.html#detail-professional">Professional plan</a>.</p>
<section class="ck-find" aria-label="Find a chart">
<fieldset class="ck-qs"><legend>What do you want to know?</legend>{qs}</fieldset>
<div class="ck-row">
<label class="ck-w">Search<input type="search" id="ckSearch" placeholder="wage, stunting, trust" autocomplete="off"></label>
<label>Dataset<select id="ckSet"><option value="">All datasets</option>{''.join(f'<option value="{k}">{e(name(k))}</option>' for k in sets)}</select></label>
<label>Chart<select id="ckChart"><option value="">All charts</option>{''.join(f'<option value="{k}">{CHARTS[k]}</option>' for k in charts)}</select></label>
<p class="ck-count" id="ckCount" role="status">{len(R)} charts</p>
</div>
<ul class="ck-grid">
{chr(10).join(card(r) for r in R)}
</ul>
<button type="button" class="ck-more" id="ckMore" hidden>Show all {len(R)} charts</button>
<p class="ck-none" id="ckNone" hidden>No chart matches. Clear the search or choose another question.</p>
</section>
<section class="ck-guide" id="guide">
<h2>Which chart to use</h2>
<p class="ck-note">Decide what you want to say first, and pick the chart that says it. Give the reader something to compare each number with, such as a target, a threshold or last year. The advice draws on <a href="https://www.chartosaur.com/playbook" target="_blank" rel="noopener">Chartosaur's Present with Data Playbook</a>.</p>
<dl>{guide}</dl>
</section>
</main>
<dialog class="ck-dlg" id="ckDialog" aria-labelledby="ckName">
<div class="ck-top"><h2 id="ckName">Recipe</h2><button type="button" class="ck-b" id="ckClose">Close</button></div>
<div class="ck-two"><div><img id="ckImg" src="/assets/images/cookbook/{R[0]["id"]}.webp" alt="" width="{R[0]["size"][0]}" height="{R[0]["size"][1]}" loading="lazy">
<h3>What it shows</h3><p id="ckShows"></p><h3>When you draw it</h3><p id="ckTip"></p><h3>Columns it uses</h3><p><code id="ckCols"></code> from <code id="ckFile"></code></p></div>
<div><pre tabindex="0" aria-label="Python code"><code id="ckCode"></code></pre><button type="button" class="ck-b ck-copy" id="ckCopy">Copy the code</button></div></div>
</dialog>
<script>{JS}</script>
'''


def build():
    R = json.loads(DATA.read_text(encoding='utf-8'))
    s = PAGE.read_text(encoding='utf-8')
    s = re.sub(r'<style>.*?</style>', lambda m: f'<style>{CSS}</style>', s, count=1, flags=re.S)
    s = re.sub(r'<link rel="stylesheet" href="/css/premium-shell\.css[^>]*>\n?', '', s)
    a = s.index('<body')
    b = s.index('<!-- ImpactMojo auth + premium')
    return s[:a] + '<body>\n' + body(R) + s[b:], R


def main():
    page, R = build()
    bad = []
    ids = [r['id'] for r in R]
    bad += [f'repeated id {i}' for i in set(ids) if ids.count(i) > 1]
    for r in R:
        p = PICS / (r['id'] + '.webp')
        if not p.exists():
            bad.append(f'no picture for {r["id"]}')
        elif webp_size(p) != r['size']:
            bad.append(f'{r["id"]}: picture is {webp_size(p)}, data says {r["size"]}')
    bad += [f'picture with no recipe: {p.name}' for p in PICS.glob('*') if p.stem not in ids]
    if '--check' in sys.argv:
        if page != PAGE.read_text(encoding='utf-8'):
            bad.append('premium-tools/viz-cookbook.html is stale. Run python3 scripts/build-viz-cookbook.py')
    elif not bad:
        PAGE.write_text(page, encoding='utf-8')
    if bad:
        print('FAIL\n  ' + '\n  '.join(bad))
        return 1
    print(f'PASS - {len(R)} recipes, each with its picture')
    return 0


if __name__ == '__main__':
    sys.exit(main())
