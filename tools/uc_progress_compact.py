import sys
R=[("${over?'больше сметы на '+(Math.round((v-T)*10)/10).toLocaleString('ru-RU'):p.toLocaleString('ru-RU')+'%'}","${over?'+'+(Math.round((v-T)*10)/10).toLocaleString('ru-RU')+' к смете':p.toLocaleString('ru-RU')+'%'}"),
   ("""const cell=(v,T)=>{const over=v>T,p=T?Math.round(v/T*1000)/10:0;return `<td style="padding:2px 4px;""","""const cell=(v,T)=>{const over=v>T,p=T?Math.round(v/T*1000)/10:0;return `<td style="padding:2px 3px;"""),
   ("""+`<table style="width:100%;border-collapse:collapse;margin-top:4px">""","""+`<div style="overflow-x:auto;margin:0 -4px"><table style="width:100%;border-collapse:collapse;margin-top:4px;font-size:11px">"""),
   ("""+`</table>`
  +`<small style="display:block;margin-top:4px;opacity:.7">Участки — как на карте""","""+`</table></div>`
  +`<small style="display:block;margin-top:4px;opacity:.7">Участки — как на карте"""),
   ("Красным — больше сметы;","Красным — больше сметы («+N к смете»);"),
]
for fn in sys.argv[1:]:
  s=open(fn,encoding='utf-8').read()
  for a,b in R:
    if s.count(a)!=1: print(fn,'miss',a[:40]); continue
    s=s.replace(a,b)
  s=s.replace('сделано / смета</small></th>','факт / смета</small></th>')
  open(fn,'w',encoding='utf-8').write(s);print(fn,'ok')
