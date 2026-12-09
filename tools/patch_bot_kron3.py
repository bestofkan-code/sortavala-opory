# Бот, правило Иля 10.12.2026: пересланные фото — кронирование бригады (20), загруженные самим — наше (19). Начальник участка в боте — всегда 20.
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def R(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:100], s.count(a)); s = s.replace(a, b)
R('''    const p = found[0];
    if (mg) await SB.from("bot_pending").insert({ chat_id: chat, kind: "mg", payload: { mg, uid: p.uid, ...pk } });''',
  '''    const p = found[0];
    // пересланное фото — работа бригады, своё — наше кронирование
    if (KSP.includes(pk.k)) pk.k = role == "crew" || isFwd(msg) ? 20 : 19;
    if (mg) await SB.from("bot_pending").insert({ chat_id: chat, kind: "mg", payload: { mg, uid: p.uid, ...pk } });''')
R('''      await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_wait", payload: { file_id: photo.file_id, mime, mg: mg || null, ...pk } });''',
  '''      if (KSP.includes(pk.k)) pk.k = role == "crew" || isFwd(msg) ? 20 : 19;
      await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_wait", payload: { file_id: photo.file_id, mime, mg: mg || null, ...pk } });''')
R('''        await send(chat, `🌳 Кронирование под СИП (бригада), 2 фото = 1 дерево:\\n${esc(s)}''',
  '''        await send(chat, `🌳 Кронирование под СИП ${pk.k == 20 ? "(бригада, пересланные фото)" : "(наше)"}, 2 фото = 1 дерево:\\n${esc(s)}''')
R('''    let auto = false, kx = 0;
    for (const w of waiting.reverse()) { try { await savePhoto(p.uid, w.payload.file_id, w.payload.k || 0, w.payload.kind || "after", ed, w.payload.mime || "image/jpeg", !!w.payload.auto); ok++; if (w.payload.auto) auto = true; else if (KSP.includes(w.payload.k)) kx = w.payload.k; } catch (_) { /* */ } }
    await SB.from("bot_pending").delete().in("id", waiting.map((w) => w.id));
    let s = "";
    if (auto) { try { await kronFix(p.uid, 20, role, ed); s = await kronSummary(p.uid, 20); } catch (e) { console.log("kronFix", (e as Error)?.stack || e); } }
    if (kx) await applyMark([p.uid], [kx], true, msk(), role, ed);
    await send(chat, `📷 Добавлено фото к <b>${esc(p.id)}</b>: ${ok}.` + (s ? `\\n🌳 Кронирование под СИП (бригада), 2 фото = 1 дерево: ${esc(s)}. Работа отмечена.` : ""));''',
  '''    const ak = new Set<number>(), kx = new Set<number>();
    for (const w of waiting.reverse()) { try { await savePhoto(p.uid, w.payload.file_id, w.payload.k || 0, w.payload.kind || "after", ed, w.payload.mime || "image/jpeg", !!w.payload.auto); ok++; if (w.payload.auto) ak.add(w.payload.k); else if (KSP.includes(w.payload.k)) kx.add(w.payload.k); } catch (_) { /* */ } }
    await SB.from("bot_pending").delete().in("id", waiting.map((w) => w.id));
    const sl: string[] = [];
    for (const k of ak) { try { await kronFix(p.uid, k, role, ed); sl.push(`🌳 Кронирование под СИП ${k == 20 ? "(бригада)" : "(наше)"}, 2 фото = 1 дерево: ${esc(await kronSummary(p.uid, k))}. Работа отмечена.`); } catch (e) { console.log("kronFix", (e as Error)?.stack || e); } }
    for (const k of kx) await applyMark([p.uid], [k], true, msk(), role, ed);
    await send(chat, `📷 Добавлено фото к <b>${esc(p.id)}</b>: ${ok}.` + (sl.length ? "\\n" + sl.join("\\n") : ""));''')
R('''    if (k == 19) return !!wd(p, 19);\n''', '''    if (k == 19) return role != "crew" || !!wd(p, 19);\n''')
R('''const isRemove = (t: string) =>''', '''// переслано из другого чата / от другого человека (Bot API: forward_origin, у старых клиентов — forward_date)
const isFwd = (m: any) => !!(m && (m.forward_origin || m.forward_date || m.forward_from || m.forward_from_chat || m.forward_sender_name));
const isRemove = (t: string) =>''')
R('''    await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_target", payload: { uid: p.uid, k: 20, kind: "after", auto: false } });''',
  '''    await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_target", payload: { uid: p.uid, k: role == "crew" ? 20 : 19, kind: "after", auto: false } });''')
R('''  if (ksip) ks.add(20);''', '''  if (ksip) ks.add(role == "crew" ? 20 : 19);''')
R("• Кронирование под СИП (бригада): фото с подписью только номера опоры <code>ТП76-10</code> — 2 фото = 1 дерево, лишние пары бот сам разносит на соседние опоры по СИП и отмечает там работу. С видом работы (<code>ТП76-10 кронирование</code>, кнопка «🌳») — все фото к этой опоре.",
  "• Кронирование под СИП: фото с подписью только номера опоры <code>ТП76-10</code> — 2 фото = 1 дерево, лишние пары бот сам разносит на соседние опоры по СИП и отмечает там работу. С видом работы (<code>ТП76-10 кронирование</code>, кнопка «🌳») — все фото к этой опоре. Пересланные фото — кронирование бригады, свои — наше.")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
