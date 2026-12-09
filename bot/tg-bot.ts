// Telegram-бот карты опор «Сортавала».
// Supabase Edge Function «tg-bot». Секрет TELEGRAM_BOT_TOKEN задаётся в настройках Supabase (Edge Functions → Secrets).
// Webhook: GET <url>?setup=<admin_code из bot_config>. Вечерняя сводка: <url>?cron=<cron_key из bot_config>.
import { createClient } from "npm:@supabase/supabase-js@2";
import * as XLSX from "npm:xlsx@0.18.5";
import SIP_EDGES from "./sip_edges.json" with { type: "json" };

const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
const SURL = Deno.env.get("SUPABASE_URL") || "";
const SB = createClient(SURL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", { auth: { persistSession: false } });
const API = "https://api.telegram.org/bot" + TOKEN;
const FN_URL = SURL + "/functions/v1/tg-bot";
const MAP = "https://bestofkan-code.github.io/sortavala-opory/";

const NAMES = ["Иль", "Женя", "Леонид", "Никита"];
const CREW = "Начальник участка";
const WK: [number, string][] = [[1, "Забурен котлован"], [11, "Котлован заземления"], [2, "Установлена закладная"], [3, "Забетонирована"], [10, "Гравитационный фундамент"], [4, "Установлена опора"], [16, "Установлен цоколь"], [12, "Установлен кронштейн"], [5, "Протянут СИП"], [6, "Установлен светильник"], [7, "Демонтаж забора"], [8, "Демонтаж старой опоры"], [9, "Подрезка крон деревьев"], [14, "Подрезка крон (бригада)"], [13, "Вывоз отходов"], [17, "Подключение светильников к СИП (Иль)"], [18, "Подключение светильников к СИП (нач. участка)"], [19, "Кронирование под СИП"], [20, "Кронирование под СИП (бригада)"]];
const WN: Record<number, string> = Object.fromEntries(WK);
const SH: Record<number, string> = { 1: "Котлован", 11: "Заземление", 2: "Закладная", 3: "Бетон", 10: "Грав. фундамент", 4: "Опора", 16: "Цоколь", 12: "Кронштейн", 5: "СИП", 6: "Светильник", 7: "Забор", 8: "Демонтаж", 9: "Кроны", 14: "Кроны (бригада)", 13: "Вывоз", 17: "Подключение", 18: "Подключение (бригада)", 19: "Кронир. под СИП", 20: "Кронир. под СИП (бригада)" };
const CREW_K = [5, 6, 11, 12, 14, 18, 20];
const KSP = [19, 20];
const U2TP = new Set(["22", "29", "89", "90", "97"]);
const U2ID = new Set(["ТП60-32", "ТП98-42", "ТП98-43", "ТП98-41", "ТП60-35", "ТП60-33", "ТП60-34"]);
const uch = (p: { tp: string; id: string }) => (U2TP.has(String(p.tp)) || U2ID.has(p.id) ? 2 : 1);
const OK_ROLES = ["user", "crew", "admin"];

// ---------- утилиты ----------
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const msk = (off = 0) => new Date(Date.now() + 3 * 3600e3 + off * 86400e3).toISOString().slice(0, 10);
const dm = (d: string) => (/^\d{4}-\d\d-\d\d/.test(d || "") ? d.slice(8, 10) + "." + d.slice(5, 7) : d);
const dmy = (d: string) => dm(d) + "." + d.slice(0, 4);
async function tg(method: string, body: Record<string, unknown>) {
  const r = await fetch(API + "/" + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) console.log("tg error", method, JSON.stringify(j).slice(0, 300));
  return j;
}
const send = (chat: number, text: string, extra: Record<string, unknown> = {}) =>
  tg("sendMessage", { chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true, ...extra });
async function sendLong(chat: number, text: string) {
  const parts: string[] = [];
  let cur = "";
  for (const line of text.split("\n")) {
    if ((cur + line).length > 3800) { parts.push(cur); cur = ""; }
    cur += line + "\n";
  }
  if (cur.trim()) parts.push(cur);
  for (const p of parts) await send(chat, p);
}
async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function cfg(key: string) {
  const { data } = await SB.from("bot_config").select("value").eq("key", key).maybeSingle();
  return data?.value || "";
}

// ---------- опоры ----------
type Pole = { uid: string; id: string; tp: string; n: number; t: string; f: string | null; g: boolean; x: boolean; pp: boolean; lat: number; lon: number; w: Record<string, string> | null; kr: number; ka: number | null; sv: number; done: boolean; date: string | null; note: string | null; h: number | null; ed: string | null };
const PCOLS = "uid,id,tp,n,t,f,g,x,pp,lat,lon,w,kr,ka,sv,done,date,note,h,ed";
let PC: { at: number; P: Pole[]; idx: Map<string, Pole> } | null = null;
function norm(s: string) {
  return s.toLowerCase().replace(/ё/g, "е").replace(/[–—−_]/g, "-").replace(/№/g, "")
    .replace(/ktp|kтп|кtp/g, "ктп").replace(/tp|тp|tп/g, "тп").replace(/e\s*2|е\s*2/g, "э2");
}
function aliases(id: string) {
  const k = norm(id).replace(/\s+/g, "");
  const a = new Set([k]);
  let m;
  if ((m = k.match(/^тп(\d.*)$/))) a.add(m[1]);
  if ((m = k.match(/^ктп(\d.*)$/))) { a.add(m[1]); a.add("тп" + m[1]); }
  if ((m = k.match(/^шунодорожная(-.*)$/))) ["дорожная", "шуно", "шд"].forEach((p) => a.add(p + m[1]));
  return [...a];
}
async function poles(force = false) {
  if (!force && PC && Date.now() - PC.at < 30e3) return PC;
  const { data, error } = await SB.from("poles").select(PCOLS).limit(5000);
  if (error) throw error;
  const P = (data || []) as Pole[];
  const idx = new Map<string, Pole>();
  for (const p of P) for (const a of aliases(p.id)) { const o = idx.get(a); if (!o || (o.x && !p.x)) idx.set(a, p); }
  PC = { at: Date.now(), P, idx };
  return PC;
}
async function poleByUid(uid: string) {
  const { data } = await SB.from("poles").select(PCOLS).eq("uid", uid).maybeSingle();
  return data as Pole | null;
}
async function findPoles(text: string) {
  const { idx } = await poles();
  const t = norm(text);
  const re = /(ктп|тп|шуно\s*дорожная|дорожная|шуно|шд)?\s*-?\s*(\d{1,3})?\s*-\s*(э2\s*-\s*)?(\d{1,3})(?!\d)/g;
  const out: Pole[] = [];
  const miss: string[] = [];
  let m;
  while ((m = re.exec(t))) {
    if (!m[1] && !m[2]) continue;
    const key = (m[1] || "").replace(/\s+/g, "") + (m[2] || "") + "-" + (m[3] ? "э2-" : "") + m[4];
    const p = idx.get(key);
    if (p) { if (!out.includes(p)) out.push(p); } else miss.push(m[0].trim());
  }
  return { found: out, miss };
}
const wd = (p: Pole, k: number) => (k == 4 ? (p.done ? p.date || "да" : "") : (p.w && p.w[String(k)]) || "");
const isG = (p: Pole) => p.f == "G" || !!wd(p, 10);
const tpn = (t: string) => (/^\d/.test(t || "") ? "ТП-" + t : t || "—");
function visibleKeys(p: Pole, role: string) {
  return WK.map(([k]) => k).filter((k) => {
    if (k == 13) return !!wd(p, 13);
    if (k == 10) return isG(p);
    if (k == 7) return !!wd(p, 7);
    if (k == 9) return role != "crew" || !!wd(p, 9);
    if (k == 14) return role == "crew" || !!wd(p, 14);
    if (k == 17) return role != "crew" || !!wd(p, 17);
    if (k == 18) return role == "crew" || !!wd(p, 18);
    if (k == 19) return role != "crew" || !!wd(p, 19);
    return true;
  });
}
const canEdit = (role: string, k: number) => role != "crew" || CREW_K.includes(k);
function setW(p: Pole, k: number, on: boolean, d: string, crew: boolean) {
  const w = { ...(p.w || {}) };
  const upd: Record<string, unknown> = {};
  if (k == 4) { upd.done = on; upd.date = on ? d : null; }
  else {
    if (on) w[String(k)] = d; else delete w[String(k)];
    if (k == 6 && on && !w["12"]) w["12"] = d;
    upd.w = w;
  }
  if (!crew) {
    if (k == 10 && on) upd.f = "G";
    if (k == 11 && on) upd.g = true;
    if ((k == 12 || k == 6) && on && !(+p.kr)) upd.kr = 1;
    if (k == 6) upd.sv = on ? Math.max(1, +p.kr || 1) : 0;
  }
  return upd;
}
async function photoCount(uid: string) {
  const { count } = await SB.from("pole_photos").select("id", { count: "exact", head: true }).eq("uid", uid);
  return count || 0;
}
function mapUrl(p: Pole, role: string) {
  return MAP + (role == "crew" ? "montazh.html" : "redaktor.html") + "?p=" + encodeURIComponent(p.uid);
}
async function card(p: Pole, role: string) {
  const kr = +p.kr ? (p.kr == 2 ? "кронштейн 2-рожк." : "кронштейн 1-рожк.") : "";
  const head = [tpn(p.tp), p.t == "A" ? "анкерная" : "стандартная", (p.h || 8) + " м", isG(p) ? "грав. фундамент" : "", p.g ? "заземление" : "", kr].filter(Boolean).join(" · ");
  const lines = [`<b>${esc(p.id)}</b>`, esc(head)];
  if (p.x) lines.push("⛔ <b>Исключена из проекта</b>");
  if (p.pp) lines.push("▫️ Предлагаемая опора");
  lines.push("");
  for (const k of visibleKeys(p, role)) { const v = wd(p, k); lines.push((v ? "✅ " : "⬜ ") + esc(WN[k]) + (v ? " — " + esc(dm(v)) : "")); }
  if (p.note) lines.push("", "📝 " + esc(p.note));
  const n = await photoCount(p.uid);
  lines.push("", "📷 Фото: " + n + (p.ed ? " · последняя правка: " + esc(p.ed) : ""));
  const kb: unknown[][] = [];
  if (!p.x) {
    const ks = visibleKeys(p, role).filter((k) => canEdit(role, k));
    for (let i = 0; i < ks.length; i += 2) kb.push(ks.slice(i, i + 2).map((k) => ({ text: (wd(p, k) ? "✅ " : "⬜ ") + SH[k], callback_data: `w|${p.uid}|${k}` })));
  }
  kb.push([{ text: "📷 Добавить фото", callback_data: `f|${p.uid}` }, { text: "🌳 Кронирование", callback_data: `fk|${p.uid}` }]);
  kb.push([{ text: "🗺 На карте", url: mapUrl(p, role) }]);
  return { text: lines.join("\n"), reply_markup: { inline_keyboard: kb } };
}

// ---------- разбор текста ----------
function works(text: string, role: string) {
  const t = text.toLowerCase().replace(/ё/g, "е");
  const ks = new Set<number>();
  if (/заземл/.test(t)) ks.add(11);
  else if (/котлован|бурен|бурил|забур/.test(t)) ks.add(1);
  if (/закладн/.test(t)) ks.add(2);
  if (/бетон/.test(t)) ks.add(3);
  if (/грав/.test(t)) ks.add(10);
  if (/цокол/.test(t)) ks.add(16);
  if (/кроншт/.test(t)) ks.add(12);
  const ksip = /кронир|под\s*сип/.test(t);
  if (/(^|[^а-я])сип|провод|протян/.test(t) && !ksip) ks.add(5);
  if (/светил|фонар/.test(t)) ks.add(6);
  if (/забор/.test(t)) ks.add(7);
  if (/демонт/.test(t)) ks.add(8);
  if (ksip) ks.add(role == "crew" ? 20 : 19);
  else if (/подрез|обрез|крон(?!ш)/.test(t)) ks.add(role == "crew" ? 14 : 9);
  if (/вывоз|мусор|отход/.test(t)) ks.add(13);
  if (/подключ|расключ/.test(t)) { ks.delete(5); ks.delete(6); ks.add(role == "crew" ? 18 : 17); }
  if (/(установ|постав)\S*\s+опор|опор\S*\s+(установ|постав)|стойк/.test(t)) ks.add(4);
  return [...ks];
}
function dateFrom(text: string) {
  const t = text.toLowerCase();
  if (/позавчера/.test(t)) return msk(-2);
  if (/вчера/.test(t)) return msk(-1);
  const m = t.match(/(?:^|[^\d])(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?(?!\d)/);
  if (m) {
    const y = m[3] ? (m[3].length == 2 ? "20" + m[3] : m[3]) : msk().slice(0, 4);
    const d = `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    if (!isNaN(Date.parse(d))) return d;
  }
  return msk();
}
// переслано из другого чата / от другого человека (Bot API: forward_origin, у старых клиентов — forward_date)
const isFwd = (m: any) => !!(m && (m.forward_origin || m.forward_date || m.forward_from || m.forward_from_chat || m.forward_sender_name));
const isRemove = (t: string) => /(сним|снять|отмен|убер|убрат|удал)/i.test(t);

// ---------- пользователи ----------
type BU = { chat_id: number; ed: string | null; role: string; daily: boolean; tg_user: string | null; tg_name: string | null };
async function getUser(id: number) {
  const { data } = await SB.from("bot_users").select("*").eq("chat_id", id).maybeSingle();
  return data as BU | null;
}
const approved = (u: BU | null) => !!u && OK_ROLES.includes(u.role) && !!u.ed;
function nameKb() {
  const rows = NAMES.map((n, i) => [{ text: n, callback_data: `reg|${i}` }]);
  rows.push([{ text: "Монтажная бригада", callback_data: "reg|c" }]);
  return { inline_keyboard: rows };
}
async function admins() {
  const { data } = await SB.from("bot_users").select("chat_id").eq("role", "admin");
  return (data || []).map((x: { chat_id: number }) => x.chat_id);
}
const HELP = `<b>Бот карты опор — Сортавала</b>

• Напишите номер опоры — <code>ТП76-10</code> или <code>76-10</code> — получите карточку с кнопками работ.
• Отметить сразу: <code>ТП76-10, ТП76-9 светильник</code> (можно «вчера» или дату <code>28.11</code>). Снять: <code>ТП76-10 снять светильник</code>.
• Фото подрезки крон: <code>ТП76-10 кроны до</code> / <code>после</code>.
• Кронирование под СИП: фото с подписью только номера опоры <code>ТП76-10</code> — 2 фото = 1 дерево, лишние пары бот сам разносит на соседние опоры по СИП и отмечает там работу. С видом работы (<code>ТП76-10 кронирование</code>, кнопка «🌳») — все фото к этой опоре. Пересланные фото — кронирование бригады, свои — наше.
• Общее фото опоры — подпись <code>ТП76-10 общее</code>.
• Геопозиция 📎 → ближайшие опоры.
• /today — сводка за сегодня (<code>/today 28.11</code> — за дату)
• /report — отчёт Excel за любой день (<code>/report 05.12</code>, <code>отчёт вчера</code>)
• /total — общее выполнение
• /sub — вкл/выкл вечернюю сводку`;

// ---------- СИП по карте ----------
const lampsOf = (p: Pole) => (+p.kr == 2 ? 2 : 1);
// Снимок трасс СИП с карты (пролёты [опора, опора, длина м]); при наличии bot_config.sip_edges берётся оттуда.
async function sipEdges(): Promise<[string, string, number][]> {
  try { const c = await cfg("sip_edges"); if (c) return JSON.parse(c); } catch (_) { /* снимок по умолчанию */ }
  return SIP_EDGES as [string, string, number][];
}
async function sipDay(day: string, P: Pole[]) {
  const U = new Map(P.map((p) => [p.uid, p]));
  const E = await sipEdges();
  const spans: { a: Pole; b: Pole; len: number }[] = [];
  for (const [ua, ub, len] of E) {
    const a = U.get(ua), b = U.get(ub);
    if (!a || !b || a.x || b.x) continue;
    const da = (wd(a, 5) || "").slice(0, 10), db = (wd(b, 5) || "").slice(0, 10);
    if (!/^\d{4}/.test(da) || !/^\d{4}/.test(db)) continue;
    if ((da > db ? da : db) != day) continue;
    spans.push({ a, b, len: +len || 0 });
  }
  const m = spans.reduce((x, s) => x + s.len, 0);
  const later = (s: { a: Pole; b: Pole }) => (String(wd(s.a, 5) || "").slice(0, 10) == day ? s.a : s.b);
  return { later, spans, m, m1: spans.filter((s) => uch(s.a) == 1).reduce((x, s) => x + s.len, 0), m2: spans.filter((s) => uch(s.a) == 2).reduce((x, s) => x + s.len, 0) };
}
const r1 = (x: number) => Math.round(x * 10) / 10;

// ---------- отчёт Excel за день ----------
async function whoMap(day: string) {
  const from = new Date(day + "T00:00:00+03:00").toISOString();
  const to = new Date(new Date(day + "T00:00:00+03:00").getTime() + 86400e3 * 30).toISOString();
  const { data: H } = await SB.from("history").select("uid,old,new,ed,ts").gte("ts", new Date(new Date(from).getTime() - 86400e3 * 3).toISOString()).lt("ts", to).order("ts").limit(20000);
  const who = new Map<string, string>();
  for (const h of (H || []) as { uid: string; old: Pole | null; new: Pole | null; ed: string | null }[]) {
    if (!h.new) continue;
    for (const [k] of WK) {
      const nv = k == 4 ? (h.new.done ? h.new.date : "") : h.new.w?.[String(k)];
      const ov = k == 4 ? (h.old?.done ? h.old?.date : "") : h.old?.w?.[String(k)];
      if (nv && nv != ov && String(nv).slice(0, 10) == day) who.set(h.uid + "|" + k, h.ed || "—");
    }
  }
  return who;
}
async function dayReport(day: string) {
  const { P } = await poles(true);
  const Q = P.filter((p) => !p.x);
  const on = (p: Pole, k: number) => String(wd(p, k) || "").slice(0, 10) == day;
  const who = await whoMap(day);
  const sip = await sipDay(day, P);
  const { data: T } = await SB.from("tps").select("id,w,cab");
  const cab = ((T || []) as { id: string; w: Record<string, string> | null; cab: number | null }[]).filter((t) => String(t.w?.["1"] || "").slice(0, 10) == day);
  type Row = [string, string, (p: Pole) => number];
  const rows: Row[] = [
    ["Забурено котлованов под опоры", "шт", (p) => +on(p, 1)],
    ["Разработано котлованов под заземление", "шт", (p) => +on(p, 11)],
    ["Установлено закладных", "шт", (p) => +on(p, 2)],
    ["Забетонировано закладных", "шт", (p) => +on(p, 3)],
    ["Установлено опор", "шт", (p) => +on(p, 4)],
    ["Установлено цоколей", "шт", (p) => +on(p, 16)],
    ["Кронштейн 1-рожковый", "шт", (p) => +(on(p, 12) && +p.kr != 2)],
    ["Кронштейн 2-рожковый 90°", "шт", (p) => +(on(p, 12) && +p.kr == 2 && +(p.ka || 0) == 90)],
    ["Кронштейн 2-рожковый 180°", "шт", (p) => +(on(p, 12) && +p.kr == 2 && +(p.ka || 0) != 90)],
    ["Установлено светильников", "шт", (p) => (on(p, 6) ? lampsOf(p) : 0)],
    ["Подключено светильников к СИП", "шт", (p) => (on(p, 17) || on(p, 18) ? lampsOf(p) : 0)],
    ["Демонтаж старых опор", "шт", (p) => +on(p, 8)],
    ["Демонтаж забора", "опор", (p) => +on(p, 7)],
    ["Подрезка крон деревьев", "опор", (p) => +(on(p, 9) || on(p, 14))],
    ["Кронирование под СИП", "дер.", (p) => +(on(p, 19) || on(p, 20))],
    ["Вывоз отходов", "опор", (p) => +on(p, 13)],
  ];
  const sum = (f: (p: Pole) => number, u = 0) => Q.filter((p) => !u || uch(p) == u).reduce((x, p) => x + f(p), 0);
  const tpsOf = (f: (p: Pole) => number) => [...new Set(Q.filter((p) => f(p) > 0).map((p) => tpn(p.tp)))].join(", ");
  const S: (string | number)[][] = [
    ["Отчёт о выполненных работах за " + dmy(day)],
    ["Модернизация (капитальный ремонт) уличного освещения г. Сортавала (1 этап)"],
    ["По отметкам на карте опор. Сформирован ботом " + new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 16).replace("T", " ") + " МСК"],
    [],
    ["№", "Вид работ", "Ед.", "Всего", "Участок 1", "Участок 2", "ТП"],
  ];
  let n = 0;
  for (const [name, unit, f] of rows) {
    const t = sum(f);
    if (!t) continue;
    S.push([++n, name, unit, t, sum(f, 1), sum(f, 2), tpsOf(f)]);
    if (name == "Установлено светильников" && sip.m) S.push([++n, "Протянут СИП-4 4×25 (по длинам пролётов на карте)", "м", Math.ceil(sip.m), Math.ceil(sip.m1), Math.ceil(sip.m2), [...new Set(sip.spans.map((s) => tpn(s.a.tp)))].join(", ")]);
  }
  if (sip.m && !S.some((r) => String(r[1]).startsWith("Протянут СИП"))) S.push([++n, "Протянут СИП-4 4×25 (по длинам пролётов на карте)", "м", Math.ceil(sip.m), Math.ceil(sip.m1), Math.ceil(sip.m2), [...new Set(sip.spans.map((s) => tpn(s.a.tp)))].join(", ")]);
  if (cab.length) S.push([++n, "Проложен бронекабель ПвБВнг(А)-LS 5×25 от ТП", "м", cab.reduce((x, t) => x + (Number(t.cab) || 0), 0), "", "", cab.map((t) => tpn(t.id) + (t.cab != null ? " — " + t.cab + " м" : "")).join(", ")]);
  if (!n) S.push(["", "Отметок работ за этот день нет"]);
  S.push([], ["Примечания"],
    ["1. Учтены только опоры на карте (без исключённых). Светильники — по числу рожков кронштейна."],
    ["2. СИП — сумма длин пролётов по карте, где СИП отмечен на обеих опорах и вторая отметка сделана в этот день; итог округлён до метра в большую сторону."],
    ["3. Участок 2 — ТП №22, 29, 89, 90, 97; остальное — участок 1."]);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(S);
  ws["!cols"] = [{ wch: 5 }, { wch: 52 }, { wch: 7 }, { wch: 9 }, { wch: 10 }, { wch: 10 }, { wch: 60 }];
  ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } }, { s: { r: 2, c: 0 }, e: { r: 2, c: 6 } }];
  XLSX.utils.book_append_sheet(wb, ws, "Сводка");
  const PO: (string | number)[][] = [["Опора", "ТП", "Участок", "Работы за " + dm(day), "Светильников", "Кто отметил"]];
  for (const p of Q) {
    const ks = WK.map(([k]) => k).filter((k) => on(p, k));
    if (!ks.length) continue;
    const eds = [...new Set(ks.map((k) => who.get(p.uid + "|" + k) || p.ed || "—"))].join(", ");
    PO.push([p.id, tpn(p.tp), uch(p), ks.map((k) => (k == 12 ? (+p.kr == 2 ? "кронштейн 2-рожк. " + (+(p.ka || 0) == 90 ? "90°" : "180°") : "кронштейн 1-рожк.") : SH[k].toLowerCase())).join(", "), on(p, 6) ? lampsOf(p) : "", eds]);
  }
  PO.sort((a, b) => String(a[0]).localeCompare(String(b[0]), "ru", { numeric: true }));
  const w2 = XLSX.utils.aoa_to_sheet(PO);
  w2["!cols"] = [{ wch: 18 }, { wch: 10 }, { wch: 8 }, { wch: 60 }, { wch: 12 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, w2, "По опорам");
  if (sip.spans.length) {
    const SP: (string | number)[][] = [["Опора", "Опора", "ТП", "Участок", "Длина пролёта, м"]];
    sip.spans.sort((x, y) => x.a.id.localeCompare(y.a.id, "ru", { numeric: true })).forEach((s) => SP.push([s.a.id, s.b.id, tpn(s.a.tp), uch(s.a), r1(s.len)]));
    SP.push(["", "", "", "Сумма", r1(sip.m)], ["", "", "", "Итого (округлено)", Math.ceil(sip.m)]);
    const w3 = XLSX.utils.aoa_to_sheet(SP);
    w3["!cols"] = [{ wch: 18 }, { wch: 18 }, { wch: 10 }, { wch: 16 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, w3, "Пролёты СИП");
  }
  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return { buf, n };
}
async function sendReport(chat: number, day: string) {
  await tg("sendChatAction", { chat_id: chat, action: "upload_document" });
  const { buf, n } = await dayReport(day);
  const fd = new FormData();
  fd.append("chat_id", String(chat));
  fd.append("caption", `Отчёт о выполненных работах за ${dmy(day)}` + (n ? "" : " — отметок нет"));
  fd.append("document", new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `Отчет о выполненных работах за ${dmy(day)}.xlsx`);
  const r = await fetch(API + "/sendDocument", { method: "POST", body: fd });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) { console.log("sendDocument", JSON.stringify(j).slice(0, 300)); return send(chat, "Не удалось отправить файл отчёта."); }
}
function reportKb() {
  const rows: unknown[][] = [];
  const b = (i: number) => { const d = msk(-i); return { text: (i == 0 ? "Сегодня " : i == 1 ? "Вчера " : "") + dm(d), callback_data: `rp|${d}` }; };
  rows.push([b(0), b(1)], [b(2), b(3), b(4)], [b(5), b(6), b(7)]);
  return { inline_keyboard: rows };
}

// ---------- сводки ----------
async function daySummary(day: string) {
  const { P } = await poles(true);
  const from = new Date(day + "T00:00:00+03:00").toISOString();
  const to = new Date(new Date(day + "T00:00:00+03:00").getTime() + 86400e3).toISOString();
  const { data: H } = await SB.from("history").select("uid,old,new,ed,ts").gte("ts", from).lt("ts", to).order("ts").limit(10000);
  const who = new Map<string, string>();
  for (const h of (H || []) as { uid: string; old: Pole | null; new: Pole | null; ed: string | null }[]) {
    if (!h.new) continue;
    for (const [k] of WK) {
      const nv = k == 4 ? (h.new.done ? h.new.date : "") : h.new.w?.[String(k)];
      const ov = k == 4 ? (h.old?.done ? h.old?.date : "") : h.old?.w?.[String(k)];
      if (nv && nv != ov) who.set(h.uid + "|" + k, h.ed || "—");
    }
  }
  const per = new Map<number, Pole[]>();
  const byEd = new Map<string, Map<number, number>>();
  for (const p of P) {
    if (p.x) continue;
    for (const [k] of WK) {
      if (wd(p, k) != day) continue;
      if (!per.has(k)) per.set(k, []);
      per.get(k)!.push(p);
      const e = who.get(p.uid + "|" + k) || p.ed || "—";
      if (!byEd.has(e)) byEd.set(e, new Map());
      const m = byEd.get(e)!;
      m.set(k, (m.get(k) || 0) + (k == 6 ? (+p.kr == 2 ? 2 : 1) : 1));
    }
  }
  if (!per.size) return `📊 <b>Сводка за ${dmy(day)}</b>\n\nОтметок работ за этот день нет.`;
  const sip = await sipDay(day, P);
  const L = [`📊 <b>Сводка за ${dmy(day)}</b>`, ""];
  for (const [k] of WK) {
    const a = per.get(k);
    if (!a) continue;
    const nl = a.reduce((x, p) => x + (+p.kr == 2 ? 2 : 1), 0), on = a.length % 10 == 1 && a.length % 100 != 11 ? "опоре" : "опорах";
    let s = k == 6 ? `• Установлено светильников — <b>${nl}</b> (на ${a.length} ${on})` : (k == 17 || k == 18) ? `• ${esc(WN[k])} — светильников <b>${nl}</b> (на ${a.length} ${on})` : k == 5 ? (sip.m ? `• Протянут СИП — <b>${Math.ceil(sip.m)} м</b> по карте (${sip.spans.length} пролётов, отмечено на ${a.length} ${on})` : `• Протянут СИП — отмечено на <b>${a.length}</b> ${on} (замкнутых пролётов за день нет)`) : `• ${esc(WN[k])} — <b>${a.length}</b>`;
    if (k == 12) s += ` (1-рожк. ${a.filter((p) => +p.kr != 2).length}, 2-рожк. ${a.filter((p) => +p.kr == 2).length})`;
    const tps = [...new Set(a.map((p) => tpn(p.tp)))];
    s += `\n   <i>${esc(tps.slice(0, 8).join(", "))}${tps.length > 8 ? " и др." : ""}</i>`;
    L.push(s);
  }
  L.push("", "<b>Кто отметил:</b>");
  const edM = new Map<string, number>();
  for (const sp of sip.spans) { const q = sip.later(sp); const e = who.get(q.uid + "|5") || q.ed || "—"; edM.set(e, (edM.get(e) || 0) + sp.len); }
  for (const [e, m] of byEd) L.push(`• ${esc(e)}: ` + [...m].map(([k, n]) => `${SH[k].toLowerCase()} ${n}` + (k == 5 && edM.get(e) ? ` (${Math.ceil(edM.get(e)!)} м)` : "")).join(", "));
  return L.join("\n");
}
async function totalSummary() {
  const { P } = await poles(true);
  const S = P.filter((p) => !p.x && !p.pp && !isG(p));
  const cnt = (k: number, a = S) => a.filter((p) => wd(p, k)).length;
  const lamps = S.filter((p) => wd(p, 6)).reduce((x, p) => x + (+p.kr == 2 ? 2 : 1), 0);
  const G = S.filter((p) => p.g);
  const U = new Map(P.map((p) => [p.uid, p]));
  const sipAll = Math.ceil((await sipEdges()).reduce((x, [a, b, l]) => { const A = U.get(a), B = U.get(b); return x + (A && B && !A.x && !B.x && wd(A, 5) && wd(B, 5) ? +l || 0 : 0); }, 0));
  const L = [`📈 <b>Общее выполнение (этап 1) на ${dmy(msk())}</b>`, "",
    `• Опоры установлены: <b>${cnt(4)}</b> из ${S.length}`,
    `• Цоколи: <b>${cnt(16)}</b> из ${S.length}`,
    `• Кронштейны: <b>${cnt(12)}</b> из ${S.filter((p) => +p.kr).length}`,
    `• Светильники: <b>${lamps}</b> из ${S.reduce((x, p) => x + (+p.kr == 2 ? 2 : +p.kr ? 1 : 0), 0)} (на ${cnt(6)} опорах)`,
    `• СИП протянут: <b>${sipAll} м</b> по карте (отмечен на ${cnt(5)} опорах)`,
    `• Светильников подключено к СИП: <b>${S.filter((p) => wd(p, 17) || wd(p, 18)).reduce((x, p) => x + (+p.kr == 2 ? 2 : 1), 0)}</b>`,
    `• Заземление: <b>${cnt(11, G)}</b> из ${G.length}`,
    `• Подрезка крон: ${cnt(9) + cnt(14)} опор`,
    `• Кронирование под СИП: ${S.filter((p) => wd(p, 19) || wd(p, 20)).length} опор`];
  return L.join("\n");
}

// ---------- фото ----------
async function savePhoto(uid: string, fileId: string, k: number, kind: string, ed: string, mime = "image/jpeg", auto = false) {
  const f = await tg("getFile", { file_id: fileId });
  if (!f.ok) throw new Error("Telegram не отдал файл");
  const r = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${f.result.file_path}`);
  if (!r.ok) throw new Error("не удалось скачать фото");
  const buf = new Uint8Array(await r.arrayBuffer());
  const ext = mime == "image/png" ? "png" : "jpg";
  const path = `${uid.replace(/[^\w-]/g, "_")}/${k}/${auto ? "auto" : kind}/${msk()}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const up = await SB.storage.from("pole-photos").upload(path, buf, { contentType: mime, upsert: false });
  if (up.error) throw up.error;
  const ins = await SB.from("pole_photos").insert({ uid, k, kind, path, ed });
  if (ins.error) throw ins.error;
}
function photoKind(text: string, role: string) {
  const t = (text || "").toLowerCase();
  const ks = works(t, role);
  // без вида работы — кронирование под СИП (бригада), бот раскладывает по соседним опорам; «общее» / «фото опоры» — обычное фото опоры
  if (!ks.length && !/общ|фото\s*опор/.test(t)) return { k: 20, kind: "after", auto: true };
  const k = ks.includes(20) ? 20 : ks.includes(19) ? 19 : ks.includes(14) ? 14 : ks.includes(9) ? 9 : 0;
  const kind = KSP.includes(k) ? "after" : /(^|[^а-я])до([^а-я]|$)/.test(t) ? "before" : "after";
  return { k, kind, auto: false };
}
// ---------- кронирование под СИП: 2 фото = 1 дерево, работа — на опору ----------
// Фото «родом» с опоры (папка в path) упорядочены по времени: первые два остаются на опоре, каждая следующая пара — на ближайшую
// по линии СИП свободную опору (без своего кронирования). Уже перенесённые пары не трогаем, так что повторный вызов ничего не меняет.
async function kronFix(uid0: string, k: number, role: string, ed: string) {
  const dir = uid0.replace(/[^\w-]/g, "_") + "/";
  const { data: all } = await SB.from("pole_photos").select("id,uid,path,created_at").eq("k", k).order("created_at").order("id").limit(10000);
  const A = (all || []) as { id: string; uid: string; path: string }[];
  const O = A.filter((x) => x.path.startsWith(dir) && x.path.includes("/auto/"));
  const own = A.some((x) => x.uid == uid0 && !O.includes(x));
  const start = own ? 0 : 2;
  const used = new Set([uid0]);
  const marks = new Set<string>();
  if (O.length) marks.add(uid0);
  const moved: string[] = [];
  if (O.length > start) {
    const { P } = await poles(true);
    const U = new Map(P.map((q) => [q.uid, q]));
    const p0 = U.get(uid0);
    const foreign = new Set(A.filter((x) => !O.includes(x)).map((x) => x.uid));
    const pairs: { id: string; uid: string }[][] = [];
    for (let i = start; i < O.length; i += 2) pairs.push(O.slice(i, i + 2));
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
async function kronSummary(uid0: string, k: number) {
  const dir = uid0.replace(/[^\w-]/g, "_") + "/";
  const { data } = await SB.from("pole_photos").select("uid,path").eq("k", k).like("path", dir + "%").limit(10000);
  const L = ((data || []) as { uid: string; path: string }[]).filter((x) => x.path.startsWith(dir) && x.path.includes("/auto/"));
  const { P } = await poles(true);
  const U = new Map(P.map((q) => [q.uid, q]));
  const c = new Map<string, number>();
  for (const x of L) c.set(x.uid, (c.get(x.uid) || 0) + 1);
  return [...c].map(([u, n]) => `${U.get(u)?.id || u} — ${n} фото`).join(", ");
}
async function pend(chat: number, kind: string, minutes: number) {
  const since = new Date(Date.now() - minutes * 60e3).toISOString();
  const { data } = await SB.from("bot_pending").select("*").eq("chat_id", chat).eq("kind", kind).gte("created_at", since).order("created_at", { ascending: false });
  return (data || []) as { id: number; payload: Record<string, any> }[];
}

// ---------- обработчики ----------
async function onMessage(msg: any) {
  const chat = msg.chat.id;
  const from = msg.from || {};
  const text: string = msg.text || msg.caption || "";
  let u = await getUser(from.id);

  if (/^\/admin\b/.test(text)) {
    const code = text.split(/\s+/)[1] || "";
    if (!code || code != (await cfg("admin_code"))) return send(chat, "Неверный код.");
    await SB.from("bot_users").upsert({ chat_id: from.id, tg_user: from.username || null, tg_name: [from.first_name, from.last_name].filter(Boolean).join(" "), role: "admin", ed: u?.ed || null });
    u = await getUser(from.id);
    if (!u?.ed) return send(chat, "Вы администратор бота. Выберите, от чьего имени будут ваши отметки:", { reply_markup: nameKb() });
    return send(chat, "Вы администратор бота.\n\n" + HELP);
  }
  if (!approved(u)) {
    if (!u) await SB.from("bot_users").insert({ chat_id: from.id, tg_user: from.username || null, tg_name: [from.first_name, from.last_name].filter(Boolean).join(" "), role: "pending" });
    if (u?.role == "blocked") return send(chat, "Доступ к боту закрыт.");
    if (u?.ed && u.role == "pending") return send(chat, `Заявка «${esc(u.ed)}» отправлена, ждите подтверждения.`);
    return send(chat, "Бот карты опор «Сортавала». Кто вы?", { reply_markup: nameKb() });
  }
  const role = u!.role, ed = u!.ed!;

  if (/^\/(start|help)/.test(text)) return send(chat, HELP);
  if (/^\/sub/.test(text)) {
    await SB.from("bot_users").update({ daily: !u!.daily }).eq("chat_id", from.id);
    return send(chat, !u!.daily ? "Вечерняя сводка включена (около 20:30)." : "Вечерняя сводка выключена.");
  }
  if (/^\/report|^отч[её]т/i.test(text)) {
    if (/\d|вчера|позавчера|сегодн/i.test(text.replace(/^\/report/i, ""))) return sendReport(chat, /сегодн/i.test(text) ? msk() : dateFrom(text));
    return send(chat, "За какой день выгрузить отчёт? Выберите или напишите дату, например <code>/report 05.12</code>.", { reply_markup: reportKb() });
  }
  if (/^\/today|^(сводка|сегодня)\b/i.test(text)) return sendLong(chat, await daySummary(/\d/.test(text) ? dateFrom(text) : msk()));
  if (/^\/total|^итого\b/i.test(text)) return send(chat, await totalSummary());
  if (/^\/users/.test(text) && role == "admin") {
    const { data } = await SB.from("bot_users").select("*").order("created_at");
    return send(chat, (data || []).map((x: BU) => `${x.chat_id} · ${esc(x.ed || "—")} · ${x.role}${x.tg_user ? " · @" + esc(x.tg_user) : ""}`).join("\n") || "пусто");
  }

  // геопозиция → ближайшие опоры
  if (msg.location) {
    const { P } = await poles();
    const { latitude: la, longitude: lo } = msg.location;
    const K1 = 111320 * Math.cos((la * Math.PI) / 180), K2 = 110950;
    const near = P.filter((p) => !p.x).map((p) => ({ p, d: Math.hypot((p.lat - la) * K2, (p.lon - lo) * K1) })).sort((a, b) => a.d - b.d).slice(0, 6);
    return send(chat, "Ближайшие опоры:", { reply_markup: { inline_keyboard: near.map(({ p, d }) => [{ text: `${p.id} · ${Math.round(d)} м · ${visibleKeys(p, role).filter((k) => wd(p, k)).length} работ`, callback_data: `c|${p.uid}` }]) } });
  }

  // фото
  const photo = msg.photo ? msg.photo[msg.photo.length - 1] : (msg.document && /^image\//.test(msg.document.mime_type || "") ? msg.document : null);
  if (msg.document && !photo) return send(chat, "Это не изображение.");
  if (photo) {
    const mime = msg.document ? msg.document.mime_type : "image/jpeg";
    if (/hei[cf]/i.test(mime)) return send(chat, "Формат HEIC не поддерживается — отправьте как обычное фото, не файлом.");
    let { found } = text ? await findPoles(text) : { found: [] as Pole[] };
    let pk = photoKind(text, role);
    const mg = msg.media_group_id;
    if (!found.length && mg) {
      const g = (await pend(chat, "mg", 10)).find((x) => x.payload.mg == mg);
      if (g) { const p = await poleByUid(g.payload.uid); if (p) { found = [p]; pk = { k: g.payload.k, kind: g.payload.kind, auto: !!g.payload.auto }; } }
    }
    if (!found.length) {
      const t = (await pend(chat, "photo_target", 30))[0];
      if (t) { const p = await poleByUid(t.payload.uid); if (p) { found = [p]; if (!text) pk = { k: t.payload.k ?? 0, kind: t.payload.kind || "after", auto: !!t.payload.auto }; } }
    }
    if (!found.length) {
      const prev = mg ? (await pend(chat, "photo_wait", 10)).some((x) => x.payload.mg == mg) : false;
      if (KSP.includes(pk.k)) pk.k = role == "crew" || isFwd(msg) ? 20 : 19;
      await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_wait", payload: { file_id: photo.file_id, mime, mg: mg || null, ...pk } });
      if (!prev) return send(chat, "К какой опоре это фото? Напишите номер, например <code>ТП76-10</code>.");
      return;
    }
    const p = found[0];
    // пересланное фото — работа бригады, своё — наше кронирование
    if (KSP.includes(pk.k)) pk.k = role == "crew" || isFwd(msg) ? 20 : 19;
    if (mg) await SB.from("bot_pending").insert({ chat_id: chat, kind: "mg", payload: { mg, uid: p.uid, ...pk } });
    try { await savePhoto(p.uid, photo.file_id, pk.k, pk.kind, ed, mime, pk.auto); } catch (e) { return send(chat, "Фото не сохранено: " + esc((e as Error).message || e)); }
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
        await send(chat, `🌳 Кронирование под СИП ${pk.k == 20 ? "(бригада, пересланные фото)" : "(наше)"}, 2 фото = 1 дерево:\n${esc(s)}\nРабота отмечена на этих опорах.\n\nЕсли это не кронирование — подпишите вид работы (или «общее») и пришлите заново.`, { reply_markup: { inline_keyboard: [[{ text: "Открыть карточку", callback_data: `c|${p.uid}` }]] } });
      })();
      const ER = (globalThis as any).EdgeRuntime;
      if (ER?.waitUntil) ER.waitUntil(job); else await job;
      return;
    }
    if (KSP.includes(pk.k)) await applyMark([p.uid], [pk.k], true, msk(), role, ed);
    if (mg && (await pend(chat, "mg", 10)).filter((x) => x.payload.mg == mg).length > 1) return;
    return send(chat, `📷 Фото добавлено к <b>${esc(p.id)}</b>${KSP.includes(pk.k) ? " (кронирование под СИП)" : pk.k ? " (подрезка крон, " + (pk.kind == "before" ? "до" : "после") + ")" : ""}.`, { reply_markup: { inline_keyboard: [[{ text: "Открыть карточку", callback_data: `c|${p.uid}` }]] } });
  }

  if (!text.trim()) return;
  const { found, miss } = await findPoles(text);

  // ожидающие фото без опоры
  const waiting = found.length ? await pend(chat, "photo_wait", 30) : [];
  if (waiting.length) {
    const p = found[0];
    let ok = 0;
    const ak = new Set<number>(), kx = new Set<number>();
    for (const w of waiting.reverse()) { try { await savePhoto(p.uid, w.payload.file_id, w.payload.k || 0, w.payload.kind || "after", ed, w.payload.mime || "image/jpeg", !!w.payload.auto); ok++; if (w.payload.auto) ak.add(w.payload.k); else if (KSP.includes(w.payload.k)) kx.add(w.payload.k); } catch (_) { /* */ } }
    await SB.from("bot_pending").delete().in("id", waiting.map((w) => w.id));
    const sl: string[] = [];
    for (const k of ak) { try { await kronFix(p.uid, k, role, ed); sl.push(`🌳 Кронирование под СИП ${k == 20 ? "(бригада)" : "(наше)"}, 2 фото = 1 дерево: ${esc(await kronSummary(p.uid, k))}. Работа отмечена.`); } catch (e) { console.log("kronFix", (e as Error)?.stack || e); } }
    for (const k of kx) await applyMark([p.uid], [k], true, msk(), role, ed);
    await send(chat, `📷 Добавлено фото к <b>${esc(p.id)}</b>: ${ok}.` + (sl.length ? "\n" + sl.join("\n") : ""));
    if (found.length == 1 && !works(text, role).length) return;
  }

  if (!found.length) {
    if (miss.length) return send(chat, "Не нашёл опору: " + esc(miss.join(", ")) + ". Проверьте номер.");
    return send(chat, HELP);
  }
  const ks = works(text, role);
  if (!ks.length) {
    for (const p of found.slice(0, 5)) { const c = await card(p, role); await send(chat, c.text, { reply_markup: c.reply_markup }); }
    if (found.length > 5) await send(chat, "Показаны первые 5 опор из " + found.length + ". Остальные: " + esc(found.slice(5).map((p) => p.id).join(", ")));
    return;
  }
  const on = !isRemove(text), day = dateFrom(text);
  const bad = ks.filter((k) => !canEdit(role, k));
  const ks2 = ks.filter((k) => canEdit(role, k));
  if (!ks2.length) return send(chat, "Бригада может отмечать только: СИП, светильник, кронштейн, котлован заземления, подрезку крон, кронирование под СИП, подключение.");
  const list = found.filter((p) => !p.x);
  const { data: pd } = await SB.from("bot_pending").insert({ chat_id: chat, kind: "mark", payload: { uids: list.map((p) => p.uid), keys: ks2, on, day } }).select("id").single();
  const lines = [(on ? "Отметить" : "Снять") + ` <b>${ks2.map((k) => esc(WN[k])).join(", ")}</b>` + (on ? ` датой <b>${dmy(day)}</b>` : "") + ` на ${list.length} опор(ах):`, esc(list.map((p) => p.id).join(", "))];
  if (found.length > list.length) lines.push("⛔ исключённые пропущены: " + esc(found.filter((p) => p.x).map((p) => p.id).join(", ")));
  if (miss.length) lines.push("❓ не найдены: " + esc(miss.join(", ")));
  if (bad.length) lines.push("⚠️ бригаде недоступно: " + esc(bad.map((k) => WN[k]).join(", ")));
  if (on && ks2.includes(6)) lines.push("ℹ️ Где кронштейн не отмечен, он будет отмечен той же датой.");
  lines.push("", "Отметки пойдут от имени «" + esc(ed) + "».");
  return send(chat, lines.join("\n"), { reply_markup: { inline_keyboard: [[{ text: "✅ Да", callback_data: `y|${pd!.id}` }, { text: "❌ Нет", callback_data: `n|${pd!.id}` }]] } });
}

async function applyMark(uids: string[], keys: number[], on: boolean, day: string, role: string, ed: string) {
  const res: string[] = [];
  let n = 0;
  for (const uid of uids) {
    let p = await poleByUid(uid);
    if (!p || p.x) continue;
    const done: string[] = [];
    for (const k of keys) {
      if (!canEdit(role, k)) continue;
      const has = !!wd(p, k);
      if (on && has) { done.push(SH[k] + " (уже " + dm(wd(p, k)) + ")"); continue; }
      if (!on && !has) continue;
      const upd = { ...setW(p, k, on, day, role == "crew"), ed };
      const { data, error } = await SB.from("poles").update(upd).eq("uid", uid).select(PCOLS).single();
      if (error) { done.push(SH[k] + " — ошибка"); continue; }
      p = data as Pole;
      done.push(SH[k]);
      n++;
    }
    if (done.length) res.push(`${p!.id}: ${done.join(", ")}`);
  }
  PC = null;
  return { n, res };
}

async function onCallback(q: any) {
  const chat = q.message?.chat?.id;
  const from = q.from;
  const [a, b, c] = String(q.data || "").split("|");
  const ack = (text = "") => tg("answerCallbackQuery", { callback_query_id: q.id, text });
  let u = await getUser(from.id);

  if (a == "reg") {
    const name = b == "c" ? CREW : NAMES[+b];
    if (!name) return ack();
    if (!u) { await SB.from("bot_users").insert({ chat_id: from.id, tg_user: from.username || null, tg_name: [from.first_name, from.last_name].filter(Boolean).join(" "), role: "pending", ed: name }); u = await getUser(from.id); }
    if (u!.role == "admin") { await SB.from("bot_users").update({ ed: name }).eq("chat_id", from.id); await ack(); return send(chat, `Отметки будут от имени «${esc(name)}».\n\n` + HELP); }
    if (OK_ROLES.includes(u!.role)) { await ack(); return send(chat, "Вы уже зарегистрированы как «" + esc(u!.ed) + "»."); }
    await SB.from("bot_users").update({ ed: name, role: "pending" }).eq("chat_id", from.id);
    const ad = await admins();
    const who = [from.first_name, from.last_name].filter(Boolean).join(" ") + (from.username ? " @" + from.username : "");
    for (const id of ad) await send(id, `🔔 Запрос доступа: <b>${esc(who)}</b> — как «${esc(name)}»`, { reply_markup: { inline_keyboard: [[{ text: "✅ Одобрить", callback_data: `a|${from.id}|ok` }, { text: "⛔ Отклонить", callback_data: `a|${from.id}|no` }]] } });
    await ack();
    return send(chat, ad.length ? `Заявка «${esc(name)}» отправлена администратору. Как подтвердят — бот напишет.` : `Заявка «${esc(name)}» сохранена. Администратор ещё не назначен.`);
  }
  if (!approved(u)) { await ack("Нет доступа"); return; }
  const role = u!.role, ed = u!.ed!;

  if (a == "a" && role == "admin") {
    const t = await getUser(+b);
    if (!t) return ack("Не найден");
    if (c == "ok") {
      const r = t.ed == CREW ? "crew" : "user";
      await SB.from("bot_users").update({ role: r }).eq("chat_id", t.chat_id);
      await send(t.chat_id, `✅ Доступ открыт. Ваши отметки — от имени «${esc(t.ed)}».\n\n` + HELP);
      await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: `✅ Одобрено: ${t.tg_name || t.chat_id} — «${t.ed}»` });
    } else {
      await SB.from("bot_users").update({ role: "blocked" }).eq("chat_id", t.chat_id);
      await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: `⛔ Отклонено: ${t.tg_name || t.chat_id}` });
    }
    return ack();
  }
  if (a == "rp") {
    await ack("Готовлю отчёт…");
    return sendReport(chat, b);
  }
  if (a == "c") {
    const p = await poleByUid(b);
    await ack();
    if (!p) return send(chat, "Опора не найдена.");
    const cd = await card(p, role);
    return send(chat, cd.text, { reply_markup: cd.reply_markup });
  }
  if (a == "fk") {
    const p = await poleByUid(b);
    if (!p) return ack("Опора не найдена");
    await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_target", payload: { uid: p.uid, k: role == "crew" ? 20 : 19, kind: "after", auto: false } });
    await ack();
    return send(chat, `🌳 Пришлите фото кронирования под СИП для <b>${esc(p.id)}</b> (в течение 30 минут). Все фото привяжутся к этой опоре.`);
  }
  if (a == "f") {
    const p = await poleByUid(b);
    if (!p) return ack("Опора не найдена");
    await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_target", payload: { uid: p.uid, k: 20, kind: "after", auto: true } });
    await ack();
    return send(chat, `Пришлите фото для <b>${esc(p.id)}</b> (в течение 30 минут). Без подписи фото считаются кронированием под СИП: 2 фото = 1 дерево, лишние пары уйдут на соседние опоры. Для подрезки крон подпишите «кроны до/после», для общего фото опоры — «общее».`);
  }
  if (a == "w") {
    const k = +c;
    let p = await poleByUid(b);
    if (!p) return ack("Опора не найдена");
    if (p.x) return ack("Опора исключена");
    if (!canEdit(role, k)) return ack("Бригаде эта работа недоступна");
    if (wd(p, k)) {
      await ack();
      return send(chat, `Снять отметку «${esc(WN[k])}» (${esc(dm(wd(p, k)))}) с <b>${esc(p.id)}</b>?`, { reply_markup: { inline_keyboard: [[{ text: "Да, снять", callback_data: `r|${p.uid}|${k}` }, { text: "Нет", callback_data: "n|0" }]] } });
    }
    const r = await applyMark([p.uid], [k], true, msk(), role, ed);
    p = await poleByUid(b);
    const cd = await card(p!, role);
    await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: cd.text, parse_mode: "HTML", reply_markup: cd.reply_markup, disable_web_page_preview: true });
    return ack(r.n ? `✅ ${SH[k]} — ${dm(msk())}` + (k == 6 ? " (и кронштейн)" : "") : "Без изменений");
  }
  if (a == "r") {
    const k = +c;
    const r = await applyMark([b], [k], false, msk(), role, ed);
    await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: r.n ? `Снято: ${r.res.join("; ")}` : "Отметки не было." });
    return ack();
  }
  if (a == "y" || a == "n") {
    const { data: pd } = await SB.from("bot_pending").select("*").eq("id", +b).eq("chat_id", chat).maybeSingle();
    if (a == "n") { if (pd) await SB.from("bot_pending").delete().eq("id", pd.id); await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: "Отменено." }); return ack(); }
    if (!pd) { await ack("Уже выполнено или устарело"); return; }
    await SB.from("bot_pending").delete().eq("id", pd.id);
    const { uids, keys, on, day } = pd.payload;
    const r = await applyMark(uids, keys, on, day, role, ed);
    await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, parse_mode: "HTML", text: (on ? `✅ Отмечено (${dmy(day)}), изменений: ${r.n}` : `↩️ Снято отметок: ${r.n}`) + "\n" + esc(r.res.join("\n")).slice(0, 3500) });
    return ack();
  }
  return ack();
}

async function cron() {
  const text = await daySummary(msk());
  const { data } = await SB.from("bot_users").select("chat_id").eq("daily", true).in("role", OK_ROLES);
  for (const x of data || []) await sendLong(x.chat_id, text);
  return (data || []).length;
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  try {
    if (!TOKEN) return new Response("TELEGRAM_BOT_TOKEN не задан в секретах Supabase", { status: 500 });
    const secret = (await sha(TOKEN)).slice(0, 48);
    const setup = url.searchParams.get("setup");
    if (setup) {
      if (setup != (await cfg("admin_code"))) return new Response("bad code", { status: 403 });
      const wh = await tg("setWebhook", { url: FN_URL, secret_token: secret, allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
      await tg("setMyCommands", { commands: [{ command: "today", description: "Сводка за сегодня" }, { command: "report", description: "Отчёт Excel за день" }, { command: "total", description: "Общее выполнение" }, { command: "sub", description: "Вечерняя сводка вкл/выкл" }, { command: "help", description: "Как пользоваться" }] });
      const me = await tg("getMe", {});
      return new Response(JSON.stringify({ webhook: wh, bot: me.result?.username }, null, 1), { headers: { "Content-Type": "application/json; charset=utf-8" } });
    }
    const ck = url.searchParams.get("cron");
    if (ck) {
      if (ck != (await cfg("cron_key"))) return new Response("bad key", { status: 403 });
      return new Response("sent " + (await cron()));
    }
    if (req.method != "POST" || req.headers.get("x-telegram-bot-api-secret-token") != secret) return new Response("ok");
    const upd = await req.json();
    if (upd.message) await onMessage(upd.message);
    else if (upd.callback_query) await onCallback(upd.callback_query);
    // чистка старых ожиданий
    if (Math.random() < 0.05) await SB.from("bot_pending").delete().lt("created_at", new Date(Date.now() - 86400e3).toISOString());
  } catch (e) {
    console.log("error", (e as Error)?.stack || e);
  }
  return new Response("ok");
});
