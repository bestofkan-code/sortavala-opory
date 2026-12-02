import sys,re
NEWR=r""" const AR=new Map(),arm=p=>{if(AR.has(p.uid))return AR.get(p.uid);let v={h:0,a:0,s:0,pc:0};try{if(wdone(p,5)){const r=p.ar;if(r&&(r.h||r.a||r.pc||('s' in r))){const q=arV(p);v={h:q.h||0,a:q.a||0,s:q.s||0,pc:q.pc||0}}else{const q=arPlan(p);v={h:q.h||0,a:q.a||0,s:q.a?0:1,pc:q.pc||0}}}}catch(e){}AR.set(p.uid,v);return v};
 const sm=(u,f)=>U[u].reduce((a,p)=>a+(f(p)||0),0),con=p=>wdone(p,6)&&wdone(p,5),VV=(typeof SIPN!='undefined'&&SIPN.vvg)||4.5,r2=v=>Math.round(v*100)/100;
 const R=[['#','Закладные детали фундамента'],
  ['ЗФ-0,219-2,5 (стандартная)','шт',u=>c(u,p=>wdone(p,2)&&p.t!='A'),342,60],['ЗФ-0,273-2,5 (анкерная)','шт',u=>c(u,p=>wdone(p,2)&&p.t=='A'),116,74],['Закладные, всего','шт',u=>c(u,p=>wdone(p,2)),458,134],
  ['Щебень','м³',u=>r2(c(u,p=>wdone(p,2))*0.04),18.32,5.36],['Бетонирование','м³',u=>r2(sm(u,p=>wdone(p,3)?(p.t=='A'?0.445:0.448):0)),204.83,59.81],
  ['#','Опоры'],
  ['СФГ-400(90)-8','шт',u=>c(u,p=>p.done&&p.t!='A'&&+p.h!=9),342,55],['СФГ-700(90)-8','шт',u=>c(u,p=>p.done&&p.t=='A'&&+p.h!=9),116,67],['СФГ-400(90)-9','шт',u=>c(u,p=>p.done&&p.t!='A'&&+p.h==9),0,5],['СФГ-700(90)-9','шт',u=>c(u,p=>p.done&&p.t=='A'&&+p.h==9),0,7],
  ['#','Кронштейны'],
  ['1.К1-1,5-1,5-Ф4-ц (1-рожк.)','шт',u=>c(u,p=>wdone(p,12)&&+p.kr==1),306,47],['1.К2-1,5-1,5-/90-Ф4-ц','шт',u=>c(u,p=>wdone(p,12)&&+p.kr==2&&+p.ka==90),47,3],['1.К2-1,5-1,5-/180-Ф4-ц','шт',u=>c(u,p=>wdone(p,12)&&+p.kr==2&&+p.ka!=90),105,84],
  ['#','Светильники, СИП и арматура'],
  ['Светильники','шт',lm,610,221],['СИП-4 4×25','м',u=>Math.round(SL[u]),14211.73,3911.87],
  ['Лента бандажная','м',u=>r2(sm(u,p=>arm(p).h*1.7)),979,340],['Скрепа-бугель','шт',u=>sm(u,p=>arm(p).h*2),1152,400],
  ['Зажим анкерный','шт',u=>sm(u,p=>arm(p).a),292,142],['Зажим поддерживающий','шт',u=>sm(u,p=>arm(p).s),284,58],['Крюк','шт',u=>sm(u,p=>arm(p).h),576,200],
  ['Ответвительный зажим CT 16 P 16-95/1,5-16','шт',u=>sm(u,p=>con(p)?lumI(p)*3+1:0),2288,797],
  ['ВВГнг(A)-LS 3×1,5','м',u=>r2(lm(u)*VV),2745,994.5],['ПуГВнг(А)-LS 1×6','м',u=>c(u,con),458,134],
  ['Муфта кабельная переходная 4ПКТп(б)(СИП)-1-16/25(Б)','шт',null,10,5],['Колпачок изолирующий','шт',null,304,108],
  ['Наконечник НКИ 6.0-10','шт',u=>c(u,con),458,134],['Болт M10×25 с шайбами','шт',u=>c(u,con),458,134],
  ['Зажим ответвительный прокалывающий 16-95/16-95','шт',u=>sm(u,p=>arm(p).pc),168,68],
  ['#','Прочее'],
  ['Цоколь','шт',u=>c(u,p=>wdone(p,16)),458,134],['Демонтаж опор','шт',u=>c(u,p=>wdone(p,8)),264,128],['Разработка котлованов для заземления','шт',u=>c(u,p=>wdone(p,11)),61,31]];
"""
NEWROWS=r"""  +R.map(r=>{if(r[0]=='#')return `<tr><td colspan="4" style="padding:6px 4px 2px;font-weight:700;opacity:.85;border-top:1px solid rgba(127,127,127,.35)">${r[1]}</td></tr>`;const [nm,un,fn,s1,s2]=r;const nmc=`<td style="padding:2px 4px">${nm}${un!='шт'?` <small style="opacity:.65">${un}</small>`:''}</td>`;if(!fn){const na=T=>`<td style="padding:2px 3px;text-align:right;white-space:nowrap"><span style="opacity:.65">— / ${T.toLocaleString('ru-RU')}</span><br><small style="opacity:.6">не ведётся</small></td>`;return `<tr style="border-top:1px solid rgba(127,127,127,.25)">${nmc}${na(s1)}${na(s2)}${na(Math.round((s1+s2)*100)/100).replace('<td style="','<td style="background:rgba(127,127,127,.14);')}</tr>`}const v1=fn(1),v2=fn(2);return `<tr style="border-top:1px solid rgba(127,127,127,.25)">${nmc}${cell(v1,s1)}${cell(v2,s2)}${cell(Math.round((v1+v2)*100)/100,Math.round((s1+s2)*100)/100).replace('<td style="','<td style="background:rgba(127,127,127,.14);')}</tr>`}).join('')+`</table></div>`"""
for fn in sys.argv[1:]:
  s=open(fn,encoding='utf-8').read()
  i=s.index(" const R=[['Котлованы (бурение)'");j=s.index(" const pc=(v,T)=>",i)
  s=s[:i]+NEWR+s[j:]
  a="  +R.map(([nm,fn,k])=>"
  i=s.index(a);j=s.index("+`</table></div>`",i)+len("+`</table></div>`")
  s=s[:i]+NEWROWS+s[j:]
  # cell: T may be 0 -> handle over when T==0 and v==0
  a="const cell=(v,T)=>{const over=v>T,"
  assert s.count(a)==1;s=s.replace(a,"const cell=(v,T)=>{const over=v>T+1e-9,")
  s=s.replace("Красным — больше сметы («+N к смете»);","Красным — больше сметы («+N к смете»). Факт: закладные, бетон, опоры, кронштейны, светильники, СИП, цоколи, демонтаж, заземление — по отметкам на карте; арматура СИП — по отметкам бригады, где их нет — по расчёту СИП-карты; лента 1,7 м и 2 скрепы на крюк; CT 16 — 3 на светильник + 1 на опору, ПуГВ, НКИ и болт — на опору, где светильник подключён к СИП; ВВГ — '+VV+' м на светильник; щебень 0,04 м³ на закладную, бетон 0,448 / 0,445 м³ на стандартную / анкерную опору; муфты и колпачки на карте не ведутся.")
  open(fn,'w',encoding='utf-8').write(s);print(fn,'ok')
