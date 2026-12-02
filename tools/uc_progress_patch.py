import sys
FN=r'''var UCX=false;
function hwUcH(A){if(!BOSS)return '';
 if(!window.UCXL){window.UCXL=1;try{$('st').addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('ucx'))UCX=e.target.open},true)}catch(e){}}
 const SM={1:{op:449,k1:230,k2:219,lum:668,sip:12150,gz:47},2:{op:143,k1:123,k2:20,lum:163,sip:4514.2,gz:45}},U={1:[],2:[]};
 A.forEach(p=>U[ucOf(p)==2?2:1].push(p));
 const SL={1:0,2:0};try{const C=sipCalc(),ok=p=>!p.x&&wdone(p,5);C.ED.forEach(x=>{if(ok(x.a)&&ok(x.b))SL[ucOf(x.a)==2?2:1]+=x.len});(C.S2X||[]).forEach(z=>{if(z.done)SL[2]+=z.len})}catch(e){}
 const c=(u,f)=>U[u].filter(f).length,lm=u=>U[u].reduce((a,p)=>a+lumI(p),0);
 const R=[['Котлованы (бурение)',u=>c(u,p=>wdone(p,1)),'op'],['Закладные',u=>c(u,p=>wdone(p,2)),'op'],['Забетонировано',u=>c(u,p=>wdone(p,3)),'op'],['Опоры установлены',u=>c(u,p=>p.done),'op'],['Цоколи',u=>c(u,p=>wdone(p,16)),'op'],
  ['Кронштейны 1-рожк.',u=>c(u,p=>wdone(p,12)&&+p.kr==1),'k1'],['Кронштейны 2-рожк.',u=>c(u,p=>wdone(p,12)&&+p.kr==2),'k2'],['Светильники',lm,'lum'],['СИП, м',u=>Math.round(SL[u]/10)*10,'sip'],['Котлованы заземления',u=>c(u,p=>wdone(p,11)),'gz']];
 const pc=(v,T)=>T?Math.min(100,v/T*100):0,f1=v=>(Math.round(v*10)/10).toLocaleString('ru-RU');
 const tot=u=>{const S=SM[u],it=[pc(c(u,p=>wdone(p,1)),S.op),pc(c(u,p=>wdone(p,2)),S.op),pc(c(u,p=>wdone(p,3)),S.op),pc(c(u,p=>p.done),S.op),pc(c(u,p=>wdone(p,12)),S.k1+S.k2),pc(lm(u),S.lum),pc(SL[u],S.sip)];return it.reduce((a,x)=>a+x,0)/it.length};
 const t1=tot(1),t2=tot(2);
 const cell=(v,T)=>{const over=v>T,p=T?Math.round(v/T*1000)/10:0;return `<td style="padding:2px 4px;text-align:right;white-space:nowrap"><b style="color:${over?'#ef4444':'inherit'}">${v.toLocaleString('ru-RU')}</b><span style="opacity:.65"> / ${T.toLocaleString('ru-RU')}</span><br><small style="opacity:.75;color:${over?'#ef4444':'inherit'}">${over?'больше сметы на '+(Math.round((v-T)*10)/10).toLocaleString('ru-RU'):p.toLocaleString('ru-RU')+'%'}</small></td>`};
 const bar=(v,col)=>`<div style="height:6px;background:rgba(127,127,127,.25);border-radius:3px;overflow:hidden;margin:2px 0 4px"><i style="display:block;height:100%;width:${Math.min(100,v)}%;background:${col}"></i></div>`;
 return `<details class="ucx" ${UCX?'open':''} style="padding:6px 9px;margin:-2px 0 8px;border:1px solid rgba(124,58,237,.6);border-radius:6px;background:rgba(124,58,237,.08)"><summary style="cursor:pointer;font-size:12.5px"><b>Выполнение по участкам</b> <span style="opacity:.85">· уч. 1 — <b style="color:#60a5fa">${f1(t1)}%</b> · уч. 2 — <b style="color:#fb923c">${f1(t2)}%</b></span></summary>`
  +`<div style="margin-top:5px;font-size:11.5px"><div style="display:flex;justify-content:space-between"><span>Участок 1 <small style="opacity:.7">(${U[1].length} оп. на карте)</small></span><b>${f1(t1)}%</b></div>${bar(t1,'#3b82f6')}<div style="display:flex;justify-content:space-between"><span>Участок 2 <small style="opacity:.7">(${U[2].length} оп. на карте, из них «у2» — ${U[2].filter(p=>UCOV.has(p.uid)).length})</small></span><b>${f1(t2)}%</b></div>${bar(t2,'#f97316')}`
  +`<table style="width:100%;border-collapse:collapse;margin-top:4px"><tr style="opacity:.8"><th style="text-align:left;font-weight:600;padding:2px 4px">Работа</th><th style="text-align:right;font-weight:600;padding:2px 4px;color:#60a5fa">Участок 1<br><small style="font-weight:400">сделано / смета</small></th><th style="text-align:right;font-weight:600;padding:2px 4px;color:#fb923c">Участок 2<br><small style="font-weight:400">сделано / смета</small></th></tr>`
  +R.map(([nm,fn,k])=>`<tr style="border-top:1px solid rgba(127,127,127,.25)"><td style="padding:2px 4px">${nm}</td>${cell(fn(1),SM[1][k])}${cell(fn(2),SM[2][k])}</tr>`).join('')+`</table>`
  +`<small style="display:block;margin-top:4px;opacity:.7">Участки — как на карте: участок 2 — ТП №22, №29, №89, №90, №97 и опоры «у2». Смета — количества по участкам из сметы контракта. Красным — больше сметы; в отчёте КС перебор участка 1 переносится в участок 2. Процент участка — среднее по 7 видам: котлованы, закладные, бетон, опоры, кронштейны, светильники, СИП.</small></div></details>`}
'''
for fn in sys.argv[1:]:
  s=open(fn,encoding='utf-8').read()
  if 'function hwUcH' in s: print(fn,'already');continue
  a="return (()=>{try{return hwAllH(A)}catch(e){return ''}})()+"
  if s.count(a)!=1: print(fn,'skip',s.count(a));continue
  s=s.replace(a,"return (()=>{try{return hwAllH(A)}catch(e){return ''}})()+(()=>{try{return hwUcH(A)}catch(e){return ''}})()+")
  b="function stats(){"
  assert s.count(b)==1,fn
  s=s.replace(b,FN+b)
  open(fn,'w',encoding='utf-8').write(s);print(fn,'ok')
