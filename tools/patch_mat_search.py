# Склад: умный поиск по позициям и фильтр «только докупить»
import glob
FN=r"""
var MATSYN={len:'сип провод самонесущий',tape:'лента бандажная монтажная',clip:'бугель скрепа',sus:'зажим поддерживающий psp',anc:'зажим анкерный pa',hook:'крюк cf',pierce:'прокол прокалывающий ответвительный зажим ct зои',ct70:'прокол сип-сип p3x ответвление',cap:'колпачок ки',strap:'хомут стяжка ремешок',nki:'наконечник нки кольцевой',pugv:'пугв провод перемычка pen',grover:'шайба гровер гроверная',washer:'шайба плоская pen',bolt:'болт м10 заземление pen перемычка бобышка',kbolt:'болт кронштейн',term:'клемма wago ваго смк',vvg:'ввг кабель светильник',cab:'бронекабель пвбв кабель',gzr:'круг пруток заземление',gza:'уголок заземлитель заземление'};
function matNorm(s){return String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[«»"'(),.;:×x*\/\\]+/g,' ').replace(/\s+/g,' ').trim()}
function matLev1(a,b){if(a===b)return true;const la=a.length,lb=b.length;if(Math.abs(la-lb)>1)return false;let i=0,j=0,e=0;while(i<la&&j<lb){if(a[i]===b[j]){i++;j++;continue}if(++e>1)return false;if(la>lb)i++;else if(lb>la)j++;else{i++;j++}}return e+(la-i)+(lb-j)<=1}
function matScore(g,q){const t=matNorm(q).split(' ').filter(Boolean);if(!t.length)return 1;const ws=matNorm(g.name+' '+(MATSYN[g.key]||'')+' '+(g.code||'')).split(' ');let sc=0;
 for(const k of t){let b=0;for(const w of ws){if(w===k){b=3;break}if(w.startsWith(k))b=Math.max(b,2.5);else if(k.length>=3&&w.includes(k))b=Math.max(b,1.5);else if(k.length>=4&&(matLev1(k,w.slice(0,k.length))||matLev1(k,w.slice(0,k.length+1))||matLev1(k,w.slice(0,k.length-1))))b=Math.max(b,1)}if(!b)return 0;sc+=b}return sc}
var MATQ='',MATBUY=false;try{MATQ=localStorage.getItem(KEY+'_matq')||'';MATBUY=localStorage.getItem(KEY+'_matbuy')==='1'}catch(e){}
function matUI(){"""
A="function matUI(){"
B="""<details id="matd"><summary><b>Материалы на складе</b> <span id="mats"></span></summary><div id="matw"></div></details>"""
B2="""<details id="matd"><summary><b>Материалы на складе</b> <span id="mats"></span></summary><div id="matf" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0 6px"><input id="matq" type="search" placeholder="Поиск: наконечник, болт, ввг…" autocomplete="off" style="flex:1;min-width:150px;padding:5px 8px;border-radius:7px"><label style="font-size:12.5px;white-space:nowrap;display:flex;align-items:center;gap:4px"><input type="checkbox" id="matb">только докупить</label></div><div id="matw"></div></details>"""
C="d=$('matd')}"
C2="d=$('matd');const q=$('matq'),b=$('matb');q.value=MATQ;b.checked=MATBUY;q.oninput=()=>{MATQ=q.value;try{localStorage.setItem(KEY+'_matq',MATQ)}catch(e){}matUI()};b.onchange=()=>{MATBUY=b.checked;try{localStorage.setItem(KEY+'_matbuy',MATBUY?'1':'0')}catch(e){}matUI()}}"
D="[...G.values()].forEach(g=>{const u=g.key&&U[g.key]!=null?U[g.key]:null"
D2="let shown=0;[...G.values()].map(g=>(g.sc=matScore(g,MATQ),g)).sort((a,b)=>MATQ.trim()?b.sc-a.sc:0).forEach(g=>{const u=g.key&&U[g.key]!=null?U[g.key]:null"
E_="if(mi>0.0005)sh++;\n  h+=`<tr>"
E2="if(mi>0.0005)sh++;if(!g.sc||(MATBUY&&!(mi>0.0005)))return;shown++;\n  h+=`<tr>"
F=" h+='</table>';\n const D=new Map();MATI"
F2=" if(!shown)h+='<tr><td colspan=\"6\" class=\"dc\">'+(MATQ.trim()?'Ничего не найдено по «'+esc(MATQ.trim())+'»':'Всё хватает — докупать нечего')+'</td></tr>';\n h+='</table>';\n const D=new Map();MATI"
for f in sorted(glob.glob('*.html')):
    s=open(f).read()
    if 'function matUI' not in s: continue
    if 'function matScore' in s: print('уже',f); continue
    for x in (A,B,C,D,E_,F):
        assert s.count(x)==1,(f,x[:40],s.count(x))
    s=s.replace(A,FN.strip('\n'),1).replace(B,B2).replace(C,C2).replace(D,D2).replace(E_,E2).replace(F,F2)
    open(f,'w').write(s);print('ok',f)
