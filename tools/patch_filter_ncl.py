# Фильтр «Неподключённые светильники» (кнопка в блоке фильтров на всех картах): опоры этапа со светильником/кронштейном,
# где нет отметки подключения к СИП (17 или 18), независимо от отметки СИП. Иль, 22.12.2026
import pathlib
R = pathlib.Path(__file__).resolve().parent.parent
ROW = ('<div class="r"><button class="b" id="ncb" style="border-color:#dc2626">Неподключённые светильники</button><small id="ncs"></small></div>')
JS = r"""<script>/*NCF*/var NCF=false;function ncL(p){return (+p.kr||0)>=2?2:1}
function ncOk(p){return !p.x&&!p.pp&&!isG(p)&&((+p.kr||0)>0||wdone(p,6))&&!(wdone(p,17)||wdone(p,18))}
function ncUI(){const b=document.getElementById('ncb');if(!b)return;b.style.background=NCF?'#dc2626':'';b.style.color=NCF?'#fff':'';b.textContent=NCF?'Показаны неподключённые светильники ✕':'Неподключённые светильники';const L2=P.filter(p=>ncOk(p)&&tpOk(p)),n=L2.reduce((a,p)=>a+ncL(p),0);document.getElementById('ncs').innerHTML='не подключено светильников: <b>'+n+'</b> на '+L2.length+' оп.'+(L2.length&&L2.length<=12?' — '+L2.map(p=>esc(String(p.id).replace(/^Шуно Дорожная/,'ШД'))).join(', '):'')}
setTimeout(()=>{const b=document.getElementById('ncb');if(!b)return;b.onclick=()=>{NCF=!NCF;ncUI();P.forEach(upd);numLabels();try{lines()}catch(e){}if(NCF){const L2=P.filter(p=>ncOk(p)&&tpOk(p));if(L2.length)map.fitBounds(L.latLngBounds(L2.map(p=>[p.lat,p.lon])).pad(.15),{maxZoom:17});else toast('Неподключённых светильников нет')}};ncUI();setInterval(()=>{if(!document.hidden)ncUI()},20000)},0);</script>
"""
for n in ['redaktor.html','montazh.html','prosmotr.html','uchastki.html','zamechaniya.html','zamechaniya-prosmotr.html']:
    p = R / n; s = p.read_text(encoding='utf-8')
    if '/*NCF*/' in s: print(n, 'уже'); continue
    def r(a, b):
        global s
        assert s.count(a) == 1, (n, a[:50], s.count(a)); s = s.replace(a, b)
    r('<div class="r"><span id="gzb" class="gzr">', ROW + '<div class="r"><span id="gzb" class="gzr">')
    r('function vis(p){return (!GZF||gzPass(p))', "function vis(p){return (typeof NCF=='undefined'||!NCF||ncOk(p))&&(!GZF||gzPass(p))")
    r("if(typeof NK!='undefined'&&NK)c(p=>!nkOk(p),'«Не забурены котлованы»',()=>on('nkb'));",
      "if(typeof NK!='undefined'&&NK)c(p=>!nkOk(p),'«Не забурены котлованы»',()=>on('nkb'));if(typeof NCF!='undefined'&&NCF)c(p=>!ncOk(p),'«Неподключённые светильники»',()=>on('ncb'));")
    k = s.rindex('</body>'); s = s[:k] + JS + s[k:]
    p.write_text(s, encoding='utf-8'); print(n, 'ok')
