# -*- coding: utf-8 -*-
"""Сверка работ — фильтры (Иль, 18.12.2026), после patch_sverka.py.

В панели сверки:
  Сверка: все / не сверены / сверены (любые) / не полностью / с недоделками / всё на месте / есть на месте, нет отметки на карте
  Работы на карте: работа (опора, кронштейн, светильник, СИП, перемычка PEN, цоколь, повт. заземление, табличка, колпачки,
                   «все 7 пунктов сверки») + выполнена / не выполнена
  Пункт сверки: пункт + есть / нет / не проверен / не нужно
Фильтры складываются (И). Счётчик «Показано на карте: N опор», кнопка «Сбросить». Excel выгружает только показанные опоры.

Применение: python3 tools/patch_sverka_filters.py redaktor.html
"""
import sys
fn = sys.argv[1]
s = open(fn, encoding='utf-8').read()
if 'id="swrw"' in s:
    print(fn, 'уже применён'); sys.exit()


def R(a, b):
    global s
    assert s.count(a) == 1, a[:80]
    s = s.replace(a, b)


R('<option value="no">не сверены</option><option value="part">сверены не полностью</option>',
  '<option value="no">не сверены</option><option value="has">сверены (любые)</option><option value="part">сверены не полностью</option>')
R('<select id="swrf" title="Какие опоры показывать">', '<select id="swrf" title="Какие опоры показывать по сверке" style="flex:1;min-width:0">')
R('<button id="swrx">Excel: сверка</button></div><div id="swrs"></div>',
  '<button id="swrx">Excel: сверка</button></div>'
  '<div class="r swrfr"><span>Работы на карте</span><select id="swrw"><option value="">любые</option><option value="4">Опора установлена</option><option value="12">Кронштейн</option>'
  '<option value="6">Светильник</option><option value="5">СИП протянут</option><option value="23">Перемычка PEN</option><option value="16">Цоколь</option>'
  '<option value="15">Повторное заземление</option><option value="21">Табличка</option><option value="24">Колпачки СИП</option><option value="all7">все 7 пунктов сверки</option></select>'
  '<select id="swrws"><option value="1">выполнена</option><option value="0">не выполнена</option></select></div>'
  '<div class="r swrfr"><span>Пункт сверки</span><select id="swrq"><option value="">любой</option>'
  '<option value="op">Опора установлена</option><option value="kr">Кронштейн</option><option value="gz">Перемычка PEN</option><option value="cz">Цоколь</option>'
  '<option value="pz">Повторное заземление</option><option value="tb">Табличка</option><option value="kp">Колпачки СИП</option></select>'
  '<select id="swrqs"><option value="1">есть</option><option value="0">нет</option><option value="u">не проверен</option><option value="n">не нужно</option></select></div>'
  '<div class="r" style="align-items:center"><small id="swrn" style="flex:1"></small><button id="swrr" type="button">Сбросить</button></div>'
  '<div id="swrs"></div>')
R("var SWRF='',", "var SWRW='',SWRWS='1',SWRP='',SWRPS='1',SWRF='',")
R("function swrVis(p){if(mode!='sk')return true;if(!swrEl(p))return false;if(!SWRF)return true;const r=swrSt(p);",
  "function swrWOk(p){if(!SWRW)return true;let d;if(SWRW=='all7')d=SWRI.every(([k])=>k=='pz'||k=='kp'?(!swrNeed(p,k)||swrMapDone(p,k)):swrMapDone(p,k));else d=wdone(p,+SWRW);return SWRWS=='1'?d:!d}\n"
  "function swrPOk(p){if(!SWRP)return true;const v=(p.sk||{})[SWRP];if(SWRP=='kr'){if(SWRPS=='u')return v==null;if(SWRPS=='0')return v=='0';if(SWRPS=='1')return v!=null&&v!='0';return false}\n"
  " if(SWRPS=='u')return v==null;if(SWRPS=='n')return v==='n';return v===+SWRPS}\n"
  "function swrVis(p){if(mode!='sk')return true;if(!swrEl(p))return false;if(!swrWOk(p)||!swrPOk(p))return false;if(!SWRF)return true;const r=swrSt(p);if(SWRF=='has')return r.has;")
R("function swrStats(){const e=$('swrs');if(!e||$('swrp').hidden)return;",
  "function swrStats(){const e=$('swrs');if(!e||$('swrp').hidden)return;try{const n=P.filter(p=>swrEl(p)&&tpOk(p)&&swrVis(p)).length,on=!!(SWRF||SWRW||SWRP);$('swrn').innerHTML=on?'Показано на карте опор: <b>'+n+'</b>':'Фильтры не выбраны — показаны все 592 опоры';$('swrr').hidden=!on}catch(x){}")
R("function swrXl(){const E=P.filter(p=>tpOk(p)&&swrEl(p))",
  "function swrXl(){const E=P.filter(p=>tpOk(p)&&swrEl(p)&&swrVis(p))")
R("setTimeout(()=>{const f=$('swrf');if(f)f.onchange=()=>{SWRF=f.value;P.forEach(upd);swrStats()};",
  "setTimeout(()=>{const f=$('swrf');const ref=()=>{SWRF=$('swrf').value;SWRW=$('swrw').value;SWRWS=$('swrws').value;SWRP=$('swrq').value;SWRPS=$('swrqs').value;$('swrws').disabled=!SWRW;$('swrqs').disabled=!SWRP;P.forEach(upd);swrStats()};"
  "['swrf','swrw','swrws','swrq','swrqs'].forEach(i=>{const e=$(i);if(e)e.onchange=ref});const rr=$('swrr');if(rr)rr.onclick=()=>{$('swrf').value='';$('swrw').value='';$('swrws').value='1';$('swrq').value='';$('swrqs').value='1';ref()};"
  "if($('swrws'))$('swrws').disabled=true;if($('swrqs'))$('swrqs').disabled=true;")
R("#swrs div{margin:2px 0;font-size:12px}",
  "#swrs div{margin:2px 0;font-size:12px}#swrp .swrfr{gap:4px;align-items:center;margin:3px 0}#swrp .swrfr span{font-size:11.5px;color:#9aa3b5;width:100%}#swrp .swrfr select{flex:1;min-width:0}#swrp .swrfr select:disabled{opacity:.5}")
open(fn, 'w', encoding='utf-8').write(s)
print(fn, 'ok')
