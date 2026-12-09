# Бот, правило Иля 10.12.2026: фото с номером опоры БЕЗ вида работы = кронирование под СИП (бригада), бот сам раскладывает
# пары по соседним опорам; фото С видом работы (или кнопка «🌳») — привязываются к указанной опоре. «общее» — просто фото опоры.
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def R(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:100], s.count(a)); s = s.replace(a, b)
R('    if (k == 19) return role != "crew" || !!wd(p, 19);\n    if (k == 20) return role == "crew" || !!wd(p, 20);\n',
  '    if (k == 19) return !!wd(p, 19);\n')
R('  if (ksip) ks.add(role == "crew" ? 20 : 19);', '  if (ksip) ks.add(20);')
R('''function photoKind(text: string, role: string) {
  const t = (text || "").toLowerCase();
  const ks = works(t, role);
  const k = ks.includes(20) ? 20 : ks.includes(19) ? 19 : ks.includes(14) ? 14 : ks.includes(9) ? 9 : 0;
  const kind = KSP.includes(k) ? "after" : /(^|[^а-я])до([^а-я]|$)/.test(t) ? "before" : "after";
  return { k, kind };
}''', '''function photoKind(text: string, role: string) {
  const t = (text || "").toLowerCase();
  const ks = works(t, role);
  // без вида работы — кронирование под СИП (бригада), бот раскладывает по соседним опорам; «общее» / «фото опоры» — обычное фото опоры
  if (!ks.length && !/общ|фото\\s*опор/.test(t)) return { k: 20, kind: "after", auto: true };
  const k = ks.includes(20) ? 20 : ks.includes(19) ? 19 : ks.includes(14) ? 14 : ks.includes(9) ? 9 : 0;
  const kind = KSP.includes(k) ? "after" : /(^|[^а-я])до([^а-я]|$)/.test(t) ? "before" : "after";
  return { k, kind, auto: false };
}''')
R('async function savePhoto(uid: string, fileId: string, k: number, kind: string, ed: string, mime = "image/jpeg") {',
  'async function savePhoto(uid: string, fileId: string, k: number, kind: string, ed: string, mime = "image/jpeg", auto = false) {')
R('const path = `${uid.replace(/[^\\w-]/g, "_")}/${k}/${kind}/${msk()}',
  'const path = `${uid.replace(/[^\\w-]/g, "_")}/${k}/${auto ? "auto" : kind}/${msk()}')
# kronFix: только «авто»-фото; если на опоре уже есть своё (привязанное) кронирование — все пары уходят на соседей
R('''  const O = A.filter((x) => x.path.startsWith(dir));''',
  '''  const O = A.filter((x) => x.path.startsWith(dir) && x.path.includes("/auto/"));
  const own = A.some((x) => x.uid == uid0 && !O.includes(x));
  const start = own ? 0 : 2;''')
R('  if (O.length > 2) {', '  if (O.length > start) {')
R('    const foreign = new Set(A.filter((x) => !x.path.startsWith(dir)).map((x) => x.uid));',
  '    const foreign = new Set(A.filter((x) => !O.includes(x)).map((x) => x.uid));')
R('    for (let i = 2; i < O.length; i += 2) pairs.push(O.slice(i, i + 2));',
  '    for (let i = start; i < O.length; i += 2) pairs.push(O.slice(i, i + 2));')
R('''async function pend(chat: number''', '''async function kronSummary(uid0: string, k: number) {
  const dir = uid0.replace(/[^\\w-]/g, "_") + "/";
  const { data } = await SB.from("pole_photos").select("uid,path").eq("k", k).like("path", dir + "%").limit(10000);
  const L = ((data || []) as { uid: string; path: string }[]).filter((x) => x.path.startsWith(dir) && x.path.includes("/auto/"));
  const { P } = await poles(true);
  const U = new Map(P.map((q) => [q.uid, q]));
  const c = new Map<string, number>();
  for (const x of L) c.set(x.uid, (c.get(x.uid) || 0) + 1);
  return [...c].map(([u, n]) => `${U.get(u)?.id || u} — ${n} фото`).join(", ");
}
async function pend(chat: number''')
# обработчик фото
R('if (g) { const p = await poleByUid(g.payload.uid); if (p) { found = [p]; pk = { k: g.payload.k, kind: g.payload.kind }; } }',
  'if (g) { const p = await poleByUid(g.payload.uid); if (p) { found = [p]; pk = { k: g.payload.k, kind: g.payload.kind, auto: !!g.payload.auto }; } }')
R('if (t) { const p = await poleByUid(t.payload.uid); if (p) { found = [p]; if (!text) pk = { k: t.payload.k ?? 0, kind: t.payload.kind || "after" }; } }',
  'if (t) { const p = await poleByUid(t.payload.uid); if (p) { found = [p]; if (!text) pk = { k: t.payload.k ?? 0, kind: t.payload.kind || "after", auto: !!t.payload.auto }; } }')
R('''    try { await savePhoto(p.uid, photo.file_id, pk.k, pk.kind, ed, mime); } catch (e) { return send(chat, "Фото не сохранено: " + esc((e as Error).message || e)); }
    if (KSP.includes(pk.k)) {
      let mv: string[] = [];
      try { mv = await kronFix(p.uid, pk.k, role, ed); } catch (e) { console.log("kronFix", (e as Error)?.stack || e); }
      if (mv.length) await send(chat, `🌳 Лишние фото кронирования с <b>${esc(p.id)}</b> перенесены на соседние опоры: ${esc(mv.join(", "))} (2 фото = 1 дерево, работа отмечена).`);
    }
''', '''    try { await savePhoto(p.uid, photo.file_id, pk.k, pk.kind, ed, mime, pk.auto); } catch (e) { return send(chat, "Фото не сохранено: " + esc((e as Error).message || e)); }
    if (pk.auto) {
      // ждём, пока придут все фото пачки; раскладывает и отвечает только последний обработчик
      const { data: r } = await SB.from("bot_pending").insert({ chat_id: chat, kind: "kauto", payload: { uid: p.uid, k: pk.k } }).select("id").single();
      const myId = r?.id || 0;
      const job = (async () => {
        await new Promise((res) => setTimeout(res, 6000));
        const last = (await pend(chat, "kauto", 10)).find((x) => x.payload.uid == p.uid);
        if (last && last.id != myId) return;
        try { await kronFix(p.uid, pk.k, role, ed); } catch (e) { console.log("kronFix", (e as Error)?.stack || e); }
        const s = await kronSummary(p.uid, pk.k);
        await send(chat, `🌳 Кронирование под СИП (бригада), 2 фото = 1 дерево:\\n${esc(s)}\\nРабота отмечена на этих опорах.\\n\\nЕсли это не кронирование — подпишите вид работы (или «общее») и пришлите заново.`, { reply_markup: { inline_keyboard: [[{ text: "Открыть карточку", callback_data: `c|${p.uid}` }]] } });
      })();
      const ER = (globalThis as any).EdgeRuntime;
      if (ER?.waitUntil) ER.waitUntil(job); else await job;
      return;
    }
    if (KSP.includes(pk.k)) await applyMark([p.uid], [pk.k], true, msk(), role, ed);
''')
# фото, ожидавшие номер опоры
R('''    const kk = new Set<number>();
    for (const w of waiting.reverse()) { try { await savePhoto(p.uid, w.payload.file_id, w.payload.k || 0, w.payload.kind || "after", ed, w.payload.mime || "image/jpeg"); ok++; kk.add(w.payload.k || 0); } catch (_) { /* */ } }
    await SB.from("bot_pending").delete().in("id", waiting.map((w) => w.id));
    let mv: string[] = [];
    for (const k of kk) if (KSP.includes(k)) { try { mv = mv.concat(await kronFix(p.uid, k, role, ed)); } catch (e) { console.log("kronFix", (e as Error)?.stack || e); } }
    await send(chat, `📷 Добавлено фото к <b>${esc(p.id)}</b>: ${ok}.` + (mv.length ? ` 🌳 Лишние пары кронирования — на соседние опоры: ${esc(mv.join(", "))}.` : ""));''',
  '''    let auto = false, kx = 0;
    for (const w of waiting.reverse()) { try { await savePhoto(p.uid, w.payload.file_id, w.payload.k || 0, w.payload.kind || "after", ed, w.payload.mime || "image/jpeg", !!w.payload.auto); ok++; if (w.payload.auto) auto = true; else if (KSP.includes(w.payload.k)) kx = w.payload.k; } catch (_) { /* */ } }
    await SB.from("bot_pending").delete().in("id", waiting.map((w) => w.id));
    let s = "";
    if (auto) { try { await kronFix(p.uid, 20, role, ed); s = await kronSummary(p.uid, 20); } catch (e) { console.log("kronFix", (e as Error)?.stack || e); } }
    if (kx) await applyMark([p.uid], [kx], true, msk(), role, ed);
    await send(chat, `📷 Добавлено фото к <b>${esc(p.id)}</b>: ${ok}.` + (s ? `\\n🌳 Кронирование под СИП (бригада), 2 фото = 1 дерево: ${esc(s)}. Работа отмечена.` : ""));''')
# кнопки
R('    const k = role == "crew" ? 20 : 19;\n    await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_target", payload: { uid: p.uid, k, kind: "after" } });',
  '    await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_target", payload: { uid: p.uid, k: 20, kind: "after", auto: false } });')
R('(в течение 30 минут).\\n2 фото = 1 дерево. Если фото больше двух, лишние пары уйдут на соседние опоры по линии СИП, работа отметится на каждой.`);',
  '(в течение 30 минут). Все фото привяжутся к этой опоре.`);')
R('payload: { uid: p.uid, k: 0, kind: "after" } });', 'payload: { uid: p.uid, k: 20, kind: "after", auto: true } });')
R('(в течение 30 минут). Для подрезки крон подпишите «кроны до» или «кроны после»; для кронирования под СИП — кнопка «🌳 Кронирование».`);',
  '(в течение 30 минут). Без подписи фото считаются кронированием под СИП: 2 фото = 1 дерево, лишние пары уйдут на соседние опоры. Для подрезки крон подпишите «кроны до/после», для общего фото опоры — «общее».`);')
R("• Кронирование под СИП: кнопка «🌳 Кронирование» в карточке опоры или подпись <code>ТП76-10 кронирование</code>. 2 фото = 1 дерево; если фото больше двух, лишние пары уходят на соседние опоры по СИП, работа отмечается на каждой.",
  "• Кронирование под СИП (бригада): фото с подписью только номера опоры <code>ТП76-10</code> — 2 фото = 1 дерево, лишние пары бот сам разносит на соседние опоры по СИП и отмечает там работу. С видом работы (<code>ТП76-10 кронирование</code>, кнопка «🌳») — все фото к этой опоре.\n• Общее фото опоры — подпись <code>ТП76-10 общее</code>.")
R("• Фото: отправьте фото с подписью <code>ТП76-10</code> (подрезка крон — <code>ТП76-10 кроны до</code> / <code>после</code>).",
  "• Фото подрезки крон: <code>ТП76-10 кроны до</code> / <code>после</code>.")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
