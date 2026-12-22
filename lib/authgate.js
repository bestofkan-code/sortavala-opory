/* Вход обязателен (Иль, 20.12.2026).
   С 20.12.2026 база отдаёт данные только вошедшим пользователям, без входа карта не открывается.
   Этот файл:
   1) ко всем запросам к базе (rest/v1, storage/v1) добавляет токен вошедшего пользователя,
      если страница сама его не поставила (вход общий для всех страниц сайта);
   2) на страницах без своего окна входа (просмотр, светильники, вывоз…) показывает окно входа,
      пока пользователь не вошёл. На страницах со своим окном входа (редактор, монтажная, участки,
      замечания) перед подключением ставится window.AUTHGATE_OWN=1 — тогда окно не показывается.
   Подключать сразу после lib/gw.js. */
(function(){
  if(window.__authgate)return;window.__authgate=1;
  var U='https://rznsydqapcffgnvynfdg.supabase.co',K='sb_publishable_l1gpH_GOZEqT3oAjYp2_pQ_BTZniJwc',ADOM='@sortavala-opory.ru';
  var KEYS=['sortavala_opory_v1_auth','sortavala_opory_crew_v1_auth'],MAIN=KEYS[0];
  var OWN=!!window.AUTHGATE_OWN;
  /* Учётная запись «только просмотр» (app_metadata.role = 'viewer', Иль, 22.12.2026):
     пускаем только на prosmotr.html и vyvoz-vetok.html (там нет цен и правки), с остальных страниц — сразу туда. */
  function role(){var c=load();if(!c)return '';try{var b=c.s.at.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');b+='==='.slice((b.length+3)%4);var j=JSON.parse(decodeURIComponent(escape(atob(b))));return (j.app_metadata&&j.app_metadata.role)||''}catch(e){return ''}}
  function vwGuard(){if(role()!=='viewer')return;var pg=(location.pathname.split('/').pop()||'index.html');if(pg!=='prosmotr.html'&&pg!=='vyvoz-vetok.html'){location.replace('prosmotr.html');return}document.documentElement.classList.add('viewer')}
  vwGuard();setInterval(vwGuard,2000);
  function load(){var b=null;KEYS.forEach(function(k){try{var s=JSON.parse(localStorage.getItem(k)||'null');if(s&&s.at&&(!b||(s.exp||0)>(b.s.exp||0)))b={k:k,s:s}}catch(e){}});return b}
  var of=window.fetch.bind(window),RP=null;
  function save(k,s){try{s?localStorage.setItem(k,JSON.stringify(s)):localStorage.removeItem(k)}catch(e){}}
  async function tok(){var c=load();if(!c)return null;
    if((c.s.exp||0)-Date.now()>120000||OWN)return c.s.at;   /* страницы со своим входом обновляют токен сами */
    if(RP)return RP;
    RP=(async function(){try{
      var r=await of(U+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:c.s.rt})});
      var j=await r.json().catch(function(){return{}});
      if(!r.ok){if(r.status<500){save(c.k,null);gate()}return null}
      var s={at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,name:(j.user&&j.user.user_metadata&&j.user.user_metadata.name)||c.s.name||''};
      save(c.k,s);return s.at}catch(e){return c.s.at}finally{RP=null}})();
    return RP}
  window.fetch=async function(input,init){
    var url=typeof input=='string'?input:(input&&input.url)||String(input);
    if(url.indexOf(U+'/rest/v1/')===0||url.indexOf(U+'/storage/v1/')===0){
      init=Object.assign({},init||{});var h=new Headers(init.headers||(typeof input!='string'&&input&&input.headers)||{});
      var a=h.get('Authorization');
      if(!a||a=='Bearer '+K){var t=await tok();if(t){h.set('Authorization','Bearer '+t);if(!h.get('apikey'))h.set('apikey',K);init.headers=h}}
    }
    return of(input,init)};
  window.AUTHGATE={token:tok,signedIn:function(){return !!load()}};
  /* окно входа для страниц без своего */
  var TR={'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'kh','ц':'ts','ч':'ch','ш':'sh','щ':'shch','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya'};
  function gate(){if(OWN||load())return;
    if(!document.body){document.addEventListener('DOMContentLoaded',gate);return}
    if(document.getElementById('agate'))return;
    var o=document.createElement('div');o.id='agate';
    o.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#0f172a;display:flex;align-items:center;justify-content:center;font:15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
    o.innerHTML='<form id="agf" style="background:#fff;color:#111;padding:22px 20px;border-radius:12px;width:min(320px,90vw);display:flex;flex-direction:column;gap:10px;box-shadow:0 10px 40px rgba(0,0,0,.4)">'
      +'<b style="font-size:18px">Вход</b><span style="font-size:13px;color:#555">Карта опор Сортавала доступна только по учётной записи.</span>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:13px">Логин<input id="agu" autocomplete="username" placeholder="например, Ким или kim" style="padding:9px;border:1px solid #cbd5e1;border-radius:6px;font-size:15px"></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:13px">Пароль<input id="agp" type="password" autocomplete="current-password" style="padding:9px;border:1px solid #cbd5e1;border-radius:6px;font-size:15px"></label>'
      +'<button style="padding:10px;background:#1d4ed8;color:#fff;border:0;border-radius:6px;font-weight:600;font-size:15px">Войти</button><small id="age" style="color:#dc2626;min-height:1em"></small></form>';
    document.body.appendChild(o);
    try{var l=localStorage.getItem('sortavala_opory_v1_alast');if(l)document.getElementById('agu').value=l}catch(e){}
    document.getElementById('agf').onsubmit=async function(e){e.preventDefault();
      var raw=document.getElementById('agu').value.trim().toLowerCase(),pw=document.getElementById('agp').value,er=document.getElementById('age');
      var u=raw.indexOf('@')>=0?raw:[...raw].map(function(c){return TR[c]!=null?TR[c]:c}).join('')+ADOM;
      er.textContent='Вход…';
      try{var r=await of(U+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({email:u,password:pw})});
        var j=await r.json().catch(function(){return{}});
        if(!r.ok){er.textContent=r.status>=500?'Нет связи с сервером, попробуйте ещё раз.':'Неверный логин или пароль.';return}
        save(MAIN,{at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,name:(j.user&&j.user.user_metadata&&j.user.user_metadata.name)||''});
        try{localStorage.setItem('sortavala_opory_v1_alast',document.getElementById('agu').value.trim())}catch(e){}
        location.reload()}catch(x){er.textContent='Нет связи с сервером, попробуйте ещё раз.'}};
    setTimeout(function(){var i=document.getElementById('agu');(i.value?document.getElementById('agp'):i).focus()},50)}
  gate();
})();
