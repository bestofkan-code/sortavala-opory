# Поиск опоры по координатам: в поле «Найти опору» можно вставить координаты (Яндекс/Google, точка или запятая,
# градусы-минуты-секунды). Карта переходит в точку, ставит метку и показывает ближайшие опоры. Иль, 21.12.2026
import pathlib
R = pathlib.Path(__file__).resolve().parent.parent
HEAD = "function qfind(){let t=$('qt').value,raw=$('qn').value.trim();"
CODE = r"""/*QCOORD*/var QCM=null;function qcoord(s){s=String(s||'').trim();if(!s)return null;
const dms=[...s.matchAll(/(\d{1,3})\s*[°º]\s*(\d{1,2})\s*['′’]\s*(\d{1,2}(?:[.,]\d+)?)?\s*(?:["″”]|'')?\s*([NSEWСЮВЗ])?/gi)];
let a,b;if(dms.length>=2){const v=m=>{let x=+m[1]+(+m[2])/60+(m[3]?parseFloat(m[3].replace(',','.'))/3600:0);if(/[SWЮЗ]/i.test(m[4]||''))x=-x;return x};a=v(dms[0]);b=v(dms[1])}
else{const t=s.replace(/(\d),(\d)/g,'$1.$2'),n=t.match(/-?\d+\.\d+|-?\d+/g);if(!n||n.length!=2||!/\d\.\d/.test(t))return null;a=+n[0];b=+n[1]}
if(!isFinite(a)||!isFinite(b))return null;if(a<45&&b>45){const z=a;a=b;b=z}if(a<40||a>75||b<15||b>60)return null;return[a,b]}
function qcoordGo(c){const[la,lo]=c;try{map.setView([la,lo],Math.max(map.getZoom(),18))}catch(e){}if(QCM)map.removeLayer(QCM);
QCM=L.circleMarker([la,lo],{radius:9,color:'#dc2626',weight:3,fillColor:'#fff',fillOpacity:.6}).addTo(map).bindTooltip(la.toFixed(6)+', '+lo.toFixed(6),{permanent:false});
const k=Math.cos(la*Math.PI/180),dm=p=>Math.hypot((p.lat-la)*111320,(p.lon-lo)*111320*k);
const N=P.filter(p=>p.lat!=null&&p.lon!=null&&!p.x).map(p=>[p,dm(p)]).sort((x,y)=>x[1]-y[1]).slice(0,3);
qmsg('Точка '+la.toFixed(6)+', '+lo.toFixed(6)+' — красный круг на карте. '+(N.length?'Ближайшие опоры: '+N.map(([p,d])=>'<button data-q="'+esc(p.uid)+'">'+esc(p.id)+' · '+(d<10?d.toFixed(1):Math.round(d))+' м</button>').join(''):''))}
"""
for n in ['redaktor.html','montazh.html','prosmotr.html','uchastki.html','zamechaniya.html','zamechaniya-prosmotr.html']:
    p = R / n; s = p.read_text(encoding='utf-8')
    if '/*QCOORD*/' in s: print(n, 'уже'); continue
    assert s.count(HEAD) == 1, n
    s = s.replace(HEAD, CODE + HEAD + "{const c=qcoord(raw);if(c)return qcoordGo(c)}")
    a = '<small id="qs">Можно ввести сразу «21-15» или «Шуно 12».</small>'
    assert s.count(a) == 1, n
    s = s.replace(a, '<small id="qs">Можно ввести сразу «21-15», «Шуно 12» или координаты, например 61.70910, 30.69739.</small>')
    a = 'id="qn" placeholder="№ опоры" inputmode="numeric"'
    assert s.count(a) == 1, n
    s = s.replace(a, 'id="qn" placeholder="№ опоры или координаты" inputmode="text"')
    p.write_text(s, encoding='utf-8'); print(n, 'ok')
