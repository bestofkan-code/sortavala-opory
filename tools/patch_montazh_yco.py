# Монтажная карта: в карточке опоры бригады (crewCard) — координаты для Яндекс Карт (копировать / открыть). Иль, 21.12.2026
import pathlib
p = pathlib.Path(__file__).resolve().parent.parent / 'montazh.html'
s = p.read_text(encoding='utf-8')
a = "<small>${p.t=='A'?'анкерная':'стандартная'} · ${+p.h||8} м</small></div>\n<div class=\"cri\">"
assert s.count(a) == 1
if '/*YCOCREW*/' not in s:
    s = s.replace(a, "<small>${p.t=='A'?'анкерная':'стандартная'} · ${+p.h||8} м</small></div>${/*YCOCREW*/ycoH(p,1)}\n<div class=\"cri\">")
    p.write_text(s, encoding='utf-8'); print('ok')
