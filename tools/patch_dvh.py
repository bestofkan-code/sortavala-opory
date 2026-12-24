# -*- coding: utf-8 -*-
"""24.12.2026 (Иль). iPad/планшеты: высота страницы по видимой области (100dvh) вместо 100vh.
В Safari на iPad 100vh больше видимой части экрана (верхняя панель браузера), поэтому кнопки внизу карты
(«Расстановка вышек», «Скрыть панель», масштаб) уезжали за край экрана. Плюс отступ снизу под «чёлку»/полоску жестов.
Применять: python3 tools/patch_dvh.py <file.html> [...]"""
import sys
CSS = ('<style>/*DVH*/@supports (height:100dvh){body{height:100dvh}}'
       '.leaflet-bottom{padding-bottom:env(safe-area-inset-bottom,0px)}</style>')
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if '/*DVH*/' in s: print(f, 'уже'); continue
    i = s.index('</head>'); s = s[:i] + CSS + s[i:]  # первый </head>: второй — внутри шаблона печати
    open(f, 'w', encoding='utf-8').write(s); print(f, 'ok')
