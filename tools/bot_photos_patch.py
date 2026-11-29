import sys
F=['montazh','prosmotr','redaktor','uchastki','zamechaniya','zamechaniya-prosmotr']
R=[
("(k==14?'Подрезка крон (бригада) — фото':'Подрезка крон — фото')",
 "(k==14?'Подрезка крон (бригада) — фото':k==0?'Фото опоры':'Подрезка крон — фото')"),
("<div class=\"phg\">'+row('before','До')+row('after','После')+'</div>'",
 "'+(k==0?'<div class=\"phg\" style=\"grid-template-columns:1fr\">'+row('after','')+'</div>':'<div class=\"phg\">'+row('before','До')+row('after','После')+'</div>')"),
("if(RO)[9,14].forEach(k=>{if(ppL(p.uid,k).length){const b=document.createElement('div');b.className='phb';d.appendChild(b);ppBlock(b,p,k,()=>true)}});",
 "if(RO)[9,14].forEach(k=>{if(ppL(p.uid,k).length){const b=document.createElement('div');b.className='phb';d.appendChild(b);ppBlock(b,p,k,()=>true)}});if(ppL(p.uid,0).length){const b=document.createElement('div');b.className='phb';d.appendChild(b);ppBlock(b,p,0,()=>false)}"),
("(tpq?' · ШУНО':' · подрезка крон · '",
 "(tpq?' · ШУНО':y.k==0?' · фото опоры · '+(y.kind=='before'?'до':'после')+'':' · подрезка крон · '"),
]
DL="""<script>/*DEEPLINK ?p=<uid|id> — открыть опору (ссылки из Telegram-бота)*/(function(){var q=new URLSearchParams(location.search).get('p');if(!q)return;var n=0,t=setInterval(function(){n++;try{if(typeof P!=='undefined'&&P&&P.length&&typeof map!=='undefined'){var p=P.find(function(x){return x.uid==q||x.id==q});if(p){clearInterval(t);map.setView([p.lat,p.lon],18);setTimeout(function(){try{L.popup(PO()).setLatLng([p.lat,p.lon]).setContent(popup(p)).openOn(map)}catch(e){}},500)}}}catch(e){}if(n>80)clearInterval(t)},500)})();</script>
</body>"""
for f in F:
    p=f+'.html';s=open(p).read()
    if 'DEEPLINK ?p=' in s: print(f,'already');continue
    for a,b in R:
        c=s.count(a)
        if f=='montazh' or True:
            assert c==1,(f,a[:50],c)
        s=s.replace(a,b)
    i=s.rfind('</body>');assert i>0
    s=s[:i]+DL+s[i+7:]
    open(p,'w').write(s);print(f,'ok')
