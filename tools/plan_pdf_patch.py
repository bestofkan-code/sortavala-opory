import re
p='redaktor.html';s=open(p,encoding='utf-8').read()
a="wrap(o.km?(o.km=='kro'?'По состоянию на '+date:'Выполнено по состоянию на '+date)"
b="wrap(o.km?(o.km=='kro'?'По состоянию на '+date:o.km=='tsk'?(o.sub?o.sub+' · ':'')+'Сформировано '+date:'Выполнено по состоянию на '+date)"
assert s.count(a)==1;s=s.replace(a,b)
open(p,'w',encoding='utf-8').write(s)
q='lib/plan.js';t=open(q,encoding='utf-8').read()
a="""<button class="dg" data-a="del" data-id="' + t.id + '">Удалить</button></div></div>';"""
b="""<button class="dg" data-a="del" data-id="' + t.id + '">Удалить</button></div><div class="row"><button data-a="pdf" data-id="' + t.id + '" title="Схема PDF для монтажника и водителя: где какие кронштейны и светильники, ведомость к развозке">📄 Схема PDF</button><span class="tip" data-st="' + t.id + '"></span></div></div>';"""
assert t.count(a)==1;t=t.replace(a,b)
a="""    else if (a == 'del' && t) {"""
b="""    else if (a == 'pdf' && t) { if (window.TKPDFGO) window.TKPDFGO(t, box.querySelector('[data-st="' + t.id + '"]'), b); }
    else if (a == 'del' && t) {"""
assert t.count(a)==1;t=t.replace(a,b)
open(q,'w',encoding='utf-8').write(t)
