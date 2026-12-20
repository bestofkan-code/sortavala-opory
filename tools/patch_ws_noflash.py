# -*- coding: utf-8 -*-
"""Убрать мелькание старого оформления левой панели при загрузке (Иль, 20.12.2026).
Пока не применён «Рабочий режим», в панели виден только заголовок и «Загрузка…».
Запасной таймер 8 с — если скрипт меню не отработал, панель всё равно покажется.
xlsx.full.min.js (880 КБ) грузится с defer — нужен только при выгрузке в Excel."""
import sys, pathlib
f = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'redaktor.html')
s = f.read_text(encoding='utf-8')
if '/*WSNOFLASH*/' in s:
    print('уже применён'); sys.exit(0)
R = [
 ('<!doctype html><html lang="ru"><head><meta charset="utf-8">',
  '<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>/*WSNOFLASH*/html:not(.wsr) #s>*:not(:first-child){display:none!important}html:not(.wsr) #s::after{content:"Загрузка…";display:block;margin-top:10px;color:#9aa3b5;font-size:13px}</style>'
  '<script>setTimeout(function(){document.documentElement.classList.add("wsr")},8000)</script>'),
 ('<script src="lib/xlsx.full.min.js"></script>', '<script src="lib/xlsx.full.min.js" defer></script>'),
 (" wsApply(true);[1500,5000].forEach(t=>setTimeout(()=>wsApply(false),t))})();\n",
  " wsApply(true);[1500,5000].forEach(t=>setTimeout(()=>wsApply(false),t))})();\ndocument.documentElement.classList.add('wsr');\n"),
]
for a, b in R:
    n = s.count(a)
    if n != 1: sys.exit('якорь найден %d раз: %s' % (n, a[:70]))
    s = s.replace(a, b, 1)
f.write_text(s, encoding='utf-8'); print('ok')
