#!/usr/bin/env python3
"""PDF-схемы для КС: заливка участков 1 и 2 (как на карте) и счёт по участкам в условных обозначениях."""
import re, sys
F = 'redaktor.html'
s = open(F, encoding='utf-8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (old[:80], n)
    s = s.replace(old, new)

# 1. kmCnt с фильтром по участку
rep("function kmCnt(){const Q=P.filter(p=>!p.x&&!isG(p)&&!p.pp),",
    "function kmNear(la,lo){let b=null,bd=1e18;P.forEach(p=>{if(p.x)return;const d=(p.lat-la)**2+((p.lon-lo)*.47)**2;if(d<bd){bd=d;b=p}});return b}\n"
    "function kmCnt(uf){uf=uf||(()=>1);const W2=(a,b)=>(a&&uf(a)?.5:0)+(b&&uf(b)?.5:0),Q=P.filter(p=>!p.x&&!isG(p)&&!p.pp&&uf(p)),")
rep("C.ED.forEach(x=>{if(ok(x.a)&&ok(x.b))c.sip+=x.len});(C.S2X||[]).forEach(z=>{if(z.done)c.s2+=z.len})",
    "C.ED.forEach(x=>{if(ok(x.a)&&ok(x.b))c.sip+=x.len*W2(x.a,x.b)});(C.S2X||[]).forEach(z=>{if(z.done)c.s2+=z.len*W2(z.pc&&z.pc.a,z.pc&&z.pc.b)})")
rep("c.hk=(HK||[]).length;try{(S2||[]).forEach(z=>{c.hk+=s2Geo(z).pts.filter(q=>q.hook).length})}catch(e){}",
    "c.hk=(HK||[]).filter(h=>{const n=kmNear(+h.lat,+h.lon);return !n||uf(n)}).length;try{(S2||[]).forEach(z=>{c.hk+=s2Geo(z).pts.filter(q=>{if(!q.hook)return false;const n=kmNear(q.lat,q.lon);return !n||uf(n)}).length})}catch(e){}")
rep(" P.filter(p=>!p.x).forEach(p=>{const r=p.ar;let a=[0,0,0,0];",
    " P.filter(p=>!p.x&&uf(p)).forEach(p=>{const r=p.ar;let a=[0,0,0,0];")
rep("if(r.done)r.pt.forEach(x=>{const a=x.p&&x.p.ar;",
    "if(r.done)r.pt.forEach(x=>{if(x.p&&!uf(x.p))return;const a=x.p&&x.p.ar;")
rep("c.sip=Math.round(c.sip);c.s2=Math.round(c.s2);return c}",
    "c.sip=Math.round(c.sip);c.s2=Math.round(c.s2);return c}\n"
    "function kmCntU(){if(typeof ucOf!='function')return null;return{1:kmCnt(p=>ucOf(p)==1),2:kmCnt(p=>ucOf(p)==2)}}")

# 2. легенда: значения по участкам
i = s.find('function kmLeg(m){'); j = s.find('async function buildPlan', i)
blk = s[i:j]
blk2 = re.sub(r"kmN\(c\.(\w+)\)\+(sh|' м'|' компл\.')", r"V('\1',\2)", blk)
assert blk2.count("V('") == 9, blk2.count("V('")
blk2 = blk2.replace("function kmLeg(m){const N=['n','Номер опоры'],O=['p','Опора',{t:'S'}],c=m=='kro'?null:kmCnt(),sh=' шт.';",
    "function kmLeg(m){const r=kmLeg0(m);return m=='kro'||!window.KMUC?r:[['f','Участок 1 (по смете)','rgba(37,99,235,.33)','rgba(29,78,216,.9)'],['f','Участок 2 (по смете)','rgba(249,115,22,.38)','rgba(194,65,12,.9)'],...r]}\n"
    "function kmLeg0(m){const N=['n','Номер опоры'],O=['p','Опора',{t:'S'}],c=m=='kro'?null:kmCnt(),sh=' шт.',KU=m!='kro'&&window.KMUC?kmCntU():null,"
    "V=(k,un)=>{if(!KU)return kmN(c[k])+un;const a=KU[1][k],b=KU[2][k];return 'уч. 1: '+kmN(a)+', уч. 2: '+kmN(b)+', всего '+kmN(a+b)+un};", 1)
assert 'kmLeg0' in blk2
s = s[:i] + blk2 + s[j:]
rep("function kmLeg(m){const r=kmLeg0(m)", "function kmLeg(m){const r=kmLeg0(m)")  # sanity

# 3. заливка участков на PDF
rep("g.fillStyle='rgba(255,255,255,.18)';g.fillRect(mx,my,mw,mh);\n",
    "g.fillStyle='rgba(255,255,255,.18)';g.fillRect(mx,my,mw,mh);\n"
    "if(o.uc&&o.km&&o.km!='kro'&&typeof ucOf=='function'){try{ucPdfFill(g,C,s*k/(40075016.686*Math.cos(61.71*Math.PI/180)/256),mx,my,mw,mh,u)}catch(e){console.warn('ucfill',e)}}\n")
rep("async function buildPlan(o){",
    "function ucPdfFill(g,C,ppm,mx,my,mw,mh,u){const R=Math.max(12,60*ppm),R2=R*R,pts=[];\n"
    " P.forEach(p=>{if(!p||!p.tp||(p.x&&!p.sx))return;const c=C(p.lat,p.lon),x=c[0]-mx,y=c[1]-my;if(x<-R||y<-R||x>mw+R||y>mh+R)return;pts.push([x,y,ucOf(p)])});\n"
    " const G=new Map(),key=(i,j)=>i+','+j;pts.forEach(q=>{const kk=key(Math.floor(q[0]/R),Math.floor(q[1]/R));if(!G.has(kk))G.set(kk,[]);G.get(kk).push(q)});\n"
    " const st=Math.max(3,Math.round(Math.min(mw,mh)/700)),nx=Math.ceil(mw/st),ny=Math.ceil(mh/st),A=new Uint8Array(nx*ny);\n"
    " for(let j=0;j<ny;j++){const y=j*st+st/2,gj=Math.floor(y/R);for(let i=0;i<nx;i++){const x=i*st+st/2,gi=Math.floor(x/R);let bd=R2,bu=0;\n"
    "  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L2=G.get(key(gi+a,gj+b));if(!L2)continue;for(const q of L2){const dx=q[0]-x,dy=q[1]-y,d=dx*dx+dy*dy;if(d<bd){bd=d;bu=q[2]}}}\n"
    "  A[j*nx+i]=bu}}\n"
    " const CF={1:'rgba(37,99,235,.33)',2:'rgba(249,115,22,.38)'},E={1:'rgba(29,78,216,.9)',2:'rgba(194,65,12,.9)'},bw=Math.max(st,.45*u);\n"
    " g.save();for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const v=A[j*nx+i];if(!v)continue;g.fillStyle=CF[v];g.fillRect(mx+i*st,my+j*st,st+.5,st+.5)}\n"
    " for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const v=A[j*nx+i];if(!v)continue;const r=i+1<nx?A[j*nx+i+1]:0,l=i>0?A[j*nx+i-1]:0,d=j+1<ny?A[(j+1)*nx+i]:0,t=j>0?A[(j-1)*nx+i]:0;\n"
    "  if(!r||!l||!d||!t){g.fillStyle=E[v];g.fillRect(mx+i*st,my+j*st,st+.5,st+.5)}}\n"
    " g.fillStyle='rgba(124,58,237,.95)';for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const v=A[j*nx+i];if(!v)continue;const r=i+1<nx?A[j*nx+i+1]:0,d=j+1<ny?A[(j+1)*nx+i]:0;\n"
    "  if(r&&r!==v)g.fillRect(mx+i*st+st-bw/2,my+j*st-1,bw,st+2);if(d&&d!==v)g.fillRect(mx+i*st-1,my+j*st+st-bw/2,st+2,bw)}\n"
    " g.restore()}\n"
    "async function buildPlan(o){window.KMUC=!!o.uc&&!!o.km&&o.km!='kro'&&typeof ucOf=='function';")

# 4. значок заливки в легенде
rep(" else if(it[0]=='p'){const f=it[2],bk=window.DPK&&f.kr;",
    " else if(it[0]=='f'){g.fillStyle=it[2];g.fillRect(xx+.5*u,yy-1.8*u,8.5*u,3.6*u);g.strokeStyle=it[3];g.lineWidth=.45*u;g.strokeRect(xx+.5*u,yy-1.8*u,8.5*u,3.6*u)}\n"
    " else if(it[0]=='p'){const f=it[2],bk=window.DPK&&f.kr;")

# 5. арматура СИП по участкам
rep("if(o.km=='sip'||o.km=='ks'){wrap(kmArTxt(kmCnt()),pw).forEach(l=>{g.fillText(l,px,y);y+=3.6*u})}",
    "if(o.km=='sip'||o.km=='ks'){const KU=window.KMUC?kmCntU():null,ATX=KU?['Участок 1 — '+kmArTxt(KU[1]),'Участок 2 — '+kmArTxt(KU[2]),'Всего — '+kmArTxt({ar:KU[1].ar.map((v,i)=>v+KU[2].ar[i])})]:[kmArTxt(kmCnt())];ATX.forEach(t=>{wrap(t,pw).forEach(l=>{g.fillText(l,px,y);y+=3.6*u});y+=1.4*u})}")

# 6. галочка в настройках и передача в buildPlan
rep('<label><input type="checkbox" id="pdlg"> условные обозначения</label>',
    '<label><input type="checkbox" id="pdlg"> условные обозначения</label> <label title="Для листов стройконтроля: заливка участков 1 и 2 по смете и количество по участкам в условных обозначениях"><input type="checkbox" id="pduc" checked> участки 1 и 2</label>')
rep("legend:$('pdlg').checked||!!KMV(),",
    "legend:$('pdlg').checked||!!KMV(),uc:!!($('pduc')&&$('pduc').checked),")

open(F, 'w', encoding='utf-8').write(s)
print('ok')

# v2: заливка через ImageData (без сетки на стыках клеток) — применена прямо в redaktor.html, см. коммит
