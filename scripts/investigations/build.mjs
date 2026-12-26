import fs from 'fs'; import crypto from 'crypto'; import {createRequire} from 'module';
import c1 from './cases-1.mjs'; import c2 from './cases-2.mjs';
const R=new URL('../../',import.meta.url).pathname, I=createRequire(import.meta.url)('../../js/investigations.js'), {esc,f,M,V,D}=I;
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(R+p)).digest('hex').slice(0,8);
const A=p=>`/${p}?v=${md5(p)}`;
// Writes DataNotes/ from the cases in cases-1.mjs and cases-2.mjs.
//   node scripts/investigations/build.mjs [--check]
// --check ignores the share block (build-social-tags.py owns it) and ?v= stamps.
const CHECK=process.argv.includes('--check'), stale=[];
const plain=s=>s.replace(/<!-- share:start -->[\s\S]*?<!-- share:end -->/g,'').replace(/"image"\s*:\s*"[^"]*"/g,'').replace(/\?v=[0-9a-f]+/g,'');
const put=(p,s)=>{let old='';try{old=fs.readFileSync(R+p,'utf8')}catch{}
  if(CHECK){if(plain(old)!==plain(s))stale.push(p);return}
  const keep=old.match(/<!-- share:start -->[\s\S]*?<!-- share:end -->/);
  fs.writeFileSync(R+p,keep?s.replace(/<!-- share:start -->[\s\S]*?<!-- share:end -->/,()=>keep[0]):s)};
const cases=[...c1,...c2], CONTACT='/about.html?topic=DataDive#contact';
const orig=s=>{try{return fs.readFileSync(R+`DataNotes/${s}.html`,'utf8')}catch{return ''}};
const day=d=>{const [y,m,x]=d.split('-');return `${+x} ${['January','February','March','April','May','June','July','August','September','October','November','December'][m-1]} ${y}`};
const text=s=>String(s).split('<').map((x,i)=>i?x.slice(x.indexOf('>')+1):x).join('');
function clip(s){ if(s.length<=160) return s; const m=s.match(/[^.]+\.(?=\s|$)/g)||[]; let o=''; for(const x of m){ if((o+x).length>165) break; o+=x;} return (o||s.slice(0,157).replace(/\s\S*$/,'')+'…').trim(); }
function head(o){
  const u=`https://www.impactmojo.in/datanotes/${o.path}`, img=o.img||(orig('index').match(/og:image" content="([^"]+)/)||[])[1]||'https://www.impactmojo.in/assets/images/ImpactMojo%20Logo.png', t=esc(o.title+' | ImpactMojo'), d=esc(o.desc);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">

<!-- Google Analytics -->
<script async src="${A('js/ga-load.js')}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('consent','default',{analytics_storage:(function(){try{var v=localStorage.getItem('im-analytics-consent');if(v==='granted'||v==='denied')return v;if(localStorage.getItem('cookieConsent')==='true')return 'granted'}catch(e){}return 'denied'})(),ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  gtag('config', 'G-JRCMEB9TBW');
</script>

<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="index, follow">
<title>${t}</title>
<!-- share:start -->
<link rel="canonical" href="${u}">
<meta name="description" content="${d}">
<meta property="og:type" content="${o.path?'article':'website'}">
<meta property="og:site_name" content="ImpactMojo">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${u}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(o.title)}, Investigations, ImpactMojo">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="${img}">
<!-- share:end -->
<link href="/assets/images/favicon.png" rel="icon" type="image/png">
<link href="/assets/images/favicon-32x32.png" rel="icon" sizes="32x32" type="image/png">
<link href="/assets/images/apple-touch-icon.png" rel="apple-touch-icon">
<link href="/manifest.json" rel="manifest">
<meta name="theme-color" content="#0EA5E9">
${(o.ld||[]).map(x=>`<script type="application/ld+json">\n${JSON.stringify(x,null,1)}\n</script>`).join('\n')}
<link rel="stylesheet" href="${A('css/fonts.css')}">
<link rel="stylesheet" href="${A('css/site-chrome.css')}">
<link rel="stylesheet" href="${A('css/landing.css')}">
<link rel="stylesheet" href="${A('css/investigations.css')}">
</head>
<body class="lp">
<nav aria-label="Skip links"><a href="#main-content" class="skip-link">Skip to content</a></nav>
<main class="page iv" id="main-content">
`;}
const foot=()=>`</main>
<script src="${A('js/investigations.js')}" defer></script>
<script src="${A('js/planes.js')}" defer></script>
<script src="${A('js/translate-sarvam.js')}" defer></script>
<script src="/js/vendor/supabase-js-2.114.0.js" defer></script>
<script src="${A('js/state-manager.js')}" defer></script>
<script src="${A('js/config.js')}" defer></script>
<script src="${A('js/auth.js')}" defer></script>
<script src="${A('js/theme.js')}"></script>
<script src="${A('js/site-chrome.js')}" defer></script>
</body>
</html>
`;
function table(c,r){return `<div class="iv-tab" tabindex="0" role="region" aria-label="Table"><table><thead><tr>${c.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr>${x.map((y,i)=>i?`<td>${esc(y)}</td>`:`<th scope="row">${esc(y)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
const unit={p0:'per cent',p1:'per cent',p2:'per cent',inr:'rupees',cr:'crore rupees',lcr:'lakh crore rupees',lakh:'lakh',usd:'billion US dollars',usd1:'billion US dollars',s0:'seats'};
function chart(c){ // returns html, table, csv rows [item, measure, value]
  const k=c.f||'d1', F=v=>f(v,k);
  if(c.k==='bars') return {h:I.bars(c),t:[['',c.vh||'Value'],c.rows.map(r=>[r.l+(r.n?` (${r.n})`:''),F(r.v)])],d:c.rows.map(r=>[r.l+(r.n?` (${r.n})`:''),c.h,r.v])};
  if(c.k==='pairs') return {h:I.pairs(c),t:[['',c.al,c.bl],c.rows.map(r=>[r.l,F(r.a),F(r.b)])],d:c.rows.flatMap(r=>[[r.l,c.al,r.a],[r.l,c.bl,r.b]])};
  if(c.k==='split') return {h:I.split(c),t:[['','Amount'],c.rows.map(r=>[r.l,F(r.v)])],d:c.rows.map(r=>[r.l,c.h,r.v])};
  if(c.k==='hundred') return {h:I.hundred(c),t:[c.tbl.c,c.tbl.r],d:c.tbl.r.flatMap(r=>r.slice(1).map((v,i)=>[r[0],c.tbl.c[i+1],v.replace(/,/g,'')])),u:''};
  if(c.k==='line') return {h:I.line(c),t:[['',...c.series.map(s=>s.n)],c.x.map((x,i)=>[x,...c.series.map(s=>F(s.v[i]))])],d:c.x.flatMap((x,i)=>c.series.map(s=>[x,s.n,s.v[i]]))};
  if(c.k==='scatter') return {h:I.scatter(c),t:[c.cols,c.pts.map(p=>[p.l,f(p.x,'n'),f(p.y,'d2')])],d:c.pts.flatMap(p=>[[p.l,c.cols[1],p.x],[p.l,c.cols[2],p.y]]),u:''};
  if(c.k==='two'){const m=o=>o.rows.map(r=>({l:r[0],v:r[1],t:r[2]||'a'}));return {h:`<div class="iv-duo">${[c.a,c.b].map(o=>`<div><h3>${o.t}</h3>${I.bars({rows:m(o),max:o.max,f:o.f})}</div>`).join('')}</div>`,t:[['','Paise'],[...c.a.rows.map(r=>[c.a.t+': '+r[0],String(r[1])]),...c.b.rows.map(r=>[c.b.t+': '+r[0],String(r[1])])]],d:[c.a,c.b].flatMap(o=>o.rows.map(r=>[r[0],o.t,r[1]])),u:'paise in the rupee'};}
  throw c.k;
}
const q=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const pc=(v,a,b)=>Math.max(0,Math.min(100,100*(v-a)/(b-a)));
const edge=x=>x<14?' class="$ e-l"':x>86?' class="$ e-r"':' class="$"';
function guess(c){const g=c.guess,x=pc(g.a,g.min,g.max);
  return `<div class="iv-guess" data-answer="${g.a}" data-f="${g.f}">
<h2 id="g-h">${esc(g.q)}</h2>
<form hidden><input type="range" id="g-r" aria-labelledby="g-h" min="${g.min}" max="${g.max}" step="${g.step}" value="${g.start}"><p class="iv-ends" aria-hidden="true"><span>${f(g.min,g.f)}</span><span>${f(g.max,g.f)}</span></p><output for="g-r">${f(g.start,g.f)}</output><button type="submit">Check my guess</button></form>
<div class="iv-rail" aria-hidden="true"><span class="iv-you" hidden><b>You</b></span><span${edge(x).split('$').join('iv-real')} style="left:${x.toFixed(2)}%"><b>${f(g.a,g.f)}</b></span></div>
<p class="iv-ends" aria-hidden="true"><span>${f(g.min,g.f)}</span><span>${f(g.max,g.f)}</span></p>
<div class="iv-answer"><p class="iv-yours"></p><p>${esc(g.ans)}</p></div></div>`;}
function model(c){const m=M[c.slug],s={};m.c.forEach(x=>s[x.id]='k' in x?!!x.v:x.v);
  const ctl=m.c.map(x=>x.o?`<label for="m-${x.id}">${esc(x.l)}<select id="m-${x.id}" name="${x.id}">${x.o.map(o=>`<option value="${o[0]}"${o[0]===x.v?' selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`
    :x.r?`<label for="m-${x.id}">${esc(x.l)} <output for="m-${x.id}" data-for="${x.id}">${x.v}${x.u}</output><input type="range" id="m-${x.id}" name="${x.id}" min="${x.r[0]}" max="${x.r[1]}" step="${x.r[2]}" value="${x.v}"></label>`
    :`<label class="iv-chk" for="m-${x.id}"><input type="checkbox" id="m-${x.id}" name="${x.id}"${x.v?' checked':''}><span>${esc(x.l)}</span></label>`).join('\n');
  return `<section class="iv-model" data-model="${c.slug}" aria-labelledby="m-h"><div><h2 id="m-h">${esc(c.model.h)}</h2><p>${esc(c.model.p)}</p><form hidden>${ctl}</form></div><div class="iv-out">${m.run(s)}</div><p class="iv-live iv-sr" aria-live="polite"></p></section>`;}
fs.mkdirSync(R+'DataNotes/data',{recursive:true});
const order=cases.slice().sort((a,b)=>b.date.localeCompare(a.date));
order.forEach((c,i)=>{
  const o=orig(c.slug), img=(o.match(/og:image" content="([^"]+)/)||[])[1], nx=order[(i+1)%order.length], cl=c.claim; let csv=[['chart','item','measure','value','unit','source']];
  const steps=c.steps.map(s=>{const tx=`<div class="iv-tx"><h2>${esc(s.h)}</h2>${s.p.map(p=>`<p>${esc(p)}</p>`).join('')}</div>`; if(!s.f) return `<section class="iv-step iv-text">${tx}</section>`;
    const r=chart(s.f); r.d.forEach(d=>csv.push([s.f.h,...d,r.u??(unit[s.f.f]||''),text(s.f.src)]));
    return `<section class="iv-step iv-${s.lay}">${tx}<figure class="iv-fig"><figcaption>${esc(s.f.h)}</figcaption>${r.h}<p class="iv-src">Source: ${esc(s.f.src)}</p><details><summary>See the figures as a table</summary>${table(...r.t)}</details></figure></section>`;}).join('\n');
  put(`DataNotes/data/${c.slug}.csv`,'\ufeff'+csv.map(r=>r.map(q).join(',')).join('\n')+'\n');
  const url=`https://www.impactmojo.in/datanotes/${c.slug}.html`, logo='https://www.impactmojo.in/assets/images/ImpactMojo%20Logo.png', desc=clip(c.lede);
  const ld=[{'@context':'https://schema.org','@type':'Article',headline:c.q,description:desc,image:img||logo,author:{'@type':'Organization',name:'ImpactMojo Data'},publisher:{'@type':'Organization',name:'ImpactMojo',logo:{'@type':'ImageObject',url:logo}},datePublished:c.date,...(c.upd?{dateModified:'2026-12-25'}:{}),mainEntityOfPage:url,isAccessibleForFree:true},
    {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'ImpactMojo',item:'https://www.impactmojo.in/'},{'@type':'ListItem',position:2,name:'Investigations',item:'https://www.impactmojo.in/datanotes/'},{'@type':'ListItem',position:3,name:c.q}]}];
  const link=(u,t)=>`<a href="${esc(u)}"${/^http/.test(u)?' rel="noopener"':''}>${esc(t)}</a>`;
  put(`DataNotes/${c.slug}.html`, head({path:c.slug+'.html',title:c.q,desc,img,ld})+
`<div class="hero iv-hero"><div><p class="iv-back"><a href="/DataNotes/">All investigations</a></p><h1>${esc(c.q)}</h1>
<p class="lede">${esc(c.lede)}</p>
<p class="note">${c.country}. ${c.subject}. ${day(c.date)}${c.upd?', updated 25 December 2026':''}.</p></div></div>

<section class="iv-claim iv-solid t-${c.tone}" aria-label="The claim, and your guess"><div><p class="iv-tag">The claim</p>${cl.quote?`<blockquote cite="${esc(cl.url)}">“${esc(cl.t)}”</blockquote>`:`<p class="iv-says">${esc(cl.t)}</p>`}<p class="iv-by">${link(cl.url,cl.who)}</p>${cl.more?`<p class="iv-more">${esc(cl.more)}</p>`:''}</div>
${guess(c)}</section>

${steps}

${model(c)}

<section class="iv-verdict iv-solid t-${c.v}" aria-labelledby="v-h"><div><h2 id="v-h">${I.mark(c.v)}<span>${V[c.v]}</span></h2><p class="iv-sum">${esc(c.verdict)}</p><p class="iv-recall" hidden></p></div><div><h3>What the data cannot show</h3><ul>${c.limits.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></section>

<section class="iv-end"><div><h2>Take the data</h2><p>Every figure in the charts above, in one file, with the source of each.</p><p><a class="iv-dl" href="/DataNotes/data/${c.slug}.csv" download>Download the data (CSV)</a></p></div><div><h2>Sources</h2><ul class="iv-srcs">${c.sources.map(x=>`<li>${link(x[1],x[0])}. ${esc(x[2])}</li>`).join('')}</ul></div></section>

<section class="iv-on"><div><h2>Read further</h2><ul>${c.rel.map(x=>`<li><a href="${x[0]}">${esc(x[1])}</a></li>`).join('')}<li><a href="${CONTACT}">Suggest a claim to check</a></li></ul></div><a class="iv-next iv-solid t-${nx.tone}" href="/DataNotes/${nx.slug}.html"><span>Next investigation</span><b>${esc(nx.q)}</b></a></section>
`+foot());
});
/* landing */
function house(total,on){ // seats in rows of a half circle, marked from the left
  const rows=14,r0=95,dr=14.6,rad=[...Array(rows)].map((_,i)=>r0+i*dr),sum=rad.reduce((a,b)=>a+b),n=rad.map(r=>Math.floor(total*r/sum));let left=total-n.reduce((a,b)=>a+b);for(let i=rows-1;left>0;i=(i-1+rows)%rows,left--)n[i]++;
  const p=[];rad.forEach((r,i)=>{for(let j=0;j<n[i];j++){const a=Math.PI*(1-j/(n[i]-1));p.push([a,300+r*Math.cos(a),296-r*Math.sin(a)])}});p.sort((a,b)=>b[0]-a[0]);
  const d=s=>s.map(x=>`M${x[1].toFixed(0)} ${x[2].toFixed(0)}h0`).join('');
  return `<svg viewBox="0 0 600 306" aria-hidden="true" focusable="false"><path class="iv-seat" d="${d(p.slice(on))}"/><path class="iv-seat on" d="${d(p.slice(0,on))}"/></svg>`;}
const L=order.find(c=>c.slug==='who-gains-under-each-delimitation-rule'), rest=[L,...order.filter(c=>c!==L)], uniq=k=>[...new Set(rest.map(c=>c[k]))].sort();
const row=c=>{const k=c.card;return `<li class="iv-case v-${c.v}" data-v="${c.v}" data-c="${c.country}" data-s="${c.subject}"><p class="iv-vd">${I.mark(c.v)}<span>${V[c.v]}</span></p><div><h3><a href="/DataNotes/${c.slug}.html">${esc(c.q)}</a></h3><p>${esc(c.lede.match(/^.*?[.!](?=\s[A-Z₹0-9]|$)/)[0])}</p><p class="iv-meta">${c.country} · ${c.subject}</p></div><div><dl class="iv-vs"><div><dt>${esc(k[0])}</dt><dd>${esc(k[1])}</dd></div><div><dt>${esc(k[2])}</dt><dd>${esc(k[3])}</dd></div></dl><p class="iv-of">${esc(k[4])}</p></div></li>`};
const desc='Claims about public life in South Asia, checked against the data. Guess the answer, follow the evidence, change an assumption and read the verdict.';
put('DataNotes/index.html', head({path:'',title:'Investigations',desc,ld:[{'@context':'https://schema.org','@type':'CollectionPage',name:'Investigations',description:desc,url:'https://www.impactmojo.in/datanotes/',isPartOf:{'@type':'WebSite',name:'ImpactMojo',url:'https://www.impactmojo.in/'},mainEntity:{'@type':'ItemList',numberOfItems:rest.length,itemListElement:rest.map((c,i)=>({'@type':'ListItem',position:i+1,url:`https://www.impactmojo.in/datanotes/${c.slug}.html`,name:c.q}))}},{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'ImpactMojo',item:'https://www.impactmojo.in/'},{'@type':'ListItem',position:2,name:'Investigations'}]}]})+
`<div class="hero iv-hero"><div><h1>Investigations</h1>
<p class="lede">Someone says that women’s work has doubled, or that the rolls lost only the dead. Each case here takes one claim about South Asia, follows it to the data and gives a verdict. You can guess the answer first, and change an assumption to see whether the verdict survives.</p></div></div>

<section class="iv-lead iv-solid t-blue" aria-labelledby="l-h"><div><h2 id="l-h"><a href="/DataNotes/${L.slug}.html">${esc(L.q)}</a></h2>
<p>The Union Home Minister told the Lok Sabha that raising it from 543 seats to 816 would leave the five southern states with their share. The law passed in December does that. If seats followed population, the same states would lose 37 of them.</p>
<p class="iv-vd">${I.mark(L.v)}<span>Verdict: ${V[L.v].toLowerCase()}</span></p>
<p><a class="iv-go" href="/DataNotes/${L.slug}.html">Follow the evidence</a></p></div>
<figure class="iv-lead-fig"><div>${house(824,195)}<b>195 seats</b><span>of 824 for the southern states under the 2026 Act, or 23.7%</span></div><div>${house(816,158)}<b>158 seats</b><span>of 816 if seats followed projected 2026 population, or 19.4%</span></div><figcaption>Each dot is one seat. The marked seats belong to Andhra Pradesh, Karnataka, Kerala, Tamil Nadu and Telangana. Source: House of the People.</figcaption></figure></section>

<section class="iv-list" aria-labelledby="c-h"><h2 id="c-h">All the cases</h2>
<form class="iv-filter" hidden><fieldset><legend>Verdict</legend><button type="button" data-v="" aria-pressed="true">All</button>${Object.entries(V).map(([k,v])=>`<button type="button" data-v="${k}" aria-pressed="false">${I.mark(k)}${v}</button>`).join('')}</fieldset>
<div class="iv-sel"><label for="f-c">Country<select id="f-c" name="c"><option value="">All countries</option>${uniq('country').map(x=>`<option>${x}</option>`).join('')}</select></label><label for="f-s">Subject<select id="f-s" name="s"><option value="">All subjects</option>${uniq('subject').map(x=>`<option>${x}</option>`).join('')}</select></label></div></form>
<p class="iv-count" aria-live="polite"></p>
<ul class="iv-rows">${rest.map(row).join('\n')}</ul>
<button type="button" class="iv-all"></button>
<div class="iv-none" hidden><p>No case matches all three choices. <button type="button">Show every case</button></p></div></section>

<section class="iv-how" aria-labelledby="h-h"><h2 id="h-h">What the verdicts mean</h2>
<div><h3>${I.mark('holds')}${V.holds}</h3><p>The claim agrees with the best public data, on any reasonable reading.</p></div>
<div><h3>${I.mark('partly')}${V.partly}</h3><p>It is right for some years, places or definitions, and wrong for others.</p></div>
<div><h3>${I.mark('no')}${V.no}</h3><p>The data say something different, or the evidence behind it is too thin.</p></div>
<div><h3>${I.mark('unknown')}${V.unknown}</h3><p>The figure needed to settle it has not been published.</p></div>
<p><a href="${CONTACT}">Suggest a claim to check</a></p></section>
`+foot());
if(stale.length){console.error('FAIL: stale: '+stale.join(', ')+'\nRun: node scripts/investigations/build.mjs');process.exit(1)}
console.log('PASS: '+rest.length+' investigations');
