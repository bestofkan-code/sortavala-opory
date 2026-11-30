/* Телефонное оформление карты (lib/phone.js).
   Включается, когда в <head> определено устройство: window.DEV = 'phone' | 'tablet' | 'desktop'
   (класс dev-… на <html>). Проверка: ?dev=phone, ?dev=tablet, ?dev=desktop, ?dev=auto — сброс.
   Телефон: карточка опоры снизу экрана, крупные кнопки работ, нижнее меню
   (Карта · Поиск · На объекте · Сводка · Меню), режим «на объекте» по GPS.
   Планшет: компьютерный вид, кнопки в карточке крупнее. */
(function () {
  var D = window.DEV;
  if (D !== 'phone' && D !== 'tablet') return;
  var PH = D === 'phone';
  var css = ''
    /* ---- планшет: только крупнее под палец ---- */
    + 'html.dev-tablet .leaflet-popup .pp .wt,html.dev-tablet .leaflet-popup .pp .wt button{height:34px!important}'
    + 'html.dev-tablet .leaflet-popup .pp .wt button{font-size:13px!important}'
    + 'html.dev-tablet .leaflet-popup .leaflet-popup-close-button{width:34px!important;height:34px!important;font-size:24px!important;line-height:34px!important}'
    /* ---- телефон ---- */
    + 'html.dev-phone{--nav:60px;--sb:env(safe-area-inset-bottom,0px)}'
    + 'html.dev-phone body{display:block!important;height:100dvh!important;overflow:hidden}'
    + 'html.dev-phone #m{position:fixed!important;left:0!important;right:0!important;top:0!important;bottom:calc(var(--nav) + var(--sb))!important;width:auto!important;height:auto!important}'
    + 'html.dev-phone #s{display:none!important;position:fixed!important;left:0;right:0;top:0;bottom:calc(var(--nav) + var(--sb));width:auto!important;height:auto!important;max-width:none!important;zoom:1!important;z-index:1600;overflow:auto;-webkit-overflow-scrolling:touch;padding:14px 14px 24px!important;border:0!important}'
    + 'html.dev-phone body.ph-menu #s{display:block!important}'
    + 'html.dev-phone .mfb,html.dev-phone #gloc{display:none!important}'
    + 'html.dev-phone input,html.dev-phone select,html.dev-phone textarea{font-size:16px!important}'
    /* нижнее меню */
    + '#phnav{position:fixed;left:0;right:0;bottom:0;height:calc(var(--nav) + var(--sb));padding-bottom:var(--sb);display:flex;z-index:1700;background:#11141c;border-top:1px solid #232838;box-sizing:border-box}'
    + '#phnav button{flex:1;border:0;background:none;color:#9aa3b5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:600 10.5px system-ui,sans-serif;padding:0;margin:0;min-width:0;-webkit-tap-highlight-color:transparent}'
    + '#phnav button i{font-style:normal;font-size:21px;line-height:1}'
    + '#phnav button.on{color:#6b8cff}#phnav button.live{color:#22c55e}'
    + 'body:not(.dk) #phnav{background:#fff;border-top-color:#d6d9df}body:not(.dk) #phnav button{color:#5b6270}body:not(.dk) #phnav button.on{color:#2563eb}'
    /* карточка опоры снизу */
    + 'html.dev-phone .leaflet-popup.phs{position:fixed!important;left:0!important;right:0!important;bottom:calc(var(--nav) + var(--sb))!important;top:auto!important;transform:none!important;margin:0!important;width:auto!important;z-index:1650!important;opacity:1!important}'
    + 'html.dev-phone .leaflet-popup.phs .leaflet-popup-tip-container{display:none!important}'
    + 'html.dev-phone .leaflet-popup.phs .leaflet-popup-content-wrapper{border-radius:16px 16px 0 0!important;max-height:56vh;max-height:56dvh;overflow-y:auto!important;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-shadow:0 -8px 28px rgba(0,0,0,.45)!important;padding:12px 0 0!important}'
    + 'html.dev-phone .leaflet-popup.phs.big .leaflet-popup-content-wrapper{max-height:86vh;max-height:86dvh}'
    + 'html.dev-phone .leaflet-popup.phs .leaflet-popup-content{width:auto!important;max-height:none!important;margin:2px 10px 10px!important;font-size:12.5px!important;line-height:1.25!important}'
    + 'html.dev-phone .leaflet-popup.phs .pp,html.dev-phone .leaflet-popup.phs .pp.fix,html.dev-phone .leaflet-popup.phs .pp.cw{width:auto!important;max-width:none!important}'
    + 'html.dev-phone .leaflet-popup.phs .leaflet-popup-close-button{position:absolute!important;display:flex!important;align-items:center;justify-content:center;width:34px!important;height:34px!important;font-size:24px!important;line-height:1!important;top:2px!important;right:2px!important;bottom:auto!important;left:auto!important;margin:0!important;padding:0!important;z-index:3;color:#9aa3b5!important;text-decoration:none!important}'
    + '.phgrab{position:absolute;left:0;right:0;top:0;height:22px;z-index:2;touch-action:none}.phgrab:before{content:"";position:absolute;left:50%;top:7px;width:44px;height:5px;margin-left:-22px;border-radius:3px;background:#4b5468}'
    + 'html.dev-phone .leaflet-popup.phs .pp b{font-size:13px!important}html.dev-phone .leaflet-popup.phs .pp .pph b{font-size:15px!important}'
    + 'html.dev-phone .leaflet-popup.phs .pp small{font-size:11px!important}html.dev-phone .leaflet-popup.phs .pp .adr,html.dev-phone .leaflet-popup.phs .pp .cri{font-size:12px!important;margin:2px 0!important}'
    + 'html.dev-phone .leaflet-popup.phs .pp .wh{font-size:10.5px!important;margin:6px 0 4px!important}html.dev-phone .leaflet-popup.phs .pp .wh button{min-height:24px!important;height:24px!important;font-size:11px!important;padding:0 8px!important}'
    + 'html.dev-phone .leaflet-popup.phs .pp .wg,html.dev-phone .leaflet-popup.phs .pp.cw .wg{display:grid!important;grid-template-columns:1fr 1fr!important;gap:4px 5px!important}'
    + 'html.dev-phone .leaflet-popup.phs .pp .wt{height:34px!important;border-radius:8px!important;min-width:0!important}'
    + 'html.dev-phone .leaflet-popup.phs .pp .wt button{height:34px!important;min-height:0!important;font-size:12px!important}'
    + 'html.dev-phone .leaflet-popup.phs .pp .wt .wn{gap:4px!important;padding:0 3px 0 6px!important;min-width:0!important;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'
    + 'html.dev-phone .leaflet-popup.phs .pp .wt .wn i{width:15px!important;height:15px!important;flex:none;font-size:11px!important}'
    + 'html.dev-phone .leaflet-popup.phs .pp .wt .wdt{font-size:10.5px!important;padding:0 4px!important;flex:none}html.dev-phone .leaflet-popup.phs .pp .wt .wph{padding:0 3px!important;flex:none}'
    + 'html.dev-phone .leaflet-popup.phs .pp button{min-height:30px;font-size:12.5px}html.dev-phone .leaflet-popup.phs .pp .arr{margin:0!important;padding:1px 0!important;gap:6px!important;font-size:12.5px!important;min-height:0!important}html.dev-phone .leaflet-popup.phs .pp .arr button{width:28px!important;height:28px!important;min-height:0!important;padding:0!important;font-size:14px!important}html.dev-phone .leaflet-popup.phs .pp .arr b{font-size:14px!important;min-width:18px;text-align:center}html.dev-phone .leaflet-popup.phs .pp .brow button{min-height:30px!important;padding:0 10px!important}'
    + 'html.dev-phone .leaflet-popup.phs .pp input[type=text],html.dev-phone .leaflet-popup.phs .pp input[type=date],html.dev-phone .leaflet-popup.phs .pp select{height:32px!important}'
    + 'html.dev-phone .leaflet-popup.phs .pp .g3p label{font-size:12px!important}'
    + 'html.dev-phone .leaflet-popup.phs .tnpt img,html.dev-phone .leaflet-popup.phs .phr img{max-height:110px}'
    /* листы поиска и сводки */
    + '.phsh{position:fixed;left:0;right:0;top:0;bottom:calc(var(--nav) + var(--sb));z-index:1620;background:#11141c;color:#e6e9f2;display:none;flex-direction:column;font:14px system-ui,sans-serif}'
    + 'body:not(.dk) .phsh{background:#f6f7f9;color:#111}'
    + '.phsh.on{display:flex}.phsh .hd{display:flex;gap:8px;align-items:center;padding:12px 12px 8px;border-bottom:1px solid #232838}'
    + '.phsh .hd b{font-size:17px;flex:1}.phsh .hd button{height:40px;min-width:40px;border-radius:10px;border:1px solid #2c3346;background:#1d2230;color:inherit;font-size:16px}'
    + 'body:not(.dk) .phsh .hd button{background:#fff;border-color:#c9ced6}'
    + '.phsh .hd input{flex:1;height:44px;border-radius:11px;border:1px solid #2c3346;background:#1d2230;color:inherit;padding:0 12px;box-sizing:border-box}'
    + 'body:not(.dk) .phsh .hd input{background:#fff;border-color:#c9ced6}'
    + '.phsh .bd{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:6px 12px 16px}'
    + '.phsh .it{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:12px 4px;border:0;border-bottom:1px solid rgba(127,127,127,.18);background:none;color:inherit;font-size:15px}'
    + '.phsh .it b{font-size:16px}.phsh .it small{color:#9aa3b5;font-size:12.5px;display:block;margin-top:2px}.phsh .it .n{margin-left:auto;font-size:12px;color:#9aa3b5;white-space:nowrap}'
    + '.phsh .tip{color:#9aa3b5;font-size:13px;padding:10px 4px;line-height:1.4}'
    + '.phsh .row{display:flex;justify-content:space-between;gap:10px;padding:9px 2px;border-bottom:1px solid rgba(127,127,127,.18);font-size:15px}.phsh .row b{white-space:nowrap}'
    + '.phsh h4{margin:16px 2px 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#9aa3b5}'
    + '.phsh .bt{width:100%;height:46px;margin-top:14px;border-radius:12px;border:1px solid #4f7cff;background:#24325c;color:#fff;font-size:15px}'
    /* плашка «на объекте» */
    + '#phobj{position:fixed;left:10px;right:10px;bottom:calc(var(--nav) + var(--sb) + 10px);z-index:1610;display:none;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:#161a24;color:#eef1f7;border:1px solid #2c3346;box-shadow:0 6px 20px rgba(0,0,0,.45);font:14px system-ui,sans-serif}'
    + 'body:not(.dk) #phobj{background:#fff;color:#111;border-color:#c9ced6}'
    + '#phobj.on{display:flex}body.ph-sheet #phobj,body.ph-menu #phobj,body.ph-over #phobj{display:none}'
    + '#phobj .tx{flex:1;min-width:0;line-height:1.25}#phobj .tx b{font-size:16px}#phobj .tx small{display:block;color:#9aa3b5;font-size:12px}'
    + '#phobj button{height:44px;padding:0 14px;border-radius:11px;border:0;background:#4f7cff;color:#fff;font:600 14px system-ui,sans-serif;white-space:nowrap}'
    + '#phobj .fw{background:#1d2230;border:1px solid #2c3346;color:#c3cad8;padding:0 10px}body:not(.dk) #phobj .fw{background:#f3f4f6;color:#333;border-color:#c9ced6}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
  if (!PH) { ready(perf); return; }

  /* ---------- скорость на сенсорных экранах (телефон и планшет) ----------
     1) Поворот двумя пальцами работает, но значки опор не пересчитываются на каждом кадре поворота.
     2) Значки опор не пересчитываются на каждом кадре щипка/поворота — на это время они скрыты и
        встают на место один раз в конце.
     3) При крупном масштабе на карте держим только опоры в пределах экрана (с запасом),
        остальные добавляются при прокрутке. Фильтры карты соблюдаются (lg). */
  function perf() {
    try { if (map.touchRotate && !map.touchRotate.enabled()) map.touchRotate.enable(); } catch (e) {}
    try { map._fadeAnimated = false; } catch (e) {}
    var ps = document.createElement('style');
    ps.textContent = 'body.ph-zm .leaflet-marker-pane,body.ph-zm .leaflet-tooltip-pane{visibility:hidden}';
    document.head.appendChild(ps);
    var gev = L.Marker.prototype.getEvents;
    L.Marker.prototype.getEvents = function () { var e = gev.call(this); delete e.zoom; delete e.rotate; return e; };
    map.eachLayer(function (l) { if (l instanceof L.Marker) { map.off('zoom', l.update, l); map.off('rotate', l.update, l); } });
    var zm = false;
    map.on('zoom', function () { if (!map._animatingZoom && !zm) { zm = true; document.body.classList.add('ph-zm'); } });
    function settle() {
      if (!zm) return; zm = false;
      map.eachLayer(function (l) { if (l instanceof L.Marker && l._icon) l.update(); });
      document.body.classList.remove('ph-zm');
    }
    var rt = null;
    map.on('rotate', function () { if (!zm) { zm = true; document.body.classList.add('ph-zm'); } clearTimeout(rt); rt = setTimeout(settle, 160); });
    map.on('zoomend', function () { settle(); cullSoon(); });
    map.getContainer().addEventListener('touchend', function (e) { if (!e.touches.length) setTimeout(settle, 0); }, { passive: true });
    var CUL = new Set(), ct = null;
    function cull() {
      if (typeof mk === 'undefined' || typeof lg === 'undefined' || !mk || !lg) return;
      var z = map.getZoom(), b = map.getBounds().pad(0.45), on = map.hasLayer(lg), all = z < 15.5;
      mk.forEach(function (m) {
        var inb = all || b.contains(m.getLatLng());
        if (!inb) { if (map.hasLayer(m)) { map.removeLayer(m); CUL.add(m); } }
        else if (CUL.has(m)) { CUL.delete(m); if (on && lg.hasLayer(m)) map.addLayer(m); }
      });
    }
    function cullSoon() { clearTimeout(ct); ct = setTimeout(cull, 150); }
    map.on('moveend', cullSoon);
    map.on('layeradd', function (e) { if (e.layer instanceof L.Marker && !CUL.has(e.layer)) cullSoon(); });
    cullSoon();
    window.PHPERF = { cull: cull, culled: function () { return CUL.size; } };
  }

  function ready(fn) {
    var n = 0, t = setInterval(function () {
      n++;
      if (typeof map !== 'undefined' && typeof P !== 'undefined' && P && typeof L !== 'undefined') { clearInterval(t); try { fn(); } catch (e) { console.log('phone.js', e); } }
      if (n > 200) clearInterval(t);
    }, 100);
  }
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var today = function () { try { if (typeof LD === 'function') return LD(); } catch (e) {} var d = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 10); };
  var dm = function (d) { return /^\d{4}-\d\d-\d\d/.test(d || '') ? d.slice(8, 10) + '.' + d.slice(5, 7) : d; };
  var wdx = function (p, k) { try { if (typeof wd === 'function') return wd(p, k); } catch (e) {} return k == 4 ? (p.done ? p.date || 'да' : '') : (p.w && p.w[k]) || ''; };
  var isGx = function (p) { try { if (typeof isG === 'function') return isG(p); } catch (e) {} return p.f == 'G'; };
  var WKX = function () { try { if (typeof WK !== 'undefined') return WK; } catch (e) {} return []; };
  var NM = function (k, n) { try { if (typeof WSN !== 'undefined' && WSN[k]) return WSN[k]; } catch (e) {} return n; };

  ready(perf);
  ready(function () {
    /* ---------- карточка снизу ---------- */
    var adj = L.Popup.prototype._adjustPan;
    L.Popup.prototype._adjustPan = function () { if (this._phs) return; return adj.apply(this, arguments); };
    var ow = L.Popup.prototype.onAdd;
    L.Popup.prototype.onAdd = function (m) { this._phs = true; return ow.apply(this, arguments); };
    function lift(pu) {
      try {
        var el = pu.getElement(); if (!el) return;
        var ll = pu.getLatLng(), sz = map.getSize(), pt = map.latLngToContainerPoint(ll);
        var h = el.querySelector('.leaflet-popup-content-wrapper').offsetHeight || sz.y * 0.5;
        var ty = Math.max(70, (sz.y - h) / 2);
        if (Math.abs(pt.y - ty) > 30 || pt.x < 30 || pt.x > sz.x - 30) map.panBy([pt.x - sz.x / 2, pt.y - ty], { animate: true, duration: 0.35 });
      } catch (e) {}
    }
    map.on('popupopen', function (e) {
      var pu = e.popup, el = pu.getElement(); if (!el) return;
      el.classList.add('phs', 'sheet');
      if (el.parentNode !== document.body) document.body.appendChild(el);
      var w = el.querySelector('.leaflet-popup-content-wrapper');
      if (w && !el.querySelector('.phgrab')) {
        var g = document.createElement('div'); g.className = 'phgrab'; el.insertBefore(g, el.firstChild);
        var y0 = null, moved = false;
        g.addEventListener('touchstart', function (ev) { y0 = ev.touches[0].clientY; moved = false; }, { passive: true });
        g.addEventListener('touchmove', function (ev) { if (y0 == null) return; var dy = ev.touches[0].clientY - y0; if (Math.abs(dy) > 8) moved = true; el.style.setProperty('translate', '0 ' + Math.max(0, dy) + 'px'); }, { passive: true });
        g.addEventListener('touchend', function (ev) {
          var dy = (ev.changedTouches[0].clientY - y0) || 0; el.style.removeProperty('translate'); y0 = null;
          if (dy > 70) map.closePopup(pu); else if (dy < -40) el.classList.add('big'); else if (!moved) el.classList.toggle('big');
        });
        g.addEventListener('click', function () { el.classList.toggle('big'); });
      }
      document.body.classList.add('ph-sheet');
      closeOver();
      setTimeout(function () { lift(pu); }, 60);
    });
    map.on('popupclose', function () { setTimeout(function () { if (!map._popup || !map._popup.isOpen || !map._popup.isOpen()) document.body.classList.remove('ph-sheet'); }, 0); });

    /* ---------- нижнее меню ---------- */
    var nav = document.createElement('div'); nav.id = 'phnav';
    nav.innerHTML = '<button data-t="map"><i>🗺</i>Карта</button><button data-t="find"><i>🔍</i>Поиск</button><button data-t="obj"><i>📍</i>На объекте</button><button data-t="sum"><i>📊</i>Сводка</button><button data-t="menu"><i>☰</i>Меню</button>';
    document.body.appendChild(nav);
    var B = {}; nav.querySelectorAll('button').forEach(function (b) { B[b.dataset.t] = b; });
    var cur = 'map';
    function setTab(t) {
      cur = t;
      Object.keys(B).forEach(function (k) { if (k !== 'obj') B[k].classList.toggle('on', k === t); });
      document.body.classList.toggle('ph-menu', t === 'menu');
      $('phfind').classList.toggle('on', t === 'find');
      $('phsum').classList.toggle('on', t === 'sum');
      document.body.classList.toggle('ph-over', t === 'find' || t === 'sum');
      if (t !== 'map') map.closePopup();
      setTimeout(function () { map.invalidateSize(); }, 50);
    }
    function closeOver() { if (cur !== 'map') setTab('map'); }

    /* ---------- поиск ---------- */
    var fs = document.createElement('div'); fs.id = 'phfind'; fs.className = 'phsh';
    fs.innerHTML = '<div class="hd"><input type="search" placeholder="Опора: 76-10, ТП21-15, Шуно 12" autocomplete="off" enterkeyhint="search"><button data-x>✕</button></div><div class="bd"></div>';
    document.body.appendChild(fs);
    var fin = fs.querySelector('input'), fbd = fs.querySelector('.bd');
    var nrm = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[–—−_]/g, '-').replace(/№/g, '').replace(/tp/g, 'тп').replace(/e2|е2/g, 'э2').replace(/\s+/g, ''); };
    function keys(p) { var k = nrm(p.id), a = [k]; var m = k.match(/^к?тп(\d.*)$/); if (m) a.push(m[1]); m = k.match(/^шунодорожная-?(.*)$/); if (m) a.push('шуно' + m[1], 'дорожная' + m[1], 'шуно-' + m[1], 'дорожная-' + m[1]); return a; }
    function stat(p) { var ks = WKX().map(function (x) { return x[0]; }).filter(function (k) { return k != 13 && (k != 10 || isGx(p)) && (k != 7 || wdx(p, 7)); }); var n = ks.filter(function (k) { return wdx(p, k); }).length; return n + '/' + ks.length; }
    function frender() {
      var q = nrm(fin.value);
      if (!q) { fbd.innerHTML = '<div class="tip">Введите номер опоры: <b>76-10</b>, <b>ТП21-15</b>, <b>КТП 163-5</b>, <b>Шуно 12</b>. Можно часть номера — покажу все подходящие.</div>'; return; }
      var R = [];
      for (var i = 0; i < P.length; i++) {
        var p = P[i], ks = keys(p), sc = 0;
        for (var j = 0; j < ks.length; j++) { if (ks[j] === q) { sc = 3; break; } if (ks[j].indexOf(q) === 0) sc = Math.max(sc, 2); else if (ks[j].indexOf(q) > 0) sc = Math.max(sc, 1); }
        if (sc) R.push([sc - (p.x ? 0.5 : 0), p]);
      }
      R.sort(function (a, b) { return b[0] - a[0] || String(a[1].tp).localeCompare(String(b[1].tp), 'ru', { numeric: true }) || (+a[1].n - +b[1].n); });
      fbd.innerHTML = R.length ? R.slice(0, 60).map(function (r) { var p = r[1]; return '<button class="it" data-u="' + esc(p.uid) + '"><span><b>' + esc(p.id) + '</b><small>' + (p.x ? 'исключена · ' : '') + (p.t == 'A' ? 'анкерная' : 'стандартная') + (+p.kr ? ' · кронштейн ' + (p.kr == 2 ? '2-рожк.' : '1-рожк.') : '') + '</small></span><span class="n">работ ' + stat(p) + '</span></button>'; }).join('') + (R.length > 60 ? '<div class="tip">Показаны первые 60 из ' + R.length + '. Уточните номер.</div>' : '') : '<div class="tip">Ничего не нашлось.</div>';
    }
    fin.addEventListener('input', frender);
    fin.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var b = fbd.querySelector('.it'); if (b) b.click(); } });
    fbd.addEventListener('click', function (e) { var b = e.target.closest('.it'); if (!b) return; var p = P.find(function (o) { return o.uid == b.dataset.u; }); if (!p) return; fin.blur(); setTab('map'); goPole(p, true); });
    fs.querySelector('[data-x]').onclick = function () { if (fin.value) { fin.value = ''; frender(); fin.focus(); } else setTab('map'); };
    function goPole(p, zoom) {
      try { if (zoom && typeof qgo === 'function') { qgo(p); return; } } catch (e) {}
      if (zoom) map.setView([p.lat, p.lon], Math.max(map.getZoom(), 18));
      var opt = {}; try { if (typeof PO === 'function') opt = PO(); } catch (e) {}
      L.popup(opt).setLatLng([p.lat, p.lon]).setContent(popup(p)).openOn(map);
    }

    /* ---------- сводка ---------- */
    var ss = document.createElement('div'); ss.id = 'phsum'; ss.className = 'phsh';
    ss.innerHTML = '<div class="hd"><button data-d="-1">◀</button><b></b><button data-d="1">▶</button><button data-x>✕</button></div><div class="bd"></div>';
    document.body.appendChild(ss);
    var SD = null;
    function srender() {
      var d = SD || today(); ss.querySelector('.hd b').textContent = 'Сводка за ' + dm(d) + (d === today() ? ' (сегодня)' : '');
      var A = P.filter(function (p) { return !p.x; }), L1 = [];
      WKX().forEach(function (w) {
        var k = w[0], a = A.filter(function (p) { return wdx(p, k) === d; }); if (!a.length) return;
        var ex = '';
        if (k == 6) ex = ' · светильников ' + a.reduce(function (s, p) { return s + (+p.kr == 2 ? 2 : 1); }, 0);
        if (k == 12) ex = ' · 1-рожк. ' + a.filter(function (p) { return +p.kr != 2; }).length + ', 2-рожк. ' + a.filter(function (p) { return +p.kr == 2; }).length;
        L1.push('<div class="row"><span>' + esc(w[1]) + '<small style="display:block;color:#9aa3b5;font-size:12px">' + esc(ex.replace(/^ · /, '')) + '</small></span><b>' + a.length + '</b></div>');
      });
      var S = A.filter(function (p) { return !p.pp && !isGx(p); });
      var cnt = function (k, a) { return (a || S).filter(function (p) { return wdx(p, k); }).length; };
      var lamps = S.filter(function (p) { return wdx(p, 6); }).reduce(function (s, p) { return s + (+p.kr == 2 ? 2 : 1); }, 0);
      var lampsAll = S.reduce(function (s, p) { return s + (+p.kr == 2 ? 2 : +p.kr ? 1 : 0); }, 0);
      var G = S.filter(function (p) { return p.g; });
      var row = function (t, a, b) { return '<div class="row"><span>' + t + '</span><b>' + a + (b != null ? ' из ' + b : '') + '</b></div>'; };
      ss.querySelector('.bd').innerHTML = (L1.length ? L1.join('') : '<div class="tip">За этот день отметок работ нет.</div>')
        + '<h4>Всего по этапу 1</h4>' + row('Опоры установлены', cnt(4), S.length) + row('Кронштейны', cnt(12), S.filter(function (p) { return +p.kr; }).length)
        + row('Светильники', lamps, lampsAll) + row('СИП протянут (опор)', cnt(5)) + row('Заземление', cnt(11, G), G.length)
        + '<button class="bt" data-menu>Полная панель с таблицами</button>';
      ss.querySelector('[data-menu]').onclick = function () { setTab('menu'); };
    }
    ss.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { var d = new Date((SD || today()) + 'T12:00:00'); d.setDate(d.getDate() + +b.dataset.d); SD = d.toISOString().slice(0, 10); if (SD > today()) SD = today(); srender(); }; });
    ss.querySelector('[data-x]').onclick = function () { setTab('map'); };

    /* ---------- на объекте ---------- */
    var ob = document.createElement('div'); ob.id = 'phobj';
    ob.innerHTML = '<div class="tx"><b>Ищу GPS…</b><small>Разрешите доступ к местоположению</small></div><button class="fw" data-f>⌖</button><button data-o>Открыть</button>';
    document.body.appendChild(ob);
    var W = null, ME = null, AC = null, RING = null, NP = null, POS = null, FOL = true, LDRAG = 0, WL = null;
    map.on('dragstart', function () { LDRAG = Date.now(); });
    function nearest(ll) {
      var K1 = 111320 * Math.cos(ll[0] * Math.PI / 180), K2 = 110950, best = null, bd = 1e9;
      for (var i = 0; i < P.length; i++) { var p = P[i]; if (p.x) continue; var d = Math.hypot((p.lat - ll[0]) * K2, (p.lon - ll[1]) * K1); if (d < bd) { bd = d; best = p; } }
      return [best, bd];
    }
    function objOn() {
      if (!navigator.geolocation) { alert('Геолокация недоступна на этом устройстве'); return; }
      B.obj.classList.add('live'); ob.classList.add('on'); FOL = true;
      try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { WL = l; }).catch(function () {}); } catch (e) {}
      W = navigator.geolocation.watchPosition(function (r) {
        POS = [r.coords.latitude, r.coords.longitude]; var a = r.coords.accuracy;
        if (!ME) { ME = L.circleMarker(POS, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1, interactive: false }).addTo(map); AC = L.circle(POS, { radius: a, color: '#2563eb', weight: 1, fillOpacity: 0.08, interactive: false }).addTo(map); map.setView(POS, Math.max(map.getZoom(), 18)); }
        else { ME.setLatLng(POS); AC.setLatLng(POS); AC.setRadius(a); if (FOL && Date.now() - LDRAG > 15000 && !document.body.classList.contains('ph-sheet')) map.panTo(POS, { animate: true }); }
        var nb = nearest(POS), p = nb[0], d = nb[1]; NP = p;
        if (p) {
          if (!RING) RING = L.circleMarker([p.lat, p.lon], { radius: 22, color: '#22c55e', weight: 4, fill: false, interactive: false }).addTo(map); else RING.setLatLng([p.lat, p.lon]);
          ob.querySelector('.tx').innerHTML = '<b>' + esc(p.id) + ' · ' + Math.round(d) + ' м</b><small>Ближайшая опора · работ ' + stat(p) + ' · GPS ±' + Math.round(a) + ' м</small>';
        }
      }, function (e) { ob.querySelector('.tx').innerHTML = '<b>GPS не работает</b><small>' + esc(e.message) + '. Разрешите доступ к местоположению в настройках браузера.</small>'; }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
    }
    function objOff() {
      if (W != null) navigator.geolocation.clearWatch(W); W = null;
      [ME, AC, RING].forEach(function (x) { if (x) map.removeLayer(x); }); ME = AC = RING = null; NP = null;
      B.obj.classList.remove('live'); ob.classList.remove('on');
      try { if (WL) WL.release(); } catch (e) {} WL = null;
    }
    ob.querySelector('[data-o]').onclick = function () { if (NP) goPole(NP, false); };
    ob.querySelector('[data-f]').onclick = function () { FOL = true; LDRAG = 0; if (POS) map.setView(POS, Math.max(map.getZoom(), 18)); };
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && W != null && navigator.wakeLock && !WL) navigator.wakeLock.request('screen').then(function (l) { WL = l; }).catch(function () {}); else if (document.visibilityState !== 'visible') WL = null; });

    /* ---------- кнопки ---------- */
    B.map.onclick = function () { setTab('map'); if (map._popup) map.closePopup(); };
    B.find.onclick = function () { if (cur === 'find') { setTab('map'); return; } setTab('find'); frender(); setTimeout(function () { fin.focus(); }, 80); };
    B.sum.onclick = function () { if (cur === 'sum') { setTab('map'); return; } SD = null; setTab('sum'); srender(); };
    B.menu.onclick = function () { setTab(cur === 'menu' ? 'map' : 'menu'); };
    B.obj.onclick = function () { setTab('map'); if (W == null) objOn(); else objOff(); };
    setTab('map');
    try { document.body.classList.remove('mfull'); } catch (e) {}
    setTimeout(function () { map.invalidateSize(); }, 300);
  });
})();
