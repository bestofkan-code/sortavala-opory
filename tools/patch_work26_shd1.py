# -*- coding: utf-8 -*-
"""23.12.2026 (Иль). Работа 26 «Сверление отверстия под СИП» — кроме опор ввода КЛ (p.vk) ещё и Шуно Дорожная-1 (uid p253):
там кабель тоже заходит в тело опоры, но опорой ввода КЛ (люк, бронекабель от ТП) она не отмечена, и флаг vk не трогаем,
чтобы не менять подсчёт люков и бронекабеля. Применять: python3 tools/patch_work26_shd1.py <file> [...]"""
import sys
E = "(p.vk||p.uid=='p253')"
R = [('(k!=26||!!p.vk)', '(k!=26||' + E + ')'),
     ('k!=26||!!p.vk)', 'k!=26||' + E + ')'),
     ('if(k==26&&!p.vk)', 'if(k==26&&!' + E + ')'),
     ('k==26?Z.filter(p=>p.vk):Z', 'k==26?Z.filter(p=>' + E + '):Z'),
     ('if (k == 26 && !p.vk) return;', 'if (k == 26 && !(p.vk || p.uid == \'p253\')) return;')]
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if "p.uid=='p253'" in s or "p.uid == 'p253'" in s:
        print(f, 'уже применён'); continue
    c = []
    for a, b in R:
        c.append(s.count(a)); s = s.replace(a, b)
    open(f, 'w', encoding='utf-8').write(s); print(f, c)
