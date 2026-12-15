/* Связь с базой без VPN (Иль, 15.12.2026).
   В России Supabase (за Cloudflare) часто не открывается без VPN. Поэтому все запросы к базе
   идут через шлюз в Яндекс Облаке (API Gateway «sortavala-db»), который пересылает их в тот же Supabase.
   Если шлюз не ответил, запрос повторяется напрямую в Supabase (с VPN это работает), и наоборот.
   Рабочий путь запоминается, чтобы следующие запросы сразу шли по нему.
   Подключать первым скриптом, до lib/mirror.js. */
(function(){
  var SB='https://rznsydqapcffgnvynfdg.supabase.co';
  var GW='https://d5dumjccmdrn7p3mh80a.wnq2w1o5.apigw.yandexcloud.net';
  var KEY='sb_route',HOLD=10*60*1000,TO=9000,of=window.fetch.bind(window);
  function pref(){try{var v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&v.r&&Date.now()<v.until)return v.r}catch(e){}return 'gw'}
  function setPref(r){try{localStorage.setItem(KEY,JSON.stringify({r:r,until:Date.now()+HOLD}))}catch(e){}}
  function swap(url,to){return to=='gw'?GW+url.slice(SB.length):url}
  /* проверка: ?route=direct или ?route=gw в адресе страницы */
  try{var m=/[?&]route=(gw|direct)/.exec(location.search);if(m)setPref(m[1])}catch(e){}
  async function once(input,init,url,route,isGet){
    var u=swap(url,route),req=input;
    if(typeof input!='string'&&input&&input.url){req=new Request(u,input)}else req=u;
    if(!isGet)return of(req,init);
    var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},TO);
    var sig=init&&init.signal;if(sig){if(sig.aborted)ctl.abort();else sig.addEventListener('abort',function(){ctl.abort()})}
    try{var r=await of(req,Object.assign({},init||{},{signal:ctl.signal}));clearTimeout(tm);return r}
    catch(e){clearTimeout(tm);if(sig&&sig.aborted)throw e;throw new TypeError('нет связи ('+route+')')}}
  window.fetch=async function(input,init){
    var url=typeof input=='string'?input:(input&&input.url)||String(input);
    if(url.indexOf(SB)!==0)return of(input,init);
    var me=((init&&init.method)||(input&&input.method)||'GET').toUpperCase(),isGet=me=='GET'||me=='HEAD';
    var a=pref(),b=a=='gw'?'direct':'gw';
    try{var r=await once(input,init,url,a,isGet);
      if(r.status==502||r.status==503||r.status==504){if(a=='gw')throw new TypeError('шлюз '+r.status)}
      return r}
    catch(e){if(init&&init.signal&&init.signal.aborted)throw e;
      var r2=await once(input,init,url,b,isGet);setPref(b);return r2}};
  /* фото и ссылки на хранилище: при работе через шлюз — тоже через шлюз */
  var ST=SB+'/storage/v1/';
  function fix(el){if(pref()!='gw'||!el.getAttribute)return;['src','href'].forEach(function(a){var v=el.getAttribute(a);if(v&&v.indexOf(ST)===0&&!el.dataset.sbd)el.setAttribute(a,GW+v.slice(SB.length))})}
  /* фото не загрузилось: пробуем другой путь (шлюз ↔ напрямую); после второй неудачи sbd=2 — lib/mirror.js берёт копию с сайта */
  document.addEventListener('error',function(e){var t=e.target;if(!t||t.tagName!='IMG'||!t.src)return;
    var g=t.src.indexOf(GW+'/storage/v1/')===0,d=t.src.indexOf(ST)===0;if(!g&&!d)return;
    if(!t.dataset.sbd){t.dataset.sbd='1';t.src=g?SB+t.src.slice(GW.length):GW+t.src.slice(SB.length)}else t.dataset.sbd='2'},true);
  try{new MutationObserver(function(ms){if(pref()!='gw')return;ms.forEach(function(m){if(m.type=='attributes')fix(m.target);else m.addedNodes.forEach(function(n){if(n.nodeType!=1)return;fix(n);n.querySelectorAll&&n.querySelectorAll('img[src^="'+ST+'"],a[href^="'+ST+'"]').forEach(fix)})})}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href']})}catch(e){}
  window.SBGW={SB:SB,GW:GW,route:pref,url:function(u){return u&&u.indexOf(SB)===0&&pref()=='gw'?swap(u,'gw'):u}};
  /* офлайн-режим: страницы, библиотеки, копия данных и подложка сохраняются в браузере (sw.js) */
  try{if('serviceWorker' in navigator&&(location.protocol=='https:'||location.hostname=='localhost')){var me=document.currentScript&&document.currentScript.src;
    if(me)window.addEventListener('load',function(){navigator.serviceWorker.register(new URL('../sw.js',me).href).catch(function(){})})}}catch(e){}
})();
