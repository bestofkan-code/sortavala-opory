# -*- coding: utf-8 -*-
"""Сверка работ: компактное меню опоры в стиле основной карты + копирование координат (Иль, 20.12.2026).
Пункты — плитки в 2 колонки. Нажатие по кругу: есть → нет → (не нужно) → не проверен.
Если по карте пункт не нужен, первое нажатие ставит «не нужно».
Кронштейн — одна строка из 4 кнопок. Фото — по кнопке «Фото» (раскрыто, если фото уже есть).
Применяется к redaktor.html один раз, после patch_sverka.py и patch_sverka_sip.py."""
import sys, pathlib
f = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'redaktor.html')
s = f.read_text(encoding='utf-8')
if 'swrMenu: компактное' in s:
    print('уже применён'); sys.exit(0)
i = s.index('function swrMenu(p){'); j = s.index('function swrStats(){')

NEW = r"""/* swrMenu: компактное меню сверки (Иль, 20.12.2026) */
const SWRS={op:'Опора',gz:'Перемычка',cz:'Цоколь',pz:'Повт. заземл.',tb:'Табличка',kp:'Колпачки СИП',ss:'СИП–СИП',pv:'Подвеска',pr:'Проколы свет.'};
function swrMenu(p){const d=document.createElement('div');d.className='pp fix sq sk skc';d.dataset.uid=p.uid;let PH=null;
const R=()=>{const s=p.sk||{},dt=s.d?s.d.split('-').reverse().join('.'):'',st=swrSt(p),mt=swrMapKr(p);if(PH==null)PH=!!ppN(p.uid,900);
 const krBad=s.kr!=null&&((s.kr=='0'&&(mt!='0'||wdone(p,12)))||(s.kr!='0'&&mt!='0'&&mt!='2'&&s.kr!=mt)),krUn=s.kr!=null&&s.kr!='0'&&!wdone(p,12);
 const tile=([k,nm,w])=>{const v=s[k],nd=swrNeed(p,k),md=swrMapDone(p,k),cmp=w!=null;
  const cl=v===1?'y':v===0?'n':v==='n'?'na':'';const ic=v===1?'✓':v===0?'✕':v==='n'?'–':'';
  let tt=nm+'. ';if(cmp)tt+=(k=='pv'?'СИП на карте: ':'На карте: ')+(md?'отмечено':'не отмечено')+'. ';if(!nd)tt+='По карте не требуется. ';if(k=='ss')tt+=nd?'По карте СИП на опоре ответвление. ':'';
  const un=v===1&&cmp&&!md;
  return `<button type="button" class="swt ${cl}${nd?'':' nn'}${un?' un':''}" data-k="${k}" title="${esc(tt)}"><i>${ic}</i><span>${SWRS[k]||nm}</span>${cmp?`<b class="mp${md?' on':''}" title="${md?'отмечено на карте':'на карте не отмечено'}"></b>`:''}</button>`};
 d.innerHTML=`<div class="pph"><div><b>${esc(p.id)}</b> <small>${esc(tpn(p.tp||'-'))} · ${tnm(p)}${p.x?' · <b style="color:#f87171">исключена</b>':''}${isG(p)?' · <b style="color:#f9a8d4">гравит.</b>':''}${p.pp?' · серая':''}</small></div>${p.ad?'<small style="display:block;color:#93c5fd">'+esc(p.ad)+'</small>':''}</div>
${ycoH(p,true)}
${swrEl(p)?'':'<div class="skw">Опора не входит в сверку (исключена, серая или на гравит. фундаменте). Отметить всё равно можно.</div>'}
${AUTH()?'':'<div class="skw" style="color:#f87171">Войдите в редактор, чтобы отметки ушли в общую базу.</div>'}
<div class="skt"><span class="sqh">СВЕРКА РАБОТ</span><button class="skall" data-all type="button">✓ Всё на месте</button></div>
<div class="skkr"><span>Кронштейн <small class="${krBad?'bad':krUn?'unm':''}">карта: ${SWRK[mt]}${mt!='0'?(wdone(p,12)?', уст.':', не отм.'):''}</small></span><div class="sqc">${['0','1','2-90','2-180'].map(x=>`<button type="button" data-kr="${x}" class="${s.kr===x?'on'+(x=='0'||krBad?' no':''):''}">${x=='0'?'нет':x=='1'?'1р':x=='2-90'?'2р 90°':'2р 180°'}</button>`).join('')}</div></div>
<div class="swg">${SWRI.filter(x=>x[0]!='kr').map(tile).join('')}</div>
<div class="skl2">Нажатие: есть → нет → не нужно → сброс. Точка: <b class="mp on"></b> на карте отмечено, <b class="mp"></b> нет. Бледные — по карте не требуются.</div>
<input type=text data-c value="${esc(s.c||'')}" placeholder="Комментарий: что не сделано, где">
<div class="phb" data-skph></div>
<div class="sqf"><span>${p.sk?dt+(s.e?' · '+esc(s.e):'')+(st.bad?' · <b style="color:#f87171">недоделок: '+st.bad+'</b>':st.full?' · <b style="color:#4ade80">всё на месте</b>':' · '+st.n+' из '+st.need):'Ещё не сверена'}</span><span><button type="button" data-ph>📷 Фото${ppN(p.uid,900)?' '+ppN(p.uid,900):''}</button>${p.sk?'<button type="button" data-clr>Очистить</button>':''}<button type="button" data-card>Обычный ▸</button></span></div>`;
 const done=()=>{PSEL=Date.now();upd(p);save();stats();mark(p);swrStats();R();const pu=map._popup;if(pu&&pu.getContent()===d)pu.update()},
 set=(ch)=>{const o=Object.assign({},p.sk||{},ch);Object.keys(o).forEach(k=>{if(o[k]==null||o[k]==='')delete o[k]});delete o.d;delete o.e;if(Object.keys(o).length){o.d=LD();if(WHO)o.e=WHO;p.sk=o}else p.sk=null;done()};
 d.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=s[k],opt=SWRO.includes(k),nd=swrNeed(p,k);
  const cyc=opt?(nd?[undefined,1,0,'n']:[undefined,'n',1,0]):[undefined,1,0];let i=cyc.indexOf(v);if(i<0)i=0;const nv=cyc[(i+1)%cyc.length];set({[k]:nv===undefined?null:nv})});
 d.querySelectorAll('[data-kr]').forEach(b=>b.onclick=()=>{const v=b.dataset.kr;set({kr:s.kr===v?null:v})});
 d.querySelector('[data-all]').onclick=()=>{const o={op:1,gz:1,cz:1,tb:1,pr:1};SWRO.forEach(k=>o[k]=swrNeed(p,k)?1:'n');if(mt!='0'&&mt!='2')o.kr=mt;else if(s.kr==null&&mt=='2')toast('Тип кронштейна выберите вручную: на карте не указан угол');set(o)};
 d.querySelector('[data-c]').onchange=e=>set({c:e.target.value.trim()||null});
 const c=d.querySelector('[data-clr]');if(c)c.onclick=()=>{if(!confirm('Очистить сверку работ у опоры '+p.id+'? Фото останутся.'))return;p.sk=null;done()};
 d.querySelector('[data-card]').onclick=()=>sqGo('view');
 d.querySelector('[data-ph]').onclick=()=>{PH=!PH;R();const pu=map._popup;if(pu&&pu.getContent()===d)pu.update()};
 const ph=d.querySelector('[data-skph]');try{ppBlock(ph,p,900,()=>PH);ph._r&&ph._r()}catch(e){ph.hidden=true}};
R();return d}
document.head.insertAdjacentHTML('beforeend',`<style>
.sq.skc .pph small{font-size:11px}
.sq.skc .yco{margin:2px 0 3px}
.sq.skc .skw{font-size:11px;color:#fbbf24;margin:2px 0}
.sq.skc .skt{display:flex;align-items:center;gap:8px;margin:4px 0 4px}
.sq.skc .skt .sqh{margin:0;flex:none}
.sq.skc .skall{flex:1;width:auto;margin:0;height:30px;font-size:12.5px}
.sq.skc .skkr{display:flex;flex-direction:column;gap:3px;margin:2px 0 5px}
.sq.skc .skkr>span{font-size:12px}
.sq.skc .skkr small{font-size:10.5px;color:#9aa3b5;margin-left:4px}
.sq.skc .skkr small.bad{color:#f87171}.sq.skc .skkr small.unm{color:#60a5fa}
.sq.skc .skkr .sqc{margin:0;display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.sq.skc .skkr .sqc button{height:30px;padding:0 4px;font-size:12px}
.sq.skc .swg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
.sq.skc .swt{display:flex;align-items:center;gap:6px;height:32px;margin:0;padding:0 7px 0 6px;border-radius:8px;border:1px solid #2c3346;background:#0f121a;color:#c3cad8;font:500 12px Commissioner,system-ui,sans-serif;box-shadow:none;text-align:left;min-width:0;cursor:pointer}
.sq.skc .swt i{flex:none;width:16px;height:16px;border-radius:5px;border:1.5px solid #4b5468;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:11px;font-weight:700;box-sizing:border-box;color:transparent}
.sq.skc .swt span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.01em}
.sq.skc .swt.y{border-color:#2f6f45;background:#14301f;color:#d1fae5}.sq.skc .swt.y i{background:#22c55e;border-color:#22c55e;color:#06210f}
.sq.skc .swt.n{border-color:#7f1d1d;background:#2a1215;color:#fecaca}.sq.skc .swt.n i{background:#dc2626;border-color:#dc2626;color:#fff}
.sq.skc .swt.na{color:#8b93a5}.sq.skc .swt.na i{background:#475569;border-color:#475569;color:#e2e8f0}
.sq.skc .swt.nn:not(.y):not(.n){opacity:.55}
.sq.skc .swt.un{box-shadow:inset 0 0 0 1px #3b82f6}
.sq.skc .mp{flex:none;display:inline-block;width:7px;height:7px;border-radius:50%;border:1.5px solid #6b7590;box-sizing:border-box;vertical-align:middle}
.sq.skc .mp.on{background:#60a5fa;border-color:#60a5fa}
.sq.skc .skl2{font-size:10px;color:#6b7590;margin:4px 0 0;line-height:1.3}
.sq.skc input[type=text]{margin:5px 0 0;height:30px;font-size:12px}
.sq.skc .sqf{margin-top:5px;flex-wrap:wrap}
.sq.skc .sqf>span:last-child{display:flex;gap:4px;margin-left:auto}
.sq.skc .sqf button{margin:0;height:28px;padding:0 8px;font-size:11.5px}
</style>`);
"""
s = s[:i] + NEW + s[j:]
f.write_text(s, encoding='utf-8')
print('ok')
