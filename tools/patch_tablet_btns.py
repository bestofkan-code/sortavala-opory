# -*- coding: utf-8 -*-
"""24.12.2026 (Иль). Планшеты (iPad):
1) определение устройства: если браузер назвался телефоном, но экран планшетный (меньшая сторона ≥ 600 px) — считаем планшетом
   (в телефонном виде кнопки внизу карты скрыты нарочно);
2) ссылка «👷 Расстановка вышек» продублирована вверху левой панели — на телефоне и планшете она видна всегда.
Применять: python3 tools/patch_tablet_btns.py <file.html> [...]"""
import sys
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if '/*TABBTN*/' in s: print(f, 'уже'); continue
    a = 'window.DEV=d;'
    assert s.count(a) == 1, f
    s = s.replace(a, '/*TABBTN*/if(d=="phone"&&f!="phone"&&Math.min(screen.width,screen.height)>=600)d="tablet";' + a)
    if '/*RASST*/' in s:
        i = s.index('<div id="s"><b style="font-size:15px">'); j = s.index('</b>', i) + 4
        s = s[:j] + '<a class="rslnk" href="rasstanovka.html">👷 Расстановка вышек</a>' + s[j:]
        k = s.index('</head>')  # первый, второй — в шаблоне печати
        s = s[:k] + ('<style>/*TABBTN*/.rslnk{display:none;margin:8px 0 4px;padding:9px 12px;border-radius:9px;background:#1d2230;color:#e5e7eb;'
                     'border:1px solid #2c3346;font-weight:600;text-decoration:none;text-align:center}'
                     'html.dev-phone .rslnk,html.dev-tablet .rslnk{display:block}</style>') + s[k:]
    open(f, 'w', encoding='utf-8').write(s); print(f, 'ok')
