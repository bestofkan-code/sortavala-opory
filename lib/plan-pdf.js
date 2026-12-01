/* Схема PDF по задаче на день — для монтажника и водителя манипулятора.
   Лист 1 — обзор всех опор задачи; далее — крупно по каждой ТП (если опоры разбросаны);
   последний лист — ведомость: что и куда везти, что где ставить. */
(function () {
  if (typeof buildPlan != 'function' || typeof kmShow != 'function') return;
  var TKP = null;
  if (!window.__pdKm) {
    window.__pdKm = 1;
    var _s = kmShow, _p = kmPole, _l = kmLeg0;
    kmShow = function (m, p) { return m == 'tsk' ? !!(TKP && TKP.set.has(p.uid)) : _s(m, p); };
    kmPole = function (m, p) {
      if (m != 'tsk') return _p(m, p);
      var kd = wdone(p, 12), ld = wdone(p, 6);
      return { uid: 'p0', t: p.t || 'S', kr: p.kr, ka: p.ka, w: kd ? { 12: 'x' } : {}, sv: ld ? lumI(p) : 0 };
    };
    kmLeg0 = function (m) { return m == 'tsk' ? (TKP ? TKP.leg : []) : _l(m); };
  }
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var dmy = function (s) { return s ? s.slice(8, 10) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4) : ''; };
  var tpName = function (t) { t = String(t || ''); return /^\d/.test(t) ? 'ТП' + t : t; };
  var pid = function (p) { return String(p.id || '').replace(/^Шуно Дорожная/, 'ШД'); };
  var nat = function (a, b) { return String(a).localeCompare(String(b), 'ru', { numeric: true }); };
  var KT = function (p) { return +p.kr == 2 ? (+p.ka == 90 ? 'k90' : 'k180') : +p.kr == 1 ? 'k1' : ''; };
  var KTN = { k1: '1-рожковый', k90: '2-рожк. 90°', k180: '2-рожк. 180°', '': 'тип не задан' };

  function count(Q, ks) {
    var c = { k1: 0, k90: 0, k180: 0, kx: 0, lum: 0, kd: 0, ld: 0, n: Q.length, todo: 0, anc: Q.filter(function (p) { return p.t == 'A'; }).length };
    Q.forEach(function (p) {
      var kn = ks.indexOf(12) >= 0 && !wdone(p, 12), ln = ks.indexOf(6) >= 0 && !wdone(p, 6);
      if (kn) { var t = KT(p); if (t) c[t]++; else c.kx++; } else if (ks.indexOf(12) >= 0) c.kd++;
      if (ln) c.lum += +p.kr == 2 ? 2 : 1; else if (ks.indexOf(6) >= 0) c.ld++;
      if (kn || ln || (ks.indexOf(5) >= 0 && !wdone(p, 5))) c.todo++;
    });
    return c;
  }
  function legend(c, ks) {
    var L = [], sh = ' шт.';
    if (ks.indexOf(12) >= 0) {
      if (c.k1) L.push(['p', 'Кронштейн 1-рожковый — установить ' + c.k1 + sh, { t: 'S', kr: 1 }]);
      if (c.k90) L.push(['p', 'Кронштейн 2-рожковый 90° — установить ' + c.k90 + sh, { t: 'S', kr: 2, ka: 90 }]);
      if (c.k180) L.push(['p', 'Кронштейн 2-рожковый 180° — установить ' + c.k180 + sh, { t: 'S', kr: 2, ka: 180 }]);
      if (c.kd) L.push(['p', 'Кронштейн уже установлен (сплошной) — ' + c.kd + ' оп.', { t: 'S', kr: 1, w: { 12: 'x' } }]);
    }
    if (ks.indexOf(6) >= 0) {
      L.push(['p', 'Светильников установить — ' + c.lum + sh + ' (по 1 на каждый рожок)', { t: 'S', kr: 1, sv: 1, w: { 12: 'x' } }]);
      if (c.ld) L.push(['p', 'Светильник уже установлен (жёлтый кружок) — ' + c.ld + ' оп.', { t: 'S', kr: 2, ka: 180, sv: 2, w: { 12: 'x' } }]);
    }
    if (c.anc) L.push(['p', 'Анкерная опора (квадрат с крестом)', { t: 'A' }]);
    L.push(['n', 'Номер опоры']);
    return L;
  }
  function bbox(Q) {
    var s = Math.min.apply(null, Q.map(function (p) { return p.lat; })), n = Math.max.apply(null, Q.map(function (p) { return p.lat; })),
      w = Math.min.apply(null, Q.map(function (p) { return p.lon; })), e = Math.max.apply(null, Q.map(function (p) { return p.lon; }));
    var dl = Math.max(0, .0012 - (n - s)) / 2, dw = Math.max(0, .0025 - (e - w)) / 2;
    var my = (n - s + 2 * dl) * .07, mx = (e - w + 2 * dw) * .07;
    return { s: s - dl - my, n: n + dl + my, w: w - dw - mx, e: e + dw + mx };
  }
  var mDist = function (b) { var dy = (b.n - b.s) * 111320, dx = (b.e - b.w) * 111320 * Math.cos(61.7 * Math.PI / 180); return Math.sqrt(dx * dx + dy * dy); };
  var WN = function (ks) { return [ks.indexOf(12) >= 0 ? 'кронштейны' : '', ks.indexOf(6) >= 0 ? 'светильники' : '', ks.indexOf(5) >= 0 ? 'СИП' : ''].filter(Boolean).join(', '); };

  // ведомость: холст A4 альбомный, 10 px/мм
  function sheet(t, Q, ks, c, pg, pgN) {
    var u = 10, W = 2970, H = 2100, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'); try { if (typeof shdCtx == 'function') g = shdCtx(g); } catch (er) {}
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; g.textBaseline = 'alphabetic';
    var F = 'Arial, Helvetica, sans-serif', T = function (s, x, y, fz, b, al, col) { g.font = (b ? 'bold ' : '') + fz * u + 'px ' + F; g.textAlign = al || 'left'; g.fillStyle = col || '#111'; g.fillText(s, x, y); };
    T('Задание на ' + dmy(t.d1 || t.d2) + ' — ' + (t.name || ''), 12 * u, 16 * u, 7, 1);
    T('Ведомость: ' + WN(ks) + ' · опор ' + c.n + (pgN > 1 ? ' · лист ведомости ' + pg + ' из ' + pgN : '') + (t.note ? ' · ' + t.note : ''), 12 * u, 24 * u, 3.6, 0, 'left', '#444');
    // итог к развозке
    var Y = 30 * u, items = [];
    if (ks.indexOf(12) >= 0) { if (c.k1) items.push(['Кронштейн 1-рожковый', c.k1]); if (c.k90) items.push(['Кронштейн 2-рожк. 90°', c.k90]); if (c.k180) items.push(['Кронштейн 2-рожк. 180°', c.k180]); if (c.kx) items.push(['Кронштейн, тип не задан', c.kx]); }
    if (ks.indexOf(6) >= 0) items.push(['Светильники', c.lum]);
    g.fillStyle = '#eef2ff'; g.fillRect(12 * u, Y, W - 24 * u, 15 * u); g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.strokeRect(12 * u, Y, W - 24 * u, 15 * u);
    T('Привезти и установить:', 15 * u, Y + 9.5 * u, 4.2, 1);
    var x = 68 * u; items.forEach(function (it) { var s1 = it[0] + ' — ', s2 = it[1] + ' шт'; g.font = 4.2 * u + 'px ' + F; T(s1, x, Y + 9.5 * u, 4.2); var w1 = g.measureText(s1).width; T(s2, x + w1, Y + 9.5 * u, 4.6, 1); g.font = 'bold ' + 4.6 * u + 'px ' + F; x += w1 + g.measureText(s2).width + 9 * u; });
    if (!items.length) T('нет', x, Y + 9.5 * u, 4.2);
    // таблица в 3 блока
    Y += 22 * u;
    var cols = [['№', 8], ['Опора', 27], ['Кронштейн', 28], ['Свет.', 11], ['✓', 9]], bw = cols.reduce(function (a, c2) { return a + c2[1]; }, 0) * u, gap = (W - 24 * u - 3 * bw) / 2, rh = 7.2 * u, rows = Math.floor((H - Y - 14 * u) / rh) - 1;
    var R = Q.slice(0), off = (pg - 1) * rows * 3;
    for (var b = 0; b < 3; b++) {
      var bx = 12 * u + b * (bw + gap), part = R.slice(off + b * rows, off + (b + 1) * rows); if (!part.length) break;
      var xx = bx; g.fillStyle = '#dce6f1'; g.fillRect(bx, Y, bw, rh);
      cols.forEach(function (c2) { T(c2[0], xx + c2[1] * u / 2, Y + rh * .68, 3.3, 1, 'center'); xx += c2[1] * u; });
      var lastTp = null;
      part.forEach(function (p, i) {
        var y = Y + (i + 1) * rh, kd = wdone(p, 12), ld = wdone(p, 6), kn = ks.indexOf(12) >= 0 && !kd, ln = ks.indexOf(6) >= 0 && !ld, all = !(kn || ln || (ks.indexOf(5) >= 0 && !wdone(p, 5)));
        if (String(p.tp) != lastTp && i) { g.strokeStyle = '#334155'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx, y); g.lineTo(bx + bw, y); g.stroke(); }
        lastTp = String(p.tp);
        if (all) { g.fillStyle = '#f1f5f9'; g.fillRect(bx, y, bw, rh); }
        var vals = [String(off + b * rows + i + 1), pid(p), ks.indexOf(12) >= 0 ? (kd ? 'есть' : KTN[KT(p)]) : (KTN[KT(p)] || ''), ks.indexOf(6) >= 0 ? (ld ? 'есть' : String(+p.kr == 2 ? 2 : 1)) : '', all ? 'сделано' : ''];
        var cx = bx; vals.forEach(function (v, j) { var w = cols[j][1] * u; T(v, j == 1 || j == 2 ? cx + 1.5 * u : cx + w / 2, y + rh * .68, j == 4 && v ? 2.6 : 3.4, j == 1 || (j == 2 && !kd && KT(p) != 'k1') || (j == 3 && !ld && +p.kr == 2), j == 1 || j == 2 ? 'left' : 'center', all ? '#64748b' : '#111'); cx += w; });
      });
      g.strokeStyle = '#94a3b8'; g.lineWidth = 2; var nr = part.length + 1; for (var r = 0; r <= nr; r++) { g.beginPath(); g.moveTo(bx, Y + r * rh); g.lineTo(bx + bw, Y + r * rh); g.stroke(); }
      var cx2 = bx; cols.concat([['', 0]]).forEach(function (c2) { g.beginPath(); g.moveTo(cx2, Y); g.lineTo(cx2, Y + nr * rh); g.stroke(); cx2 += c2[1] * u; });
    }
    T('В столбцах «Кронштейн» и «Свет.» жирным — 2-рожковые кронштейны и 2 светильника на опоре. «есть» — уже установлено, везти не нужно. Порядок — по ТП и номерам опор. Сформировано ' + new Date().toLocaleString('ru-RU').slice(0, 17) + '.', 12 * u, H - 8 * u, 3, 0, 'left', '#555');
    return cv;
  }

  window.TKPDFGO = async function (t, st, btn) {
    var say = function (s) { if (st) st.textContent = s; };
    if (btn && btn.disabled) return;
    try {
      if (btn) btn.disabled = true;
      var U = new Map(P.map(function (p) { return [p.uid, p]; })), ks = (t.works || []).slice();
      var Q = (t.uids || []).map(function (u) { return U.get(u); }).filter(function (p) { return p && !p.x && !p.pp && !(typeof isG == 'function' && isG(p)); });
      if (!Q.length) { say('В задаче нет опор'); return; }
      Q.sort(function (a, b) { return nat(a.tp, b.tp) || (+a.n || 0) - (+b.n || 0) || nat(pid(a), pid(b)); });
      var day = t.d1 || t.d2 || '', c = count(Q, ks), sub = WN(ks) + ' · опор ' + Q.length + (t.note ? ' · ' + t.note : '');
      KMW.tsk = 'Задание на ' + dmy(day) + ': ' + (t.name || '');
      KMT.tsk = ['задание', 'Задание на ' + dmy(day) + ': ' + WN(ks) + ' — схема установки', 'Задание на ' + dmy(day), 'Задание'];
      var groups = {}; Q.forEach(function (p) { var k = String(p.tp); (groups[k] = groups[k] || []).push(p); });
      var GK = Object.keys(groups).sort(nat), B0 = bbox(Q), pages = [{ Q: Q, title: '', bb: B0 }];
      if (GK.length > 1 && mDist(B0) > 500) GK.forEach(function (k) { pages.push({ Q: groups[k], title: tpName(k), bb: bbox(groups[k]) }); });
      if (!window.jspdf) await loadScript('lib/jspdf.umd.min.js');
      var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
      for (var i = 0; i < pages.length; i++) {
        var pgx = pages[i], cc = count(pgx.Q, ks);
        TKP = { set: new Set(pgx.Q.map(function (p) { return p.uid; })), leg: legend(cc, ks) };
        KMW.tsk = 'Задание на ' + dmy(day) + ': ' + (pgx.title ? pgx.title + ' (лист ' + (i + 1) + ')' : (t.name || ''));
        say('Лист ' + (i + 1) + ' из ' + (pages.length + 1) + ': загружаю подложку…');
        var cv = await buildPlan({ only: pgx.Q, bb: pgx.bb, km: 'tsk', sub: pgx.title ? pgx.title + ' · опор ' + pgx.Q.length + ' · ' + WN(ks) + (t.note ? ' · ' + t.note : '') : sub, sheet: i + 1, sheets: pages.length, lab: true, bigk: true, gost: true, legend: true, uc: false, paper: 'A4', base: 'osm', max: 170,
          onp: function (a, b) { say('Лист ' + (i + 1) + ' из ' + (pages.length + 1) + ': подложка ' + a + '/' + b); } });
        if (i) doc.addPage('a4', 'landscape');
        doc.addImage(cv.toDataURL('image/jpeg', .88), 'JPEG', 0, 0, 297, 210);
      }
      var rows = Math.floor((2100 - 520 - 140) / 72) - 1, pgN = Math.max(1, Math.ceil(Q.length / (rows * 3)));
      for (var k = 1; k <= pgN; k++) { doc.addPage('a4', 'landscape'); doc.addImage(sheet(t, Q, ks, c, k, pgN).toDataURL('image/jpeg', .9), 'JPEG', 0, 0, 297, 210); }
      var fn = ('Задание ' + dmy(day) + ' — ' + (t.name || 'опоры')).replace(/[\\/:*?"<>|]/g, ' ').slice(0, 140) + '.pdf';
      doc.save(fn);
      say('Готово: ' + (pages.length + pgN) + ' лист(а), файл сохранён');
    } catch (er) { say('Ошибка: ' + (er && er.message || er)); console.warn(er); }
    finally { TKP = null; if (btn) btn.disabled = false; }
  };
})();
