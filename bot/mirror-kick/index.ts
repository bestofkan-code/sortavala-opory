// Иль: запуск обновления резервной копии карты (data/mirror) в GitHub, когда на карте что-то изменилось.
// Вызывается из pg_cron раз в 10 минут с отпечатком данных (fp) и ключом cron_key.
// Ключ GitHub берётся из секрета GH_MIRROR_TOKEN и никуда не выводится.
import { createClient } from "npm:@supabase/supabase-js@2";

const REPO = "bestofkan-code/sortavala-opory";
const WF = "mirror.yml";
const MIN_GAP = 9 * 60 * 1000; // не чаще раза в 9 минут (лимит GitHub Pages ~10 сборок в час)

const json = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let body: { fp?: string; key?: string; force?: boolean } = {};
  try { body = await req.json(); } catch { /* пусто */ }
  const { data: cfg } = await sb.from("bot_config").select("key,value")
    .in("key", ["cron_key", "mirror_fp", "mirror_kick_at"]);
  const C = Object.fromEntries((cfg || []).map((r) => [r.key, r.value]));
  if (!C.cron_key || body.key !== C.cron_key) return json({ ok: false, err: "forbidden" }, 403);
  const tok = Deno.env.get("GH_MIRROR_TOKEN");
  if (!tok) return json({ ok: false, err: "нет секрета GH_MIRROR_TOKEN" }, 500);
  if (!body.force && body.fp && body.fp === C.mirror_fp) return json({ ok: true, skip: "без изменений" });
  const last = C.mirror_kick_at ? Date.parse(C.mirror_kick_at) : 0;
  if (!body.force && Date.now() - last < MIN_GAP) return json({ ok: true, skip: "рано" });
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${WF}/dispatches`, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + tok,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "sortavala-mirror-kick",
    },
    body: JSON.stringify({ ref: "main" }),
  });
  if (r.status !== 204) {
    return json({ ok: false, status: r.status, err: (await r.text()).slice(0, 300) }, 502);
  }
  const now = new Date().toISOString();
  const rows = [{ key: "mirror_kick_at", value: now }];
  if (body.fp) rows.push({ key: "mirror_fp", value: body.fp });
  await sb.from("bot_config").upsert(rows);
  return json({ ok: true, kicked: now });
});
