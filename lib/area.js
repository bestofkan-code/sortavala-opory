/* Подсчёт в области: обвести участок на карте и получить, сколько опор, кронштейнов, светильников,
   СИП и арматуры в нём по проекту, сколько уже сделано и сколько осталось доставить. */
(function () {
  if (typeof map == 'undefined' || typeof P == 'undefined') return;
  var css = ''
    + '.ar-draw .leaflet-marker-pane,.ar-draw .leaflet-overlay-pane,.ar-draw .leaflet-tooltip-pane,.ar-draw .leaflet-shadow-pane{pointer-events:none!important}'
    + '.ar-draw .leaflet-marker-pane *,.ar-draw .leaflet-overlay-pane *{pointer-events:none!important}'
    + '.ar-draw{cursor:crosshair!important}'
    + '#arbox{position:fixed;right:12px;top:70px;width:380px;max-height:calc(100vh - 90px);overflow:auto;z-index:1550;background:#161a24;color:#e6e9f2;border:1px solid #2c3346;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px/1.35 system-ui,sans-serif;display:none}'
    + 'body:not(.dk) #arbox{background:#fff;color:#111;border-color:#c9ced6}'
    + '#arbox.on{display:block}'
    + '#arbox .hd{display:flex;align-items:center;gap:6px;padding:9px 10px 7px;border-bottom:1px solid rgba(127,127,127,.25);position:sticky;top:0;background:inherit}'
    + '#arbox .hd b{flex:1;font-size:14px}'
    + '#arbox button{font:600 12px system-ui,sans-serif;border-radius:7px;border:1px solid #3a4359;background:#1f2533;color:inherit;padding:5px 8px;cursor:pointer}'
    + 'body:not(.dk) #arbox button{background:#f3f4f6;border-color:#c9ced6}'
    + '#arbox button.pr{background:#2d4fd6;border-color:#2d4fd6;color:#fff}'
    + '#arbox .x{border:0;background:none!important;font-size:18px;padding:0 4px;color:#9aa3b5}'
    + '#arbox .bd{padding:8px 10px 10px}'
    + '#arbox .tip{color:#9aa3b5;font-size:12px;margin:2px 0 8px}'
    + '#arbox .row{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}'
    + '#arbox table{width:100%;border-collapse:collapse;font-size:12.5px}'
    + '#arbox th{font-weight:600;color:#9aa3b5;font-size:11px;text-align:right;padding:3px 4px;border-bottom:1px solid rgba(127,127,127,.3)}'
    + '#arbox th:first-child{text-align:left}'
    + '#arbox td{padding:3px 4px;border-bottom:1px solid rgba(127,127,127,.15);text-align:right;white-space:nowrap}'
    + '#arbox td:first-child{text-align:left;white-space:normal}'
    + '#arbox td.g{color:#4ade80}#arbox td.o{font-weight:700;color:#fbbf24}'
    + 'body:not(.dk) #arbox td.g{color:#15803d}body:not(.dk) #arbox td.o{color:#b45309}'
    + '#arbox tr.h td{font-weight:700;color:#9aa3b5;font-size:11px;text-transform:uppercase;letter-spacing:.04em;padding-top:8px;border-bottom:0}'
    + '#arbox .nt{color:#9aa3b5;font-size:11px;margin-top:8px;line-height:1.4}'
    + 'html.dev-phone #arbox{left:0;right:0;top:auto;bottom:calc(var(--nav,60px) + env(safe-area-inset-bottom,0px));width:auto;max-height:62vh;border-radius:14px 14px 0 0}'
    + '#arbtn{display:flex!important;align-items:center;justify-content:center;font:700 15px/30px system-ui,sans-serif}'
    + '#arbtn.on{background:#2d4fd6!important;color:#fff!important}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var PTS = [], DRAW = false, LY = L.layerGroup().addTo(map), LAST = null;
  var box = document.createElement('div'); box.id = 'arbox'; document.body.appendChild(box);
  var N = function (v, d) { v = +v || 0; return v.toLocaleString('ru-RU', { maximumFractionDigits: d == null ? 0 : d }); };

  function ctl() {
    var C = L.Control.extend({ options: { position: 'topleft' }, onAdd: function () {
      var d = L.DomUtil.create('div', 'leaflet-bar');
      d.innerHTML = '<a href="#" id="arbtn" title="Подсчёт в области: обвести участок и посчитать опоры, кронштейны, светильники, СИП и арматуру">⬠</a>';
      L.DomEvent.disableClickPropagation(d);
      L.DomEvent.on(d.firstChild, 'click', function (e) { L.DomEvent.preventDefault(e); toggle(); });
      return d;
    } });
    map.addControl(new C());
  }
  function btnOn(on) { var b = document.getElementById('arbtn'); if (b) b.classList.toggle('on', !!on); }

  function toggle() {
    if (box.classList.contains('on')) { close(); return; }
    box.classList.add('on'); btnOn(true); start();
  }
  function close() { stop(); PTS = []; LY.clearLayers(); box.classList.remove('on'); btnOn(false); LAST = null; }
  function start() { PTS = []; LY.clearLayers(); LAST = null; DRAW = true; map.getContainer().classList.add('ar-draw'); try { map.closePopup(); } catch (e) {} ui(); }
  function stop() { DRAW = false; map.getContainer().classList.remove('ar-draw'); }

  function drawPoly() {
    LY.clearLayers();
    if (!PTS.length) return;
    if (PTS.length >= 3) L.polygon(PTS, { color: '#7c3aed', weight: 2, fillColor: '#7c3aed', fillOpacity: DRAW ? .08 : .12, dashArray: DRAW ? '6 4' : null, interactive: false }).addTo(LY);
    else L.polyline(PTS, { color: '#7c3aed', weight: 2, dashArray: '6 4', interactive: false }).addTo(LY);
    if (DRAW) PTS.forEach(function (q) { L.circleMarker(q, { radius: 4, color: '#7c3aed', fillColor: '#fff', fillOpacity: 1, weight: 2, interactive: false }).addTo(LY); });
  }
  map.on('click', function (e) {
    if (!DRAW) return;
    PTS.push([e.latlng.lat, e.latlng.lng]); drawPoly(); ui();
  });

  function inPoly(la, lo, pts) {
    var c = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var yi = pts[i][0], xi = pts[i][1], yj = pts[j][0], xj = pts[j][1];
      if (((yi > la) != (yj > la)) && (lo < (xj - xi) * (la - yi) / (yj - yi) + xi)) c = !c;
    }
    return c;
  }

  function calc(pts) {
    var IN = function (p) { return p && inPoly(p.lat, p.lon, pts); };
    var Q = P.filter(function (p) { return !p.x && IN(p); });
    var S = Q.filter(function (p) { return !p.pp && !isG(p); });
    var r = { poles: Q.filter(function (p) { return !p.pp; }).length, grav: Q.filter(function (p) { return !p.pp && isG(p); }).length, pp: Q.filter(function (p) { return p.pp; }).length };
    var z = function () { return { t: 0, d: 0 }; };
    var R = { op: z(), cz: z(), k1: z(), k90: z(), k180: z(), lum: z(), gz: z(), sip: z(), s2: z(), hook: z(), anc: z(), sus: z(), ct70: z(), zoi: z(), pen: z(), vvg: z(), pugv: z(), nki: z(), kbolt: z(), tape: z(), clip: z() };
    var add = function (k, v, done) { R[k].t += v; if (done) R[k].d += v; };
    S.forEach(function (p) {
      add('op', 1, !!p.done); add('cz', 1, wdone(p, 16));
      var kr = +p.kr, kb = wdone(p, 12) || wdone(p, 6);
      if (kr == 1) add('k1', 1, kb); else if (kr == 2) add(+p.ka == 90 ? 'k90' : 'k180', 1, kb);
      if (kr) add('kbolt', 8, kb);
      var nl = kr == 2 ? 2 : kr ? 1 : 0, ld = wdone(p, 6);
      add('lum', nl, ld); add('vvg', nl * SIPN.vvg, ld);
      if (nl) { add('pen', 1, ld && wdone(p, 5)); add('zoi', 3 * nl, ld && wdone(p, 5)); add('pugv', SIPN.pen, ld); add('nki', 1, ld); }
      if (p.g) add('gz', 1, wdone(p, 11));
      // арматура СИП: факт бригады, если записан, иначе расчёт СИП-карты
      var a = p.ar, v;
      if (a && (a.h || a.a || a.pc || ('s' in a))) { var x = arV(p); v = { h: +x.h || 0, a: +x.a || 0, s: +x.s || 0, pc: +x.pc || 0 }; }
      else { var pl = arPlan(p); v = { h: pl.h, a: pl.a, s: pl.s, pc: pl.pc }; }
      var sd = wdone(p, 5);
      add('hook', v.h, sd); add('anc', v.a, sd); add('sus', v.s, sd); add('ct70', v.pc, sd);
    });
    // СИП по пролётам: пролёт целиком в области — полностью, одна опора в области — половина
    var ratio = 1;
    try {
      var C = sipCalc(), all = 0, plain = 0;
      (C.PCS || []).forEach(function (pc) { if (!pc.s2) { all += sipNeed(pc).all; plain += pc.len; } });
      if (plain > 0) ratio = all / plain;
      C.ED.forEach(function (e) {
        if (e.kind == 'n' || e.kind == 'x' || e.kind == 'c') return;
        var w = (IN(e.a) ? .5 : 0) + (IN(e.b) ? .5 : 0); if (!w) return;
        add('sip', e.len * w, wdone(e.a, 5) && wdone(e.b, 5));
      });
      (typeof S2 != 'undefined' ? S2 : []).forEach(function (zz) {
        var g = s2Geo(zz), ps = (zz.path || []).filter(function (q) { return q.p; }).map(function (q) { return C.U.get(q.p); }).filter(Boolean);
        if (ps.length < 2) return;
        var inN = ps.filter(IN).length; if (!inN) return;
        var w = inN / ps.length, dn = ps.every(function (p) { return wdone(p, 5); });
        add('s2', g.len * w, dn);
        var ar = s2Arm(zz); ar.pt.forEach(function (x) { if (!x.p || !IN(x.p)) return; var pa = x.p.ar; if (pa && (pa.h || pa.a || pa.pc || ('s' in pa))) return; add('hook', x.anc + x.sus, dn); add('anc', x.anc, dn); add('sus', x.sus, dn); add('ct70', x.ct70 || 0, dn); });
      });
    } catch (e) { console.warn('area sip', e); }
    R.tape.t = R.hook.t * SIPN.tape; R.tape.d = R.hook.d * SIPN.tape;
    R.clip.t = Math.ceil(R.tape.t); R.clip.d = Math.ceil(R.tape.d);
    r.R = R; r.ratio = ratio;
    r.tp = [...new Set(S.map(function (p) { return String(p.tp); }))].sort(function (a, b) { return a.localeCompare(b, 'ru', { numeric: true }); });
    try { r.uc = { 1: S.filter(function (p) { return ucOf(p) == 1; }).length, 2: S.filter(function (p) { return ucOf(p) == 2; }).length }; } catch (e) {}
    return r;
  }

  var ROWS = [
    ['h', 'Опоры и монтаж'],
    ['op', 'Опоры установлены', 'шт'], ['cz', 'Цоколи', 'шт'], ['gz', 'Повторное заземление', 'компл.'],
    ['h', 'Кронштейны и светильники'],
    ['k1', 'Кронштейн 1-рожковый', 'шт'], ['k90', 'Кронштейн 2-рожковый 90°', 'шт'], ['k180', 'Кронштейн 2-рожковый 180°', 'шт'],
    ['kbolt', 'Болты крепления кронштейна (8 на кронштейн)', 'шт'],
    ['lum', 'Светильники 100 Вт', 'шт'], ['vvg', 'ВВГнг 3×1,5 (' + String(SIPN.vvg).replace('.', ',') + ' м на светильник)', 'м', 1],
    ['h', 'СИП и арматура'],
    ['sip', 'СИП-4 4×25 по пролётам', 'м', 0], ['s2', 'СИП 2-я цепь', 'м', 0],
    ['hook', 'Крюки', 'шт'], ['anc', 'Зажимы анкерные', 'шт'], ['sus', 'Зажимы поддерживающие', 'шт'], ['ct70', 'Проколы СИП–СИП (ответвления)', 'шт'],
    ['zoi', 'Проколы к светильникам (3 на светильник)', 'шт'], ['pen', 'Проколы опора — PEN', 'шт'],
    ['tape', 'Лента бандажная', 'м', 1], ['clip', 'Скрепы-бугели', 'шт'],
    ['h', 'Заземление светильника на PEN'],
    ['pugv', 'ПуГВ (' + String(SIPN.pen).replace('.', ',') + ' м на опору)', 'м', 1], ['nki', 'Наконечник НКИ, болт М10 (по 1), шайбы (по 2)', 'шт']
  ];
  function table(r) {
    var R = r.R, h = '<table><tr><th>Позиция</th><th>По проекту</th><th>Сделано</th><th>Доставить</th></tr>';
    ROWS.forEach(function (x) {
      if (x[0] == 'h') { h += '<tr class="h"><td colspan="4">' + x[1] + '</td></tr>'; return; }
      var v = R[x[0]]; if (!v || (!v.t && (x[0] == 's2' || x[0] == 'ct70'))) return;
      var d = x[3] == null ? 0 : x[3], rest = Math.max(0, v.t - v.d);
      h += '<tr><td>' + x[1] + '</td><td>' + N(v.t, d) + '</td><td class="g">' + N(v.d, d) + '</td><td class="o">' + N(rest, d) + ' ' + x[2] + '</td></tr>';
      if (x[0] == 'sip' && v.t) h += '<tr><td style="color:#9aa3b5;font-size:11.5px">СИП с запасом (провис, хвосты, петли) ×' + N(r.ratio, 2) + '</td><td>' + N(v.t * r.ratio) + '</td><td class="g">' + N(v.d * r.ratio) + '</td><td class="o">' + N(Math.max(0, v.t - v.d) * r.ratio) + ' м</td></tr>';
    });
    return h + '</table>';
  }
  function text(r) {
    var R = r.R, L2 = ['Подсчёт в области — опор ' + r.poles + (r.tp.length ? ' (ТП: ' + r.tp.join(', ') + ')' : ''), 'Позиция | по проекту | сделано | доставить'];
    ROWS.forEach(function (x) { if (x[0] == 'h') { L2.push('— ' + x[1]); return; } var v = R[x[0]]; if (!v || (!v.t && (x[0] == 's2' || x[0] == 'ct70'))) return; var d = x[3] == null ? 0 : x[3]; L2.push(x[1] + ' | ' + N(v.t, d) + ' | ' + N(v.d, d) + ' | ' + N(Math.max(0, v.t - v.d), d) + ' ' + x[2]); });
    return L2.join('\n');
  }

  function ui() {
    var h = '<div class="hd"><b>Подсчёт в области</b><button class="x" data-a="x" title="Закрыть">×</button></div><div class="bd">';
    if (DRAW) {
      h += '<div class="tip">' + (PTS.length < 3 ? 'Нажимайте по карте углы области (можно по опорам). Точек: ' + PTS.length + '.' : 'Точек: ' + PTS.length + '. Нажмите «Посчитать», когда обведёте область.') + '</div>'
        + '<div class="row"><button class="pr" data-a="ok"' + (PTS.length < 3 ? ' disabled' : '') + '>Посчитать</button><button data-a="un"' + (PTS.length ? '' : ' disabled') + '>↶ точку</button><button data-a="vw">Как на экране</button></div>';
    } else if (LAST) {
      var r = LAST;
      h += '<div class="tip">Опор в области: <b>' + r.poles + '</b>' + (r.uc ? ' (уч. 1 — ' + r.uc[1] + ', уч. 2 — ' + r.uc[2] + ')' : '')
        + (r.grav ? ' · на гравит. фундаменте ещё ' + r.grav : '') + (r.tp.length ? '<br>ТП: ' + r.tp.map(function (t) { return /^\d/.test(t) ? '№' + t : t; }).join(', ') : '') + '</div>'
        + '<div class="row"><button data-a="re">Обвести заново</button><button data-a="vw">Как на экране</button><button data-a="cp">Скопировать</button></div>'
        + table(r)
        + '<div class="nt">«Доставить» = по проекту минус сделано. Кронштейны — по типу на карте; светильники — 2 на 2-рожковый. Арматура СИП — по отметкам бригады, где их нет — по расчёту СИП-карты. Пролёт СИП, у которого в области одна опора, считается наполовину. Опоры на гравитационном фундаменте, исключённые и предлагаемые не входят.</div>';
    }
    box.innerHTML = h + '</div>';
  }
  function run(pts) { stop(); PTS = pts; drawPoly(); LAST = calc(pts); ui(); }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a;
    if (a == 'x') close();
    else if (a == 'un') { PTS.pop(); drawPoly(); ui(); }
    else if (a == 'ok') { if (PTS.length >= 3) run(PTS.slice()); }
    else if (a == 're') start();
    else if (a == 'vw') { var bb = map.getBounds(); run([[bb.getNorth(), bb.getWest()], [bb.getNorth(), bb.getEast()], [bb.getSouth(), bb.getEast()], [bb.getSouth(), bb.getWest()]]); }
    else if (a == 'cp' && LAST) { var t = text(LAST); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = 'Скопировано'; setTimeout(function () { b.textContent = 'Скопировать'; }, 1500); }).catch(function () { prompt('Скопируйте текст', t); }); }
  });
  document.addEventListener('keydown', function (e) { if (!box.classList.contains('on')) return; if (e.key == 'Escape') close(); else if (e.key == 'Enter' && DRAW && PTS.length >= 3) run(PTS.slice()); });
  ctl();
  window.AREA = { calc: calc, run: run, close: close };
})();
