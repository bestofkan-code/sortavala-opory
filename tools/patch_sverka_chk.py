# Сверка работ: галочки «проверенные» / «непроверенные» опоры (быстрый фильтр поверх остальных). Иль, 21.12.2026
import pathlib
p = pathlib.Path(__file__).resolve().parent.parent / 'redaktor.html'
s = p.read_text(encoding='utf-8')
if '/*SWRC*/' in s: raise SystemExit('уже')
def r(a, b):
    global s
    assert s.count(a) == 1, a[:60]
    s = s.replace(a, b)
r('<div class="r"><select id="swrf"',
  '<div class="r swrck"><label><input type="checkbox" id="swrc1" checked autocomplete="off"> проверенные <small id="swrc1n"></small></label>'
  '<label><input type="checkbox" id="swrc0" checked autocomplete="off"> непроверенные <small id="swrc0n"></small></label></div>'
  '<div class="r"><select id="swrf"')
r("function swrVis(p){if(mode!='sk')return true;if(!swrEl(p))return false;",
  "function swrVis(p){if(mode!='sk')return true;if(!swrEl(p))return false;/*SWRC*/{const c1=document.getElementById('swrc1'),c0=document.getElementById('swrc0');if(p.sk?(c1&&!c1.checked):(c0&&!c0.checked))return false}")
r("['swrf','swrw','swrws','swrq','swrqs'].forEach(i=>{const e=$(i);if(e)e.onchange=ref});",
  "['swrf','swrw','swrws','swrq','swrqs','swrc1','swrc0'].forEach(i=>{const e=$(i);if(e)e.onchange=ref});")
r("rr.onclick=()=>{$('swrf').value='';", "rr.onclick=()=>{$('swrc1').checked=true;$('swrc0').checked=true;$('swrf').value='';")
# счётчики рядом с галочками — в swrStats
r("const E=P.filter(p=>tpOk(p)&&swrEl(p)),S=E.map(p=>[p,swrSt(p)]),H=S.filter(x=>x[1].has),",
  "const E=P.filter(p=>tpOk(p)&&swrEl(p)),S=E.map(p=>[p,swrSt(p)]),H=S.filter(x=>x[1].has),_c=(i,t)=>{const z=document.getElementById(i);if(z)z.textContent=t};_c('swrc1n','('+E.filter(p=>p.sk).length+')');_c('swrc0n','('+E.filter(p=>!p.sk).length+')');const ")
s = s.replace("_c('swrc0n','('+E.filter(p=>!p.sk).length+')');const F=", "_c('swrc0n','('+E.filter(p=>!p.sk).length+')');const F=")
p.write_text(s, encoding='utf-8'); print('ok')
