# -*- coding: utf-8 -*-
"""Приватное окно входа (Иль, 18.12.2026).

Раньше в окне входа был выпадающий список «Кто вы» со всеми именами сотрудников, и этот список
лежал в коде страницы (USERS). Теперь: поле «Логин» (il, nikita, leonid, zhenya, shingur, kim, montazh)
и «Пароль», имена сотрудников в коде не хранятся. Последний логин на устройстве запоминается.
Ошибка — одна на оба случая: «Неверный логин или пароль». Кнопка 👁 — показать пароль.
Фон под окном входа непрозрачный — карту без входа не видно (кроме страниц просмотра).
Имя для подписи правок по-прежнему берётся из учётной записи (user_metadata.name).

Применение: python3 tools/patch_login_private.py redaktor.html montazh.html uchastki.html zamechaniya.html prosmotr.html zamechaniya-prosmotr.html
"""
import re, sys

for fn in sys.argv[1:]:
    s = open(fn, encoding='utf-8').read()
    if 'id="au" type="text"' in s:
        print(fn, 'уже применён'); continue
    s, n1 = re.subn(r"var USERS=\[\[[^;]*?\]\],ADOM=", "var USERS=[],ADOM=", s, count=1)
    a = "+'<label style=\"display:grid;gap:4px\">Кто вы<select id=\"au\" style=\"padding:6px\">'+USERS.map(u=>'<option value=\"'+u[1]+'\">'+u[0]+'</option>').join('')+'</select></label>'"
    b = ("+'<label style=\"display:grid;gap:4px\">Логин<input id=\"au\" type=\"text\" autocomplete=\"username\" autocapitalize=\"off\" autocorrect=\"off\" spellcheck=\"false\" style=\"padding:6px\"></label>'")
    n2 = s.count(a); s = s.replace(a, b)
    a = "+'<label style=\"display:grid;gap:4px\">Пароль<input id=\"ap\" type=\"password\" autocomplete=\"current-password\" style=\"padding:6px\"></label>'"
    b = ("+'<label style=\"display:grid;gap:4px\">Пароль<span style=\"display:flex;gap:4px\"><input id=\"ap\" type=\"password\" autocomplete=\"current-password\" style=\"padding:6px;flex:1;min-width:0\">"
         "<button type=\"button\" id=\"apv\" title=\"Показать пароль\" style=\"padding:0 10px;border:1px solid #ccc;border-radius:4px;background:#f3f4f6;color:#111\">👁</button></span></label>'")
    n3 = s.count(a); s = s.replace(a, b)
    s, n4 = re.subn(r"<b style=\"font-size:16px\">Вход в [^<]*</b>", "<b style=\"font-size:16px\">Вход</b>", s, count=1)
    a = "$('af').onsubmit=async e=>{e.preventDefault();const u=$('au').value,pw=$('ap').value;if(!pw)return $('ae').textContent='Введите пароль.';"
    b = ("$('apv').onclick=()=>{const i=$('ap');i.type=i.type=='password'?'text':'password'};"
         "$('af').onsubmit=async e=>{e.preventDefault();const u=$('au').value.trim().toLowerCase(),pw=$('ap').value;if(!u)return $('ae').textContent='Введите логин.';if(!pw)return $('ae').textContent='Введите пароль.';")
    n5 = s.count(a); s = s.replace(a, b)
    a = "authReq({email:u+ADOM,password:pw},'password')"
    b = "authReq({email:(u.includes('@')?u:u+ADOM),password:pw},'password')"
    n6 = s.count(a); s = s.replace(a, b)
    a = "$('ae').textContent=err.code==400?'Неверный пароль.':"
    b = "$('ae').textContent=err.code==400?'Неверный логин или пароль.':"
    n7 = s.count(a); s = s.replace(a, b)
    a = "setTimeout(()=>{try{$('ap').focus()}catch(e){}},50)"
    b = "setTimeout(()=>{try{($('au').value?$('ap'):$('au')).focus()}catch(e){}},50)"
    n8 = s.count(a); s = s.replace(a, b)
    a = "o.style.cssText='position:fixed;inset:0;z-index:3000;background:rgba(15,23,42,.6);"
    b = "o.style.cssText='position:fixed;inset:0;z-index:3000;background:#0f172a;"
    n9 = s.count(a); s = s.replace(a, b)
    c = [n1, n2, n3, n4, n5, n6, n7, n8, n9]
    assert all(x == 1 for x in c), (fn, c)
    open(fn, 'w', encoding='utf-8').write(s)
    print(fn, 'ok')
