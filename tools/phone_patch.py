import sys
DET='<script>/*DEVICE*/(function(){var q=null,f=null;try{q=new URLSearchParams(location.search).get("dev");if(q){if(q=="auto")localStorage.removeItem("devForce");else localStorage.setItem("devForce",q)}f=localStorage.getItem("devForce")}catch(e){}var ua=navigator.userAgent||"",ud=navigator.userAgentData,tp=navigator.maxTouchPoints||0,d;if(f=="phone"||f=="tablet"||f=="desktop")d=f;else if(ud&&ud.mobile===true)d="phone";else if(/iPhone|iPod|Windows Phone|IEMobile|Opera Mini/.test(ua)||(/Android/.test(ua)&&/Mobile/.test(ua)))d="phone";else if(/iPad|Tablet|Silk|Kindle|PlayBook/.test(ua)||/Android/.test(ua)||(/Macintosh/.test(ua)&&tp>1))d="tablet";else if(tp>1&&Math.min(screen.width,screen.height)<500)d="phone";else d="desktop";window.DEV=d;document.documentElement.classList.add("dev-"+d)})();</script>'
for f in sys.argv[1:]:
    s=open(f).read()
    if '/*DEVICE*/' in s: print(f,'already');continue
    vp='viewport-fit=cover">'
    assert s.count(vp)==1,(f,'vp')
    s=s.replace(vp,vp+DET)
    i=s.rfind('</body>');assert i>0
    s=s[:i]+'<script src="lib/phone.js?v=3"></script>\n'+s[i:]
    open(f,'w').write(s);print(f,'ok')
