# Вторая цепь СИП (sip2): арматура в расчёт склада и в счётчик арматуры схем КС
import glob
FN=r"""/* арматура второй цепи СИП: концы — анкер; поворот ≥45° или анкерная опора — 2 анкера; иначе поддерживающий.
   Вторая цепь — ответвление от первой: в начале 4 прокола СИП–СИП, на конце 4 колпачка */
function s2Arm(z){const U=new Map(P.map(p=>[p.uid,p])),g=s2Geo(z),pts=g.pts,r={anc:0,sus:0,ct70:0,cap:0,len:g.len,done:false};if(pts.length<2)return r;
 const ps=pts.filter(q=>q.p).map(q=>U.get(q.p.uid||q.p)).filter(Boolean);r.done=ps.length>1&&ps.every(p=>wdone(p,5));const K1=Math.cos(pts[0].lat*Math.PI/180);
 for(let i=1;i<pts.length-1;i++){const q=pts[i],p=q.p?U.get(q.p.uid||q.p):null,a=pts[i-1],b=pts[i+1];const d1=Math.atan2(a.lat-q.lat,(a.lon-q.lon)*K1),d2=Math.atan2(b.lat-q.lat,(b.lon-q.lon)*K1);let d=Math.abs(d1-d2)*180/Math.PI;if(d>180)d=360-d;if((p&&p.t=='A')||180-d>=45)r.anc+=2;else r.sus++}
 r.anc+=2;r.ct70+=4;r.cap+=4;return r}
function matUse(all){"""
A="function matUse(all){"
B=" o.strap=o.sus*2+o.anc+o.zoi+o.bond+o.ct70;"
B2=" try{(typeof S2!='undefined'?S2:[]).forEach(z=>{const r=s2Arm(z);if(!all&&!r.done)return;o.anc+=r.anc;o.sus+=r.sus;o.ct70+=r.ct70;o.cap+=r.cap;if(!all)o.len+=r.len})}catch(e){}\n o.strap=o.sus*2+o.anc+o.zoi+o.bond+o.ct70;"
C="a.forEach((v,i)=>c.ar[i]+=+v||0)});\n c.sip=Math.round(c.sip);"
C2="a.forEach((v,i)=>c.ar[i]+=+v||0)});\n try{(S2||[]).forEach(z=>{const r=s2Arm(z);if(r.done){c.ar[0]+=r.anc+r.sus;c.ar[1]+=r.anc;c.ar[2]+=r.sus;c.ar[3]+=r.ct70}})}catch(e){}\n c.sip=Math.round(c.sip);"
for f in sorted(glob.glob('*.html')):
    s=open(f).read()
    if A not in s: continue
    if 'function s2Arm' in s: print('уже',f);continue
    assert s.count(A)==1 and s.count(B)==1,(f,s.count(A),s.count(B))
    s=s.replace(A,FN,1).replace(B,B2)
    if C in s: s=s.replace(C,C2);print('  +kmCnt',f)
    open(f,'w').write(s);print('ok',f)
