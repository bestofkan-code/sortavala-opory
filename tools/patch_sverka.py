# -*- coding: utf-8 -*-
"""Режим «Сверка работ» (Иль, 18.12.2026). Колонка poles.sk jsonb.

sk = {op, kr, gz, cz, pz, tb, kp, c, d, e}
  op  опора установлена            1 есть / 0 нет
  kr  кронштейн на месте           '0' нет / '1' / '2-90' / '2-180'
  gz  подключено заземление (перемычка PEN)  1 / 0
  cz  установлен цоколь            1 / 0
  pz  повторное заземление         1 / 0 / 'n' не требуется
  tb  установлена табличка         1 / 0
  kp  колпачки на концах СИП       1 / 0 / 'n' не требуется
  c   комментарий, d дата, e кто сверил
Фото сверки — pole_photos, k = 900, kind = 'after'.
Новые виды работ: 23 «Подключено заземление (перемычка PEN)», 15 «Повторное заземление»,
24 «Колпачки на концах СИП». Расхождения с картой только показываются, отметки работ не меняются.

Применение: python3 tools/patch_sverka.py redaktor.html
"""
import sys
fn = sys.argv[1]
s = open(fn, encoding='utf-8').read()
if 'function swrMenu(' in s:
    print(fn, 'уже применён'); sys.exit()


def R(a, b, n=1):
    global s
    c = s.count(a)
    assert c == n, (c, a[:90])
    s = s.replace(a, b)


# ---- виды работ ----
R('[21, "Установлена табличка"], ',
  '[21, "Установлена табличка"], [23, "Подключено заземление (перемычка PEN)"], [15, "Повторное заземление"], [24, "Колпачки на концах СИП"], ')
R("15:'Повт. заземление',16:'Цоколь'}", "15:'Повт. заземление',16:'Цоколь',23:'Перемычка PEN',24:'Колпачки СИП'}")

# ---- данные: колонка sk ----
R("vf:p.vf||null};miss.forEach",
  "vf:p.vf||null,sk:p.sk?Object.fromEntries(Object.entries(p.sk).sort((a,b)=>a[0].length-b[0].length||(a[0]<b[0]?-1:1))):null};miss.forEach")
R("vf:r.vf||null,tp:r.tp,", "vf:r.vf||null,sk:r.sk||null,tp:r.tp,")
R("'sp','od','ar','vf'].filter", "'sp','od','ar','vf','sk'].filter")
R("var SF=['vf',", "var SF=['sk','vf',")

# ---- кнопка режима и панель ----
R('<button class="b" data-m="sp" style="border-color:#f59e0b">Совм. подвеска</button>',
  '<button class="b" data-m="sp" style="border-color:#f59e0b">Совм. подвеска</button><button class="b" data-m="sk" style="border-color:#ef4444">Сверка работ</button>')
R('<div id="spp" hidden>',
  '<div id="swrp" hidden><b>Сверка выполненных работ на месте</b><small style="display:block;margin:2px 0 4px">Нажмите на опору — откроется меню сверки: по каждому пункту «есть» или «нет», комментарий и фото. '
  'Кольцо на опоре: <span style="color:#9ca3af">серый пунктир</span> — не сверена, <span style="color:#f59e0b">жёлтое</span> — сверена не полностью, '
  '<span style="color:#22c55e">зелёное</span> — всё на месте, <span style="color:#ef4444">красное</span> — есть недоделки (цифра — сколько). '
  'Синяя точка — на месте есть, а на карте работа не отмечена. Отметки работ на карте сверка не меняет.</small>'
  '<div class="r"><select id="swrf" title="Какие опоры показывать"><option value="">все опоры</option><option value="no">не сверены</option><option value="part">сверены не полностью</option>'
  '<option value="bad">с недоделками</option><option value="ok">сверены, всё на месте</option><option value="unm">есть на месте, нет отметки на карте</option></select>'
  '<button id="swrx">Excel: сверка</button></div><div id="swrs"></div></div><div id="spp" hidden>')

# ---- клик по опоре, переключение режимов, повторное открытие ----
R("else if(mode=='sp')L.popup(PO()).setLatLng(m.getLatLng()).setContent(sqMenu(p)).openOn(map);",
  "else if(mode=='sp')L.popup(PO()).setLatLng(m.getLatLng()).setContent(sqMenu(p)).openOn(map);else if(mode=='sk')L.popup(PO()).setLatLng(m.getLatLng()).setContent(swrMenu(p)).openOn(map);")
R("$('spp').hidden=mode!='sp';", "$('spp').hidden=mode!='sp';$('swrp').hidden=mode!='sk';")
R("if((pm=='sp')!=(mode=='sp')){P.forEach(upd);numLabels()}if(mode=='sp')sqStats();",
  "if((pm=='sp')!=(mode=='sp')||(pm=='sk')!=(mode=='sk')){P.forEach(upd);numLabels()}if(mode=='sp')sqStats();if(mode=='sk')swrStats();")
R(".setContent(mode=='sp'?sqMenu(p):popup(p)).openOn(map)}",
  ".setContent(mode=='sp'?sqMenu(p):mode=='sk'?swrMenu(p):popup(p)).openOn(map)}")

# ---- значок, прозрачность, видимость ----
R("function sqOp(p){return mode=='sp'&&!p.js&&!sqHas(p)?.35:1}",
  "function sqOp(p){return mode=='sp'&&!p.js&&!sqHas(p)?.35:mode=='sk'&&!swrEl(p)?.3:1}")
R("function visB(p){return tpOk(p)&&sqVis(p)&&", "function visB(p){return tpOk(p)&&sqVis(p)&&swrVis(p)&&")
R("v+=vfBadge(p)+sqIco(p);return L.divIcon(", "v+=(mode=='sk'?'':vfBadge(p))+sqIco(p)+swrIco(p);return L.divIcon(")

# ---- фото сверки (k = 900) ----
R("(k==0||KSP.includes(k)?'<div class=\"phg\" style=\"grid-template-columns:1fr\">'",
  "(k==0||k==900||KSP.includes(k)?'<div class=\"phg\" style=\"grid-template-columns:1fr\">'")
R("k==0?'Фото опоры':'Подрезка крон — фото')", "k==900?'Фото недоделок (сверка)':k==0?'Фото опоры':'Подрезка крон — фото')")
R("y.k==0?' · фото опоры · '", "y.k==900?' · сверка работ · ':y.k==0?' · фото опоры · '")

# ---- строка в обычной карточке ----
R("${vfH(p)}\n<div class=\"wh\">", "${vfH(p)}${swrTxt(p)}\n<div class=\"wh\">")

# ---- CSS ----
R('ZA:0};</script>\n</head><body>',
  'ZA:0};</script>\n<style>#swrp{margin-top:6px;border:1px solid #ef4444;border-radius:8px;padding:6px 8px}#swrp[hidden]{display:none}#swrbar{height:8px;background:#ddd;border-radius:4px;overflow:hidden;margin:4px 0}#swrbar i{display:block;height:100%;background:#22c55e}.dk #swrbar{background:#262c3d}#swrs div{margin:2px 0;font-size:12px}#swrs table{margin:4px 0}#swrs .skl{max-height:220px;overflow:auto;margin-top:4px}#swrs .skl div{cursor:pointer;padding:2px 0;border-bottom:1px solid rgba(127,127,127,.2)}#swrs .skl div:hover{background:rgba(96,165,250,.15)}'
  '.sq.sk .sqh{color:#f87171}.sq.sk .sqr>span small{display:block;font-size:10.5px;color:#9aa3b5;margin-top:1px}.sq.sk .sqr>span small.bad{color:#f87171}.sq.sk .sqr>span small.unm{color:#60a5fa}.sq.sk .sqc button.on.no{background:#dc2626;border-color:#dc2626}.sq.sk .sqc button.on.na{background:#64748b;border-color:#64748b}.sq.sk .skall{width:100%;margin:6px 0 2px;height:32px;background:#166534;border-color:#16a34a;color:#fff}.sq.sk .phb{margin-top:6px}'
  '</style>\n</head><body>')

# ---- логика ----
JS = r"""
/* ---- режим «Сверка работ» (колонка poles.sk) ---- */
var SWRF='',SWRE={t:0,s:null};
const SWRI=[['op','Опора установлена',4],['kr','Кронштейн',12],['gz','Подключено заземление (перемычка PEN)',23],['cz','Установлен цоколь',16],['pz','Повторное заземление',15],['tb','Установлена табличка',21],['kp','Колпачки на концах СИП',24]];
const SWRK={'0':'нет','1':'1-рожк.','2-90':'2-р 90°','2-180':'2-р 180°','2':'2-р, угол?'};
function swrEl(p){return !p.x&&!p.pp&&!isG(p)}
function swrEnds(){if(SWRE.s&&Date.now()-SWRE.t<30000)return SWRE.s;const s=new Set();try{const C=sipCalc();C.ND.forEach(d=>{const p=d.p;if(p&&d.deg<=1&&!d.root&&!p.vk&&!p.x)s.add(p.uid)})}catch(e){}SWRE={t:Date.now(),s};return s}
function swrNeed(p,k){if(k=='pz')return !!p.g;if(k=='kp')return swrEnds().has(p.uid);return true}
function swrMapKr(p){const v=krv(p);return v||'0'}
function swrMapDone(p,k){if(k=='kr')return wdone(p,12);const it=SWRI.find(x=>x[0]==k);return it?wdone(p,it[2]):false}
function swrSt(p){const s=p.sk||{},r={no:[],ty:[],unm:[],n:0,need:0,has:!!p.sk};
 SWRI.forEach(([k,nm])=>{const v=s[k];if(k=='kr'){r.need++;if(v==null)return;r.n++;const mt=swrMapKr(p);if(v=='0'){if(mt!='0'||wdone(p,12))r.no.push(nm)}else{if(mt!='0'&&mt!='2'&&v!=mt)r.ty.push(nm+': на месте '+SWRK[v]+', на карте '+SWRK[mt]);if(!wdone(p,12))r.unm.push(nm)}return}
  const nd=swrNeed(p,k);if(nd)r.need++;if(v==null){return}if(nd||v!='n')r.n++;if(v===0)r.no.push(nm);else if(v===1&&!swrMapDone(p,k))r.unm.push(nm)});
 r.full=r.n>=r.need;r.bad=r.no.length+r.ty.length;return r}
function swrIco(p){if(mode!='sk'||!swrEl(p))return '';const r=swrSt(p);let v='';
 if(!r.has)v+='<circle r="14.6" fill="none" stroke="#9ca3af" stroke-width="2.6" stroke-dasharray="3 3"/>';
 else v+=`<circle r="14.6" fill="none" stroke="${r.bad?'#ef4444':r.full?'#22c55e':'#f59e0b'}" stroke-width="3.4"/>`;
 if(r.bad)v+=`<circle cx="12" cy="-12" r="6.6" fill="#dc2626" stroke="#fff" stroke-width="1.2"/><text x="12" y="-8.7" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">${r.bad}</text>`;
 if(r.unm.length)v+='<circle cx="-12" cy="-12" r="4.6" fill="#3b82f6" stroke="#fff" stroke-width="1.2"/>';return v}
function swrVis(p){if(mode!='sk')return true;if(!swrEl(p))return false;if(!SWRF)return true;const r=swrSt(p);
 if(SWRF=='no')return !r.has;if(SWRF=='part')return r.has&&!r.full;if(SWRF=='bad')return r.bad>0;if(SWRF=='ok')return r.has&&r.full&&!r.bad;if(SWRF=='unm')return r.unm.length>0;return true}
function swrTxt(p){if(!swrEl(p))return '';const s=p.sk;if(!s)return '';const r=swrSt(p),dt=s.d?s.d.split('-').reverse().join('.'):'';
 return `<div style="font-size:11.5px;margin:3px 0;color:${r.bad?'#f87171':r.full?'#4ade80':'#fbbf24'}">Сверка работ ${esc(dt)}${s.e?' · '+esc(s.e):''}: ${r.bad?'недоделки — '+esc(r.no.concat(r.ty).join('; ')):r.full?'всё на месте':'сверена не полностью'}${r.unm.length?' <span style="color:#60a5fa">· на карте не отмечено: '+esc(r.unm.join(', '))+'</span>':''}${s.c?' · '+esc(s.c):''}</div>`}
function swrMenu(p){const d=document.createElement('div');d.className='pp fix sq sk';d.dataset.uid=p.uid;
const R=()=>{const s=p.sk||{},on=(c,cl)=>c?' class="on'+(cl?' '+cl:'')+'"':'',dt=s.d?s.d.split('-').reverse().join('.'):'',st=swrSt(p);
 const hint=(k)=>{if(k=='kr'){const mt=swrMapKr(p),v=s.kr;const bad=v!=null&&((v=='0'&&(mt!='0'||wdone(p,12)))||(v!='0'&&mt!='0'&&mt!='2'&&v!=mt));const un=v!=null&&v!='0'&&!wdone(p,12);return `<small class="${bad?'bad':un?'unm':''}">на карте: ${SWRK[mt]}${mt!='0'?(wdone(p,12)?', установлен':', не отмечен'):''}</small>`}
  const md=swrMapDone(p,k),v=s[k],nd=swrNeed(p,k);let t='на карте: '+(md?'отмечено':'не отмечено');if(k=='pz')t+=p.g?' · по карте заземление есть':' · по карте заземления нет';if(k=='kp')t+=nd?' · конец линии СИП':' · не конец линии';
  return `<small class="${v===0?'bad':v===1&&!md?'unm':''}">${t}</small>`};
 const yn=(k)=>{const v=s[k],opt=(k=='pz'||k=='kp');return `<div class="sqc"><button data-k="${k}" data-v="1"${on(v===1)}>есть</button><button data-k="${k}" data-v="0"${on(v===0,'no')}>нет</button>${opt?`<button data-k="${k}" data-v="n"${on(v==='n','na')}>не нужно</button>`:''}</div>`};
 const kr=()=>`<div class="sqc">${['0','1','2-90','2-180'].map(x=>`<button data-k="kr" data-v="${x}"${on(s.kr===x,x=='0'?'no':'')}>${x=='0'?'нет':SWRK[x]}</button>`).join('')}</div>`;
 d.innerHTML=`<div class="pph"><div><b>${esc(p.id)}</b> <small>${esc(tpn(p.tp||'-'))} · ${tnm(p)}${p.x?' · <b style="color:#f87171">исключена</b>':''}${isG(p)?' · <b style="color:#f9a8d4">гравит. фундамент</b>':''}${p.pp?' · серая':''}</small></div>${p.ad?'<small style="display:block;color:#93c5fd">'+esc(p.ad)+'</small>':''}</div>
<div class="sqh">СВЕРКА ВЫПОЛНЕННЫХ РАБОТ</div>${swrEl(p)?'':'<div style="font-size:11.5px;color:#fbbf24;margin:3px 0">Опора не входит в сверку (исключена, серая или на гравитационном фундаменте). Отметить всё равно можно.</div>'}
${AUTH()?'':'<div style="font-size:11.5px;color:#f87171;margin:3px 0">Войдите в редактор, чтобы отметки ушли в общую базу.</div>'}
<button class="skall" data-all>✓ Всё на месте</button>
${SWRI.map(([k,nm],i)=>`<div class="sqr"><span><i>${i+1}.</i>${k=='kr'?'Тип кронштейна':nm}${hint(k)}</span>${k=='kr'?kr():yn(k)}</div>`).join('')}
<input type=text data-c value="${esc(s.c||'')}" placeholder="Комментарий: что не сделано, где, что нужно">
<div class="phb" data-skph></div>
<div class="sqf"><span>${p.sk?'Сверено '+dt+(s.e?' · '+esc(s.e):'')+(st.bad?' · <b style="color:#f87171">недоделок: '+st.bad+'</b>':st.full?' · <b style="color:#4ade80">всё на месте</b>':' · заполнено '+st.n+' из '+st.need):'Ещё не сверена'}</span><span>${p.sk?'<button data-clr>Очистить</button>':''}<button data-card>Обычный режим ▸</button></span></div>`;
 const done=()=>{PSEL=Date.now();upd(p);save();stats();mark(p);swrStats();R();const pu=map._popup;if(pu&&pu.getContent()===d)pu.update()},
 set=(ch)=>{const o=Object.assign({},p.sk||{},ch);Object.keys(o).forEach(k=>{if(o[k]==null||o[k]==='')delete o[k]});delete o.d;delete o.e;if(Object.keys(o).length){o.d=LD();if(WHO)o.e=WHO;p.sk=o}else p.sk=null;done()};
 d.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;let v=b.dataset.v;if(k!='kr'&&v!='n')v=+v;set({[k]:s[k]===v?null:v})});
 d.querySelector('[data-all]').onclick=()=>{const mt=swrMapKr(p),o={op:1,gz:1,cz:1,tb:1,pz:swrNeed(p,'pz')?1:'n',kp:swrNeed(p,'kp')?1:'n'};if(mt!='0'&&mt!='2')o.kr=mt;else if(s.kr==null&&mt=='2')toast('Тип кронштейна выберите вручную: на карте не указан угол');set(o)};
 d.querySelector('[data-c]').onchange=e=>set({c:e.target.value.trim()||null});
 const c=d.querySelector('[data-clr]');if(c)c.onclick=()=>{if(!confirm('Очистить сверку работ у опоры '+p.id+'? Фото останутся.'))return;p.sk=null;done()};
 d.querySelector('[data-card]').onclick=()=>sqGo('view');
 const ph=d.querySelector('[data-skph]');try{ppBlock(ph,p,900,()=>true);ph._r&&ph._r()}catch(e){ph.hidden=true}};
R();return d}
function swrStats(){const e=$('swrs');if(!e||$('swrp').hidden)return;const E=P.filter(p=>tpOk(p)&&swrEl(p)),S=E.map(p=>[p,swrSt(p)]),H=S.filter(x=>x[1].has),F=H.filter(x=>x[1].full),B=H.filter(x=>x[1].bad),U=H.filter(x=>x[1].unm.length),pc=E.length?Math.round(H.length/E.length*100):0;
 const byI=SWRI.map(([k,nm])=>{let no=0,un=0;H.forEach(([p,r])=>{const v=(p.sk||{})[k];if(k=='kr'){if(r.no.includes(nm)||r.ty.some(t=>t.startsWith(nm)))no++}else if(v===0)no++;if(r.unm.includes(nm))un++});return[nm,no,un]});
 e.innerHTML=`<div>Сверено <b>${H.length}</b> из <b>${E.length}</b> опор (${pc}%) · полностью <b>${F.length}</b></div><div id="swrbar"><i style="width:${pc}%"></i></div>`
  +`<div>С недоделками: <b style="color:#f87171">${B.length}</b> опор · есть на месте, а на карте не отмечено: <b style="color:#60a5fa">${U.length}</b></div>`
  +(H.length?`<table><tr><th>Пункт</th><th>нет</th><th title="Есть на месте, на карте не отмечено">не отм.</th></tr>${byI.map(r=>`<tr><td>${r[0]}</td><td style="color:${r[1]?'#f87171':''}">${r[1]}</td><td style="color:${r[2]?'#60a5fa':''}">${r[2]}</td></tr>`).join('')}</table>`:'')
  +(B.length?`<div><b>Недоделки</b> <small>(нажмите — карта покажет опору)</small></div><div class="skl">${B.sort((a,b)=>String(a[0].id).localeCompare(String(b[0].id),'ru',{numeric:true})).map(([p,r])=>`<div data-sku="${p.uid}"><b>${esc(p.id)}</b> — ${esc(r.no.concat(r.ty).join('; '))}${p.sk.c?' <small>· '+esc(p.sk.c)+'</small>':''}</div>`).join('')}</div>`:'');
 e.querySelectorAll('[data-sku]').forEach(x=>x.onclick=()=>{const p=P.find(o=>o.uid==x.dataset.sku),m=p&&mk.get(p);if(!m)return;map.setView(m.getLatLng(),Math.max(map.getZoom(),18));setTimeout(()=>L.popup(PO()).setLatLng(m.getLatLng()).setContent(swrMenu(p)).openOn(map),250)})}
function swrXl(){const E=P.filter(p=>tpOk(p)&&swrEl(p)).sort((a,b)=>String(a.id).localeCompare(String(b.id),'ru',{numeric:true})),wb=XLSX.utils.book_new(),yn=v=>v===1?'есть':v===0?'НЕТ':v==='n'?'не нужно':'';
 const A=[['Опора','ТП','Адрес','Пункт','На месте','На карте','Комментарий','Кто сверил','Дата','Фото сверки','Широта','Долгота']];
 E.forEach(p=>{if(!p.sk)return;const s=p.sk,r=swrSt(p);SWRI.forEach(([k,nm])=>{const v=s[k];let place,mp,bad=false,un=false;
  if(k=='kr'){if(v==null)return;place=SWRK[v];const mt=swrMapKr(p);mp=SWRK[mt]+(mt!='0'?(wdone(p,12)?', установлен':', не отмечен'):'');bad=r.no.includes(nm)||r.ty.some(t=>t.startsWith(nm));un=r.unm.includes(nm)}
  else{place=yn(v);mp=swrMapDone(p,k)?'отмечено':'не отмечено';bad=v===0;un=r.unm.includes(nm)}
  if(bad||un)A.push([p.id,tpn(p.tp||''),p.ad||'',(bad?'НЕДОДЕЛКА: ':'не отмечено на карте: ')+nm,place,mp,s.c||'',s.e||'',s.d||'',ppN(p.uid,900),+p.lat.toFixed(6),+p.lon.toFixed(6)])})});
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(A),'Недоделки и расхождения');
 const B=[['Опора','ТП','Сверена','Кто','Дата',...SWRI.map(x=>x[0]=='kr'?'Кронштейн (на месте)':x[1]),'Кронштейн по карте','Недоделок','Комментарий','Фото']];
 E.forEach(p=>{const s=p.sk||{},r=swrSt(p);B.push([p.id,tpn(p.tp||''),p.sk?(r.full?'полностью':'частично'):'нет',s.e||'',s.d||'',...SWRI.map(([k])=>k=='kr'?(s.kr!=null?SWRK[s.kr]:''):yn(s[k])),SWRK[swrMapKr(p)],r.bad||'',s.c||'',ppN(p.uid,900)||''])});
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(B),'Сверка по опорам');
 const H=E.filter(p=>p.sk),C=[['Показатель','Значение'],['Опор в сверке',E.length],['Сверено',H.length],['Сверено полностью',H.filter(p=>swrSt(p).full).length],['С недоделками',H.filter(p=>swrSt(p).bad).length],...SWRI.map(([k,nm])=>['Нет: '+nm,H.filter(p=>{const r=swrSt(p);return k=='kr'?(r.no.includes(nm)||r.ty.some(t=>t.startsWith(nm))):p.sk[k]===0}).length])];
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(C),'Сводка');
 XLSX.writeFile(wb,'Сверка_работ_Сортавала_'+LD()+'.xlsx')}
setTimeout(()=>{const f=$('swrf');if(f)f.onchange=()=>{SWRF=f.value;P.forEach(upd);swrStats()};const x=$('swrx');if(x)x.onclick=swrXl},0);
"""
R("function sqGo(m){", JS + "function sqGo(m){")

open(fn, 'w', encoding='utf-8').write(s)
print(fn, 'ok')
