# -*- coding: utf-8 -*-
"""Убрать мелькание старого оформления левой панели при загрузке (Иль, 20.12.2026).
Пока не применён «Рабочий режим», в панели виден только заголовок и «Загрузка…».
Запасной вариант: если скрипт меню не отработал, панель покажется после полной загрузки страницы (или через 30 с).
xlsx.full.min.js (880 КБ) грузится с defer — нужен только при выгрузке в Excel."""
import sys, pathlib
f = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'redaktor.html')
s = f.read_text(encoding='utf-8')
if '/*WSNOFLASH*/' in s:
    print('уже применён'); sys.exit(0)
R = [
 ('<!doctype html><html lang="ru"><head><meta charset="utf-8">',
  '<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>/*WSNOFLASH*/html:not(.wsr) #s>*:not(:first-child){display:none!important}html:not(.wsr) #s::after{content:"Загрузка…";display:block;margin-top:10px;color:#9aa3b5;font-size:13px}</style>'
  '<script>(function(){var h=document.documentElement,f=function(){h.classList.add("wsr")};window.addEventListener("load",function(){setTimeout(f,300)});setTimeout(f,30000)})()</script><link rel="preconnect" href="https://tile.openstreetmap.org"><link rel="preconnect" href="https://d5dumjccmdrn7p3mh80a.wnq2w1o5.apigw.yandexcloud.net" crossorigin>'),
 ('<script src="lib/xlsx.full.min.js"></script>', '<script src="lib/xlsx.full.min.js" defer></script>'),
 (" wsApply(true);[1500,5000].forEach(t=>setTimeout(()=>wsApply(false),t))})();\n",
  " wsApply(true);[1500,5000].forEach(t=>setTimeout(()=>wsApply(false),t))})();\ndocument.documentElement.classList.add('wsr');\n"),
]
for a, b in R:
    n = s.count(a)
    if n != 1: sys.exit('якорь найден %d раз: %s' % (n, a[:70]))
    s = s.replace(a, b, 1)
f.write_text(s, encoding='utf-8'); print('ok')
