# -*- coding: utf-8 -*-
"""Вход обязателен на всех страницах (Иль, 20.12.2026).
- подключает lib/authgate.js сразу после lib/gw.js (на index.html — в <head>);
- страницам со своим окном входа ставит window.AUTHGATE_OWN=1;
- убирает ссылку «Открыть только просмотр, без входа»."""
import pathlib, re
OWN = {'redaktor.html', 'montazh.html', 'uchastki.html', 'zamechaniya.html'}
ALL = ['redaktor.html','montazh.html','uchastki.html','zamechaniya.html','prosmotr.html','zamechaniya-prosmotr.html',
       'svetilniki.html','vyvoz.html','vyvoz-vetok.html','index.html']
GW = '<script src="lib/gw.js"></script>'
for f in ALL:
    p = pathlib.Path(f); s = p.read_text(encoding='utf-8')
    if 'lib/authgate.js' in s: print(f, 'уже'); continue
    tag = ('<script>window.AUTHGATE_OWN=1</script>' if f in OWN else '') + '<script src="lib/authgate.js?v=1"></script>'
    if GW in s:
        assert s.count(GW) == 1, f; s = s.replace(GW, GW + tag)
    else:
        assert s.count('</head>') == 1, f; s = s.replace('</head>', tag + '</head>')
    s, n = re.subn(r"\+?'?<a href=\"(?:zamechaniya-)?prosmotr\.html\" style=\"font-size:13px\">Открыть только просмотр, без входа</a>", lambda m: "" if not m.group(0).startswith("+'") else "+'", s)
    p.write_text(s, encoding='utf-8'); print(f, 'ok, ссылок убрано:', n)
