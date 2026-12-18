# -*- coding: utf-8 -*-
"""Логин можно вводить по-русски (Иль, 18.12.2026): «Иль» → il, «Женя» → zhenya, «Шингур» → shingur,
«Монтаж» → montazh. Перевод по общему правилу для букв (список имён в коде не хранится).
Применять после patch_login_private.py: python3 tools/patch_login_translit.py <файлы>"""
import sys
a = "const u=$('au').value.trim().toLowerCase(),pw=$('ap').value;"
b = ("const u=[...$('au').value.trim().toLowerCase()].map(c=>({'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'kh','ц':'ts','ч':'ch','ш':'sh','щ':'shch','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya'})[c]??c).join(''),pw=$('ap').value;")
for fn in sys.argv[1:]:
    s = open(fn, encoding='utf-8').read()
    if "'щ':'shch'" in s: print(fn, 'уже применён'); continue
    assert s.count(a) == 1, fn
    s = s.replace(a, b)
    s = s.replace('Логин<input id="au" type="text"', 'Логин<input id="au" type="text" placeholder="например, Ким или kim"', 1)
    open(fn, 'w', encoding='utf-8').write(s); print(fn, 'ok')
