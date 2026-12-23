/* Иль, 11.12.2026. Быстрая отметка работ: выбрать одну или несколько работ и нажимать на опоры
   либо обвести область — работы отмечаются (или снимаются) на всех опорах внутри.
   Редактор: setW; монтажная карта: crewW и только работы бригады (CW). */
(function () {
  if (typeof map == 'undefined' || typeof P == 'undefined' || typeof WK == 'undefined') return;
  if (typeof RO != 'undefined' && RO) return;
  var CREW = typeof crewW == 'function';
  var LAMP = [17, 18, 22];          // подключение — только где стоит светильник
  var SKIP = [13];                  // вывоз отходов — на своей карте
  var KEYQ = (typeof KEY != 'undefined' ? KEY : 'sortavala') + '_qm';
  var Q = { on: false, ks: [], del: false, area: false, pts: [], d: '' };
  try { var sv = JSON.parse(localStorage.getItem(KEYQ) || '{}'); if (Array.isArray(sv.ks)) Q.ks = sv.ks; } catch (e) {}
  var keep = function () { try { localStorage.setItem(KEYQ, JSON.stringify({ ks: Q.ks })); } catch (e) {} };
  var today = function () { return typeof LD == 'function' ? LD() : new Date().toISOString().slice(0, 10); };
  var works = function () {
    return WK.filter(function (w) { var k = w[0]; if (SKIP.indexOf(k) >= 0) return false; if (CREW) return typeof CW != 'undefined' && CW.indexOf(k) >= 0; return true; });
  };
  var sname = function (k, n) { return (typeof WSN != 'undefined' && WSN[k]) || n; };

  var css = ''
    + '.qm-draw .leaflet-marker-pane,.qm-draw .leaflet-overlay-pane,.qm-draw .leaflet-tooltip-pane{pointer-events:none!important}'
    + '.qm-draw .leaflet-marker-pane *,.qm-draw .leaflet-overlay-pane *{pointer-events:none!important}'
    + '.qm-draw{cursor:crosshair!important}'
    + '#qmbox{position:fixed;right:68px;bottom:14px;width:min(320px,92vw);max-height:62vh;overflow:auto;z-index:1560;background:#161a24;color:#e6e9f2;border:1px solid #2c3346;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px/1.35 system-ui,sans-serif;display:none}'
    + 'body:not(.dk) #qmbox{background:#fff;color:#111;border-color:#c9ced6}'
    + '#qmbox.on{display:block}'
    + '#qmbox .hd{display:flex;align-items:center;gap:6px;padding:8px 10px 6px;border-bottom:1px solid rgba(127,127,127,.25);position:sticky;top:0;background:inherit;z-index:1}'
    + '#qmbox .hd b{flex:1;font-size:14px}'
    + '#qmbox .bd{padding:8px 10px}'
    + '#qmbox .wl{display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 8px}'
    + '#qmbox .wl label{display:inline-flex;align-items:center;gap:4px;padding:4px 7px;border:1px solid #3a4359;border-radius:14px;cursor:pointer;font-size:12.5px;user-select:none}'
    + 'body:not(.dk) #qmbox .wl label{border-color:#c9ced6}'
    + '#qmbox .wl label.on{background:#16a34a;border-color:#16a34a;color:#fff}'
    + '#qmbox .wl input{display:none}'
    + '#qmbox .r{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0}'
    + '#qmbox button{font:600 12.5px system-ui,sans-serif;border-radius:7px;border:1px solid #3a4359;background:#1f2533;color:inherit;padding:6px 9px;cursor:pointer}'
    + 'body:not(.dk) #qmbox button{background:#f3f4f6;border-color:#c9ced6}'
    + '#qmbox button.pr{background:#16a34a;border-color:#16a34a;color:#fff}'
    + '#qmbox button.rd{background:#dc2626;border-color:#dc2626;color:#fff}'
    + '#qmbox button.on{outline:2px solid #22c55e}'
    + '#qmbox .tip{font-size:12px;color:#9aa3b5;margin:4px 0}'
    + 'body:not(.dk) #qmbox .tip{color:#555}'
    + '#qmbox input[type=date]{font:13px system-ui,sans-serif;padding:3px 5px}'
    + '#qmbtn.on{background:#16a34a!important;color:#fff!important}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var box = document.createElement('div'); box.id = 'qmbox'; document.body.appendChild(box);
  var LY = L.layerGroup().addTo(map), LASTMSG = '';

  var C = L.Control.extend({ options: { position: 'topleft' }, onAdd: function () {
    var d = L.DomUtil.create('div', 'leaflet-bar');
    d.innerHTML = '<a href="#" id="qmbtn" title="Быстрая отметка работ: выбрать работы и нажимать на опоры или обвести область" style="font-size:17px;line-height:30px">⚡</a>';
    L.DomEvent.disableClickPropagation(d);
    L.DomEvent.on(d.firstChild, 'click', function (e) { L.DomEvent.preventDefault(e); Q.on ? close() : open(); });
    return d;
  } });
  map.addControl(new C());
  var btn = function () { var b = document.getElementById('qmbtn'); if (b) b.classList.toggle('on', Q.on); };

  function open() { Q.on = true; try { map.closePopup(); } catch (e) {} box.classList.add('on'); btn(); ui(); }
  function close() { stopArea(); Q.on = false; box.classList.remove('on'); btn(); }
  function startArea() { Q.area = true; Q.pts = []; draw(); map.getContainer().classList.add('qm-draw'); try { map.closePopup(); } catch (e) {} ui(); }
  function stopArea() { Q.area = false; Q.pts = []; draw(); map.getContainer().classList.remove('qm-draw'); }

  function draw() {
    LY.clearLayers();
    if (!Q.pts.length) return;
    if (Q.pts.length >= 3) L.polygon(Q.pts, { color: '#16a34a', weight: 2, fillColor: '#16a34a', fillOpacity: .1, dashArray: '6 4', interactive: false }).addTo(LY);
    else L.polyline(Q.pts, { color: '#16a34a', weight: 2, dashArray: '6 4', interactive: false }).addTo(LY);
    Q.pts.forEach(function (q) { L.circleMarker(q, { radius: 4, color: '#16a34a', fillColor: '#fff', fillOpacity: 1, weight: 2, interactive: false }).addTo(LY); });
  }
  map.on('click', function (e) { if (!Q.on || !Q.area) return; Q.pts.push([e.latlng.lat, e.latlng.lng]); draw(); ui(); });

  function inPoly(la, lo, pts) {
    var c = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var yi = pts[i][0], xi = pts[i][1], yj = pts[j][0], xj = pts[j][1];
      if (((yi > la) != (yj > la)) && (lo < (xj - xi) * (la - yi) / (yj - yi) + xi)) c = !c;
    }
    return c;
  }
  var okPole = function (p) { return p && !p.x && !p.pp; };

  // что изменится на опоре: [[k, on], ...]
  function plan(p) {
    var r = [];
    Q.ks.forEach(function (k) {
      var has = wdone(p, k);
      if (Q.del) { if (has) r.push(k); return; }
      if (has) return;
      if (LAMP.indexOf(k) >= 0 && !wdone(p, 6)) return;
      if (k == 26 && !(p.vk || p.uid == 'p253')) return;     // сверление под СИП — только у опор ввода КЛ (23.12.2026, Иль)
      r.push(k);
    });
    return r;
  }
  function apply(list) {
    var n = 0, ch = 0, d = Q.d || today(); // пустая Q.d = «сегодня» (обновляется после полуночи)
    list.forEach(function (p) {
      var ks = plan(p); if (!ks.length) return;
      ks.forEach(function (k) { if (CREW) crewW(p, k, !Q.del, d); else setW(p, k, !Q.del, d); ch++; });
      try { upd(p); } catch (e) {}
      try { mark(p); } catch (e) {}
      n++;
    });
    try { save(); } catch (e) {}
    try { stats(); } catch (e) {}
    return { n: n, ch: ch };
  }
  var wn = function () { return Q.ks.map(function (k) { var w = WK.find(function (x) { return x[0] == k; }); return sname(k, w ? w[1] : k).toLowerCase(); }).join(', '); };
  var say = function (t) { LASTMSG = t; try { toast(t); } catch (e) {} ui(); };

  // нажатие на опору (вызывается из обработчика маркера)
  window.QMK = function (p) {
    if (!Q.on) return false;
    if (Q.area) { Q.pts.push([p.lat, p.lon]); draw(); ui(); return true; }
    if (!Q.ks.length) { say('Сначала выберите работы'); return true; }
    if (!okPole(p)) { say(p.id + ': опора исключена или предлагаемая — пропущена'); return true; }
    var r = apply([p]);
    if (!r.n) say(p.id + ': ' + (Q.del ? 'снимать нечего' : 'уже отмечено' + (Q.ks.some(function (k) { return LAMP.indexOf(k) >= 0; }) && !wdone(p, 6) ? ' или нет светильника' : '')));
    else say((Q.del ? '↩️ ' : '✅ ') + p.id + ': ' + wn() + (Q.del ? ' — снято' : ' — ' + (Q.d || today()).split('-').reverse().slice(0, 2).join('.')));
    return true;
  };

  function areaList() { var pts = Q.pts; return P.filter(function (p) { return okPole(p) && inPoly(p.lat, p.lon, pts); }); }
  function areaGo() {
    if (Q.pts.length < 3) return alert('Нужно хотя бы 3 точки, чтобы получилась область.');
    if (!Q.ks.length) return alert('Сначала выберите работы.');
    var A = areaList(), will = A.filter(function (p) { return plan(p).length; });
    if (!will.length) { say('В области ' + A.length + ' опор — ' + (Q.del ? 'снимать нечего' : 'всё уже отмечено')); return; }
    var lamp = Q.ks.some(function (k) { return LAMP.indexOf(k) >= 0; }) && !Q.del;
    if (!confirm((Q.del ? 'Снять' : 'Отметить') + ' «' + wn() + '»' + (Q.del ? '' : ' датой ' + (Q.d || today()).split('-').reverse().join('.')) + ' на ' + will.length + ' опорах из ' + A.length + ' в области?' + (lamp ? '\nПодключение отмечается только там, где стоит светильник.' : '') + '\n\n' + will.slice(0, 40).map(function (p) { return p.id; }).join(', ') + (will.length > 40 ? ' …' : ''))) return;
    var r = apply(will);
    stopArea();
    say((Q.del ? '↩️ Снято' : '✅ Отмечено') + ': ' + wn() + ' — ' + r.n + ' опор (отменить: кнопка «Отменить» / Ctrl+Z)');
  }

  function ui() {
    var W = works(), h = '<div class="hd"><b>⚡ Быстрая отметка</b><button data-a="x" title="Закрыть">×</button></div><div class="bd">';
    h += '<div class="tip">1. Выберите работы:</div><div class="wl">' + W.map(function (w) { var on = Q.ks.indexOf(w[0]) >= 0; return '<label class="' + (on ? 'on' : '') + '" title="' + w[1] + '"><input type="checkbox" data-k="' + w[0] + '"' + (on ? ' checked' : '') + '>' + sname(w[0], w[1]) + '</label>'; }).join('') + '</div>';
    h += '<div class="r"><button data-a="on" class="' + (!Q.del ? 'on' : '') + '">✅ Отметить</button><button data-a="off" class="' + (Q.del ? 'on' : '') + '">↩️ Снять</button>'
      + (Q.del ? '' : '<span>дата <input type="date" data-a="d" value="' + (Q.d || today()) + '"></span>') + '</div>';
    if (Q.area) {
      h += '<div class="tip">Нажимайте по карте углы области (можно по опорам). Точек: <b>' + Q.pts.length + '</b>' + (Q.pts.length >= 3 ? ' · опор внутри: <b>' + areaList().length + '</b>' : '') + '</div>'
        + '<div class="r"><button class="pr" data-a="go">' + (Q.del ? 'Снять в области' : 'Отметить в области') + '</button><button data-a="un">↶ точка</button><button data-a="ca">Отмена</button></div>';
    } else {
      h += '<div class="tip">2. Нажимайте на опоры — работа ставится сразу. Или обведите область:</div>'
        + '<div class="r"><button data-a="ar">⬠ Выделить область</button></div>';
    }
    if (CREW) h += '<div class="tip">Доступны только работы бригады.</div>';
    if (LASTMSG) h += '<div class="tip" style="color:inherit">' + LASTMSG + '</div>';
    box.innerHTML = h + '</div>';
  }
  box.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a],label'); if (!t) return;
    if (t.tagName == 'LABEL') {
      e.preventDefault();
      var i = t.querySelector('input'), k = +i.dataset.k, ix = Q.ks.indexOf(k);
      if (ix >= 0) Q.ks.splice(ix, 1); else Q.ks.push(k);
      keep(); ui(); return;
    }
    var a = t.dataset.a;
    if (a == 'x') close();
    else if (a == 'on') { Q.del = false; ui(); }
    else if (a == 'off') { Q.del = true; ui(); }
    else if (a == 'ar') startArea();
    else if (a == 'go') areaGo();
    else if (a == 'un') { Q.pts.pop(); draw(); ui(); }
    else if (a == 'ca') { stopArea(); ui(); }
  });
  box.addEventListener('change', function (e) { if (e.target.dataset.a == 'd') { var v = e.target.value; Q.d = (v && v != today()) ? v : ''; } });
  L.DomEvent.disableClickPropagation(box); L.DomEvent.disableScrollPropagation(box);
})();
