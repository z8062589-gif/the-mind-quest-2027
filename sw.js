'use strict';
const CACHE='the-mind-quest-static-7.1.0', BASE=self.registration.scope;
const ASSETS=["assets/style-7.1.0.css","assets/bank-5.1.0.js","assets/app-7.1.0.js","assets/workshop-6.1.0.js","assets/biolab-6.3.0.js","assets/bio-systems-6.3.0.js","assets/mathlab-6.4.0.js","assets/ruslab-6.5.0.js","assets/intelligence-7.1.0.js","assets/shell-7.1.0.js","manifest.webmanifest","assets/icon-192.png","assets/icon-512.png"].map(p=>new URL(p,BASE).href);
const INDEX=new URL('index.html',BASE).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll([INDEX,...ASSETS].map(u=>new Request(u,{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('the-mind-quest-static-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(BASE))return;
 if(req.mode==='navigate'){event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const response=await fetch(req,{cache:'no-store'});if(response.ok&&response.type==='basic'){const markup=await response.clone().text();if(markup.includes('assets/shell-7.1.0.js'))await cache.put(INDEX,response.clone());}if(response.ok)return response;return (await cache.match(INDEX))||response;}catch{ return (await cache.match(INDEX))||new Response('Нет сети. Открой сайт после восстановления связи.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}})());return;}
 if(ASSETS.includes(u.href)){event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(req);if(cached)return cached;const response=await fetch(req);if(response.ok&&response.type==='basic')await cache.put(req,response.clone());return response;})());}
});
