# -*- coding: utf-8 -*-
"""25.12.2026 (Иль). Кнопка «Недемонтируемые опоры (схема)»: подсвечивает серым кольцом опоры с отметкой
«старая опора остаётся» (od='k') по план-схеме недемонтируемых опор (сверено со схемой 25.12, 200 точек).
Подсветка не зависит от того, демонтирована ли старая опора. Кольцо рисуется под значком опоры, подпись не закрывает.
Применять: python3 tools/patch_odk_hl.py <file.html> [...]"""
import sys
BTN = ('<div class="r"><button class="b" id="odkb" style="border-color:#9ca3af" '
       'title="Подсветить серым опоры, у которых по план-схеме старая опора остаётся (не демонтируется)">Недемонтируемые опоры (схема)</button>'
       '<small id="odks"></small></div>')
JS = r"""
/* 25.12.2026 (Иль): подсветка недемонтируемых опор по план-схеме (od='k') серым кольцом */
var ODKH=false,ODKL=null,ODKSIG='';try{ODKH=localStorage.getItem(KEY+'_odkh')=='1'}catch(e){}
function odkList(){return P.filter(p=>p.od=='k'&&!p.x&&!p.pp&&!isG(p)&&tpOk(p))}
function odkDraw(){try{if(!map.getPane('odkp')){const pn=map.createPane('odkp');pn.style.zIndex=590;pn.style.pointerEvents='none'}
 const L0=odkList(),sig=ODKH?L0.map(p=>p.uid+p.lat+p.lon).join(','):'';if(sig===ODKSIG&&(ODKL||!ODKH))return;ODKSIG=sig;
 if(ODKL){ODKL.remove();ODKL=null}if(!ODKH)return;ODKL=L.layerGroup(L0.map(p=>L.circleMarker([p.lat,p.lon],{pane:'odkp',radius:15,color:'#374151',weight:3,opacity:.95,fillColor:'#9ca3af',fillOpacity:.55,interactive:false}))).addTo(map)}catch(e){}}
function odkUI(){const b=$('odkb');if(!b)return;b.style.background=ODKH?'#6b7280':'';b.style.color=ODKH?'#fff':'';b.textContent=ODKH?'Недемонтируемые подсвечены ✕':'Недемонтируемые опоры (схема)';
 const n=odkList().length;$('odks').innerHTML=(ODKH?'подсвечено серым: ':'по план-схеме: ')+'<b>'+n+'</b> '+(n%10==1&&n%100!=11?'опора':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'опоры':'опор')}
setTimeout(()=>{const b=$('odkb');if(!b)return;b.onclick=()=>{ODKH=!ODKH;try{localStorage.setItem(KEY+'_odkh',ODKH?'1':'0')}catch(e){}ODKSIG='x';odkDraw();odkUI()};odkDraw();odkUI();setInterval(()=>{if(ODKH){odkDraw();odkUI()}},5000)},0);
"""
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if 'odkb' in s: print(f, 'уже'); continue
    a = '<small id="oks"></small></div>'
    assert s.count(a) == 1, f
    s = s.replace(a, a + BTN)
    b = "okUI()},0);\n"
    assert s.count(b) == 1, f
    s = s.replace(b, b + JS)
    open(f, 'w', encoding='utf-8').write(s); print(f, 'ok')
