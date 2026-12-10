# Иль: при истёкшем входе обновлять ключ до запроса и повторять запрос при ответе 401
import re,sys
FX=(";(function(){if(RO||window.__authFx)return;window.__authFx=1;const of=window.fetch.bind(window);"
"const sb=u=>typeof u=='string'&&CF&&CF.u&&u.indexOf(CF.u)===0&&u.indexOf('/auth/v1/')<0;"
"const jexp=t=>{try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).exp*1000}catch(e){return 0}};"
"const fix=o=>{if(!o||!o.headers||!SESS)return o;const h=o.headers;if(typeof Headers!='undefined'&&h instanceof Headers){if(h.has('Authorization'))h.set('Authorization','Bearer '+SESS.at);return o}"
"if(h.Authorization||h.authorization){const n={...h};delete n.authorization;n.Authorization='Bearer '+SESS.at;return {...o,headers:n}}return o};"
"window.fetch=async function(u,o){if(!sb(u)||!SESS)return of(u,o);"
"try{const je=jexp(SESS.at);if(je&&je<SESS.exp)SESS.exp=je;await authFresh()}catch(e){}"
"let r=await of(u,fix(o));if(r.status==401&&SESS){const at=SESS.at;SESS.exp=0;try{await authFresh()}catch(e){}if(SESS&&SESS.at!==at)r=await of(u,fix(o))}return r};"
"document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible')try{authFresh()}catch(e){}})})();")
MARK='/*auth401*/'
for f in sys.argv[1:]:
    s=open(f,encoding='utf-8').read()
    if MARK in s: print(f,'already');continue
    m=re.search(r"AUTHP=\(async\(\)=>\{.*?\}\)\(\);return AUTHP\}",s)
    assert m,f
    s=s[:m.end()]+MARK+FX+s[m.end():]
    open(f,'w',encoding='utf-8').write(s);print(f,'ok')
