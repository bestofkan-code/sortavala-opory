/* Офлайн-режим карты (Иль, 15.12.2026).
   Сохраняет в телефоне/браузере страницы карты, библиотеки, последнюю копию данных и просмотренные участки подложки,
   чтобы карта открывалась без интернета (например, при отключениях мобильной связи).
   Отметки без связи копятся в самой странице («Не отправлено: N») и уходят в базу, когда связь вернётся.
   Запросы к базе (Supabase и шлюз Яндекса) сюда не попадают — их обрабатывают lib/gw.js и lib/mirror.js. */
const V='v1', CORE='core-'+V, DATA='data-'+V, TILES='tiles-'+V, TILE_MAX=2500, NET_TO=5000;
const PAGES=['./','index.html','redaktor.html','montazh.html','prosmotr.html','zamechaniya.html','zamechaniya-prosmotr.html','svetilniki.html','uchastki.html','vyvoz.html','vyvoz-vetok.html'];
const LIBS=['lib/gw.js','lib/mirror.js','lib/leaflet/leaflet.min.js','lib/leaflet/leaflet.css','lib/leaflet-rotate.js','lib/xlsx.full.min.js','lib/fonts/commissioner.css'];
const TILE_HOSTS=/(^|\.)tile\.openstreetmap\.org$|^server\.arcgisonline\.com$|^core-(sat|renderer-tiles)\.maps\.yandex\.net$/;
const SKIP=/supabase\.co$|apigw\.yandexcloud\.net$/;

self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(CORE);
  for(const u of PAGES.concat(LIBS)){try{await c.add(new Request(u,{cache:'reload'}))}catch(err){}}
  self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const keep=[CORE,DATA,TILES];
  for(const k of await caches.keys())if(!keep.includes(k))await caches.delete(k);await self.clients.claim()})())});

function timeout(p,ms){return new Promise((ok,er)=>{const t=setTimeout(()=>er(new Error('timeout')),ms);p.then(r=>{clearTimeout(t);ok(r)},e=>{clearTimeout(t);er(e)})})}
async function netFirst(req,cacheName){
  const c=await caches.open(cacheName);
  try{const r=await timeout(fetch(req),NET_TO);if(r&&r.ok)c.put(req,r.clone());return r}
  catch(e){const m=await c.match(req)||await c.match(req,{ignoreSearch:true})||await caches.match(req,{ignoreSearch:true});
    if(m)return m;if(req.mode=='navigate'){const p=await caches.match('redaktor.html');if(p)return p}throw e}}
let trimAt=0;
async function tile(req){
  const c=await caches.open(TILES),hit=await c.match(req.url);if(hit)return hit;
  let r;try{r=await fetch(new Request(req.url,{mode:'cors',credentials:'omit'}))}catch(e){return fetch(req)}
  if(r.ok){c.put(req.url,r.clone());if(Date.now()>trimAt){trimAt=Date.now()+60000;c.keys().then(ks=>{for(let i=0;i<ks.length-TILE_MAX;i++)c.delete(ks[i])})}}
  return r}

self.addEventListener('fetch',e=>{const req=e.request;if(req.method!='GET')return;
  let u;try{u=new URL(req.url)}catch(err){return}
  if(SKIP.test(u.hostname))return;
  if(TILE_HOSTS.test(u.hostname)){e.respondWith(tile(req));return}
  if(u.origin!==self.location.origin)return;
  if(u.pathname.includes('/data/mirror/')){e.respondWith(netFirst(req,DATA));return}
  e.respondWith(netFirst(req,CORE))});
