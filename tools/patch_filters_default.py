# Галочки «установленные», «оставшиеся», «линии» всегда включены при открытии карты:
# браузер больше не восстанавливает их прежнее состояние при обновлении/«назад» (autocomplete=off + pageshow). Иль, 21.12.2026
import pathlib
R = pathlib.Path(__file__).resolve().parent.parent
JS = ("<script>/*FDEF*/addEventListener('pageshow',e=>{if(!e.persisted)return;['fd','fr','fl'].forEach(i=>{const b=document.getElementById(i);"
      "if(b&&!b.checked){b.checked=true;b.dispatchEvent(new Event('change',{bubbles:true}))}})});</script>\n</body>")
for n in ['montazh.html','redaktor.html','prosmotr.html','uchastki.html','zamechaniya.html','zamechaniya-prosmotr.html']:
    p = R / n; s = p.read_text(encoding='utf-8')
    if '/*FDEF*/' in s: print(n, 'уже'); continue
    for i in ['fd', 'fr', 'fl']:
        a = f'<input type="checkbox" id="{i}" checked>'
        assert s.count(a) == 1, (n, i)
        s = s.replace(a, f'<input type="checkbox" id="{i}" checked autocomplete="off">')
    k = s.rindex('</body>')
    s = s[:k] + JS + s[k+len('</body>'):]
    p.write_text(s, encoding='utf-8'); print(n, 'ok')
