# Бот: кронирование под СИП (19 — наши, 20 — бригада), фото 2 на дерево, лишние пары — на соседние опоры по СИП (Иль)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def R(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:90], s.count(a)); s = s.replace(a, b)
R('[17, "Подключение светильников к СИП (Иль)"], [18, "Подключение светильников к СИП (нач. участка)"]];',
  '[17, "Подключение светильников к СИП (Иль)"], [18, "Подключение светильников к СИП (нач. участка)"], [19, "Кронирование под СИП"], [20, "Кронирование под СИП (бригада)"]];')
R('17: "Подключение", 18: "Подключение (бригада)" };', '17: "Подключение", 18: "Подключение (бригада)", 19: "Кронир. под СИП", 20: "Кронир. под СИП (бригада)" };')
R('const CREW_K = [5, 6, 11, 12, 14, 18];', 'const CREW_K = [5, 6, 11, 12, 14, 18, 20];\nconst KSP = [19, 20];')
R('    if (k == 18) return role == "crew" || !!wd(p, 18);\n',
  '    if (k == 18) return role == "crew" || !!wd(p, 18);\n    if (k == 19) return role != "crew" || !!wd(p, 19);\n    if (k == 20) return role == "crew" || !!wd(p, 20);\n')
R('  if (/(^|[^а-я])сип|провод|протян/.test(t)) ks.add(5);',
  '  const ksip = /кронир|под\\s*сип/.test(t);\n  if (/(^|[^а-я])сип|провод|протян/.test(t) && !ksip) ks.add(5);')
R('  if (/подрез|обрез|кронир|крон(?!ш)/.test(t)) ks.add(role == "crew" ? 14 : 9);',
  '  if (ksip) ks.add(role == "crew" ? 20 : 19);\n  else if (/подрез|обрез|крон(?!ш)/.test(t)) ks.add(role == "crew" ? 14 : 9);')
R('  const k = ks.includes(14) ? 14 : ks.includes(9) ? 9 : 0;\n  const kind = /(^|[^а-я])до([^а-я]|$)/.test(t) ? "before" : "after";',
  '  const k = ks.includes(20) ? 20 : ks.includes(19) ? 19 : ks.includes(14) ? 14 : ks.includes(9) ? 9 : 0;\n  const kind = KSP.includes(k) ? "after" : /(^|[^а-я])до([^а-я]|$)/.test(t) ? "before" : "after";')
R("• Фото: отправьте фото с подписью <code>ТП76-10</code> (для кронирования — <code>ТП76-10 кроны до</code> / <code>после</code>).",
  "• Фото: отправьте фото с подписью <code>ТП76-10</code> (подрезка крон — <code>ТП76-10 кроны до</code> / <code>после</code>).\n• Кронирование под СИП: кнопка «🌳 Кронирование» в карточке опоры или подпись <code>ТП76-10 кронирование</code>. 2 фото = 1 дерево; если фото больше двух, лишние пары уходят на соседние опоры по СИП, работа отмечается на каждой.")
R('    `• Кронирование: ${cnt(9) + cnt(14)} опор`];',
  '    `• Подрезка крон: ${cnt(9) + cnt(14)} опор`,\n    `• Кронирование под СИП: ${S.filter((p) => wd(p, 19) || wd(p, 20)).length} опор`];')
R('    ["Подрезка крон деревьев", "опор", (p) => +(on(p, 9) || on(p, 14))],',
  '    ["Подрезка крон деревьев", "опор", (p) => +(on(p, 9) || on(p, 14))],\n    ["Кронирование под СИП", "дер.", (p) => +(on(p, 19) || on(p, 20))],')
# кнопка в карточке
R('  kb.push([{ text: "📷 Добавить фото", callback_data: `f|${p.uid}` }, { text: "🗺 На карте", url: mapUrl(p, role) }]);',
  '  kb.push([{ text: "📷 Добавить фото", callback_data: `f|${p.uid}` }, { text: "🌳 Кронирование", callback_data: `fk|${p.uid}` }]);\n  kb.push([{ text: "🗺 На карте", url: mapUrl(p, role) }]);')
R('''  if (a == "f") {''', '''  if (a == "fk") {
    const p = await poleByUid(b);
    if (!p) return ack("Опора не найдена");
    const k = role == "crew" ? 20 : 19;
    await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_target", payload: { uid: p.uid, k, kind: "after" } });
    await ack();
    return send(chat, `🌳 Пришлите фото кронирования под СИП для <b>${esc(p.id)}</b> (в течение 30 минут).\\n2 фото = 1 дерево. Если фото больше двух, лишние пары уйдут на соседние опоры по линии СИП, работа отметится на каждой.`);
  }
  if (a == "f") {''')
# после сохранения фото — распределение
R('''    try { await savePhoto(p.uid, photo.file_id, pk.k, pk.kind, ed, mime); } catch (e) { return send(chat, "Фото не сохранено: " + esc((e as Error).message || e)); }
    if (mg && (await pend(chat, "mg", 10)).filter((x) => x.payload.mg == mg).length > 1) return;
    return send(chat, `📷 Фото добавлено к <b>${esc(p.id)}</b>${pk.k ? " (кронирование, " + (pk.kind == "before" ? "до" : "после") + ")" : ""}.`''',
  '''    try { await savePhoto(p.uid, photo.file_id, pk.k, pk.kind, ed, mime); } catch (e) { return send(chat, "Фото не сохранено: " + esc((e as Error).message || e)); }
    if (KSP.includes(pk.k)) {
      let mv: string[] = [];
      try { mv = await kronFix(p.uid, pk.k, role, ed); } catch (e) { console.log("kronFix", (e as Error)?.stack || e); }
      if (mv.length) await send(chat, `🌳 Лишние фото кронирования с <b>${esc(p.id)}</b> перенесены на соседние опоры: ${esc(mv.join(", "))} (2 фото = 1 дерево, работа отмечена).`);
    }
    if (mg && (await pend(chat, "mg", 10)).filter((x) => x.payload.mg == mg).length > 1) return;
    return send(chat, `📷 Фото добавлено к <b>${esc(p.id)}</b>${KSP.includes(pk.k) ? " (кронирование под СИП)" : pk.k ? " (подрезка крон, " + (pk.kind == "before" ? "до" : "после") + ")" : ""}.`''')
R('''    for (const w of waiting.reverse()) { try { await savePhoto(p.uid, w.payload.file_id, w.payload.k || 0, w.payload.kind || "after", ed, w.payload.mime || "image/jpeg"); ok++; } catch (_) { /* */ } }
    await SB.from("bot_pending").delete().in("id", waiting.map((w) => w.id));
    await send(chat, `📷 Добавлено фото к <b>${esc(p.id)}</b>: ${ok}.`);''',
  '''    const kk = new Set<number>();
    for (const w of waiting.reverse()) { try { await savePhoto(p.uid, w.payload.file_id, w.payload.k || 0, w.payload.kind || "after", ed, w.payload.mime || "image/jpeg"); ok++; kk.add(w.payload.k || 0); } catch (_) { /* */ } }
    await SB.from("bot_pending").delete().in("id", waiting.map((w) => w.id));
    let mv: string[] = [];
    for (const k of kk) if (KSP.includes(k)) { try { mv = mv.concat(await kronFix(p.uid, k, role, ed)); } catch (e) { console.log("kronFix", (e as Error)?.stack || e); } }
    await send(chat, `📷 Добавлено фото к <b>${esc(p.id)}</b>: ${ok}.` + (mv.length ? ` 🌳 Лишние пары кронирования — на соседние опоры: ${esc(mv.join(", "))}.` : ""));''')
# функция распределения
R('''async function pend(chat: number''', '''// ---------- кронирование под СИП: 2 фото = 1 дерево, работа — на опору ----------
// Фото «родом» с опоры (папка в path) упорядочены по времени: первые два остаются на опоре, каждая следующая пара — на ближайшую
// по линии СИП свободную опору (без своего кронирования). Уже перенесённые пары не трогаем, так что повторный вызов ничего не меняет.
async function kronFix(uid0: string, k: number, role: string, ed: string) {
  const dir = uid0.replace(/[^\\w-]/g, "_") + "/";
  const { data: all } = await SB.from("pole_photos").select("id,uid,path,created_at").eq("k", k).order("created_at").order("id").limit(10000);
  const A = (all || []) as { id: string; uid: string; path: string }[];
  const O = A.filter((x) => x.path.startsWith(dir));
  const used = new Set([uid0]);
  const marks = new Set<string>();
  if (O.length) marks.add(uid0);
  const moved: string[] = [];
  if (O.length > 2) {
    const { P } = await poles(true);
    const U = new Map(P.map((q) => [q.uid, q]));
    const p0 = U.get(uid0);
    const foreign = new Set(A.filter((x) => !x.path.startsWith(dir)).map((x) => x.uid));
    const pairs: { id: string; uid: string }[][] = [];
    for (let i = 2; i < O.length; i += 2) pairs.push(O.slice(i, i + 2));
    const fixed = pairs.map((pr) => (pr.find((x) => x.uid != uid0) || null)?.uid || null);
    fixed.forEach((u) => u && used.add(u));
    const free = (q: Pole) => !q.x && !q.pp && !isG(q) && !used.has(q.uid) && !foreign.has(q.uid) && !wd(q, k);
    const adj = new Map<string, string[]>();
    for (const [a, b] of await sipEdges()) { (adj.get(a) || adj.set(a, []).get(a)!).push(b); (adj.get(b) || adj.set(b, []).get(b)!).push(a); }
    const dist = (q: Pole) => (p0 ? Math.hypot((q.lat - p0.lat) * 110950, (q.lon - p0.lon) * 111320 * Math.cos((p0.lat * Math.PI) / 180)) : 0);
    const need = fixed.filter((u) => !u).length;
    const T: Pole[] = [];
    const seen = new Set([uid0]);
    let lay = [uid0];
    while (lay.length && T.length < need) {
      const nx: string[] = [];
      for (const x of lay) for (const y of adj.get(x) || []) if (!seen.has(y)) { seen.add(y); nx.push(y); }
      nx.map((u) => U.get(u)).filter((q): q is Pole => !!q).sort((a, b) => dist(a) - dist(b)).forEach((q) => { if (T.length < need && free(q)) { T.push(q); used.add(q.uid); } });
      lay = nx;
    }
    if (T.length < need && p0) P.filter((q) => free(q) && dist(q) < 150).sort((a, b) => dist(a) - dist(b)).slice(0, need - T.length).forEach((q) => { T.push(q); used.add(q.uid); });
    pairs.forEach((pr, j) => {
      const to = fixed[j] || (T.shift()?.uid ?? null);
      if (!to) return;
      fixed[j] = to;
      marks.add(to);
    });
    for (let j = 0; j < pairs.length; j++) {
      const to = fixed[j];
      if (!to) continue;
      const mv = pairs[j].filter((x) => x.uid != to);
      if (!mv.length) continue;
      await SB.from("pole_photos").update({ uid: to, ed }).in("id", mv.map((x) => x.id));
      const q = U.get(to);
      if (q && !moved.includes(q.id)) moved.push(q.id);
    }
  }
  if (marks.size) await applyMark([...marks], [k], true, msk(), role, ed);
  return moved;
}
async function pend(chat: number''')
R('Для кронирования подпишите «кроны до» или «кроны после».`);', 'Для подрезки крон подпишите «кроны до» или «кроны после»; для кронирования под СИП — кнопка «🌳 Кронирование».`);')
R('"Бригада может отмечать только: СИП, светильник, кронштейн, котлован заземления, подрезку крон."', '"Бригада может отмечать только: СИП, светильник, кронштейн, котлован заземления, подрезку крон, кронирование под СИП, подключение."')
open(p, 'w', encoding='utf-8').write(s)
print('ok')
