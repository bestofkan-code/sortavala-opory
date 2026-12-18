# -*- coding: utf-8 -*-
"""Меню рабочих режимов (Иль, 18.12.2026): левая панель подстраивается под выбранный режим.

Пункты: Обзор · Отметка работ · Сверка работ · Совм. подвеска · Правка опор и линий · Бригада · Проверки и склад · Всё.
«Найти опору», «Отмена действий» (там же «Вы вошли как») видны всегда. Выбор пункта сразу включает режим карты:
Обзор и Проверки — «Просмотр», Отметка — «Отметить установку», Сверка — «Сверка работ», Совм. подвеска — «Совм. подвеска»,
Правка — «Правка/перенос» (кнопки Исключить / Правка / Добавить / Линии / Смена ТП), Бригада — «Задания бригаде».
«Всё» — панель как раньше, со всеми блоками и кнопками режимов. Выбор запоминается на устройстве.
Блоки помечаются атрибутом data-ws (по id блока или по заголовку H3, к которому он относится).

Применение: python3 tools/patch_workspaces.py redaktor.html
"""
import sys
fn = sys.argv[1]
s = open(fn, encoding='utf-8').read()
if 'id="wsm"' in s or "function wsApply(" in s:
    print(fn, 'уже применён'); sys.exit()

CSS = ('<style>#wsm{margin:6px 0 8px}#wsm small{display:block;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#9aa3b5;margin-bottom:4px}'
       '#wsm .wsg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}#wsm button{margin:0;padding:6px 8px;text-align:left;font-size:12.5px;line-height:1.2;border-radius:8px;white-space:normal}'
       '#wsm button.on{background:#4f7cff!important;border-color:#4f7cff!important;color:#fff!important}#wsm button[data-wsk="all"]{grid-column:span 2;text-align:center;opacity:.85}'
       '.wsh{display:none!important}</style>')

JS = r"""<script>
/* ---- меню рабочих режимов: левая панель под выбранный режим (Иль, 18.12.2026) ---- */
var WS='obz';
const WSL=[['obz','Обзор'],['mark','Отметка работ'],['sk','Сверка работ'],['sp','Совм. подвеска'],['edit','Правка опор и линий'],['crew','Бригада'],['chk','Проверки и склад'],['all','Всё']];
const WSEDIT=['excl','edit','add','line','retp'],WSBTN={edit:WSEDIT,crew:['task']},WSMODE={obz:'view',mark:'mark',sk:'sk',sp:'sp',chk:'view',crew:'task'};
const WSID={pld:'obz',skd:'chk',matd:'chk',trd:'crew',ktd:'obz chk',kcd:'chk',fdd:'chk',sipbar:'crew',sipp:'crew',bkx:'crew',hx:'obz edit',rpd:'obz',shiftbox:'edit',addd:'mark edit'};
function wsTag(){const s=document.getElementById('s');if(!s)return;let cur='*';
 [...s.children].forEach(e=>{if(e.id=='wsm')return;if(e.id&&WSID[e.id]){e.dataset.ws=WSID[e.id];return}
  if(e.tagName=='H3'){const t=e.textContent.trim().toLowerCase();cur=t.includes('найти')?'*':(t.includes('ход работ')||t.includes('поворот'))?'obz':(t.includes('фильтр по видам')||t.includes('показывать'))?'obz mark':'*';e.dataset.ws=cur;return}
  if(e.classList.contains('ed')){if(e.querySelector('#modes')){e.dataset.ws='*';return}const h=((e.querySelector('h3,summary')||{}).textContent||'').toLowerCase();e.dataset.ws=(h.includes('рисование')||h.includes('дворы'))?'edit':'*';return}
  e.dataset.ws=cur});
 const a=document.getElementById('addd');if(a)a.dataset.ws=WSID.addd}
function wsOk(v){return WS=='all'||!v||v=='*'||v.split(' ').includes(WS)}
function wsApply(sw){wsTag();const s=document.getElementById('s');if(!s)return;
 s.querySelectorAll('[data-ws]').forEach(e=>e.classList.toggle('wsh',!wsOk(e.dataset.ws)));
 const bl=WSBTN[WS];let nb=0;document.querySelectorAll('#modes button').forEach(b=>{const on=WS=='all'||(bl&&bl.includes(b.dataset.m));b.classList.toggle('wsh',!on);if(on&&b.style.display!='none'&&!b.hidden)nb++});
 const md=document.getElementById('modes');if(md){md.classList.toggle('wsh',!nb);const h=md.parentElement.querySelector('h3');if(h)h.classList.toggle('wsh',!nb)}
 document.querySelectorAll('#wsm button').forEach(b=>b.classList.toggle('on',b.dataset.wsk==WS));
 if(sw){let m=WSMODE[WS];if(WS=='edit')m=WSEDIT.includes(mode)?null:'edit';if(m&&m!=mode){const b=document.querySelector('#modes [data-m="'+m+'"]');if(b)b.click()}
  if(WS=='mark'){const a=document.getElementById('addd');if(a)a.open=true}}}
function wsSet(w){WS=w;try{localStorage.setItem(KEY+'_ws',w)}catch(e){}wsApply(true);const s=document.getElementById('s');if(s&&innerWidth>700)s.scrollTop=0}
(function(){if(RO)return;const s=document.getElementById('s');if(!s)return;const d=document.createElement('div');d.id='wsm';
 d.innerHTML='<small>Рабочий режим</small><div class="wsg">'+WSL.map(([k,t])=>'<button type="button" data-wsk="'+k+'">'+t+'</button>').join('')+'</div>';
 const t=s.firstElementChild;if(t&&t.nextSibling)s.insertBefore(d,t.nextSibling);else s.prepend(d);
 d.querySelectorAll('button').forEach(b=>b.onclick=()=>wsSet(b.dataset.wsk));
 try{const v=localStorage.getItem(KEY+'_ws');if(v&&WSL.some(x=>x[0]==v))WS=v}catch(e){}
 wsApply(true);[1500,5000].forEach(t=>setTimeout(()=>wsApply(false),t))})();
</script>
"""

a = '<script src="lib/phone.js?v=6">'
assert s.count(a) == 1
s = s.replace(a, JS + a)
a = 'ZA:0};</script>\n'
assert s.count(a) == 1
s = s.replace(a, a + CSS + '\n')
open(fn, 'w', encoding='utf-8').write(s)
print(fn, 'ok')
