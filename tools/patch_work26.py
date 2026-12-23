# -*- coding: utf-8 -*-
"""23.12.2026 (Иль). Новый вид работ 26 «Сверление отверстия под СИП в теле опоры» — только у опор ввода КЛ (p.vk).
В окне опоры пункт показывается только у опор ввода КЛ; в списке работ просмотра — тоже; фильтр «не выполнено»
по этой работе выбирает только опоры ввода КЛ; в сводках «осталось» считается от опор ввода КЛ.
Применять: python3 tools/patch_work26.py <file.html> [...]"""
import sys
NM = 'Сверление отверстия под СИП в теле опоры (ввод КЛ)'
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if '[26, "' in s:
        print(f, 'уже применён'); continue
    c = {}
    def r(a, b, n=None):
        global s
        c[a[:25]] = s.count(a)
        if n is not None: assert s.count(a) == n, (f, a, s.count(a))
        s = s.replace(a, b)
    r('[12, "Установлен кронштейн"], [5, "Протянут СИП"], ', '[12, "Установлен кронштейн"], [26, "' + NM + '"], [5, "Протянут СИП"], ', 1)
    r('WSN={', "WSN={26:'Отв. под СИП',", 1)
    r('const wkP=()=>WK.filter(([k])=>', 'const wkP=()=>WK.filter(([k])=>(k!=26||!!p.vk)&&')
    r('class="wl">${WK.map(', 'class="wl">${WK.filter(([k])=>k!=26||!!p.vk).map(', 1)
    r('if(k==12&&!krOk(p))return false;', 'if(k==12&&!krOk(p))return false;if(k==26&&!p.vk)return false;')
    # сводки «по видам работ»: для 26 база — опоры ввода КЛ
    r("WK.map(([k,n])=>{const d=Z.filter(p=>wdone(p,k)).length;return `<tr><td>${n}</td><td>${d}</td><td>${Z.length-d}</td></tr>`}",
      "WK.map(([k,n])=>{const Zk=k==26?Z.filter(p=>p.vk):Z,d=Zk.filter(p=>wdone(p,k)).length;return `<tr><td>${n}</td><td>${d}</td><td>${Zk.length-d}</td></tr>`}")
    r("WK.map(([k,nm])=>{const d=Z.filter(p=>wdone(p,k)).length;return[nm,d,Z.length-d]})",
      "WK.map(([k,nm])=>{const Zk=k==26?Z.filter(p=>p.vk):Z,d=Zk.filter(p=>wdone(p,k)).length;return[nm,d,Zk.length-d]})")
    # режим отметок касанием: у опор без ввода КЛ эту работу не ставим
    r("if(mode=='mark'){const k=+$('mw').value;setW(p,k,", "if(mode=='mark'){const k=+$('mw').value;if(k==26&&!p.vk){try{toast(p.id+': не опора ввода КЛ — сверление не отмечается')}catch(e){}return}setW(p,k,")
    open(f, 'w', encoding='utf-8').write(s); print(f, c)
