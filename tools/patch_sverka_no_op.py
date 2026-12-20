# Сверка: убран пункт «Опора установлена» (op) — из списка пунктов, фильтра и коротких названий. Иль, 21.12.2026
# Старые отметки sk.op в базе остаются, но больше нигде не учитываются.
import pathlib
p = pathlib.Path(__file__).resolve().parent.parent / 'redaktor.html'
s = p.read_text(encoding='utf-8')
for a, b in [("SWRI=[['op','Опора установлена',4],", "SWRI=["),
             ('<option value="op">Опора установлена</option>', ''),
             ("SWRS={op:'Опора',", "SWRS={")]:
    assert s.count(a) == 1, a
    s = s.replace(a, b)
p.write_text(s, encoding='utf-8'); print('ok')
