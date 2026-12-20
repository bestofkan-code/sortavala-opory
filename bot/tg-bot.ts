// Telegram-бот карты опор «Сортавала».
// Supabase Edge Function «tg-bot». Секрет TELEGRAM_BOT_TOKEN задаётся в настройках Supabase (Edge Functions → Secrets).
// Webhook: GET <url>?setup=<admin_code из bot_config>. Вечерняя сводка: <url>?cron=<cron_key из bot_config>.
import { createClient } from "npm:@supabase/supabase-js@2";
import * as XLSX from "npm:xlsx@0.18.5";

const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
const SURL = Deno.env.get("SUPABASE_URL") || "";
const SB = createClient(SURL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", { auth: { persistSession: false } });
const API = "https://api.telegram.org/bot" + TOKEN;
const FN_URL = SURL + "/functions/v1/tg-bot";
const MAP = "https://sortavala-opory.website.yandexcloud.net/"; // сайт в Яндекс Облаке, без VPN (Иль, 20.12.2026). Запасной: https://bestofkan-code.github.io/sortavala-opory/

const NAMES = ["Иль", "Женя", "Леонид", "Никита"];
const CREW = "Начальник участка";
const WK: [number, string][] = [[1, "Забурен котлован"], [11, "Котлован заземления"], [2, "Установлена закладная"], [3, "Забетонирована"], [10, "Гравитационный фундамент"], [4, "Установлена опора"], [16, "Установлен цоколь"], [12, "Установлен кронштейн"], [5, "Протянут СИП"], [6, "Установлен светильник"], [21, "Установлена табличка"], [22, "Подключён к временной линии"], [7, "Демонтаж забора"], [8, "Демонтаж старой опоры"], [9, "Подрезка крон деревьев"], [14, "Подрезка крон (бригада)"], [13, "Вывоз отходов"], [17, "Подключение светильников к СИП (Иль)"], [18, "Подключение светильников к СИП (нач. участка)"], [19, "Кронирование под СИП"], [20, "Кронирование под СИП (бригада)"]];
const WN: Record<number, string> = Object.fromEntries(WK);
const SH: Record<number, string> = { 1: "Котлован", 11: "Заземление", 2: "Закладная", 3: "Бетон", 10: "Грав. фундамент", 4: "Опора", 16: "Цоколь", 12: "Кронштейн", 5: "СИП", 6: "Светильник", 21: "Табличка", 22: "Врем. линия", 7: "Забор", 8: "Демонтаж", 9: "Кроны", 14: "Кроны (бригада)", 13: "Вывоз", 17: "Подключение", 18: "Подключение (бригада)", 19: "Кронир. под СИП", 20: "Кронир. под СИП (бригада)" };
const CREW_K = [5, 6, 11, 12, 14, 18, 20, 21, 22];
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
type Pole = { uid: string; id: string; tp: string; n: number; t: string; f: string | null; g: boolean; x: boolean; sx?: boolean; pp: boolean; lat: number; lon: number; w: Record<string, string> | null; kr: number; ka: number | null; sv: number; done: boolean; date: string | null; note: string | null; h: number | null; ed: string | null };
const PCOLS = "uid,id,tp,n,t,f,g,x,sx,pp,lat,lon,w,kr,ka,sv,done,date,note,h,ed";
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
  if (/таблич|шильд/.test(t)) ks.add(21);
  if (/времен|врем\.?\s*лин/.test(t)) { ks.delete(5); ks.delete(6); ks.add(22); }
  else if (/подключ|расключ/.test(t)) { ks.delete(5); ks.delete(6); ks.add(role == "crew" ? 18 : 17); }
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
• Отметить сразу: <code>ТП76-10, ТП76-9 светильник</code> или <code>ТП76-10 табличка</code>, <code>ТП76-10 временная линия</code> (можно «вчера» или дату <code>28.11</code>). Снять: <code>ТП76-10 снять светильник</code>.
• Фото подрезки крон: <code>ТП76-10 кроны до</code> / <code>после</code>.
• Кронирование под СИП: фото с подписью только номера опоры <code>ТП76-10</code> — 2 фото = 1 дерево, лишние пары бот сам разносит на соседние опоры по СИП и отмечает там работу. С видом работы (<code>ТП76-10 кронирование</code>, кнопка «🌳») — все фото к этой опоре. Пересланные фото — кронирование бригады, свои — наше.
• Общее фото опоры — подпись <code>ТП76-10 общее</code>.
• Геопозиция 📎 → ближайшие опоры.
• /today — сводка за сегодня (<code>/today 28.11</code> — за дату)
• /report — отчёт Excel за любой день (<code>/report 05.12</code>, <code>отчёт вчера</code>)
• /total — общее выполнение
• /sub — вкл/выкл вечернюю сводку

<b>ТП</b>
• <code>ТП60</code> — карточка ТП: бронекабель, ШУНО, подключение, фото траншеи.
• <code>ТП60 бронекабель 78 м</code>, <code>ТП60 ШУНО</code> — отметить (снять: <code>ТП60 снять ШУНО</code>).
• <code>ТП60 подключение</code> / <code>ТП60 СИП</code> — отметить работу сразу на всех опорах ТП (с подтверждением).
• Фото скрытых работ: подпись <code>ТП60 траншея</code> / <code>постель</code> / <code>кабель</code> / <code>засыпка</code>.

<b>Ещё</b>
• /tasks — задания бригаде, отметка «выполнено»
• /zam — замечания технадзора; <code>зам 12</code> — карточка; фото с подписью <code>зам 12</code> — фото устранения
• /prognoz — прогноз сдачи по темпу работ
• /vremlin — светильники на временной линии освещения
• /sklad — склад: приход, расход, что докупить; фото накладной с подписью <code>приход</code> — администраторам`;

// ---------- СИП по карте ----------
const lampsOf = (p: Pole) => (+p.kr == 2 ? 2 : 1);
// Снимок трасс СИП с карты (пролёты [опора, опора, длина м]): bot_config.sip_edges, иначе файл bot/sip_edges.json на сайте карты.
let SEC: { at: number; E: [string, string, number][] } | null = null;
async function siteJson(path: string) {
  const r = await fetch(MAP + path + "?t=" + Math.floor(Date.now() / 600e3));
  if (!r.ok) throw new Error(path + ": " + r.status);
  return await r.json();
}
async function sipEdges(): Promise<[string, string, number][]> {
  try { const c = await cfg("sip_edges"); if (c) return JSON.parse(c); } catch (_) { /* снимок с сайта */ }
  if (SEC && Date.now() - SEC.at < 600e3) return SEC.E;
  try { SEC = { at: Date.now(), E: await siteJson("bot/sip_edges.json") }; } catch (e) { console.log("sip_edges", e); if (!SEC) SEC = { at: 0, E: [] }; }
  return SEC.E;
}
// Иль, 11.12.2026: пролёт протянут, если отмечен сам пролёт (таблица spans, sd — «СИП протянут по линии»)
// или СИП отмечен на обоих концах; старая опора с «СИП по ней» (x+sx) — полноценный конец.
const dead = (p: Pole) => !!p.x && !p.sx;
const spKey = (a: string, b: string) => (a < b ? a + "|" + b : b + "|" + a);
async function spanSd() {
  const { data } = await SB.from("spans").select("uid,sd").not("sd", "is", null).limit(5000);
  return new Map(((data || []) as { uid: string; sd: string }[]).map((r) => [r.uid, String(r.sd).slice(0, 10)]));
}
// дата, когда пролёт стал протянутым ("" — не протянут)
function spanDate(a: Pole, b: Pole, SD: Map<string, string>) {
  const s = SD.get(spKey(a.uid, b.uid));
  if (s) return s;
  const da = (wd(a, 5) || "").slice(0, 10), db = (wd(b, 5) || "").slice(0, 10);
  if (!/^\d{4}/.test(da) || !/^\d{4}/.test(db)) return "";
  return da > db ? da : db;
}
async function sipDay(day: string, P: Pole[], SD0?: Map<string, string>) {
  const U = new Map(P.map((p) => [p.uid, p]));
  const E = await sipEdges();
  const SD = SD0 || (await spanSd());
  const spans: { a: Pole; b: Pole; len: number }[] = [];
  for (const [ua, ub, len] of E) {
    const a = U.get(ua), b = U.get(ub);
    if (!a || !b || dead(a) || dead(b)) continue;
    if (spanDate(a, b, SD) != day) continue;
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
    ["Подключено светильников к временной линии освещения", "шт", (p) => (on(p, 22) ? lampsOf(p) : 0)],
    ["Установлено табличек на опоры", "шт", (p) => +on(p, 21)],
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
    let s = k == 6 ? `• Установлено светильников — <b>${nl}</b> (на ${a.length} ${on})` : (k == 17 || k == 18 || k == 22) ? `• ${esc(WN[k])} — светильников <b>${nl}</b> (на ${a.length} ${on})` : k == 5 ? (sip.m ? `• Протянут СИП — <b>${Math.ceil(sip.m)} м</b> по карте (${sip.spans.length} пролётов, отмечено на ${a.length} ${on})` : `• Протянут СИП — отмечено на <b>${a.length}</b> ${on} (замкнутых пролётов за день нет)`) : `• ${esc(WN[k])} — <b>${a.length}</b>`;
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
// Иль, 11.12.2026: светильники на временной линии освещения (работа 22) — по ТП
async function tmpLine() {
  const { P } = await poles(true);
  const S = P.filter((p) => !p.x && !p.pp && !isG(p) && wd(p, 22));
  if (!S.length) return "💡 На временную линию освещения светильники пока не подключали.";
  const lm = (a: Pole[]) => a.reduce((x, p) => x + lampsOf(p), 0);
  const by = new Map<string, Pole[]>();
  S.forEach((p) => { const t = tpn(p.tp); if (!by.has(t)) by.set(t, []); by.get(t)!.push(p); });
  const only = S.filter((p) => !wd(p, 17) && !wd(p, 18));
  const L = [`💡 <b>Временная линия освещения</b> на ${dmy(msk())}`, "", `Подключено светильников: <b>${lm(S)}</b> (на ${S.length} опорах)`, `Сейчас только на временной (к СИП ещё не подключены): <b>${lm(only)}</b>`, ""];
  [...by].sort((a, b) => a[0].localeCompare(b[0], "ru", { numeric: true })).forEach(([t, a]) => { const o = a.filter((p) => !wd(p, 17) && !wd(p, 18)); L.push(`• ${esc(t)}: ${lm(a)}` + (o.length ? ` · только на временной: ${esc(o.map((p) => p.id).join(", "))}` : "")); });
  return L.join("\n");
}
async function totalSummary() {
  const { P } = await poles(true);
  const S = P.filter((p) => !p.x && !p.pp && !isG(p));
  const cnt = (k: number, a = S) => a.filter((p) => wd(p, k)).length;
  const lamps = S.filter((p) => wd(p, 6)).reduce((x, p) => x + (+p.kr == 2 ? 2 : 1), 0);
  const G = S.filter((p) => p.g);
  const U = new Map(P.map((p) => [p.uid, p]));
  const SD = await spanSd();
  const sipAll = Math.ceil((await sipEdges()).reduce((x, [a, b, l]) => { const A = U.get(a), B = U.get(b); return x + (A && B && !dead(A) && !dead(B) && spanDate(A, B, SD) ? +l || 0 : 0); }, 0));
  const L = [`📈 <b>Общее выполнение (этап 1) на ${dmy(msk())}</b>`, "",
    `• Опоры установлены: <b>${cnt(4)}</b> из ${S.length}`,
    `• Цоколи: <b>${cnt(16)}</b> из ${S.length}`,
    `• Кронштейны: <b>${cnt(12)}</b> из ${S.filter((p) => +p.kr).length}`,
    `• Светильники: <b>${lamps}</b> из ${S.reduce((x, p) => x + (+p.kr == 2 ? 2 : +p.kr ? 1 : 0), 0)} (на ${cnt(6)} опорах)`,
    `• СИП протянут: <b>${sipAll} м</b> по карте (отмечен на ${cnt(5)} опорах)`,
    `• Светильников подключено к СИП: <b>${S.filter((p) => wd(p, 17) || wd(p, 18)).reduce((x, p) => x + (+p.kr == 2 ? 2 : 1), 0)}</b>`,
    `• Светильников на временной линии: <b>${S.filter((p) => wd(p, 22)).reduce((x, p) => x + (+p.kr == 2 ? 2 : 1), 0)}</b> (сейчас только на временной: ${S.filter((p) => wd(p, 22) && !wd(p, 17) && !wd(p, 18)).reduce((x, p) => x + (+p.kr == 2 ? 2 : 1), 0)})`,
    `• Таблички: <b>${cnt(21)}</b> из ${S.length}`,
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

// =====================================================================================
// Иль, 11.12.2026: работы по ТП (бронекабель, ШУНО, подключение всей ТП), фото скрытых работ траншеи,
// задания бригаде, замечания технадзора, прогноз сдачи, склад.
// =====================================================================================
type TP = { id: string; uid: string; w: Record<string, string> | null; cab: number | null; note: string | null; ed: string | null };
const TPW: [number, string][] = [[1, "Бронекабель проложен"], [2, "ШУНО установлен"]];
const TPSH: Record<number, string> = { 1: "Бронекабель", 2: "ШУНО" };
// фото скрытых работ траншеи бронекабеля (pole_photos, uid = 'tp:<id>')
const TRK: [number, string, RegExp][] = [
  [31, "Траншея", /транше|копк|выкоп/],
  [32, "Песчаная постель", /постел|подушк|песок|песк/],
  [33, "Кабель в траншее до засыпки", /кабел|укладк|уложен|броня/],
  [34, "Обратная засыпка", /засыпк|засыпал|закопал/],
];
const TRN: Record<number, string> = Object.fromEntries(TRK.map(([k, n]) => [k, n]));
const TARGET = ["2026-12-15", "2026-12-20"];

async function tpsAll() {
  const { data } = await SB.from("tps").select("id,uid,w,cab,note,ed");
  return ((data || []) as TP[]).sort((a, b) => String(a.id).localeCompare(String(b.id), "ru", { numeric: true }));
}
// «ТП60», «тп 60», «КТП163», «ШД», «Шуно Дорожная» — без номера опоры после дефиса
function findTp(text: string, T: TP[]) {
  const t = norm(text);
  let m = t.match(/(?:^|[^а-яa-z0-9])(ктп|тп)\s*-?\s*(\d{1,3})(?!\d)(?!\s*-\s*(?:э2\s*-\s*)?\d)/);
  if (m) {
    const n = m[2];
    const tp = T.find((x) => x.id == n || x.id.replace(/\D/g, "") == n && /ктп/i.test(x.id));
    if (tp) return { tp, rest: t.replace(m[0], " ") };
  }
  m = t.match(/(?:^|[^а-яa-z0-9])(шуно\s*дорожная|шд)(?!\s*-?\s*\d)/);
  if (m) { const tp = T.find((x) => /^шуно/i.test(x.id)); if (tp) return { tp, rest: t.replace(m[0], " ") }; }
  return null;
}
const tpKey = (id: string) => (/^\d+$/.test(id) ? "tp_" + id : /163/.test(id) ? "tp_ktp163" : /^шуно/i.test(id) ? "tp_shd" : "tp_" + id.replace(/[^\w]/g, ""));
const tpName = (id: string) => (/^\d+$/.test(id) ? "ТП-" + id : /^шуно/i.test(id) ? "ШД (Шуно Дорожная)" : id);
const scope = (p: Pole) => !p.x && !p.pp && !isG(p);
async function trenchCounts(tp: TP) {
  const { data } = await SB.from("pole_photos").select("k").eq("uid", tp.uid).limit(1000);
  const c: Record<number, number> = {};
  for (const x of (data || []) as { k: number }[]) c[x.k] = (c[x.k] || 0) + 1;
  return c;
}
async function tpCard(tp: TP, role: string) {
  const { P } = await poles();
  const S = P.filter((p) => String(p.tp) == tp.id && scope(p));
  const lamps = S.reduce((x, p) => x + lampsOf(p), 0), conn = S.filter((p) => wd(p, 17) || wd(p, 18)).reduce((x, p) => x + lampsOf(p), 0);
  const c = await trenchCounts(tp);
  const w = tp.w || {};
  const L = [`<b>${esc(tpName(tp.id))}</b>`, ""];
  L.push((w["1"] ? "✅ " : "⬜ ") + "Бронекабель проложен" + (w["1"] ? " — " + dm(w["1"]) : "") + (tp.cab != null ? ` · ${tp.cab} м` : ""));
  L.push((w["2"] ? "✅ " : "⬜ ") + "ШУНО установлен" + (w["2"] ? " — " + dm(w["2"]) : ""));
  L.push("", `Опор по контракту: ${S.length}`, `СИП отмечен: ${S.filter((p) => wd(p, 5)).length} из ${S.length}`, `Светильников подключено: ${conn} из ${lamps}`);
  L.push("", "📷 Скрытые работы траншеи: " + TRK.map(([k, n]) => `${n.toLowerCase()} — ${c[k] || 0}`).join(", "));
  const kb: unknown[][] = [
    TPW.map(([k]) => ({ text: (w[String(k)] ? "✅ " : "⬜ ") + TPSH[k], callback_data: `tw|${tp.id}|${k}` })),
    [{ text: "📷 Траншея", callback_data: `tf|${tp.id}|31` }, { text: "📷 Постель", callback_data: `tf|${tp.id}|32` }],
    [{ text: "📷 Кабель до засыпки", callback_data: `tf|${tp.id}|33` }, { text: "📷 Засыпка", callback_data: `tf|${tp.id}|34` }],
    [{ text: "🔌 Подключение всей ТП", callback_data: `ta|${tp.id}|${role == "crew" ? 18 : 17}` }],
    [{ text: "🗺 На карте", url: MAP + (role == "crew" ? "montazh.html" : "redaktor.html") }],
  ];
  return { text: L.join("\n"), reply_markup: { inline_keyboard: kb } };
}
async function tpMark(tp: TP, k: number, on: boolean, day: string, ed: string, cab?: number | null) {
  const w = { ...(tp.w || {}) };
  if (on) w[String(k)] = day; else delete w[String(k)];
  const upd: Record<string, unknown> = { w, ed };
  if (k == 1 && cab != null && !isNaN(cab)) upd.cab = cab;
  const { error } = await SB.from("tps").update(upd).eq("uid", tp.uid);
  if (error) throw error;
}
async function saveTpPhoto(tp: TP, fileId: string, k: number, ed: string, mime = "image/jpeg") {
  const f = await tg("getFile", { file_id: fileId });
  if (!f.ok) throw new Error("Telegram не отдал файл");
  const r = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${f.result.file_path}`);
  if (!r.ok) throw new Error("не удалось скачать фото");
  const buf = new Uint8Array(await r.arrayBuffer());
  const path = `${tpKey(tp.id)}/${k}/after/${msk()}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${mime == "image/png" ? "png" : "jpg"}`;
  const up = await SB.storage.from("pole-photos").upload(path, buf, { contentType: mime, upsert: false });
  if (up.error) throw up.error;
  const ins = await SB.from("pole_photos").insert({ uid: tp.uid, k, kind: "after", path, ed });
  if (ins.error) throw ins.error;
}
const trenchKind = (t: string) => { for (const [k, , re] of TRK) if (re.test(t)) return k; return 0; };

// ---------- задания бригаде ----------
type CT = { id: string; name: string; works: number[] | null; uids: string[] | null; d1: string | null; d2: string | null; note: string | null; done: boolean; ed: string | null; updated_at: string };
async function tasksOpen() {
  const { data } = await SB.from("crew_tasks").select("*").eq("done", false).order("d1", { ascending: false }).limit(200);
  const lim = msk(-3);
  return ((data || []) as CT[]).filter((t) => !t.d1 || (t.d2 || t.d1) >= lim);
}
async function taskProgress(t: CT) {
  const { P } = await poles();
  const U = new Map(P.map((p) => [p.uid, p]));
  const ps = (t.uids || []).map((u) => U.get(u)).filter((p): p is Pole => !!p && !p.x);
  const ks = (t.works || []).filter((k) => WN[k]);
  const left: Record<number, Pole[]> = {};
  let tot = 0, ok = 0;
  for (const k of ks) for (const p of ps) { tot++; if (wd(p, k) || (k == 18 && wd(p, 17)) || (k == 17 && wd(p, 18)) || (k == 14 && wd(p, 9)) || (k == 20 && wd(p, 19))) ok++; else (left[k] ||= []).push(p); }
  return { ps, ks, left, tot, ok };
}
const tdates = (t: CT) => (t.d1 ? dm(t.d1) + (t.d2 && t.d2 != t.d1 ? "–" + dm(t.d2) : "") : "без даты");
async function taskCard(t: CT, role: string) {
  const g = await taskProgress(t);
  const L = [`📋 <b>${esc(t.name)}</b>`, `${tdates(t)} · ${g.ks.map((k) => SH[k].toLowerCase()).join(", ") || "работы не указаны"} · опор ${g.ps.length}`, `Выполнено: <b>${g.ok}</b> из ${g.tot}` + (t.done ? " · ✅ закрыто" : "")];
  if (t.note) L.push("📝 " + esc(t.note));
  for (const k of g.ks) { const a = g.left[k]; if (a?.length) L.push("", `<b>Осталось — ${esc(SH[k].toLowerCase())}</b> (${a.length}):`, esc(a.slice(0, 40).map((p) => p.id).join(", ")) + (a.length > 40 ? " …" : "")); }
  const kb: unknown[][] = [];
  if (!t.done) kb.push([{ text: "✅ Задание выполнено", callback_data: `td|${t.id}` }]);
  kb.push([{ text: "🗺 Монтажная карта", url: MAP + (role == "crew" ? "montazh.html" : "redaktor.html") }]);
  return { text: L.join("\n"), reply_markup: { inline_keyboard: kb } };
}
async function tasksList(chat: number, role: string) {
  const T = await tasksOpen();
  if (!T.length) return send(chat, "Открытых заданий бригаде нет (за последние дни).");
  const rows: unknown[][] = [];
  const L = ["📋 <b>Задания бригаде</b> (открытые):", ""];
  for (const t of T.slice(0, 15)) {
    const g = await taskProgress(t);
    L.push(`• <b>${esc(t.name)}</b> — ${tdates(t)}, ${g.ks.map((k) => SH[k].toLowerCase()).join(", ")}: ${g.ok}/${g.tot}`);
    rows.push([{ text: `${t.name} · ${g.ok}/${g.tot}`.slice(0, 60), callback_data: `tk|${t.id}` }]);
  }
  return send(chat, L.join("\n"), { reply_markup: { inline_keyboard: rows } });
}

// ---------- замечания технадзора ----------
type TNI = { n: number; k: string; title: string; fix: string; ids: string[]; uids: string[] };
let TNL: TNI[] = [];
async function tnLoad() { if (TNL.length) return TNL; try { TNL = await siteJson("bot/tn_list.json"); } catch (e) { console.log("tn_list", e); } return TNL; }
const TNSTN: Record<string, string> = { open: "не устранено", work: "в работе", done: "устранено" };
const TNICO: Record<string, string> = { open: "🔴", work: "🟡", done: "🟢" };
async function tnStatus() {
  const { data } = await SB.from("tn_remarks").select("n,st,note,dt,ed,updated_at");
  return new Map(((data || []) as { n: number; st: string; note: string | null; dt: string | null; ed: string | null; updated_at: string }[]).map((r) => [r.n, r]));
}
async function zamSummary() {
  await tnLoad();
  const S = await tnStatus();
  const st = (n: number) => S.get(n)?.st || "open";
  const c: Record<string, number> = { open: 0, work: 0, done: 0 };
  TNL.forEach((r) => c[st(r.n)]++);
  const L = [`🛠 <b>Замечания технадзора</b>: всего ${TNL.length}`, `🔴 не устранено ${c.open} · 🟡 в работе ${c.work} · 🟢 устранено ${c.done}`, ""];
  const by = new Map<string, TNI[]>();
  TNL.filter((r) => st(r.n) != "done").forEach((r) => { if (!by.has(r.k)) by.set(r.k, []); by.get(r.k)!.push(r); });
  for (const [k, a] of by) L.push(`<b>${esc(k)}</b> — ${esc(a[0].title)} (${a.length}):`, a.map((r) => `${TNICO[st(r.n)]}${r.n} ${esc(r.ids.join(", "))}`).join(" · "), "");
  L.push("Карточка замечания: напишите <code>зам 12</code>. Фото устранения: фото с подписью <code>зам 12</code>.");
  return L.join("\n");
}
async function zamCard(n: number, role: string) {
  await tnLoad();
  const r = TNL.find((x) => x.n == n);
  if (!r) return null;
  const S = await tnStatus(), s = S.get(n);
  const st = s?.st || "open";
  const { data: ph } = await SB.from("tn_photos").select("kind").eq("n", n);
  const pc = (k: string) => ((ph || []) as { kind: string }[]).filter((x) => x.kind == k).length;
  const L = [`🛠 <b>Замечание №${n}</b> · ${esc(r.k)}`, esc(r.title), "", "Опоры: " + esc(r.ids.join(", ")), "Что сделать: " + esc(r.fix), "", `Статус: ${TNICO[st]} <b>${TNSTN[st]}</b>` + (s?.dt ? " · " + dm(s.dt) : "") + (s?.ed ? " · " + esc(s.ed) : ""), `📷 Фото: до — ${pc("before")}, после — ${pc("after")}`];
  if (s?.note) L.push("📝 " + esc(s.note));
  const kb: unknown[][] = [];
  if (role != "crew") kb.push([{ text: "🟡 В работе", callback_data: `zs|${n}|work` }, { text: "🟢 Устранено", callback_data: `zs|${n}|done` }, { text: "🔴 Не устр.", callback_data: `zs|${n}|open` }], [{ text: "📷 Фото после", callback_data: `zf|${n}|after` }, { text: "📷 Фото до", callback_data: `zf|${n}|before` }]);
  kb.push([{ text: "🗺 Карта замечаний", url: MAP + "zamechaniya.html" }]);
  return { text: L.join("\n"), reply_markup: { inline_keyboard: kb } };
}
async function zamSet(n: number, st: string, ed: string) {
  const { error } = await SB.from("tn_remarks").upsert({ n, st, dt: msk(), ed, updated_at: new Date().toISOString() }, { onConflict: "n" });
  if (error) throw error;
}
async function saveTnPhoto(n: number, kind: string, fileId: string, ed: string, mime = "image/jpeg") {
  const f = await tg("getFile", { file_id: fileId });
  if (!f.ok) throw new Error("Telegram не отдал файл");
  const r = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${f.result.file_path}`);
  if (!r.ok) throw new Error("не удалось скачать фото");
  const buf = new Uint8Array(await r.arrayBuffer());
  const path = `${n}/${kind}/${msk()}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
  const up = await SB.storage.from("tn-photos").upload(path, buf, { contentType: mime, upsert: false });
  if (up.error) throw up.error;
  const ins = await SB.from("tn_photos").insert({ n, kind, path, ed });
  if (ins.error) throw ins.error;
}
const zamNum = (t: string) => { const m = norm(t).match(/(?:^|[^а-я])(?:зам|замечани[еяй]|тн)\s*№?\s*(\d{1,3})(?!\d)/); return m ? +m[1] : 0; };

// ---------- прогноз сдачи ----------
async function forecast(short = false) {
  const { P } = await poles(true);
  const S = P.filter(scope);
  const U = new Map(P.map((p) => [p.uid, p]));
  const E = await sipEdges();
  const SD = await spanSd();
  let mAll = 0, mDone = 0;
  for (const [a, b, l] of E) { const A = U.get(a), B = U.get(b); if (!A || !B || dead(A) || dead(B)) continue; mAll += +l || 0; if (spanDate(A, B, SD)) mDone += +l || 0; }
  const lamps = S.reduce((x, p) => x + lampsOf(p), 0), conn = S.filter((p) => wd(p, 17) || wd(p, 18)).reduce((x, p) => x + lampsOf(p), 0);
  const T = await tpsAll();
  const cabLeft = T.filter((t) => !t.w?.["1"]), shLeft = T.filter((t) => !t.w?.["2"]);
  // темп: последние 7 дней (включая сегодня)
  const days = [...Array(7)].map((_, i) => msk(-i));
  const sipD: number[] = [], conD: number[] = [];
  for (const d of days) { sipD.push((await sipDay(d, P, SD)).m); conD.push(S.filter((p) => [17, 18].some((k) => String(wd(p, k)).slice(0, 10) == d)).reduce((x, p) => x + lampsOf(p), 0)); }
  const cabD = T.filter((t) => days.includes(String(t.w?.["1"] || "").slice(0, 10))).length;
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const eta = (left: number, rate: number) => { if (left <= 0.5) return "✅ готово"; if (rate <= 0) return "темпа нет — дату не посчитать"; const n = Math.ceil(left / rate); return "≈ " + dmy(msk(n)) + ` (${n} дн.)`; };
  const need = (left: number, d: string) => { const n = Math.max(1, Math.round((Date.parse(d) - Date.parse(msk())) / 86400e3) + 1); return left / n; };
  const sipLeft = Math.max(0, mAll - mDone), conLeft = lamps - conn;
  const rS = avg(sipD), rC = avg(conD), rK = cabD / 7;
  const L = [`🔮 <b>Прогноз сдачи на ${dmy(msk())}</b>`, ""];
  L.push(`<b>СИП</b>: осталось ${Math.ceil(sipLeft)} м из ${Math.ceil(mAll)} · темп ${Math.round(rS)} м/день → ${eta(sipLeft, rS)}`);
  L.push(`<b>Подключение светильников</b>: осталось ${conLeft} из ${lamps} · темп ${r1(rC)}/день → ${eta(conLeft, rC)}`);
  L.push(`<b>Бронекабель</b>: осталось ТП ${cabLeft.length} из ${T.length}${cabLeft.length ? " (" + cabLeft.map((t) => tpName(t.id).replace(" (Шуно Дорожная)", "")).join(", ") + ")" : ""} · за 7 дней ${cabD} → ${eta(cabLeft.length, rK)}`);
  L.push(`<b>ШУНО</b>: осталось ${shLeft.length} из ${T.length}${shLeft.length ? " (" + shLeft.map((t) => tpName(t.id)).join(", ") + ")" : ""}`);
  if (!short) {
    L.push("", "<b>Чтобы успеть, нужно в день:</b>");
    for (const d of TARGET) L.push(`к ${dm(d)}: СИП ${Math.ceil(need(sipLeft, d))} м, подключений ${Math.ceil(need(conLeft, d))}, бронекабель ${r1(need(cabLeft.length, d))} ТП`);
    L.push("", "<b>По дням</b> (СИП м / подключено):", days.slice().reverse().map((d, i) => `${dm(d)} — ${Math.round(sipD[6 - i])} / ${conD[6 - i]}`).join("\n"));
    L.push("", "<i>Темп — среднее за 7 календарных дней. СИП — по длинам пролётов карты (снимок сети в боте).</i>");
  }
  return L.join("\n");
}

// ---------- склад ----------
const SKL: [string, string][] = [["len", "СИП-4 4×25"], ["pierce", "Проколы CT 16 P / ЗОИ"], ["ct70", "P3X-95 (СИП–СИП)"], ["anc", "Зажим анкерный"], ["sus", "Зажим поддерживающий"], ["hook", "Крюк CF 16"], ["tape", "Лента F 20.7"], ["clip", "Бугели/скрепы"], ["strap", "Хомуты СИП"], ["cap", "Колпачки КИ"], ["cab", "Бронекабель 5×25"], ["vvg", "ВВГнг 3×1,5"], ["term", "Клеммы"], ["pugv", "ПуГВ 1×6"], ["nki", "НКИ 6-10"], ["bolt", "Болт М10"], ["washer", "Шайбы М10"], ["gzr", "Круг Ø12, т"], ["gza", "Уголок 50×5, т"]];
async function sklad() {
  const { data } = await SB.from("materials_in").select("mkey,qty,per,unit");
  const got: Record<string, number> = {};
  for (const r of (data || []) as { mkey: string | null; qty: number; per: number }[]) if (r.mkey) got[r.mkey] = (got[r.mkey] || 0) + (+r.qty || 0) * (+r.per || 1);
  let snap: Record<string, { u?: number; n?: number }> | null = null, at = "";
  try { const v = await cfg("mat_snapshot"); if (v) { snap = JSON.parse(v); at = await cfg("mat_snapshot_at"); } } catch (_) { /* нет снимка */ }
  const f = (x: number) => (Math.round(x * 10) / 10).toLocaleString("ru-RU");
  const L = ["📦 <b>Склад</b> (приход по учёту на карте)" + (snap ? `, расход и потребность — по карте на ${esc(at.slice(0, 16).replace("T", " "))}` : ""), ""];
  const buy: string[] = [];
  for (const [k, n] of SKL) {
    const g = got[k] || 0;
    if (!g && !snap?.[k]) continue;
    if (snap?.[k]) { const u = snap[k].u ?? 0, nd = snap[k].n ?? 0, mi = Math.max(0, nd - g); L.push(`• ${esc(n)}: пришло ${f(g)}, ушло ${f(u)}, остаток ${f(g - u)}` + (nd ? `, нужно всего ${f(nd)}` : "") + (mi > 0.0005 ? ` — <b>докупить ${f(mi)}</b>` : "")); if (mi > 0.0005) buy.push(`${n} — ${f(mi)}`); }
    else L.push(`• ${esc(n)}: пришло ${f(g)}`);
  }
  if (snap) L.push("", buy.length ? "🛒 <b>Докупить:</b> " + esc(buy.join("; ")) : "✅ Докупать нечего.");
  else L.push("", "Расход и нехватку считает редактор карты (блок «Материалы на складе»).");
  L.push("", "Фото накладной с подписью <code>приход</code> — бот перешлёт администраторам, чтобы внести в учёт.");
  return L.join("\n");
}

// ---------- уведомления раз в 10 минут: задания бригаде и замечания ----------
async function clearTargets(chat: number) { await SB.from("bot_pending").delete().eq("chat_id", chat).in("kind", ["photo_target", "tp_target", "zam_target"]); }
async function setCfg(key: string, value: string) { await SB.from("bot_config").upsert({ key, value }); }
async function tick() {
  const now = new Date().toISOString();
  let sent = 0;
  const users = ((await SB.from("bot_users").select("chat_id,role,ed").in("role", OK_ROLES)).data || []) as BU[];
  const crew = users.filter((u) => u.role == "crew").map((u) => u.chat_id), adm = users.filter((u) => u.role == "admin").map((u) => u.chat_id);
  // задания
  const w1 = (await cfg("tick_ct")) || now;
  const { data: ct } = await SB.from("crew_tasks").select("*").gt("updated_at", w1).order("updated_at").limit(30);
  for (const t of (ct || []) as CT[]) {
    if (t.ed == CREW) { for (const id of adm) { await send(id, `📋 Бригада: задание «${esc(t.name)}» ${t.done ? "<b>выполнено</b> ✅" : "изменено"}.`, { reply_markup: { inline_keyboard: [[{ text: "Открыть", callback_data: `tk|${t.id}` }]] } }); sent++; } continue; }
    if (t.done) continue;
    for (const id of crew) { const c = await taskCard(t, "crew"); await send(id, "🔔 <b>Задание бригаде</b>\n\n" + c.text, { reply_markup: c.reply_markup }); sent++; }
  }
  if ((ct || []).length) await setCfg("tick_ct", (ct as CT[])[(ct as CT[]).length - 1].updated_at);
  else if (!(await cfg("tick_ct"))) await setCfg("tick_ct", now);
  // замечания
  await tnLoad();
  const w2 = (await cfg("tick_tn")) || now;
  const { data: tn } = await SB.from("tn_remarks").select("n,st,ed,updated_at").gt("updated_at", w2).order("updated_at").limit(50);
  const TT = (tn || []) as { n: number; st: string; ed: string | null; updated_at: string }[];
  if (TT.length) {
    const txt = "🛠 <b>Замечания технадзора</b> — изменён статус:\n" + TT.map((r) => { const x = TNL.find((y) => y.n == r.n); return `${TNICO[r.st] || ""} №${r.n} ${esc(x ? x.ids.join(", ") : "")} — ${TNSTN[r.st] || r.st}${r.ed ? " (" + esc(r.ed) + ")" : ""}`; }).join("\n");
    for (const id of adm) { await sendLong(id, txt); sent++; }
    await setCfg("tick_tn", TT[TT.length - 1].updated_at);
  } else if (!(await cfg("tick_tn"))) await setCfg("tick_tn", now);
  return sent;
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
  if (/^\/vremlin|^временн/i.test(text) && !(await findPoles(text)).found.length && !findTp(text, await tpsAll())) return send(chat, await tmpLine());
  if (/^\/sub/.test(text)) {
    await SB.from("bot_users").update({ daily: !u!.daily }).eq("chat_id", from.id);
    return send(chat, !u!.daily ? "Вечерняя сводка включена (в 22:00)." : "Вечерняя сводка выключена.");
  }
  if (/^\/report|^отч[её]т/i.test(text)) {
    if (/\d|вчера|позавчера|сегодн/i.test(text.replace(/^\/report/i, ""))) return sendReport(chat, /сегодн/i.test(text) ? msk() : dateFrom(text));
    return send(chat, "За какой день выгрузить отчёт? Выберите или напишите дату, например <code>/report 05.12</code>.", { reply_markup: reportKb() });
  }
  if (/^\/today|^(сводка|сегодня)\b/i.test(text)) return sendLong(chat, await daySummary(/\d/.test(text) ? dateFrom(text) : msk()));
  if (/^\/total|^итого\b/i.test(text)) return send(chat, await totalSummary());
  if (/^\/tasks|^задани/i.test(text)) return tasksList(chat, role);
  if (/^\/prognoz|^прогноз/i.test(text)) return sendLong(chat, await forecast());
  if (/^\/sklad|^склад|^остат/i.test(text)) { if (role == "crew") return send(chat, "Склад бригаде недоступен."); return sendLong(chat, await sklad()); }
  if (/^\/zam|^замечани[яй]?\s*$/i.test(text)) return sendLong(chat, await zamSummary());
  if (!msg.photo && !msg.document && zamNum(text)) { const c = await zamCard(zamNum(text), role); if (!c) return send(chat, "Нет замечания с таким номером."); return send(chat, c.text, { reply_markup: c.reply_markup }); }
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
    const mgz = msg.media_group_id;
    // замечание технадзора
    let zn = zamNum(text), zk = /(^|[^а-я])до([^а-я]|$)/i.test(text) ? "before" : "after";
    if (!zn && !text && mgz) { const z = (await pend(chat, "zmg", 10)).find((x) => x.payload.mg == mgz); if (z) { zn = z.payload.n; zk = z.payload.kind || "after"; } }
    if (!zn && !text) { const z = (await pend(chat, "zam_target", 30))[0]; if (z) { zn = z.payload.n; zk = z.payload.kind; } }
    if (zn) {
      if (role == "crew") return send(chat, "Фото к замечаниям технадзора добавляет наша сторона, не бригада.");
      if (!(await tnLoad()).find((x) => x.n == zn)) return send(chat, "Нет замечания №" + zn + ".");
      try { await saveTnPhoto(zn, zk, photo.file_id, ed, mime); } catch (e) { return send(chat, "Фото не сохранено: " + esc((e as Error).message || e)); }
      if (mgz && (await pend(chat, "zmg", 10)).some((x) => x.payload.mg == mgz)) return;
      if (mgz) await SB.from("bot_pending").insert({ chat_id: chat, kind: "zmg", payload: { mg: mgz, n: zn, kind: zk } });
      return send(chat, `📷 Фото ${zk == "before" ? "«до»" : "устранения"} добавлено к замечанию №${zn}.`, { reply_markup: { inline_keyboard: [[{ text: "🟢 Отметить «устранено»", callback_data: `zs|${zn}|done` }], [{ text: "Карточка замечания", callback_data: `zc|${zn}` }]] } });
    }
    // накладная / приход на склад — администраторам
    if (/приход|накладн|упд|сч[её]т[\s-]*фак|поставк/i.test(text)) {
      const ad = await admins();
      for (const id of ad) { await tg("copyMessage", { chat_id: id, from_chat_id: chat, message_id: msg.message_id }); await send(id, `📦 Приход на склад от <b>${esc(ed)}</b> — внести в учёт склада на карте.`); }
      return send(chat, ad.length ? "📦 Фото накладной отправлено администраторам для внесения в учёт." : "Администратор бота не назначен.");
    }
    // ТП: фото скрытых работ траншеи бронекабеля
    {
      const T = await tpsAll();
      let ft = text ? findTp(text, T) : null;
      let tk = ft ? trenchKind(ft.rest) : 0;
      if (ft && (await findPoles(text)).found.length) ft = null;
      if (!ft && !text && mgz) { const g = (await pend(chat, "tpmg", 10)).find((x) => x.payload.mg == mgz); if (g) { const tp = T.find((x) => x.id == g.payload.tp); if (tp) { ft = { tp, rest: "" }; tk = g.payload.k; } } }
      if (!ft && !text) { const g = (await pend(chat, "tp_target", 30))[0]; if (g) { const tp = T.find((x) => x.id == g.payload.tp); if (tp) { ft = { tp, rest: "" }; tk = g.payload.k; } } }
      if (ft) {
        const tp = ft.tp;
        if (!tk) {
          const prev = mgz ? (await pend(chat, "tpph", 10)).some((x) => x.payload.mg == mgz) : false;
          const { data: r } = await SB.from("bot_pending").insert({ chat_id: chat, kind: "tpph", payload: { file_id: photo.file_id, mime, tp: tp.id, mg: mgz || null } }).select("id").single();
          if (prev) return;
          const key = mgz || "i" + r!.id;
          return send(chat, `Что на фото для <b>${esc(tpName(tp.id))}</b>?`, { reply_markup: { inline_keyboard: TRK.map(([k, n]) => [{ text: n, callback_data: `tq|${tp.id}|${k}|${key}` }]) } });
        }
        try { await saveTpPhoto(tp, photo.file_id, tk, ed, mime); } catch (e) { return send(chat, "Фото не сохранено: " + esc((e as Error).message || e)); }
        if (mgz) { const was = (await pend(chat, "tpmg", 10)).some((x) => x.payload.mg == mgz); if (!was) await SB.from("bot_pending").insert({ chat_id: chat, kind: "tpmg", payload: { mg: mgz, tp: tp.id, k: tk } }); else return; }
        return send(chat, `📷 ${esc(tpName(tp.id))}: фото «${esc(TRN[tk].toLowerCase())}» добавлено.`, { reply_markup: { inline_keyboard: [[{ text: "Карточка ТП", callback_data: `tc|${tp.id}` }]] } });
      }
    }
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
  if (!found.length) {
    const T = await tpsAll();
    const ft = findTp(text, T);
    if (ft) {
      const tp = ft.tp, rest = ft.rest;
      const on = !isRemove(rest), day = dateFrom(rest);
      const tk: number[] = [];
      if (/бронекаб|кабел|(^|[^а-я])кл([^а-я]|$)|брон/.test(rest)) tk.push(1);
      if (/шуно|щуно|(^|[^а-я])шно|шкаф/.test(rest)) tk.push(2);
      if (tk.length) {
        const cm = rest.match(/(\d+(?:[.,]\d+)?)\s*м(?![а-я])/);
        const cab = cm ? +cm[1].replace(",", ".") : null;
        const { data: pd } = await SB.from("bot_pending").insert({ chat_id: chat, kind: "tpmark", payload: { tp: tp.id, keys: tk, on, day, cab } }).select("id").single();
        return send(chat, `${on ? "Отметить" : "Снять"} на <b>${esc(tpName(tp.id))}</b>: <b>${tk.map((k) => TPSH[k]).join(", ")}</b>` + (on ? ` датой <b>${dmy(day)}</b>` : "") + (on && cab != null && tk.includes(1) ? `, длина бронекабеля <b>${cab} м</b>` : "") + `?\nОт имени «${esc(ed)}».`, { reply_markup: { inline_keyboard: [[{ text: "✅ Да", callback_data: `ty|${pd!.id}` }, { text: "❌ Нет", callback_data: `n|${pd!.id}` }]] } });
      }
      const ks = works(rest, role).filter((k) => canEdit(role, k));
      if (ks.length) {
        const { P } = await poles(true);
        const conn = ks.every((k) => k == 17 || k == 18 || k == 22);
        const list = P.filter((p) => String(p.tp) == tp.id && scope(p) && (!conn || wd(p, 6)) && (isRemove(rest) ? ks.some((k) => wd(p, k)) : ks.some((k) => !wd(p, k))));
        if (!list.length) return send(chat, `На ${esc(tpName(tp.id))} нечего ${isRemove(rest) ? "снимать" : "отмечать"}: ${ks.map((k) => SH[k].toLowerCase()).join(", ")}.`);
        const { data: pd } = await SB.from("bot_pending").insert({ chat_id: chat, kind: "mark", payload: { uids: list.map((p) => p.uid), keys: ks, on, day } }).select("id").single();
        return send(chat, `${on ? "Отметить" : "Снять"} <b>${ks.map((k) => esc(WN[k])).join(", ")}</b>` + (on ? ` датой <b>${dmy(day)}</b>` : "") + ` на всех опорах ${esc(tpName(tp.id))}, где это ${on ? "ещё не отмечено" : "отмечено"} — ${list.length} опор:\n${esc(list.map((p) => p.id).join(", "))}\n\nОт имени «${esc(ed)}».`, { reply_markup: { inline_keyboard: [[{ text: "✅ Да", callback_data: `y|${pd!.id}` }, { text: "❌ Нет", callback_data: `n|${pd!.id}` }]] } });
      }
      const c = await tpCard(tp, role);
      return send(chat, c.text, { reply_markup: c.reply_markup });
    }
  }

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
  if (!ks2.length) return send(chat, "Бригада может отмечать только: СИП, светильник, кронштейн, табличку, временную линию, котлован заземления, подрезку крон, кронирование под СИП, подключение.");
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
  if (a == "tc" || a == "tw" || a == "tr" || a == "tf" || a == "ta" || a == "tq") {
    const T = await tpsAll();
    const tp = T.find((x) => x.id == b);
    if (!tp) return ack("ТП не найдена");
    if (a == "tc") { await ack(); const cd = await tpCard(tp, role); return send(chat, cd.text, { reply_markup: cd.reply_markup }); }
    if (a == "tw") {
      const k = +c;
      if (tp.w?.[String(k)]) { await ack(); return send(chat, `Снять «${esc(TPSH[k])}» (${dm(tp.w[String(k)])}) с <b>${esc(tpName(tp.id))}</b>?`, { reply_markup: { inline_keyboard: [[{ text: "Да, снять", callback_data: `tr|${tp.id}|${k}` }, { text: "Нет", callback_data: "n|0" }]] } }); }
      await tpMark(tp, k, true, msk(), ed);
      const tp2 = (await tpsAll()).find((x) => x.id == b)!;
      const cd = await tpCard(tp2, role);
      await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: cd.text, parse_mode: "HTML", reply_markup: cd.reply_markup, disable_web_page_preview: true });
      return ack(`✅ ${TPSH[k]} — ${dm(msk())}`);
    }
    if (a == "tr") { await tpMark(tp, +c, false, msk(), ed); await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: `Снято: ${TPSH[+c]} на ${tpName(tp.id)}.` }); return ack(); }
    if (a == "tf") { await clearTargets(chat); await SB.from("bot_pending").insert({ chat_id: chat, kind: "tp_target", payload: { tp: tp.id, k: +c } }); await ack(); return send(chat, `📷 Пришлите фото «${esc(TRN[+c].toLowerCase())}» для <b>${esc(tpName(tp.id))}</b> без подписи (в течение 30 минут).`); }
    if (a == "ta") {
      const k = +c;
      if (!canEdit(role, k)) return ack("Недоступно");
      const { P } = await poles(true);
      const list = P.filter((p) => String(p.tp) == tp.id && scope(p) && wd(p, 6) && !wd(p, 17) && !wd(p, 18));
      await ack();
      if (!list.length) return send(chat, `На ${esc(tpName(tp.id))} все светильники уже подключены.`);
      const { data: pd } = await SB.from("bot_pending").insert({ chat_id: chat, kind: "mark", payload: { uids: list.map((p) => p.uid), keys: [k], on: true, day: msk() } }).select("id").single();
      return send(chat, `Отметить <b>${esc(WN[k])}</b> датой <b>${dmy(msk())}</b> на ${list.length} опорах ${esc(tpName(tp.id))}:\n${esc(list.map((p) => p.id).join(", "))}`, { reply_markup: { inline_keyboard: [[{ text: "✅ Да", callback_data: `y|${pd!.id}` }, { text: "❌ Нет", callback_data: `n|${pd!.id}` }]] } });
    }
    if (a == "tq") {
      const k = +c, key = String(q.data).split("|")[3] || "";
      const W = (await pend(chat, "tpph", 30)).filter((x) => x.payload.tp == tp.id && (key.startsWith("i") ? x.id == +key.slice(1) : x.payload.mg == key));
      let ok = 0;
      for (const w of W.reverse()) { try { await saveTpPhoto(tp, w.payload.file_id, k, ed, w.payload.mime || "image/jpeg"); ok++; } catch (_) { /* */ } }
      if (W.length) await SB.from("bot_pending").delete().in("id", W.map((w) => w.id));
      await ack();
      return tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: ok ? `📷 ${tpName(tp.id)}: добавлено фото «${TRN[k].toLowerCase()}» — ${ok}.` : "Фото не найдены (прошло больше 30 минут) — пришлите заново." });
    }
  }
  if (a == "ty") {
    const { data: pd } = await SB.from("bot_pending").select("*").eq("id", +b).eq("chat_id", chat).maybeSingle();
    if (!pd) return ack("Уже выполнено или устарело");
    await SB.from("bot_pending").delete().eq("id", pd.id);
    const { tp: id, keys, on, day, cab } = pd.payload;
    let tp = (await tpsAll()).find((x) => x.id == id);
    if (!tp) return ack("ТП не найдена");
    const res: string[] = [];
    for (const k of keys as number[]) {
      const has = !!tp.w?.[String(k)];
      if (on && has && !(k == 1 && cab != null)) { res.push(`${TPSH[k]} — уже ${dm(tp.w![String(k)])}`); continue; }
      if (!on && !has) continue;
      await tpMark(tp, k, on, on && has ? tp.w![String(k)] : day, ed, k == 1 ? cab : null);
      tp = (await tpsAll()).find((x) => x.id == id)!;
      res.push(TPSH[k] + (on ? " ✅" : " снято") + (k == 1 && on && cab != null ? ` (${cab} м)` : ""));
    }
    await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: `${tpName(id)}: ${res.join(", ") || "без изменений"}` });
    return ack();
  }
  if (a == "tk") { await ack(); const { data: t } = await SB.from("crew_tasks").select("*").eq("id", b).maybeSingle(); if (!t) return send(chat, "Задание не найдено."); const cd = await taskCard(t as CT, role); return send(chat, cd.text, { reply_markup: cd.reply_markup }); }
  if (a == "td") {
    const { data: t } = await SB.from("crew_tasks").select("*").eq("id", b).maybeSingle();
    if (!t) return ack("Задание не найдено");
    await SB.from("crew_tasks").update({ done: true, ed, updated_at: new Date().toISOString() }).eq("id", b);
    await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, parse_mode: "HTML", text: `✅ Задание «${esc((t as CT).name)}» отмечено выполненным.` });
    return ack("Готово");
  }
  if (a == "zc") { await ack(); const cd = await zamCard(+b, role); if (!cd) return send(chat, "Нет такого замечания."); return send(chat, cd.text, { reply_markup: cd.reply_markup }); }
  if (a == "zs") {
    if (role == "crew") return ack("Бригаде недоступно");
    await zamSet(+b, c, ed);
    const cd = await zamCard(+b, role);
    if (cd) await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: cd.text, parse_mode: "HTML", reply_markup: cd.reply_markup, disable_web_page_preview: true });
    return ack(TNSTN[c] || "");
  }
  if (a == "zf") {
    if (role == "crew") return ack("Бригаде недоступно");
    await clearTargets(chat);
    await SB.from("bot_pending").insert({ chat_id: chat, kind: "zam_target", payload: { n: +b, kind: c } });
    await ack();
    return send(chat, `📷 Пришлите фото ${c == "before" ? "«до»" : "устранения"} к замечанию №${b} без подписи (в течение 30 минут) или с подписью <code>зам ${b}</code>.`);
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
    await clearTargets(chat);
    await SB.from("bot_pending").insert({ chat_id: chat, kind: "photo_target", payload: { uid: p.uid, k: role == "crew" ? 20 : 19, kind: "after", auto: false } });
    await ack();
    return send(chat, `🌳 Пришлите фото кронирования под СИП для <b>${esc(p.id)}</b> (в течение 30 минут). Все фото привяжутся к этой опоре.`);
  }
  if (a == "f") {
    const p = await poleByUid(b);
    if (!p) return ack("Опора не найдена");
    await clearTargets(chat);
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
  let text = await daySummary(msk());
  try { text += "\n\n" + (await forecast(true)); } catch (e) { console.log("forecast", (e as Error)?.stack || e); }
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
      await tg("setMyCommands", { commands: [{ command: "today", description: "Сводка за сегодня" }, { command: "report", description: "Отчёт Excel за день" }, { command: "total", description: "Общее выполнение" }, { command: "tasks", description: "Задания бригаде" }, { command: "zam", description: "Замечания технадзора" }, { command: "prognoz", description: "Прогноз сдачи" }, { command: "sklad", description: "Склад: что докупить" }, { command: "vremlin", description: "Временная линия освещения" }, { command: "sub", description: "Вечерняя сводка вкл/выкл" }, { command: "help", description: "Как пользоваться" }] });
      const me = await tg("getMe", {});
      return new Response(JSON.stringify({ webhook: wh, bot: me.result?.username }, null, 1), { headers: { "Content-Type": "application/json; charset=utf-8" } });
    }
    const tk = url.searchParams.get("tick");
    if (tk) {
      if (tk != (await cfg("cron_key"))) return new Response("bad key", { status: 403 });
      return new Response("tick " + (await tick()));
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
