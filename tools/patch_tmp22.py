# Иль, 11.12.2026: работа 22 «Подключён к временной линии освещения» (светильник) + статистика
FILES=['redaktor.html','montazh.html','uchastki.html','prosmotr.html','zamechaniya.html','zamechaniya-prosmotr.html']
def rep(s,a,b,n=1):
    c=s.count(a)
    if c!=n: raise SystemExit(f'{a[:70]!r}: {c} != {n}')
    return s.replace(a,b)
for f in FILES:
    s=open(f,encoding='utf-8').read()
    if '"Подключён к временной линии"' in s: print(f,'already'); continue
    s=rep(s,'[21, "Установлена табличка"], [17','[21, "Установлена табличка"], [22, "Подключён к временной линии"], [17')
    s=rep(s,"21:'Табличка', 17:","21:'Табличка', 22:'Врем. линия', 17:")
    if f=='montazh.html': s=rep(s,"CW=[14,20,11,12,5,6,21]","CW=[14,20,11,12,5,6,21,22]")
    a="+ln('Светильников подключено к СИП',"
    if s.count(a)==1:
        s=rep(s,a,"+ln('Светильников подключено к временной линии',B.reduce((t,p)=>t+(wdone(p,22)?(+p.kr==2?2:1):0),0),CFG.LUM,'#0284c7').replace('</span>',` <small style=\"color:#555\">(сейчас только на временной: ${B.reduce((t,p)=>t+(wdone(p,22)&&!wdone(p,17)&&!wdone(p,18)?(+p.kr==2?2:1):0),0)})</small></span>`)"+a)
    else: print(f,'no stats block', s.count(a))
    open(f,'w',encoding='utf-8').write(s); print(f,'ok')
