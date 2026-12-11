# Иль, 11.12.2026: СИП «протянут по линии» — отметка на пролёте (таблица spans, поле sd),
# пролёт засчитывается протянутым, если отмечен сам пролёт или СИП отмечен на обоих концах;
# старая опора с «СИП по ней» считается полноценным концом.
import sys
FILES=['redaktor.html','montazh.html','uchastki.html','prosmotr.html','zamechaniya.html','zamechaniya-prosmotr.html']
DEF="const RMX=60,dead=p=>!!p.x&&!p.sx;"
NEWDEF=DEF+"\n/*spdn*/function spOk(p){return !!p&&(!p.x||!!p.sx)&&wdone(p,5)}function spRec(a,b){try{return (typeof SP!='undefined'&&SP)?SP.get(spKey(a.uid,b.uid))||null:null}catch(e){return null}}function spDn(a,b){const r=spRec(a,b);return !!(r&&r.sd)||(spOk(a)&&spOk(b))}\n"
def rep(s,a,b,n=None):
    c=s.count(a)
    if n is not None and c!=n: raise SystemExit(f'{a[:60]!r}: {c} != {n}')
    if c==0: raise SystemExit(f'not found {a[:60]!r}')
    return s.replace(a,b)
for f in FILES:
    s=open(f,encoding='utf-8').read()
    if '/*spdn*/' in s: print(f,'already'); continue
    s=rep(s,DEF,NEWDEF,1)
    s=rep(s,'if(ok(x.a)&&ok(x.b))','if(spDn(x.a,x.b))')
    s=rep(s,'RR.ED.filter(e=>wdone(e.a,5)&&wdone(e.b,5))','RR.ED.filter(e=>spDn(e.a,e.b))',1)
    s=rep(s,"C.ED.filter(e=>wdone(e.a,5)&&wdone(e.b,5))","C.ED.filter(e=>spDn(e.a,e.b))",1)
    # линия на карте: протянутый по линии пролёт — толще и с подписью
    s=rep(s,"const has=r&&r.len!=null&&r.len!=='';","const has=r&&((r.len!=null&&r.len!=='')||!!r.sd);",1)
    s=rep(s,"html:'<div class=\"spl\">'+(+r.len).toLocaleString('ru-RU')+' м</div>'","html:'<div class=\"spl\">'+(r.len!=null&&r.len!==''?(+r.len).toLocaleString('ru-RU')+' м':'СИП ✓')+'</div>'",1)
    # попап пролёта: просмотр
    s=rep(s,"'<div style=\"margin-top:4px\">'+(r.len!=null&&r.len!==''?'Длина СИП: <b>'+(+r.len).toLocaleString('ru-RU')+' м</b>'+(r.sd?' · '+r.sd:''):'Длина СИП не внесена')+'</div>'",
          "'<div style=\"margin-top:4px\">'+(r.sd?'✅ СИП протянут по линии · '+r.sd.split('-').reverse().join('.'):'⬜ СИП по линии не отмечен')+'</div><div>'+(r.len!=null&&r.len!==''?'Длина СИП: <b>'+(+r.len).toLocaleString('ru-RU')+' м</b>':'Длина СИП не внесена')+'</div>'",1)
    # попап пролёта: правка — кнопка «СИП протянут по линии»
    s=rep(s,"'<div class=\"r\" style=\"margin-top:6px\">Длина СИП, м <input",
          "'<div class=\"r\" style=\"margin-top:6px\">'+(r.sd?'<b style=\"color:#16a34a\">✅ СИП протянут по линии · '+r.sd.split('-').reverse().join('.')+'</b> <button data-s5x>Снять</button>':'<button data-s5 title=\"Отметить СИП на этом пролёте — и когда он идёт по старой опоре, которой нет на карте\">✅ СИП протянут по линии</button>')+'</div>'+'<div class=\"r\" style=\"margin-top:6px\">Длина СИП, м <input",1)
    s=rep(s,"const x=d.querySelector('[data-sx]');if(x)x.onclick=",
          "{const b5=d.querySelector('[data-s5]');if(b5)b5.onclick=()=>{const dd=d.querySelector('[data-sd]').value||today;const row={uid:k,id:z.name,len:(r.len!=null&&r.len!=='')?+r.len:null,sd:dd,note:r.note||''};SP.set(k,row);SPQ[k]=row;spSave();lines();stats();map.closePopup();spSend();toast('СИП по линии '+z.name+' — протянут '+dd.split('-').reverse().join('.'))};const b5x=d.querySelector('[data-s5x]');if(b5x)b5x.onclick=()=>{if(!confirm('Снять отметку «СИП протянут» с пролёта '+z.name+'?'))return;if(r.len!=null&&r.len!==''){const row={uid:k,id:z.name,len:+r.len,sd:null,note:r.note||''};SP.set(k,row);SPQ[k]=row}else{SP.delete(k);SPQ[k]={uid:k,del:1}}spSave();lines();stats();map.closePopup();spSend()}}const x=d.querySelector('[data-sx]');if(x)x.onclick=",1)
    open(f,'w',encoding='utf-8').write(s); print(f,'ok')
