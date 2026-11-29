import sys
A=[("try{if(localStorage.getItem(KEY+'_hx')=='1')$('fx').checked=false}catch(e){}sx();",
    "$('fx').checked=false;sx();"),
   ("{try{HG=localStorage.getItem(KEY+'_hg')=='1'}catch(e){}$('wxg').checked=HG;",
    "{HG=true;$('wxg').checked=HG;")]
for f in sys.argv[1:]:
    s=open(f).read()
    for a,b in A:
        assert s.count(a)==1,(f,a[:40],s.count(a));s=s.replace(a,b)
    open(f,'w').write(s);print(f,'ok')
