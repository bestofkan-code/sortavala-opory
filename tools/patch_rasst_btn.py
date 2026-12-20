# Кнопка «Расстановка вышек» на картах (редактор, монтаж, просмотр) и плитка на стартовой странице.
# Открывает приложение расстановки монтажников по автовышкам в Claude в новой вкладке. Иль, 20.12.2026
import pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
URL = 'https://claude.ai/artifact/2xEH9RJu7899KFUynkaA5M'
MARK = '/*RASST*/'
CODE = (MARK + "{const R=L.Control.extend({options:{position:'bottomleft'},onAdd(){"
        "const a=L.DomUtil.create('a','leaflet-control mfb');a.href='" + URL + "';a.target='_blank';a.rel='noopener';"
        "a.textContent='\U0001F477 Расстановка вышек';a.title='Кто на какой автовышке по дням, график выходов (открывается в Claude)';"
        "a.style.textDecoration='none';L.DomEvent.disableClickPropagation(a);return a}});map.addControl(new R())}\n")
ANCHOR = "map.attributionControl.setPrefix("
for name in ['redaktor.html', 'montazh.html', 'prosmotr.html']:
    p = R / name
    s = p.read_text(encoding='utf-8')
    if MARK in s:
        print(name, 'уже есть'); continue
    assert s.count(ANCHOR) == 1, name
    s = s.replace(ANCHOR, CODE + ANCHOR)
    p.write_text(s, encoding='utf-8'); print(name, 'ok')

p = R / 'index.html'
s = p.read_text(encoding='utf-8')
if URL not in s:
    a = '<a class="v" href="zamechaniya.html">'
    assert s.count(a) == 1
    tile = ('<a class="v" href="' + URL + '" target="_blank" rel="noopener">Расстановка по автовышкам'
            '<small>кто на какой вышке по дням, график выходов людей и вышек (в Claude)</small></a>')
    s = s.replace(a, tile + a)
    p.write_text(s, encoding='utf-8'); print('index.html ok')
