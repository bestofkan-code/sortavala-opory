/* Задачи на день: кнопка на карте редактора. Выбираете день, отмечаете на карте опоры и работы
   (кронштейн, светильник, СИП) — задание сохраняется в общие задания бригады (crew_tasks) и
   сразу видно на монтажной карте. Для дня показываются все его задачи, прогресс и итоги. */
(function () {
  if (typeof map == 'undefined' || typeof P == 'undefined' || typeof tkPut != 'function' || typeof TK == 'undefined') return;
  if (typeof RO != 'undefined' && RO) return;
  var css = ''
    + '.pd-sel .leaflet-marker-pane,.pd-sel .leaflet-overlay-pane,.pd-sel .leaflet-tooltip-pane{pointer-events:none!important}'
    + '.pd-sel .leaflet-marker-pane *,.pd-sel .leaflet-overlay-pane *{pointer-events:none!important}.pd-sel{cursor:pointer!important}'
    + '#pdbox{position:fixed;right:12px;top:70px;width:390px;max-height:calc(100vh - 90px);overflow:auto;z-index:1560;background:#161a24;color:#e6e9f2;border:1px solid #2c3346;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px/1.35 system-ui,sans-serif;display:none}'
    + 'body:not(.dk) #pdbox{background:#fff;color:#111;border-color:#c9ced6}#pdbox.on{display:block}'
    + '#pdbox .hd{display:flex;align-items:center;gap:6px;padding:9px 10px 7px;border-bottom:1px solid rgba(127,127,127,.25);position:sticky;top:0;background:inherit;z-index:2}'
    + '#pdbox .hd b{flex:1;font-size:14px}#pdbox .bd{padding:8px 10px 12px}'
    + '#pdbox button{font:600 12px system-ui,sans-serif;border-radius:7px;border:1px solid #3a4359;background:#1f2533;color:inherit;padding:5px 9px;cursor:pointer}'
    + 'body:not(.dk) #pdbox button{background:#f3f4f6;border-color:#c9ced6}#pdbox button:disabled{opacity:.45;cursor:default}'
    + '#pdbox button.pr{background:#2d4fd6!important;border-color:#2d4fd6!important;color:#fff!important}'
    + '#pdbox button.dg{color:#f87171}#pdbox .x{border:0!important;background:none!important;font-size:18px;padding:0 4px;color:#9aa3b5}'
    + '#pdbox .day{display:flex;align-items:center;gap:6px;margin-bottom:8px}#pdbox .day input{flex:1;min-width:0;font:600 14px system-ui;padding:5px 8px;border-radius:8px;border:1px solid #3a4359;background:#0f131c;color:inherit}'
    + 'body:not(.dk) #pdbox .day input{background:#fff;border-color:#c9ced6}'
    + '#pdbox .wd{font-size:12px;color:#9aa3b5;margin:-4px 0 8px}'
    + '#pdbox .row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}'
    + '#pdbox .tk{border:1px solid rgba(127,127,127,.28);border-radius:10px;padding:7px 8px;margin:6px 0}'
    + '#pdbox .tk.dn{opacity:.6}#pdbox .tk b{font-size:13px}#pdbox .tk small{display:block;color:#9aa3b5;font-size:11.5px;margin-top:2px}'
    + '#pdbox .bar{height:5px;border-radius:3px;background:rgba(127,127,127,.25);margin:5px 0 4px;overflow:hidden}#pdbox .bar i{display:block;height:100%;background:#22c55e}'
    + '#pdbox .sum{background:rgba(45,79,214,.14);border-radius:9px;padding:7px 8px;margin:6px 0 4px;font-size:12.5px}'
    + '#pdbox .chips label{display:inline-flex;align-items:center;gap:5px;border:1px solid #3a4359;border-radius:16px;padding:4px 10px;cursor:pointer;font-weight:600;font-size:12.5px}'
    + '#pdbox .chips label:has(input:checked){background:#24325c;border-color:#4f7cff;color:#fff}'
    + 'body:not(.dk) #pdbox .chips label{border-color:#c9ced6}body:not(.dk) #pdbox .chips label:has(input:checked){background:#dbeafe;border-color:#2563eb;color:#111}'
    + '#pdbox input[type=text]{width:100%;box-sizing:border-box;padding:6px 8px;border-radius:8px;border:1px solid #3a4359;background:#0f131c;color:inherit;margin:4px 0;font:13px system-ui}'
    + 'body:not(.dk) #pdbox input[type=text]{background:#fff;border-color:#c9ced6}'
    + '#pdbox .tip{color:#9aa3b5;font-size:12px;margin:4px 0}#pdbox .seg{display:inline-flex;border:1px solid #3a4359;border-radius:8px;overflow:hidden}'
    + '#pdbox .seg button{border:0;border-radius:0;background:none}#pdbox .seg button.on{background:#2d4fd6;color:#fff}'
    + '#pdbox .empty{color:#9aa3b5;text-align:center;padding:10px 0}'
    + 'html.dev-phone #pdbox{left:0;right:0;top:auto;bottom:calc(var(--nav,60px) + env(safe-area-inset-bottom,0px));width:auto;max-height:66vh;border-radius:14px 14px 0 0}'
    + '#pdbtn{display:flex!important;align-items:center;justify-content:center;font:700 15px/30px system-ui,sans-serif}#pdbtn.on{background:#2d4fd6!important;color:#fff!important}'
    + '#pdchip{position:fixed;left:50%;transform:translateX(-50%);top:62px;z-index:1550;display:none;align-items:center;gap:6px;flex-wrap:wrap;max-width:calc(100vw - 24px);background:#0e7490;color:#fff;border-radius:18px;padding:5px 6px 5px 12px;font:600 12.5px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)}'
    + '#pdchip button{font:600 12px system-ui,sans-serif;border:0;border-radius:12px;padding:4px 10px;background:rgba(255,255,255,.18);color:#fff;cursor:pointer}#pdchip button:hover{background:rgba(255,255,255,.3)}'
    + 'html.dev-phone #pdchip{top:auto;bottom:calc(var(--nav,60px) + 10px + env(safe-area-inset-bottom,0px))}'
    + '#pdbox .pdc{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:6px;vertical-align:0;box-shadow:0 0 0 2px rgba(255,255,255,.25)}'
    + '.pdb{display:block;width:21px;height:21px;border-radius:50%;color:#fff;font:800 12px/17px system-ui,sans-serif;text-align:center;border:2px solid #fff;box-sizing:border-box;box-shadow:0 1px 4px rgba(0,0,0,.55);text-shadow:0 1px 1px rgba(0,0,0,.4)}.pdb.fd{opacity:.75}'
    + '.pdn{background:#0891b2;color:#fff;border-radius:9px;font:700 10px/16px system-ui;padding:0 5px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.4)}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var WORKS = [[12, 'Кронштейн'], [6, 'Светильник'], [5, 'СИП'], [18, 'Подключение к СИП']];
  var box = document.createElement('div'); box.id = 'pdbox'; document.body.appendChild(box);
  var LY = L.layerGroup().addTo(map);
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var today = function () { return iso(new Date()); };
  var addDays = function (s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  var DOW = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  var dmy = function (s) { return s ? s.slice(8, 10) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4) : ''; };
  var dm = function (s) { return s ? s.slice(8, 10) + '.' + s.slice(5, 7) : ''; };
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var tpName = function (t) { t = String(t || ''); return /^\d/.test(t) ? 'ТП' + t : t; };

  // показ задач: можно выбрать несколько; опоры по фильтру слева остаются (MIXF) или только опоры задач
  var SHT = new Set(), SHU = null, MIXF = true, WASED = false;
  function shU() { if (!SHT.size) return null; var s = new Set(); SHT.forEach(function (id) { var t = TK.get(id); if (t) (t.uids || []).forEach(function (u) { s.add(u); }); else SHT.delete(id); }); return SHT.size ? s : null; }
  if (typeof vis == 'function' && !window.__pdVis) { window.__pdVis = vis; vis = function (p) {
    var b = window.__pdVis(p); if (!SHU && !ED) return b;
    var inT = (SHU && SHU.has(p.uid)) || (ED && SEL.has(p.uid));
    return (MIXF || ED || !SHU) ? (b || (inT && !p.x)) : (inT && !p.x);
  }; }
  function refresh() { try { P.forEach(upd); } catch (er) {} try { numLabels(); } catch (er) {} }
  function showOnly(t) { if (t) { if (SHT.has(t.id)) SHT.delete(t.id); else SHT.add(t.id); } else SHT.clear(); SHU = shU(); refresh(); }
  var HID = false, DAY = addDays(today(), new Date().getHours() >= 15 ? 1 : 0), ED = null, SEL = new Set(), WK = new Set([12, 6]), PICK = 'tap', ONLYTODO = true, APTS = [];

  function onDay(t) { var a = t.d1 || t.d2, b = t.d2 || t.d1; return !!a && a <= DAY && DAY <= b; }
  function dayTasks() { return [...TK.values()].filter(onDay).sort(function (a, b) { return (a.done - b.done) || String(a.name || '').localeCompare(String(b.name || ''), 'ru', { numeric: true }); }); }
  function byUid() { var m = new Map(); P.forEach(function (p) { m.set(p.uid, p); }); return m; }
  function need(p, ks) { return ks.some(function (k) { return !wdone(p, k); }); }

  function stats(uids, ks) {
    var U = byUid(), Ps = uids.map(function (u) { return U.get(u); }).filter(function (p) { return p && !p.x; }), S = new Set(Ps), r = { n: Ps.length, k1: 0, k2: 0, lum: 0, sip: 0, done: 0, tp: {} };
    Ps.forEach(function (p) {
      r.tp[tpName(p.tp)] = 1;
      if (ks.indexOf(12) >= 0 && +p.kr) { if (+p.kr == 2) r.k2++; else r.k1++; }
      if (ks.indexOf(6) >= 0 && +p.kr) r.lum += +p.kr == 2 ? 2 : 1;
      if (!need(p, ks)) r.done++;
    });
    if (ks.indexOf(5) >= 0) try { sipCalc().ED.forEach(function (x) { if (S.has(x.a) && S.has(x.b)) r.sip += x.len; }); } catch (er) {}
    r.tps = Object.keys(r.tp).sort(function (a, b) { return a.localeCompare(b, 'ru', { numeric: true }); });
    return r;
  }
  function sumLine(r, ks) {
    var a = ['опор <b>' + r.n + '</b>'];
    if (ks.indexOf(12) >= 0) a.push('кронштейнов 1-рожк. <b>' + r.k1 + '</b>, 2-рожк. <b>' + r.k2 + '</b>');
    if (ks.indexOf(6) >= 0) a.push('светильников <b>' + r.lum + '</b>');
    if (ks.indexOf(5) >= 0) a.push('СИП ≈ <b>' + Math.round(r.sip) + '</b> м');
    return a.join(' · ');
  }

  // ---------- рисование на карте ----------
  // цвет задачи — по порядку создания среди задач дня, чтобы не менялся при «Завершить»
  var PAL = ['#f59e0b', '#a855f7', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6', '#eab308', '#f97316', '#8b5cf6', '#e11d48'];
  function colMap() { var m = {}; [...TK.values()].filter(onDay).sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); }).forEach(function (t, i) { m[t.id] = PAL[i % PAL.length]; }); return m; }
  function draw() {
    if (SHT.size) { var o = SHU ? SHU.size : -1; SHU = shU(); if ((SHU ? SHU.size : -1) != o) refresh(); }
    if (ED || WASED) { WASED = !!ED; refresh(); }
    LY.clearLayers(); chip();
    if (!box.classList.contains('on') && !HID) return;
    var U = byUid();
    var CM = colMap(), K = {};
    var NUM = {}; dayTasks().forEach(function (t, i) { NUM[t.id] = i + 1; });
    // заливка опоры цветом задачи + номер задачи в кружке; опора в двух задачах — два кольца и два номера
    var ring = function (p, col, dn, w, fade, num) {
      var k = K[p.uid] = (K[p.uid] || 0) + 1;
      L.circleMarker([p.lat, p.lon], { radius: 13 + 6 * k, color: col, weight: (w || 5) + 1, opacity: fade ? .75 : 1, fill: k == 1, fillColor: col, fillOpacity: fade ? .28 : .55, interactive: false }).addTo(LY);
      if (num) L.marker([p.lat, p.lon], { interactive: false, keyboard: false, zIndexOffset: 900, icon: L.divIcon({ className: '', iconSize: [21, 21], iconAnchor: [-11 - 22 * (k - 1), 32], html: '<span class="pdb' + (fade ? ' fd' : '') + '" style="background:' + col + '">' + (dn ? '✓' : num) + '</span>' }) }).addTo(LY);
    };
    if (ED) {
      var ec = (ED.id && CM[ED.id]) || '#06b6d4';
      SEL.forEach(function (u) { var p = U.get(u); if (!p) return; ring(p, ec, !need(p, [...WK]), 5, false, (ED.id && NUM[ED.id]) || '+'); });
      dayTasks().forEach(function (t) { if (t.id == ED.id) return; (t.uids || []).forEach(function (u) { var p = U.get(u); if (p && !p.x) ring(p, CM[t.id], tkPoleDone(p, t), 3, true, NUM[t.id]); }); });
      if (APTS.length) (APTS.length > 2 ? L.polygon : L.polyline)(APTS, { color: '#22d3ee', weight: 2, dashArray: '6 5', fillOpacity: .06, interactive: false }).addTo(LY);
      return;
    }
    dayTasks().forEach(function (t, i) {
      if (SHT.size && !SHT.has(t.id)) return;
      var col = CM[t.id] || '#f59e0b';
      (t.uids || []).forEach(function (u) { var p = U.get(u); if (!p || p.x) return; var dn = tkPoleDone(p, t); ring(p, col, dn, 5, false, NUM[t.id]); });
      var Ps = (t.uids || []).map(function (u) { return U.get(u); }).filter(Boolean);
      if (Ps.length) { var c = Ps.reduce(function (a, p) { return [a[0] + p.lat / Ps.length, a[1] + p.lon / Ps.length]; }, [0, 0]); L.marker(c, { icon: L.divIcon({ className: '', html: '<span class="pdn" style="background:' + col + '">' + (i + 1) + '. ' + e(t.name || '') + '</span>', iconSize: null }), interactive: false }).addTo(LY); }
    });
  }

  // ---------- выбор опор ----------
  function selOn(on) { map.getContainer().classList.toggle('pd-sel', !!on); }
  function nearest(lp) {
    var best = null, bd = 30 * 30;
    P.forEach(function (p) {
      if (p.x || p.pp) return;
      try { if (typeof vis == 'function' && !vis(p)) return; } catch (er) {}
      var c = map.latLngToContainerPoint([p.lat, p.lon]), dx = c.x - lp.x, dy = c.y - lp.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = p; }
    });
    return best;
  }
  function inPoly(la, lo, pts) { var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var yi = pts[i][0], xi = pts[i][1], yj = pts[j][0], xj = pts[j][1]; if (((yi > la) != (yj > la)) && (lo < (xj - xi) * (la - yi) / (yj - yi) + xi)) c = !c; } return c; }
  map.on('click', function (ev) {
    if (!ED || !box.classList.contains('on')) return;
    if (PICK == 'area') { APTS.push([ev.latlng.lat, ev.latlng.lng]); draw(); ui(); return; }
    var p = nearest(ev.containerPoint); if (!p) return;
    if (SEL.has(p.uid)) SEL.delete(p.uid); else SEL.add(p.uid);
    draw(); ui();
  });
  function areaDone() {
    if (APTS.length < 3) return;
    var ks = [...WK], n = 0;
    P.forEach(function (p) {
      if (p.x || p.pp || isG(p)) return;
      try { if (typeof vis == 'function' && !vis(p)) return; } catch (er) {}
      if (!inPoly(p.lat, p.lon, APTS)) return;
      if (ONLYTODO && ks.length && !need(p, ks)) return;
      if (!SEL.has(p.uid)) { SEL.add(p.uid); n++; }
    });
    APTS = []; PICK = 'tap'; draw(); ui();
    if (typeof toast == 'function') toast('Добавлено опор: ' + n);
  }

  // ---------- интерфейс ----------
  function ui() {
    var h = '<div class="hd"><b>' + (ED ? (ED.id ? 'Правка задачи' : 'Новая задача') : 'Задачи на день') + '</b><button data-a="exit" title="Закрыть окно задач и убрать с карты выделение задач">Выйти</button><button class="x" data-a="x" title="Свернуть окно — выделение задач на карте останется">−</button></div><div class="bd">';
    var dw = DOW[new Date(DAY + 'T12:00:00').getDay()], rel = DAY == today() ? 'сегодня' : DAY == addDays(today(), 1) ? 'завтра' : DAY == addDays(today(), -1) ? 'вчера' : '';
    if (!ED) {
      h += '<div class="day"><button data-a="prev" title="Предыдущий день">◀</button><input type="date" data-a="date" value="' + DAY + '"><button data-a="next" title="Следующий день">▶</button></div>'
        + '<div class="wd">' + dw + (rel ? ' · ' + rel : '') + ' &nbsp; <a href="#" data-a="tod">сегодня</a> · <a href="#" data-a="tom">завтра</a></div>';
      var T = dayTasks(), CMU = colMap();
      if (SHT.size) h += '<div class="sum" style="background:rgba(8,145,178,.22)">На карте задачи: <b>' + [...SHT].map(function (id) { var x = TK.get(id); return x ? e(x.name || '') : ''; }).filter(Boolean).join('</b>, <b>') + '</b>'
        + '<label style="display:block;margin-top:4px"><input type="checkbox" data-a="mixf"' + (MIXF ? ' checked' : '') + '> и опоры по фильтру слева</label><a href="#" data-a="all">Убрать выбор задач</a></div>';
      else if (T.length > 0) h += '<div class="tip">«Показать» у нескольких задач — на карте будут их опоры вместе с опорами по фильтру слева.</div>';
      if (T.length) {
        var all = { n: 0, k1: 0, k2: 0, lum: 0, sip: 0, done: 0 }, ks0 = new Set();
        T.forEach(function (t) { var r = stats(t.uids || [], t.works || []); ['n', 'k1', 'k2', 'lum', 'sip', 'done'].forEach(function (k) { all[k] += r[k]; }); (t.works || []).forEach(function (k) { ks0.add(k); }); });
        h += '<div class="sum">План на ' + dm(DAY) + ': ' + sumLine(all, [...ks0]) + '<br>выполнено опор: <b>' + all.done + '</b> из ' + all.n + '</div>';
        T.forEach(function (t, i) {
          var g = tkProg(t), r = stats(t.uids || [], t.works || []);
          h += '<div class="tk' + (t.done ? ' dn' : '') + '" style="border-left:5px solid ' + (CMU[t.id] || '#f59e0b') + '"><b><i class="pdc" style="background:' + (CMU[t.id] || '#f59e0b') + '"></i>' + (i + 1) + '. ' + e(t.name || 'Без названия') + '</b>' + (t.done ? ' <small style="display:inline">· закрыта</small>' : '')
            + '<small>' + e(tkWN(t)) + (t.d1 && t.d2 && t.d1 != t.d2 ? ' · ' + dm(t.d1) + '–' + dm(t.d2) : '') + '</small>'
            + '<small>' + sumLine(r, t.works || []) + '</small><div class="bar"><i style="width:' + g.pc + '%"></i></div><small>выполнено ' + g.pc + '% · опор готово ' + r.done + ' из ' + r.n + (t.ed ? ' · ' + e(t.ed) : '') + '</small>'
            + (t.note ? '<small>📝 ' + e(t.note) + '</small>' : '')
            + '<div class="row"><button data-a="show" data-id="' + t.id + '"' + (SHT.has(t.id) ? ' class="pr" title="Нажмите, чтобы убрать задачу с карты"' : ' title="Показать опоры задачи на карте (можно несколько задач)"') + '>' + (SHT.has(t.id) ? '✓ На карте' : 'Показать') + '</button><button data-a="edit" data-id="' + t.id + '">Изменить</button><button data-a="done" data-id="' + t.id + '">' + (t.done ? 'Вернуть в работу' : 'Завершить') + '</button><button data-a="move" data-id="' + t.id + '" title="Перенести на следующий день">→ ' + dm(addDays(DAY, 1)) + '</button><button class="dg" data-a="del" data-id="' + t.id + '">Удалить</button></div><div class="row"><button data-a="pdf" data-id="' + t.id + '" title="Схема PDF для монтажника и водителя: где какие кронштейны и светильники, ведомость к развозке">📄 Схема PDF</button><span class="tip" data-st="' + t.id + '"></span></div></div>';
        });
      } else h += '<div class="empty">На ' + dmy(DAY) + ' задач нет</div>';
      h += '<div class="row"><button class="pr" data-a="new">+ Новая задача на ' + dm(DAY) + '</button></div>'
        + '<div class="tip">Задачи видны бригаде на монтажной карте. Опоры задачи залиты её цветом, рядом кружок с номером задачи из списка; ✓ вместо номера — работа на опоре уже отмечена. Опора в двух задачах — два кольца и два номера. При правке задачи опоры других задач дня видны бледнее.</div>';
    } else {
      var ks = [...WK], r = stats([...SEL], ks);
      h += '<div class="tip">День: <b>' + dmy(DAY) + '</b> (' + dw + ')</div>'
        + '<div class="row chips">' + WORKS.map(function (w) { return '<label><input type="checkbox" data-w="' + w[0] + '"' + (WK.has(w[0]) ? ' checked' : '') + ' hidden>' + (WK.has(w[0]) ? '✓ ' : '') + w[1] + '</label>'; }).join('') + '</div>'
        + '<div class="row"><span class="seg"><button data-a="tap" class="' + (PICK == 'tap' ? 'on' : '') + '">Нажимать опоры</button><button data-a="area" class="' + (PICK == 'area' ? 'on' : '') + '">Обвести область</button></span></div>'
        + (PICK == 'area'
          ? '<div class="tip">Нажимайте по карте углы области. Точек: ' + APTS.length + '.</div><div class="row"><button class="pr" data-a="aok"' + (APTS.length < 3 ? ' disabled' : '') + '>Добавить опоры из области</button><button data-a="aun"' + (APTS.length ? '' : ' disabled') + '>↶ точку</button></div>'
            + '<label class="tip"><input type="checkbox" data-a="todo"' + (ONLYTODO ? ' checked' : '') + '> брать только опоры, где эти работы ещё не сделаны</label>'
          : '<div class="tip">Нажимайте на опоры на карте — добавить или убрать. Голубое кольцо — опора в задаче, зелёное — работа на ней уже отмечена.</div>')
        + '<div class="sum">' + sumLine(r, ks) + (r.done ? '<br><span style="color:#4ade80">уже выполнено на ' + r.done + ' из них</span>' : '') + (r.tps.length ? '<br>' + e(r.tps.join(', ')) : '') + '</div>'
        + '<input type="text" data-a="name" placeholder="Название, например: ул. Победы, ТП21" value="' + e(ED.name || '') + '">'
        + '<input type="text" data-a="note" placeholder="Примечание для бригады" value="' + e(ED.note || '') + '">'
        + '<div class="row"><button class="pr" data-a="save"' + (SEL.size && WK.size ? '' : ' disabled') + '>Сохранить на ' + dm(DAY) + '</button><button data-a="clr"' + (SEL.size ? '' : ' disabled') + '>Очистить</button><button data-a="cancel">Отмена</button></div>';
    }
    box.innerHTML = h + '</div>';
    selOn(!!ED);
  }
  function autoName() { var r = stats([...SEL], [...WK]); return r.tps.slice(0, 4).join(', ') + (r.tps.length > 4 ? ' и др.' : ''); }
  function open() { HID = false; box.classList.add('on'); btn(true); ui(); draw(); }
  // свернуть: окно прячется, выделение задач и фильтр «только опоры задачи» остаются
  function hide() { ED = null; SEL.clear(); APTS = []; selOn(false); box.classList.remove('on'); HID = true; btn(true); draw(); }
  // выйти совсем: убрать окно, кольца задач и фильтр
  function close() { if (SHT.size) showOnly(null); ED = null; SEL.clear(); APTS = []; selOn(false); HID = false; box.classList.remove('on'); btn(false); LY.clearLayers(); chip(); }
  var CH = document.createElement('div'); CH.id = 'pdchip'; document.body.appendChild(CH);
  function chip() {
    if (!HID) { CH.style.display = 'none'; return; }
    var st = SHT.size ? [...SHT].map(function (id) { var x = TK.get(id); return x ? '«' + e(x.name || '') + '»' : ''; }).filter(Boolean).join(', ') : '';
    CH.innerHTML = '<span>📅 Задачи на ' + dm(DAY) + (st ? ' · на карте ' + st + (MIXF ? ' + фильтр' : '') : '') + '</span>'
      + '<button data-c="open">Открыть</button>' + (st ? '<button data-c="all">Убрать выбор</button>' : '') + '<button data-c="exit" title="Убрать выделение задач с карты">✕ Выйти</button>';
    CH.style.display = 'flex';
  }
  CH.addEventListener('click', function (ev) { var b = ev.target.closest('[data-c]'); if (!b) return; var c = b.dataset.c; if (c == 'open') open(); else if (c == 'all') { showOnly(null); draw(); } else if (c == 'exit') close(); });
  function btn(on) { var b = document.getElementById('pdbtn'); if (b) b.classList.toggle('on', !!on); }
  function fit(uids) { var U = byUid(), Ps = uids.map(function (u) { return U.get(u); }).filter(Boolean); if (Ps.length) map.fitBounds(L.latLngBounds(Ps.map(function (p) { return [p.lat, p.lon]; })).pad(.2)); }
  function err(x) { alert('Не сохранилось: ' + ((x && x.message) || x)); }

  box.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a, id = b.dataset.id, t = id && TK.get(id);
    if (b.tagName == 'A') ev.preventDefault();
    if (a == 'x') hide();
    else if (a == 'exit') close();
    else if (a == 'prev') { DAY = addDays(DAY, -1); ui(); draw(); }
    else if (a == 'next') { DAY = addDays(DAY, 1); ui(); draw(); }
    else if (a == 'tod') { DAY = today(); ui(); draw(); }
    else if (a == 'tom') { DAY = addDays(today(), 1); ui(); draw(); }
    else if (a == 'new') { ED = { name: '', note: '' }; SEL = new Set(); WK = new Set([12, 6]); PICK = 'tap'; APTS = []; try { map.closePopup(); } catch (er) {} ui(); draw(); }
    else if (a == 'show' && t) { showOnly(t); if (SHU) fit([...SHU]); ui(); draw(); }
    else if (a == 'all') { showOnly(null); ui(); draw(); }
    else if (a == 'edit' && t) { ED = { id: t.id, name: t.name, note: t.note || '', d1: t.d1, d2: t.d2, done: t.done }; SEL = new Set(t.uids || []); WK = new Set((t.works || []).filter(function (k) { return k == 12 || k == 6 || k == 5 || k == 18; })); ED.other = (t.works || []).filter(function (k) { return k != 12 && k != 6 && k != 5 && k != 18; }); PICK = 'tap'; APTS = []; ui(); draw(); fit(t.uids || []); }
    else if (a == 'done' && t) tkPut(Object.assign({}, t, { done: !t.done })).then(function () { ui(); draw(); }).catch(err);
    else if (a == 'move' && t) tkPut(Object.assign({}, t, { d1: addDays(t.d1 || DAY, 1), d2: addDays(t.d2 || DAY, 1) })).then(function () { if (typeof toast == 'function') toast('«' + (t.name || '') + '» перенесена на ' + dm(addDays(t.d2 || DAY, 1))); ui(); draw(); }).catch(err);
    else if (a == 'pdf' && t) { if (window.TKPDFGO) window.TKPDFGO(t, box.querySelector('[data-st="' + t.id + '"]'), b); }
    else if (a == 'del' && t) { if (SHT.has(t.id)) showOnly(t); if (confirm('Удалить задачу «' + (t.name || '') + '»?')) tkDel(t.id).then(function () { ui(); draw(); }).catch(err); }
    else if (a == 'tap') { PICK = 'tap'; APTS = []; ui(); draw(); }
    else if (a == 'area') { PICK = 'area'; APTS = []; ui(); draw(); }
    else if (a == 'aun') { APTS.pop(); ui(); draw(); }
    else if (a == 'aok') areaDone();
    else if (a == 'clr') { SEL.clear(); ui(); draw(); }
    else if (a == 'cancel') { ED = null; SEL.clear(); APTS = []; ui(); draw(); }
    else if (a == 'save') {
      var name = (box.querySelector('[data-a=name]').value || '').trim() || autoName(), note = (box.querySelector('[data-a=note]').value || '').trim();
      var works = [...WK].concat(ED.other || []);
      var keepPer = ED.id && ED.d1 && ED.d2 && ED.d1 <= DAY && DAY <= ED.d2;
      var r = { id: ED.id || ('tk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), name: name, works: works, uids: [...SEL], d1: keepPer ? ED.d1 : DAY, d2: keepPer ? ED.d2 : DAY, note: note, done: ED.id ? !!ED.done : false };
      b.disabled = true;
      tkPut(r).then(function () { if (typeof toast == 'function') toast('Задача «' + name + '» на ' + dm(DAY) + ' сохранена — бригада увидит её на монтажной карте'); ED = null; SEL.clear(); APTS = []; ui(); draw(); }).catch(function (x) { b.disabled = false; err(x); });
    }
  });
  box.addEventListener('change', function (ev) {
    var x = ev.target;
    if (x.dataset.a == 'date' && x.value) { DAY = x.value; ui(); draw(); }
    else if (x.dataset.w) { var k = +x.dataset.w; if (x.checked) WK.add(k); else WK.delete(k); ui(); draw(); }
    else if (x.dataset.a == 'todo') ONLYTODO = x.checked;
    else if (x.dataset.a == 'mixf') { MIXF = x.checked; refresh(); draw(); }
  });
  box.addEventListener('input', function (ev) { if (ED && ev.target.dataset.a == 'name') ED.name = ev.target.value; if (ED && ev.target.dataset.a == 'note') ED.note = ev.target.value; });
  document.addEventListener('keydown', function (ev) { if (!box.classList.contains('on') || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; if (ev.key == 'Escape') { if (ED) { ED = null; SEL.clear(); APTS = []; ui(); draw(); } else hide(); } });

  var C = L.Control.extend({ options: { position: 'topleft' }, onAdd: function () {
    var d = L.DomUtil.create('div', 'leaflet-bar');
    d.innerHTML = '<a href="#" id="pdbtn" title="Задачи на день: какие опоры бригада делает в выбранный день (кронштейны, светильники, СИП)">📅</a>';
    L.DomEvent.disableClickPropagation(d);
    L.DomEvent.on(d.firstChild, 'click', function (ev) { L.DomEvent.preventDefault(ev); if (box.classList.contains('on')) hide(); else open(); });
    return d;
  } });
  map.addControl(new C());
  // обновлять список и кольца, когда приходят новые отметки или задачи
  setInterval(function () { if (box.classList.contains('on') && !ED) { ui(); draw(); } else if (HID) draw(); }, 30000);
  window.PLANDAY = { open: open, close: close };
})();
