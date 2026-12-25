"""The square pictures beside each flagship course, drawn as inline SVG."""
import math
def r(x,y,w,h,f,q=0,e=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{q}" fill="{f}" {e}/>'
def c(x,y,q,f,e=''): return f'<circle cx="{x}" cy="{y}" r="{q}" fill="{f}" {e}/>'
def l(d,s,w=5,e=''): return f'<path d="{d}" fill="none" stroke="{s}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {e}/>'
def p(d,f): return f'<path d="{d}" fill="{f}"/>'
W='#fffaf0'
def poly(n,q,cx=50,cy=50): return [(cx+q*math.sin(2*math.pi*i/n),cy-q*math.cos(2*math.pi*i/n)) for i in range(n)]
def person(x,y,f,s=1): return c(x,y,6*s,f)+p(f'M{x-9*s} {y+24*s}q0 {-16*s} {9*s} {-16*s}t{9*s} {16*s}z',f)
D='stroke-dasharray="1 9"'
M={
'devecon':('#1f4e5f',l('M18 82L84 16',W,3,'stroke-dasharray="5 6" opacity=".7"')+l('M18 80C52 76 40 34 84 26','#ffb703',7)+c(31,74,6,'#fb8500')+c(71,29,6,'#fb8500')),
'pubpol':('#7b2d26',p('M14 36L50 16L86 36z','#ffd166')+''.join(r(x,42,10,30,W) for x in(20,38,56,72))+r(14,76,72,8,'#ffd166')),
'pubchoice':('#264653',r(20,48,60,36,'#e9c46a',3)+r(36,54,28,5,'#264653')+p('M38 16h24v34h-24z',W)+l('M43 30l5 6l9 -12','#e76f51',5)),
'livelihoods':('#386641',p('M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in poly(5,34,50,53))+'z','#a7c957')+''.join(c(x,y,8,f) for (x,y),f in zip(poly(5,34,50,53),(W,'#ffb703','#e76f51','#8ecae6','#f2e8cf')))),
'social-protection':('#3d348b',p('M14 52A36 36 0 0 1 86 52z','#f7b801')+p('M38 52A12 34 0 0 1 62 52z','#f35b04')+l('M50 52v26a7 7 0 0 0 14 0',W,5)),
'esg':('#2a4d3e',c(50,50,32,'#d8f3dc')+p('M50 50L50 18A32 32 0 0 1 62 20.3z','#ff9f1c')+l('M58 16L74 8','#ff9f1c',3)),
'mel':('#0b525b',l('M22 34h50',W,4)+l('M72 40v26H22V40','#ffca3a',4,'stroke-dasharray="6 7"')+c(22,34,11,'#ff595e')+c(50,34,11,'#ffca3a')+c(78,34,11,'#8ac926')),
'causal':('#5f0f40',l('M14 66L46 58L86 22','#ffb703',7)+l('M46 58L86 48',W,5,'stroke-dasharray="6 8"')+l('M86 27v16','#fb8b24',4)+l('M46 14v72',W,2,'opacity=".5"')),
'dataviz':('#14213d',r(16,56,13,28,'#fca311')+r(35,42,13,42,'#e5e5e5')+r(54,50,13,34,'#fca311')+r(73,24,13,60,'#e5e5e5')+l('M22 44L42 28L60 36L80 12','#4cc9f0',4)),
'powerBI':('#3a2e00',''.join(l(f'M50 50L{x} {y}','#ffe08a',4) for x,y in((20,22),(80,22),(20,78),(80,78)))+r(35,36,30,28,'#f2c811',3)+''.join(r(x-11,y-9,22,18,W,3) for x,y in((20,22),(80,22),(20,78),(80,78)))),
'gender-mel':('#6a2c70',r(18,28,16,56,'#f9ed69')+r(42,52,16,32,'#f08a5d')+l('M76 16v68',W,4)+''.join(l(f'M76 {y}h{h}',W,3) for y,h in((18,10),(31,6),(44,10),(57,6),(70,10),(83,6)))),
'devai':('#1b263b',''.join(l(f'M22 {a}L50 {b}','#778da9',2)+l(f'M50 {b}L80 50','#778da9',2) for a in(28,50,72) for b in(20,40,60,80))+''.join(c(22,a,7,'#e0e1dd') for a in(28,50,72))+''.join(c(50,b,7,'#00b4d8') for b in(20,40,60,80))+c(80,50,9,'#ffb703')),
'llms':('#3c096c',''.join(r(x,y,w,11,f,3) for x,y,w,f in((14,22,20,W),(38,22,30,W),(14,41,36,'#ffd60a'),(54,41,16,W),(14,60,14,W),(32,60,26,W),(62,60,24,'#ff6d00')))+l('M14 82h8',W,4)),
'gender':('#9d0208',''.join(c(x,y,22,f,'style="mix-blend-mode:screen" opacity=".85"') for x,y,f in((38,40,'#ffba08'),(62,40,'#3a86ff'),(50,60,'#8338ec')))),
'nothing-about-us':('#023e8a',p('M12 80L60 44V80z','#ffb703')+p('M60 44h9v9h8v9h8v9h6v9H60z','#caf0f8')+l('M52 20a14 14 0 1 0 14 14',W,4)+c(46,12,5,W)+l('M46 20v12h12',W,4)),
'sel':('#e76f51',c(50,50,32,'#ffe8d6')+c(39,44,4,'#6b2d1a')+c(61,44,4,'#6b2d1a')+l('M37 58q13 13 26 0','#6b2d1a',4)),
'law':('#22333b',l('M50 18v62M34 82h32M20 30h60','#eae0d5',5)+l('M20 30L10 54h20zM80 30L70 54h20z','#c6ac8f',3)+p('M8 54h24a12 10 0 0 1 -24 0z','#ffb703')+p('M68 54h24a12 10 0 0 1 -24 0z','#ffb703')),
'poa':('#ff7b00',c(70,28,15,'#ffea00')+l('M24 88L50 24M42 88L66 32',W,4)+''.join(l(f'M{24+i*5.4:.0f} {80-i*13}L{45+i*4.8:.0f} {80-i*13}',W,3) for i in range(5))),
'social-movements':('#540b0e',r(12,18,30,24,'#fff3b0',2)+r(46,10,40,28,'#e09f3e',2)+l('M27 42v42M66 38v46',W,4)+l('M19 27h16M19 34h10','#540b0e',3)+l('M54 20h24M54 28h15','#540b0e',3)+''.join(c(x,82,8,'#9e2a2b') for x in(14,40,54,82))),
'gandhi':('#5a3e2b',c(42,46,28,'none','stroke="#f4a261" stroke-width="5"')+''.join(l(f'M42 46L{42+27*math.cos(a*math.pi/4):.1f} {46+27*math.sin(a*math.pi/4):.1f}','#f4a261',3) for a in range(8))+c(42,46,5,W)+l('M12 82h76M76 82V58',W,5)+l('M69 50L76 56L42 18',W,2)+c(76,56,6,'#e9c46a')),
'intervention':('#006d77',r(12,42,16,16,'#ffddd2')+l('M34 50h10m-5 -5l5 5l-5 5',W,3)+''.join(r(52+i*13,18+j*13,10,10,'#e29578' if (i+j)%4 else '#ffddd2') for i in range(3) for j in range(5))),
'media':('#212529',l('M14 30V16h14M72 16h14v14M86 70v14H72M28 84H14V70','#ffd60a',5)+person(50,40,W,1.3)),
'nvc-rj':('#4a4e69',''.join(c(x,y,8,f) for (x,y),f in zip(poly(8,32),('#f2e9e4','#c9ada7','#ffb4a2','#f2e9e4','#c9ada7','#ffb4a2','#f2e9e4','#c9ada7')))+c(50,50,7,'#ffd166')),
}
def svg(k): b,s=M[k]; return f'<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="{b}"/>{s}</svg>'
