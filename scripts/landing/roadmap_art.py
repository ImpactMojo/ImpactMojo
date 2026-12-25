"""One small drawing for each plan on roadmap.html, keyed as in data/roadmap.json."""

W='#fffaf0'
def ic(bg,s): return f'<svg viewBox="0 0 120 80" aria-hidden="true" focusable="false"><rect width="120" height="80" fill="{bg}"/>{s}</svg>'
ln=lambda d,c=W,w=3,x='':f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {x}/>'
rc=lambda x,y,w,h,f,q=0:f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{q}" fill="{f}"/>'
ci=lambda x,y,r,f:f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>'
P={'video':ic('#7b1e2b',rc(26,18,68,44,W,2)+f'<path d="M52 29v22l19 -11z" fill="#7b1e2b"/>'),
'team':ic('#1f4a4c',''.join(rc(24,20+i*14,w,8,c) for i,(w,c) in enumerate(((64,'#e9b44c'),(48,W),(72,W),(30,'#8fb8ca'))))),
'decks':ic('#33363d',''.join(rc(30+i*8,16+i*7,46,30,c,2) for i,c in enumerate(('#8fb8ca','#e9b44c',W)))+ln('M54 40h28M54 48h18','#33363d')),
'case':ic('#2f5d43',''.join(rc(22+i*27,22+(i%2)*6,22,34,W,1)+rc(26+i*27,28+(i%2)*6,14,3,'#2f5d43')+rc(26+i*27,34+(i%2)*6,10,3,'#e9b44c') for i in range(3))),
'people':ic('#4a2f5c',ln('M36 40L60 24L84 40L60 58z','#e9b44c',2)+''.join(ci(x,y,8,W) for x,y in((36,40),(60,24),(84,40),(60,58)))),
'listen':ic('#1f3f5c','<text x="22" y="54" font-size="38" font-weight="700" fill="#fffaf0" font-family="Noto Sans Devanagari,serif">अ</text>'+''.join(ln(f'M{66+i*8} {40-h}v{2*h}','#e9b44c',4) for i,h in enumerate((6,14,20,10,16)))),
'scan':ic('#5c4a1f',rc(38,14,44,54,W,1)+''.join(ln(f'M45 {24+i*8}h{30-(i%2)*8}','#8c8a82',2) for i in range(5))+ln('M28 42h64','#e9b44c',3)),
'mic':ic('#1f4a4c',rc(30,18,14,28,W,7)+ln('M24 36a13 13 0 0 0 26 0M37 50v10')+ln('M62 26h34M62 36h26M62 46h30','#e9b44c')),
'lang':ic('#7b1e2b',''.join(f'<text x="{x}" y="{y}" font-size="22" font-weight="700" fill="{f}">{t}</text>' for x,y,t,f in((18,36,'हि',W),(50,36,'த','#e9b44c'),(82,36,'ক',W),(34,66,'తె','#e9b44c'),(68,66,'मरा',W)))),
'ask':ic('#33363d',rc(20,16,52,26,W,3)+ln('M28 25h34M28 33h22','#33363d',2.5)+rc(46,48,54,20,'#e9b44c',3)+ln('M54 58h36','#33363d',2.5)),
'eval':ic('#2f5d43',rc(26,16,30,48,W,1)+rc(60,16,30,48,'#e9b44c',1)+ln('M32 52l7 -10l6 5l7 -14','#2f5d43')+ln('M66 28h18M66 36h18M66 44h10','#2f5d43',2.5)),
'cohort':ic('#1f3f5c',''.join(ci(60+30*c,40+20*s,7,f) for c,s,f in((1,0,W),(.31,.95,'#e9b44c'),(-.81,.59,W),(-.81,-.59,W),(.31,-.95,W)))+ln('M52 40l6 6l11 -12','#e9b44c')),
'sand':ic('#4a2f5c',ln('M24 62V18M24 62h72',W,2)+''.join(ci(34+i*7,56-h,3.4,'#e9b44c') for i,h in enumerate((4,10,7,17,22,19,30,34)))+ln('M30 58L88 20',W,2)),
'grant':ic('#5c4a1f',rc(22,20,20,14,W)+rc(50,20,20,14,W)+rc(78,20,20,14,W)+ln('M42 27h8M70 27h8','#e9b44c')+rc(36,46,48,18,'#e9b44c',1)+ln('M43 53h34M43 58h22','#5c4a1f',2))}
