# Быстрый поиск (лупа слева на карте): координаты — пункт «Точка …» и 5 ближайших опор с расстоянием. Иль, 21.12.2026
import pathlib
R = pathlib.Path(__file__).resolve().parent.parent
REP = [
 ("const run=()=>{const v=nz(inp.value);R0=[];if(v){",
  "const run=()=>{const v=nz(inp.value);R0=[];/*QSC*/const cc=typeof qcoord=='function'?qcoord(inp.value):null;if(cc){R0.push({c:cc});const k=Math.cos(cc[0]*Math.PI/180);P.filter(q=>q.lat!=null&&q.lon!=null&&!q.x).map(q=>[q,Math.hypot((q.lat-cc[0])*111320,(q.lon-cc[1])*111320*k)]).sort((x,y)=>x[1]-y[1]).slice(0,5).forEach(([q,dd])=>R0.push({p:q,d:dd}))}else if(v){"),
 ("R0.map((r,i)=>r.t?",
  "R0.map((r,i)=>r.c?'<div class=\"sri'+(i==sel?' on':'')+'\" data-i=\"'+i+'\"><i style=\"background:#dc2626\"></i><b>Точка '+r.c[0].toFixed(6)+', '+r.c[1].toFixed(6)+'</b><small>показать</small></div>':r.t?"),
 ("'</b><small>'+(r.p.x?'исключена'",
  "'</b><small>'+(r.d!=null?(r.d<10?r.d.toFixed(1):Math.round(r.d))+' м · ':'')+(r.p.x?'исключена'"),
 ("const go=r=>{if(!r)return;close();if(r.t){",
  "const go=r=>{if(!r)return;close();if(r.c){if(typeof qcoordGo=='function')qcoordGo(r.c);else map.setView(r.c,18);flash(r.c);return}if(r.t){"),
 ('placeholder="Опора или ТП: 97-3, 29 36, шд 8"', 'placeholder="Опора, ТП или координаты"'),
 ('Номер опоры через дефис или пробел. Только номер ТП — покажу всю ТП.', 'Номер опоры через дефис или пробел. Только номер ТП — покажу всю ТП. Координаты (61.7103, 30.6977) — покажу точку и ближайшие опоры.'),
]
for n in ['redaktor.html','montazh.html','prosmotr.html','uchastki.html','zamechaniya.html','zamechaniya-prosmotr.html']:
    p = R / n; s = p.read_text(encoding='utf-8')
    if '/*QSC*/' in s: print(n, 'уже'); continue
    for a, b in REP:
        assert s.count(a) == 1, (n, a[:50], s.count(a))
        s = s.replace(a, b)
    p.write_text(s, encoding='utf-8'); print(n, 'ok')
