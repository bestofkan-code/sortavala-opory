/* Развозка кронштейнов: кнопка 🚚 на карте. Берёт «Задачи на день» с работой «Кронштейн»,
   показывает водителю, сколько каких кронштейнов грузить, кому (монтажнику из названия задачи)
   и куда везти: точки выгрузки с количеством, номера опор, маршрут в Яндекс Навигаторе.
   Отметки «Отвезено» хранятся на этом устройстве (в базу не пишутся).
   Открыть сразу в режиме развозки: адрес страницы с #razvozka. */
(function () {
  if (typeof map == 'undefined' || typeof P == 'undefined' || typeof TK == 'undefined' || typeof wdone != 'function') return;
  var css = ''
    + '#rzbox{position:fixed;right:12px;top:70px;width:400px;max-height:calc(100vh - 86px);overflow:auto;z-index:1565;background:#161a24;color:#e6e9f2;border:1px solid #2c3346;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:15px/1.4 system-ui,sans-serif;display:none;-webkit-overflow-scrolling:touch}'
    + 'body:not(.dk) #rzbox{background:#fff;color:#111;border-color:#c9ced6}#rzbox.on{display:block}'
    + '#rzbox .hd{display:flex;align-items:center;gap:8px;padding:10px 12px 8px;border-bottom:1px solid rgba(127,127,127,.25);position:sticky;top:0;background:inherit;z-index:2}'
    + '#rzbox .hd b{flex:1;font-size:17px}#rzbox .bd{padding:8px 12px 14px}'
    + '#rzbox button,#rzbox a.bt{font:600 14px system-ui,sans-serif;border-radius:9px;border:1px solid #3a4359;background:#1f2533;color:inherit;padding:8px 12px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:4px;min-height:38px;box-sizing:border-box}'
    + 'body:not(.dk) #rzbox button,body:not(.dk) #rzbox a.bt{background:#f3f4f6;border-color:#c9ced6}'
    + '#rzbox .pr{background:#2d4fd6!important;border-color:#2d4fd6!important;color:#fff!important}#rzbox .ok{background:#15803d!important;border-color:#15803d!important;color:#fff!important}'
    + '#rzbox .x{border:0!important;background:none!important;font-size:22px;padding:0 6px;color:#9aa3b5;min-height:0}'
    + '#rzbox .day{display:flex;align-items:center;gap:6px;margin-bottom:4px}#rzbox .day input{flex:1;min-width:0;font:600 16px system-ui;padding:7px 8px;border-radius:9px;border:1px solid #3a4359;background:#0f131c;color:inherit}'
    + 'body:not(.dk) #rzbox .day input{background:#fff;border-color:#c9ced6}#rzbox .wd{font-size:13px;color:#9aa3b5;margin:0 0 8px}'
    + '#rzbox .load{background:rgba(45,79,214,.16);border-radius:12px;padding:9px 10px;margin:6px 0 10px}#rzbox .load h4{margin:0 0 6px;font-size:14px;color:#9aa3b5;font-weight:600}'
    + '#rzbox .ty{display:flex;flex-wrap:wrap;gap:6px}#rzbox .ty span{display:inline-flex;align-items:baseline;gap:5px;background:rgba(127,127,127,.16);border-radius:9px;padding:5px 9px;font-size:14px}#rzbox .ty b{font-size:20px}'
    + '#rzbox .who{border:1px solid rgba(127,127,127,.28);border-radius:12px;padding:9px 10px;margin:8px 0}#rzbox .who.off{opacity:.5}'
    + '#rzbox .who .nm{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:700}#rzbox .who .nm i{width:16px;height:16px;border-radius:50%;flex:none;box-shadow:0 0 0 2px rgba(255,255,255,.35)}'
    + '#rzbox .who .nm small{margin-left:auto;font-size:13px;font-weight:600;color:#9aa3b5}'
    + '#rzbox .st{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px dashed rgba(127,127,127,.25);cursor:pointer}#rzbox .st:first-of-type{border-top:0}'
    + '#rzbox .st.dv{opacity:.55}#rzbox .st.sel{background:rgba(34,211,238,.12);border-radius:8px}'
    + '#rzbox .st .no{flex:none;width:30px;height:30px;border-radius:50%;color:#fff;font:800 15px/30px system-ui;text-align:center}'
    + '#rzbox .st .tx{flex:1;min-width:0}#rzbox .st .tx b{font-size:15px}#rzbox .st .tx small{display:block;color:#9aa3b5;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '#rzbox .st .bb{display:flex;gap:5px;flex:none}#rzbox .st .bb a.bt,#rzbox .st .bb button{padding:6px 9px;min-height:36px;font-size:13px}'
    + '#rzbox .row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#rzbox .tip{color:#9aa3b5;font-size:12.5px;margin:6px 0}#rzbox .warn{color:#f59e0b;font-size:13px;margin:4px 0}'
    + '#rzbox .empty{color:#9aa3b5;text-align:center;padding:14px 0}#rzbox label.ck{display:flex;align-items:center;gap:8px;font-size:14px;margin:8px 0}#rzbox label.ck input{width:20px;height:20px}'
    + '@media (max-width:900px){#rzbox{left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:55vh}}'
    + 'html.dev-phone #rzbox{left:0;right:0;top:auto;bottom:calc(var(--nav,60px) + env(safe-area-inset-bottom,0px));width:auto;max-height:70vh;border-radius:16px 16px 0 0}'
    + '#rzbtn{display:flex!important;align-items:center;justify-content:center;font:700 16px/30px system-ui,sans-serif}#rzbtn.on{background:#2d4fd6!important;color:#fff!important}'
    + '.rzs{display:inline-block;transform:translate(-50%,-100%);white-space:nowrap;border-radius:10px;color:#fff;font:800 13px/1.2 system-ui,sans-serif;padding:3px 5px 4px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.5);cursor:pointer;text-shadow:0 1px 1px rgba(0,0,0,.35)}'
    + '.rzs small{display:block;font-size:12px;font-weight:700;color:#fff;background:rgba(0,0,0,.38);border-radius:6px;padding:1px 5px;margin-top:2px}.rzs.dv{opacity:.5;filter:grayscale(.6)}.rzs.sel{outline:3px solid #22d3ee;outline-offset:1px}'
    + '.rzs:after{content:"";position:absolute;left:50%;bottom:-8px;margin-left:-6px;border:6px solid transparent;border-top-color:#fff;border-bottom:0}'
    + '.rzc{display:inline-block;transform:translate(-50%,-50%);width:30px;height:30px;border-radius:50%;color:#fff;font:800 14px/26px system-ui;text-align:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.5);cursor:pointer}.rzc.dv{opacity:.5}'
    + '.rzp{display:inline-block;transform:translate(-50%,10px);white-space:nowrap;background:#fff;color:#111;border:2px solid;border-radius:7px;font:800 11.5px/15px system-ui,sans-serif;padding:0 4px;box-shadow:0 1px 3px rgba(0,0,0,.4)}.rzp.dv{opacity:.55;text-decoration:line-through}';
  var stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);

  var PAL = ['#f59e0b', '#a855f7', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6', '#eab308', '#f97316', '#8b5cf6', '#e11d48'];
  var TY = [['k1', '1-рожк.', '1р'], ['k180', '2-рожк. 180°', '2р 180°'], ['k90', '2-рожк. 90°', '2р 90°'], ['k2x', '2-рожк., угол не указан', '2р ?'], ['k0', 'тип не указан', '?']];
  var TYN = {}, TYS = {}; TY.forEach(function (t) { TYN[t[0]] = t[1]; TYS[t[0]] = t[2]; });
  var R_STOP = 130; // м — опоры дальше этого от первой опоры точки уходят в следующую точку выгрузки
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var today = function () { return iso(new Date()); };
  var addDays = function (s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  var DOW = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  var dm = function (s) { return s ? s.slice(8, 10) + '.' + s.slice(5, 7) : ''; };
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (er) { return null; } };
  var dist = function (a, b) { var R = 6371000, la = (b.lat - a.lat) * Math.PI / 180, lo = (b.lon - a.lon) * Math.PI / 180 * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180); return R * Math.sqrt(la * la + lo * lo); };

  var MIN = false, ON = false, DAY = addDays(today(), new Date().getHours() >= 15 ? 1 : 0), ONLY = LS('rz_only') !== '0', HIDE = new Set(), SELS = null, DATA = null;
  var DLV = {}; try { DLV = JSON.parse(LS('rz_dlv') || '{}') || {}; } catch (er) {}
  function saveDlv() { LS('rz_dlv', JSON.stringify(DLV)); }

  function typ(p) { var k = +p.kr; if (k == 1) return 'k1'; if (k == 2) return +p.ka == 90 ? 'k90' : +p.ka == 180 ? 'k180' : 'k2x'; return 'k0'; }
  function onDay(t) { var a = t.d1 || t.d2, b = t.d2 || t.d1; return !!a && a <= DAY && DAY <= b; }
  function cnt() { var o = {}; TY.forEach(function (t) { o[t[0]] = 0; }); o.n = 0; o.lum = 0; o.dv = 0; return o; }
  function add(o, p) { o[typ(p)]++; o.n++; o.lum += (wdone(p, 6) ? 0 : (+p.kr == 2 ? 2 : 1)); if (DLV[p.uid]) o.dv++; }
  function tyLine(o, sep) { return TY.filter(function (t) { return o[t[0]]; }).map(function (t) { return t[2] + '×' + o[t[0]]; }).join(sep || ' · '); }
  function idsLine(ps) {
    // «ТП57-12, -13, -15» — номер ТП один раз
    var by = {}, ord = [];
    ps.forEach(function (p) { var m = String(p.id || '').match(/^(.*?)-(\d+)$/), k = m ? m[1] : p.id; if (!by[k]) { by[k] = []; ord.push(k); } by[k].push(m ? m[2] : ''); });
    return ord.map(function (k) { return k + '-' + by[k].sort(function (a, b) { return a - b; }).join(', -'); }).join('; ');
  }

  // точки выгрузки: опоры задачи по цепочке ближайших, режем, когда до первой опоры точки > R_STOP
  function stops(ps) {
    if (!ps.length) return [];
    var c = ps.reduce(function (a, p) { return { lat: a.lat + p.lat / ps.length, lon: a.lon + p.lon / ps.length }; }, { lat: 0, lon: 0 });
    var rest = ps.slice(), cur = rest.reduce(function (a, p) { return dist(p, c) > dist(a, c) ? p : a; }), chain = [];
    rest.splice(rest.indexOf(cur), 1); chain.push(cur);
    while (rest.length) { var bi = 0, bd = 1e12; rest.forEach(function (p, i) { var d = dist(cur, p); if (d < bd) { bd = d; bi = i; } }); cur = rest.splice(bi, 1)[0]; chain.push(cur); }
    var S = [], s = null;
    chain.forEach(function (p) { if (!s || dist(s.ps[0], p) > R_STOP || dist(s.ps[s.ps.length - 1], p) > R_STOP) { s = { ps: [] }; S.push(s); } s.ps.push(p); });
    S.forEach(function (s, i) {
      s.no = i + 1; s.c = cnt(); s.ps.forEach(function (p) { add(s.c, p); });
      var m = s.ps.reduce(function (a, p) { return { lat: a.lat + p.lat / s.ps.length, lon: a.lon + p.lon / s.ps.length }; }, { lat: 0, lon: 0 });
      s.at = s.ps.reduce(function (a, p) { return dist(p, m) < dist(a, m) ? p : a; }); // точка выгрузки — у опоры ближе к середине
      s.key = s.ps.map(function (p) { return p.uid; }).join(',');
    });
    return S;
  }

  function build() {
    var U = new Map(); P.forEach(function (p) { U.set(p.uid, p); });
    var T = [...TK.values()].filter(function (t) { return !t.done && onDay(t) && (t.works || []).indexOf(12) >= 0; })
      .sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
    var seen = new Set(), all = cnt(), W = [];
    // цвет как в «Задачах на день»: по порядку создания среди задач дня
    var CM = {}; [...TK.values()].filter(onDay).sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); }).forEach(function (t, i) { CM[t.id] = PAL[i % PAL.length]; });
    T.forEach(function (t) {
      var ps = (t.uids || []).map(function (u) { return U.get(u); }).filter(function (p) { return p && !p.x && !seen.has(p.uid) && !wdone(p, 12); });
      ps.forEach(function (p) { seen.add(p.uid); });
      var c = cnt(); ps.forEach(function (p) { add(c, p); });
      var w = { t: t, name: t.name || 'Без названия', col: CM[t.id] || '#f59e0b', ps: ps, c: c, S: stops(ps), allN: (t.uids || []).length };
      W.push(w);
      if (!HIDE.has(t.id)) ps.forEach(function (p) { add(all, p); });
    });
    return { W: W, all: all, U: new Set([].concat.apply([], W.filter(function (w) { return !HIDE.has(w.t.id); }).map(function (w) { return (w.t.uids || []); }))) };
  }

  // на карте — только опоры развозки (по желанию)
  if (typeof vis == 'function' && !window.__rzVis) {
    window.__rzVis = vis;
    vis = function (p) { var b = window.__rzVis(p); if (!ON || !ONLY || !DATA) return b; return DATA.U.has(p.uid) && !p.x; };
  }
  function refresh() { try { P.forEach(upd); } catch (er) {} try { numLabels(); } catch (er) {} }

  var LY = L.layerGroup().addTo(map);
  function nav(p) { return 'https://yandex.ru/maps/?rtext=~' + p.lat.toFixed(6) + '%2C' + p.lon.toFixed(6) + '&rtt=auto'; }
  function stDv(s) { return s.ps.every(function (p) { return DLV[p.uid]; }); }
  function draw() {
    LY.clearLayers(); if (!ON || !DATA) return;
    var z = map.getZoom();
    DATA.W.forEach(function (w) {
      if (HIDE.has(w.t.id)) return;
      w.S.forEach(function (s) {
        var dv = stDv(s), sel = SELS && SELS.key == s.key;
        if (z >= 15) s.ps.forEach(function (p) { if (p !== s.at) L.polyline([[s.at.lat, s.at.lon], [p.lat, p.lon]], { color: w.col, weight: 2, opacity: .7, dashArray: '3 5', interactive: false }).addTo(LY); });
        if (z >= 16) s.ps.forEach(function (p) {
          L.marker([p.lat, p.lon], { interactive: false, keyboard: false, zIndexOffset: 700, icon: L.divIcon({ className: '', iconSize: [0, 0], html: '<span class="rzp' + (DLV[p.uid] ? ' dv' : '') + '" style="border-color:' + w.col + '">' + TYS[typ(p)] + '</span>' }) }).addTo(LY);
        });
        var html = z >= 14
          ? '<span class="rzs' + (dv ? ' dv' : '') + (sel ? ' sel' : '') + '" style="background:' + w.col + '">' + (dv ? '✓ ' : s.no + '. ') + e(w.name) + '<small>' + tyLine(s.c) + '</small></span>'
          : '<span class="rzc' + (dv ? ' dv' : '') + '" style="background:' + w.col + '">' + s.c.n + '</span>';
        var m = L.marker([s.at.lat, s.at.lon], { zIndexOffset: sel ? 2000 : 1000, keyboard: false, icon: L.divIcon({ className: '', iconSize: [0, 0], html: html }) }).addTo(LY);
        m.on('click', function (ev) { L.DomEvent.stop(ev); pick(w, s); });
      });
    });
  }
  function pick(w, s) {
    SELS = s; ui(); draw();
    var el = box.querySelector('[data-k="' + CSS.escape(s.key) + '"]'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    L.popup({ offset: [0, -34], maxWidth: 280 }).setLatLng([s.at.lat, s.at.lon]).setContent(
      '<div style="font:14px/1.4 system-ui"><b style="font-size:15px">' + e(w.name) + ' — точка ' + s.no + '</b><br>' + TY.filter(function (t) { return s.c[t[0]]; }).map(function (t) { return t[1] + ': <b>' + s.c[t[0]] + '</b>'; }).join('<br>')
      + '<br><span style="color:#64748b">Опоры: ' + e(idsLine(s.ps)) + '</span><br><a href="' + nav(s.at) + '" target="_blank" rel="noopener">🧭 Маршрут сюда</a></div>').openOn(map);
  }
  function fitPs(ps) { if (ps.length) map.fitBounds(L.latLngBounds(ps.map(function (p) { return [p.lat, p.lon]; })).pad(.25), { maxZoom: 18 }); }

  var box = document.createElement('div'); box.id = 'rzbox'; document.body.appendChild(box);
  function ui() {
    DATA = build();
    var a = DATA.all, rel = DAY == today() ? 'сегодня' : DAY == addDays(today(), 1) ? 'завтра' : DAY == addDays(today(), -1) ? 'вчера' : '';
    var h = '<div class="hd"><b>🚚 Развозка кронштейнов</b><button data-a="copy" title="Скопировать список, чтобы отправить в мессенджер">📋</button><button data-a="min" title="Свернуть список — точки останутся на карте; открыть снова кнопкой 🚚">−</button><button class="x" data-a="x" title="Выйти из развозки">×</button></div><div class="bd">'
      + '<div class="day"><button data-a="prev">◀</button><input type="date" data-a="date" value="' + DAY + '"><button data-a="next">▶</button></div>'
      + '<div class="wd">' + DOW[new Date(DAY + 'T12:00:00').getDay()] + (rel ? ' · ' + rel : '') + ' &nbsp; <a href="#" data-a="tod">сегодня</a> · <a href="#" data-a="tom">завтра</a></div>';
    if (!DATA.W.length) h += '<div class="empty">На ' + dm(DAY) + ' нет задач с кронштейнами.<br>Задачи ставятся кнопкой 📅 «Задачи на день».</div>';
    else {
      h += '<div class="load"><h4>Погрузить в машину на ' + dm(DAY) + '</h4><div class="ty">'
        + TY.filter(function (t) { return a[t[0]]; }).map(function (t) { return '<span>' + t[1] + ' <b>' + a[t[0]] + '</b></span>'; }).join('')
        + '</div><div style="margin-top:6px">Всего кронштейнов: <b>' + a.n + '</b>' + (a.dv ? ' · отвезено <b>' + a.dv + '</b> из ' + a.n : '') + '</div>'
        + (a.lum ? '<div class="tip" style="margin:3px 0 0">К этим опорам светильников: ' + a.lum + '</div>' : '') + '</div>';
      if (a.k0 || a.k2x) h += '<div class="warn">⚠ У ' + (a.k0 + a.k2x) + ' опор не указан тип кронштейна или угол — уточните у начальника участка.</div>';
      DATA.W.forEach(function (w) {
        var off = HIDE.has(w.t.id), dvN = w.ps.filter(function (p) { return DLV[p.uid]; }).length;
        h += '<div class="who' + (off ? ' off' : '') + '" style="border-left:6px solid ' + w.col + '"><div class="nm"><i style="background:' + w.col + '"></i>Кому: ' + e(w.name) + '<small>' + (w.ps.length ? w.S.length + ' точ. · ' + (dvN == w.ps.length ? '✓ всё отвезено' : 'отвезено ' + dvN + '/' + w.ps.length) : '') + '</small></div>';
        if (!w.ps.length) h += '<div class="tip">Кронштейны на всех ' + w.allN + ' опорах задачи уже установлены — везти не нужно.</div>';
        else {
          h += '<div class="ty" style="margin:6px 0">' + TY.filter(function (t) { return w.c[t[0]]; }).map(function (t) { return '<span>' + t[2] + ' <b>' + w.c[t[0]] + '</b></span>'; }).join('') + '<span>всего <b>' + w.c.n + '</b></span></div>';
          if (!off) w.S.forEach(function (s) {
            var dv = stDv(s);
            h += '<div class="st' + (dv ? ' dv' : '') + (SELS && SELS.key == s.key ? ' sel' : '') + '" data-a="stop" data-t="' + e(w.t.id) + '" data-k="' + e(s.key) + '"><span class="no" style="background:' + w.col + '">' + (dv ? '✓' : s.no) + '</span>'
              + '<span class="tx"><b>' + tyLine(s.c) + '</b><small>' + e(idsLine(s.ps)) + '</small></span>'
              + '<span class="bb"><a class="bt" href="' + nav(s.at) + '" target="_blank" rel="noopener" title="Маршрут в Яндекс Картах / Навигаторе">🧭</a><button data-a="dv" data-t="' + e(w.t.id) + '" data-k="' + e(s.key) + '" class="' + (dv ? 'ok' : '') + '" title="Отметить: выгружено на этой точке">' + (dv ? '✓' : 'Отвёз') + '</button></span></div>';
          });
          h += '<div class="row"><button data-a="fit" data-t="' + e(w.t.id) + '">Показать на карте</button><button data-a="hide" data-t="' + e(w.t.id) + '">' + (off ? 'Вернуть' : 'Скрыть') + '</button></div>';
        }
        h += '</div>';
      });
      h += '<label class="ck"><input type="checkbox" data-a="only"' + (ONLY ? ' checked' : '') + '> На карте только опоры развозки</label>'
        + '<div class="tip">На карте у каждой точки выгрузки — флажок цвета монтажника: кому, номер точки и сколько каких кронштейнов. При приближении у каждой опоры видна подпись: 1р — однорожковый, 2р 180° / 2р 90° — двухрожковый с углом. Пунктир ведёт от точки выгрузки к её опорам. 🧭 — маршрут в Яндекс Навигаторе. «Отвёз» помечает точку на этом планшете. Опоры, где кронштейн уже установлен, в развозку не попадают.</div>';
    }
    box.innerHTML = h + '</div>';
  }
  function findStop(tid, key) { var w = DATA && DATA.W.find(function (x) { return x.t.id == tid; }); if (!w) return null; var s = w.S.find(function (x) { return x.key == key; }); return s ? { w: w, s: s } : null; }

  function text() {
    var a = DATA.all, L2 = ['Развозка кронштейнов на ' + dm(DAY) + ' (' + DOW[new Date(DAY + 'T12:00:00').getDay()] + ')',
      'Погрузить: ' + TY.filter(function (t) { return a[t[0]]; }).map(function (t) { return t[1] + ' — ' + a[t[0]]; }).join(', ') + '. Всего ' + a.n + '.', ''];
    DATA.W.forEach(function (w) {
      if (HIDE.has(w.t.id) || !w.ps.length) return;
      L2.push(w.name + ': ' + TY.filter(function (t) { return w.c[t[0]]; }).map(function (t) { return t[2] + ' ' + w.c[t[0]]; }).join(', ') + ' (всего ' + w.c.n + ')');
      w.S.forEach(function (s) { L2.push('  ' + s.no + ') ' + tyLine(s.c, ', ') + ' — ' + idsLine(s.ps) + ' — ' + nav(s.at)); });
      L2.push('');
    });
    return L2.join('\n');
  }
  function copy() {
    var t = text();
    if (navigator.share && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) { navigator.share({ text: t }).catch(function () {}); return; }
    var ok = function () { if (typeof toast == 'function') toast('Список развозки скопирован'); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok).catch(fb); else fb();
    function fb() { var x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); ok(); } catch (er) {} x.remove(); }
  }

  box.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a;
    if (b.tagName == 'A' && a) ev.preventDefault();
    if (a == 'x') return setOn(false);
    if (a == 'min') { MIN = true; box.classList.remove('on'); return; }
    if (a == 'copy') return copy();
    if (a == 'prev') DAY = addDays(DAY, -1); else if (a == 'next') DAY = addDays(DAY, 1); else if (a == 'tod') DAY = today(); else if (a == 'tom') DAY = addDays(today(), 1);
    else if (a == 'dv') {
      ev.stopPropagation(); var f = findStop(b.dataset.t, b.dataset.k); if (!f) return;
      var dv = stDv(f.s); f.s.ps.forEach(function (p) { if (dv) delete DLV[p.uid]; else DLV[p.uid] = today(); }); saveDlv();
    }
    else if (a == 'stop') { var g = findStop(b.dataset.t, b.dataset.k); if (g) { fitPs(g.s.ps); pick(g.w, g.s); } return; }
    else if (a == 'fit') { var w = DATA.W.find(function (x) { return x.t.id == b.dataset.t; }); if (w) fitPs(w.ps); return; }
    else if (a == 'hide') { var id = b.dataset.t; if (HIDE.has(id)) HIDE.delete(id); else HIDE.add(id); }
    else if (a == 'only') return;
    if (/prev|next|tod|tom/.test(a)) SELS = null;
    ui(); refresh(); draw();
  });
  box.addEventListener('change', function (ev) {
    var x = ev.target;
    if (x.dataset.a == 'date' && x.value) { DAY = x.value; SELS = null; ui(); refresh(); draw(); }
    else if (x.dataset.a == 'only') { ONLY = x.checked; LS('rz_only', ONLY ? '1' : '0'); refresh(); }
  });

  function setOn(v) {
    ON = !!v; MIN = false; box.classList.toggle('on', ON); var b = document.getElementById('rzbtn'); if (b) b.classList.toggle('on', ON);
    LS('rz_on', ON ? '1' : '0');
    if (ON) { try { if (window.PLANDAY) window.PLANDAY.close(); } catch (er) {} ui(); refresh(); draw(); if (DATA.W.length) { var ps = [].concat.apply([], DATA.W.map(function (w) { return w.ps; })); fitPs(ps); } }
    else { SELS = null; DATA = null; LY.clearLayers(); refresh(); try { map.closePopup(); } catch (er) {} }
  }
  map.on('zoomend', function () { if (ON) draw(); });

  var C = L.Control.extend({ options: { position: 'topleft' }, onAdd: function () {
    var d = L.DomUtil.create('div', 'leaflet-bar');
    d.innerHTML = '<a href="#" id="rzbtn" title="Развозка кронштейнов: что грузить, кому и куда везти по задачам на день">🚚</a>';
    L.DomEvent.disableClickPropagation(d);
    L.DomEvent.on(d.firstChild, 'click', function (ev) { L.DomEvent.preventDefault(ev); if (ON && MIN) { MIN = false; box.classList.add('on'); ui(); } else setOn(!ON); });
    return d;
  } });
  map.addControl(new C());
  // новые задачи и отметки «установлен» подтягиваются раз в 30 с
  setInterval(function () { if (ON) { ui(); refresh(); draw(); } }, 30000);
  var auto = /razvozka/i.test(location.hash) || /[?&]rz=1/.test(location.search) || LS('rz_on') == '1';
  if (auto) setTimeout(function () { setOn(true); }, 2200);
  window.RAZVOZKA = { open: function () { setOn(true); }, close: function () { setOn(false); } };
})();
