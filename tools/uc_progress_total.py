import sys
R=[
("""<th style="text-align:right;font-weight:600;padding:2px 4px;color:#fb923c">Участок 2<br><small style="font-weight:400">сделано / смета</small></th></tr>`""",
 """<th style="text-align:right;font-weight:600;padding:2px 4px;color:#fb923c">Участок 2<br><small style="font-weight:400">сделано / смета</small></th><th style="text-align:right;font-weight:700;padding:2px 4px;background:rgba(127,127,127,.14)">Итого 1+2<br><small style="font-weight:400">факт / смета</small></th></tr>`"""),
("""${cell(fn(1),SM[1][k])}${cell(fn(2),SM[2][k])}</tr>`""",
 """${cell(fn(1),SM[1][k])}${cell(fn(2),SM[2][k])}${cell(Math.round((fn(1)+fn(2))*10)/10,Math.round((SM[1][k]+SM[2][k])*10)/10).replace('<td style="','<td style="background:rgba(127,127,127,.14);')}</tr>`"""),
("""const t1=tot(1),t2=tot(2);""",
 """const t1=tot(1),t2=tot(2),t12=(()=>{const S1=SM[1],S2=SM[2],a=(f,T)=>pc(c(1,f)+c(2,f),T),op=S1.op+S2.op,it=[a(p=>wdone(p,1),op),a(p=>wdone(p,2),op),a(p=>wdone(p,3),op),a(p=>p.done,op),a(p=>wdone(p,12),S1.k1+S1.k2+S2.k1+S2.k2),pc(lm(1)+lm(2),S1.lum+S2.lum),pc(SL[1]+SL[2],S1.sip+S2.sip)];return it.reduce((x,y)=>x+y,0)/it.length})();"""),
("""<b style="color:#fb923c">${f1(t2)}%</b></span></summary>`""",
 """<b style="color:#fb923c">${f1(t2)}%</b> · итого — <b>${f1(t12)}%</b></span></summary>`"""),
("""<b>${f1(t2)}%</b></div>${bar(t2,'#f97316')}`""",
 """<b>${f1(t2)}%</b></div>${bar(t2,'#f97316')}<div style="display:flex;justify-content:space-between"><span><b>Итого, участки 1 + 2</b> <small style="opacity:.7">(${U[1].length+U[2].length} оп.)</small></span><b>${f1(t12)}%</b></div>${bar(t12,'#a78bfa')}`"""),
]
for fn in sys.argv[1:]:
  s=open(fn,encoding='utf-8').read()
  if 'function hwUcH' not in s: print(fn,'no');continue
  for a,b in R:
    assert s.count(a)==1,(fn,a[:50]); s=s.replace(a,b)
  open(fn,'w',encoding='utf-8').write(s);print(fn,'ok')
