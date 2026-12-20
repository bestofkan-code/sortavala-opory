# -*- coding: utf-8 -*-
"""Сверка работ: новые пункты 8–10 (Иль, 20.12.2026).
8. Соединение СИП–СИП (проколы на ответвлении) — нужно там, где на опоре ответвление СИП.
9. Промежуточная подвеска (поддерживающий зажим) — нужно на промежуточных опорах линии СИП.
10. Проколы подключения светильников — на всех опорах.
Применяется к redaktor.html один раз."""
import sys, pathlib
f = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'redaktor.html')
s = f.read_text(encoding='utf-8')
if "['ss','Соединение СИП–СИП'" in s:
    print('уже применён'); sys.exit(0)

R = [
 # пункты
 ("['kp','Колпачки на концах СИП',24]];",
  "['kp','Колпачки на концах СИП',24],['ss','Соединение СИП–СИП (ответвление)',null],['pv','Промежуточная подвеска СИП',5],['pr','Проколы подключения светильников',[17,18]]];\n"
  "const SWRO=['pz','kp','ss','pv'];"),
 # топология СИП: концы, ответвления, промежуточные
 ("function swrEnds(){if(SWRE.s&&Date.now()-SWRE.t<30000)return SWRE.s;const s=new Set();try{const C=sipCalc();C.ND.forEach(d=>{const p=d.p;if(p&&d.deg<=1&&!d.root&&!p.vk&&!p.x)s.add(p.uid)})}catch(e){}SWRE={t:Date.now(),s};return s}",
  "function swrTopo(){if(SWRE.s&&Date.now()-SWRE.t<30000)return SWRE;const s=new Set(),br=new Set(),sus=new Set();try{const C=sipCalc();C.ND.forEach(d=>{const p=d.p;if(!p||p.x)return;if(d.deg<=1&&!d.root&&!p.vk)s.add(p.uid);if(d.brs>0||d.deg>=3)br.add(p.uid);if(d.sus>0)sus.add(p.uid)})}catch(e){}SWRE={t:Date.now(),s,br,sus};return SWRE}\n"
  "function swrEnds(){return swrTopo().s}"),
 ("function swrNeed(p,k){if(k=='pz')return !!p.g;if(k=='kp')return swrEnds().has(p.uid);return true}",
  "function swrNeed(p,k){if(k=='pz')return !!p.g;if(k=='kp')return swrEnds().has(p.uid);if(k=='ss')return swrTopo().br.has(p.uid);if(k=='pv')return swrTopo().sus.has(p.uid);return true}"),
 # отметка на карте: null — сравнивать не с чем, массив — любая из работ
 ("function swrMapDone(p,k){if(k=='kr')return wdone(p,12);const it=SWRI.find(x=>x[0]==k);return it?wdone(p,it[2]):false}",
  "function swrMapDone(p,k){if(k=='kr')return wdone(p,12);const it=SWRI.find(x=>x[0]==k);if(!it)return false;const w=it[2];if(w==null)return true;return Array.isArray(w)?w.some(x=>wdone(p,x)):wdone(p,w)}"),
 # фильтр «все пункты»
 ("SWRI.every(([k])=>k=='pz'||k=='kp'?(!swrNeed(p,k)||swrMapDone(p,k)):swrMapDone(p,k))",
  "SWRI.every(([k])=>SWRO.includes(k)?(!swrNeed(p,k)||swrMapDone(p,k)):swrMapDone(p,k))"),
 ("<option value=\"all7\">все 7 пунктов сверки</option>",
  "<option value=\"17\">Подключение светильников</option><option value=\"all7\">все пункты сверки</option>"),
 ("<option value=\"kp\">Колпачки СИП</option></select>",
  "<option value=\"kp\">Колпачки СИП</option><option value=\"ss\">Соединение СИП–СИП</option><option value=\"pv\">Промежуточная подвеска</option><option value=\"pr\">Проколы светильников</option></select>"),
 # подсказки в меню опоры
 ("const md=swrMapDone(p,k),v=s[k],nd=swrNeed(p,k);let t='на карте: '+(md?'отмечено':'не отмечено');",
  "const md=swrMapDone(p,k),v=s[k],nd=swrNeed(p,k),it=SWRI.find(x=>x[0]==k);let t=it&&it[2]==null?'':'на карте: '+(md?'отмечено':'не отмечено');"
  "if(k=='ss')t='по карте СИП: '+(nd?'на опоре ответвление':'ответвления нет');"
  "if(k=='pv')t='на карте СИП: '+(md?'протянут':'не отмечен')+(nd?' · промежуточная опора':' · по карте не промежуточная (анкер, угол, конец или СИП нет)');"
  "if(k=='pr')t='на карте подключение светильников: '+(md?'отмечено':'не отмечено');"),
 ("opt=(k=='pz'||k=='kp');", "opt=SWRO.includes(k);"),
 # «Всё на месте»
 ("kp:swrNeed(p,'kp')?1:'n'};",
  "kp:swrNeed(p,'kp')?1:'n',ss:swrNeed(p,'ss')?1:'n',pv:swrNeed(p,'pv')?1:'n',pr:1};"),
]
for a, b in R:
    n = s.count(a)
    if n != 1:
        sys.exit('якорь найден %d раз: %s' % (n, a[:80]))
    s = s.replace(a, b)
f.write_text(s, encoding='utf-8')
print('ok')
