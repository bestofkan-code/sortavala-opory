# Кронирование под СИП: работы 19 (наши) и 20 (бригада), фото k=19/20 одной лентой, 2 фото = 1 дерево.
# Больше двух фото на опору — лишние пары автоматически уходят на соседние опоры по линии СИП, там же ставится отметка работы. (Иль)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def R(a, b, n=1):
    global s
    assert s.count(a) == n, (p, a[:90], s.count(a)); s = s.replace(a, b)
def O(a, b):
    global s
    if s.count(a) == 1: s = s.replace(a, b)
crew = 'CW=[14,11,12,5,6]' in s

R('[14, "Подрезка крон (бригада)"], [13, "Вывоз отходов"]]',
  '[14, "Подрезка крон (бригада)"], [19, "Кронирование под СИП"], [20, "Кронирование под СИП (бригада)"], [13, "Вывоз отходов"]]')
R(",13:'Вывоз отходов'", (",19:'Кронир. СИП (наше)',20:'Кронир. под СИП'" if crew else ",19:'Кронир. СИП',20:'Кронир. СИП (бриг.)'") + ",13:'Вывоз отходов'")

# --- карточка редактора ---
R('${k==9||k==14?`<button class="wph" data-wph=${k} title="Фото до и после">${ppIco}${ppN(p.uid,k)||\'\'}</button>`:\'\'}',
  '${k==9||k==14||KSP.includes(k)?`<button class="wph" data-wph=${k} title="${KSP.includes(k)?\'Фото кронирования: 2 на дерево\':\'Фото до и после\'}">${ppIco}${ppN(p.uid,k)||\'\'}</button>`:\'\'}')
R('<div class="phb" data-phb2 hidden></div>', '<div class="phb" data-phb2 hidden></div><div class="phb" data-phb19 hidden></div><div class="phb" data-phb20 hidden></div>')
R('if(k==14)setTimeout(()=>phb2._r(),0);sync2();',
  "if(k==14)setTimeout(()=>phb2._r(),0);if(KSP.includes(k)){PHK[k]=wdone(p,k);setTimeout(()=>phk[k]._r(),0);if(wdone(p,k)&&!ppN(p.uid,k))toast('Кронирование под СИП: добавьте фото — 2 на дерево')}sync2();")
R("if(wp.dataset.wph=='14'){PHO2=!PHO2;phb2._r()}else{PHO=!PHO;phb._r()}",
  "const wk=+wp.dataset.wph;if(KSP.includes(wk)){PHK[wk]=!PHK[wk];phk[wk]._r()}else if(wk==14){PHO2=!PHO2;phb2._r()}else{PHO=!PHO;phb._r()}")
R('ppBlock(phb2,p,14,()=>PHO2);',
  "ppBlock(phb2,p,14,()=>PHO2);const PHK={},phk={};KSP.forEach(k=>{phk[k]=d.querySelector('[data-phb'+k+']');ppBlock(phk[k],p,k,()=>PHK[k])});")
R('(RO)[9,14].forEach(k=>', '(RO)[9,14,19,20].forEach(k=>')

# --- карточка бригады (монтажная карта) ---
if crew:
    R('CW=[14,11,12,5,6]', 'CW=[14,20,11,12,5,6]')
    R('<div class="phb" data-phb hidden></div>\n${p.x&&!p.sx?', '<div class="phb" data-phb hidden></div><div class="phb" data-phb20 hidden></div>\n${p.x&&!p.sx?')
    R('${k==14?`<button class="wph" data-wph title="Фото до и после">${ppIco}${ppN(p.uid,14)||\'\'}</button>`:\'\'}',
      '${k==14||k==20?`<button class="wph" data-wph=${k} title="${k==20?\'Фото кронирования: 2 на дерево\':\'Фото до и после\'}">${ppIco}${ppN(p.uid,k)||\'\'}</button>`:\'\'}')
    R('if(k==14)setTimeout(()=>phb._r(),0);if(EK==k)ed(0);',
      "if(k==14)setTimeout(()=>phb._r(),0);if(k==20){PH20=wdone(p,20);setTimeout(()=>ph20._r(),0);if(wdone(p,20)&&!ppN(p.uid,20))toast('Кронирование под СИП: добавьте фото — 2 на дерево')}if(EK==k)ed(0);")
    R("const wp=g.querySelector('[data-wph]');if(wp)wp.onclick=()=>{PHO=!PHO;phb._r()}};",
      "g.querySelectorAll('[data-wph]').forEach(wp=>wp.onclick=()=>{if(wp.dataset.wph=='20'){PH20=!PH20;ph20._r()}else{PHO=!PHO;phb._r()}})};")
    R('ppBlock(phb,p,14,()=>PHO);\n', "ppBlock(phb,p,14,()=>PHO);let PH20=false;const ph20=d.querySelector('[data-phb20]');ppBlock(ph20,p,20,()=>PH20);\n")

# --- задания бригаде ---
O("[14,'Подрезка крон'],", "[14,'Подрезка крон'],[20,'Кронирование под СИП'],")
O('<label><input type="checkbox" data-k="14"> Подрезка крон</label>', '<label><input type="checkbox" data-k="14"> Подрезка крон</label><label><input type="checkbox" data-k="20"> Кронирование под СИП</label>')

# --- блок фото ---
R("(k==14?'Подрезка крон (бригада) — фото':k==0?'Фото опоры':'Подрезка крон — фото')",
  "(KSP.includes(k)?'Кронирование под СИП'+(k==20?' (бригада)':'')+' — фото':k==14?'Подрезка крон (бригада) — фото':k==0?'Фото опоры':'Подрезка крон — фото')")
R(' <span style="color:#fbbf24">· нужно фото «после»</span>', " <span style=\"color:#fbbf24\">· нужно фото'+(KSP.includes(k)?'':' «после»')+'</span>")
R("(k==0?'<div class=\"phg\" style=\"grid-template-columns:1fr\">'+row('after','')+'</div>'",
  "(k==0||KSP.includes(k)?'<div class=\"phg\" style=\"grid-template-columns:1fr\">'+row('after',KSP.includes(k)?'1 дерево = 2 фото. Больше двух — лишние пары уйдут на соседние опоры по СИП':'')+'</div>'")
R("for(const f of fs){try{await ppUp(p.uid,k,inp.dataset.ppk,f);ok++}",
  "if(KSP.includes(k)){const pl=kronPlan(p,k,fs.length);if((pl.length>1||pl[0][0]!==p)&&!confirm('Кронирование под СИП: '+fs.length+' фото ≈ '+Math.ceil(fs.length/2)+' дер. (2 фото = 1 дерево).\\nОпора — одно дерево, лишние пары идут на соседние опоры по СИП:\\n\\n'+pl.map(([q,n])=>q.id+' — '+n+' фото').join('\\n')+'\\n\\nНа этих опорах будет отмечена работа. Загрузить так?')){box._r();return}"
  "let i=0;for(const[q,n]of pl){let got=0;for(let j=0;j<n;j++,i++){try{await ppUp(q.uid,k,'after',fs[i]);ok++;got++}catch(e){alert('Фото не загружено: '+(e instanceof TypeError?'нет связи':e.message||e))}}if(got)kronMark(q,k)}"
  "ppRefresh();if(ok)toast('Загружено фото: '+ok+(pl.length>1?' на '+pl.length+' опор: '+pl.map(x=>x[0].id).join(', '):''));return}\n  for(const f of fs){try{await ppUp(p.uid,k,inp.dataset.ppk,f);ok++}")
R(":' · подрезка крон · '+(y.kind=='before'?'до':'после'))", ":KSP.includes(+y.k)?' · кронирование под СИП'+(y.k==20?' (бригада)':''):' · подрезка крон · '+(y.kind=='before'?'до':'после'))")
R("b.innerHTML=ppIco+(ppN(u,9)||'')", "b.innerHTML=ppIco+(ppN(u,+b.dataset.wph||9)||'')")

# --- распределение по соседним опорам ---
R('function ppBlock(', r"""var KSP=[19,20];
/* кронирование под СИП: 2 фото = 1 дерево, работа — на опору. Опора берёт одно дерево; следующие пары — на ближайшие по линии СИП опоры без кронирования (Иль) */
function kronOk(q){return q&&!q.x&&!q.pp&&!isG(q)}
function kronNb(p,k,m,skip){const NE=(typeof NETC!='undefined'&&NETC)||netEdges(),adj=new Map();NE.E.forEach(e=>{const a=e[0],b=e[1];[[a,b],[b,a]].forEach(([x,y])=>{if(!adj.has(x))adj.set(x,[]);adj.get(x).push(y)})});
 const free=q=>kronOk(q)&&q!==p&&!skip.has(q)&&!ppN(q.uid,k)&&!wdone(q,k),out=[],seen=new Set([p]);let lay=[p];
 while(lay.length&&out.length<m){const nx=[];lay.forEach(x=>(adj.get(x)||[]).forEach(y=>{if(!seen.has(y)){seen.add(y);nx.push(y)}}));nx.sort((a,b)=>dmt(p,a)-dmt(p,b)).forEach(q=>{if(out.length<m&&free(q))out.push(q)});lay=nx}
 if(out.length<m)P.filter(q=>free(q)&&!out.includes(q)&&dmt(p,q)<150).sort((a,b)=>dmt(p,a)-dmt(p,b)).slice(0,m-out.length).forEach(q=>out.push(q));return out}
function kronPlan(p,k,n){const out=[];let left=n;const own=Math.min(left,Math.max(0,2-ppN(p.uid,k)));if(own>0){out.push([p,own]);left-=own}if(left<=0)return out;
 const T=kronNb(p,k,Math.ceil(left/2),new Set());while(left>0){const q=T.shift()||(out.length?out[out.length-1][0]:p),c=Math.min(2,left),e=out.find(x=>x[0]===q);if(e)e[1]+=c;else out.push([q,c]);left-=c}return out}
function kronMark(q,k){if(wdone(q,k))return;q.w=q.w||{};q.w[k]=LD();try{upd(q);save();stats();mark(q)}catch(e){}}
function ppBlock(""")

open(p, 'w', encoding='utf-8').write(s)
print('ok', p, 'crew' if crew else '')
