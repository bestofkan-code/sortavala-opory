# -*- coding: utf-8 -*-
"""Подложка по умолчанию — Яндекс карта, на всех картах (Иль, 20.12.2026).
Выбор подложки в переключателе слоёв запоминается в браузере (общий для всех страниц).
На svetilniki/vyvoz/vyvoz-vetok добавлены слои «Яндекс карта» и «Яндекс спутник»."""
import pathlib, sys
OSM = "const osm=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);"
OSM2 = "const osm=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'});"
CTL = "L.control.layers({'Карта OSM':osm,'Яндекс карта':yam,'Яндекс спутник':yas,'Спутник Esri':sat}).addTo(map);"
PICK = ("\n/*YADEF*/{const BL={osm,yam,yas,sat},BK='sortavala_base';let b=null;try{b=BL[localStorage.getItem(BK)]}catch(e){}(b||yam).addTo(map);"
        "map.on('baselayerchange',e=>{for(const k in BL)if(BL[k]===e.layer){try{localStorage.setItem(BK,k)}catch(x){}}})}")
YX = open('redaktor.html', encoding='utf-8').read()
i = YX.index('/* Yandex tiles are in EPSG:3395'); j = YX.index("\n\nL.control.layers(", i)
YXDEF = YX[i:j] + '\n'
OLDCTL = "L.control.layers({'Карта':osm,'Спутник':sat}).addTo(map);"
for f in ['redaktor.html','montazh.html','prosmotr.html','uchastki.html','zamechaniya.html','zamechaniya-prosmotr.html',
          'svetilniki.html','vyvoz.html','vyvoz-vetok.html']:
    p = pathlib.Path(f); s = p.read_text(encoding='utf-8')
    if '/*YADEF*/' in s: print(f, 'уже'); continue
    assert s.count(OSM) == 1, f
    s = s.replace(OSM, OSM2)
    if CTL not in s:
        assert s.count(OLDCTL) == 1, f
        s = s.replace(OLDCTL, YXDEF + CTL)
    assert s.count(CTL) == 1, f
    s = s.replace(CTL, CTL + PICK)
    p.write_text(s, encoding='utf-8'); print(f, 'ok')
