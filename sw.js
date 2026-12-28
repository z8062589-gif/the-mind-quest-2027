'use strict';
const CACHE='the-mind-quest-static-8.0.0-rc.7.1', BASE=self.registration.scope;
const ASSETS=["assets/style-7.6.1.css","assets/bank-7.7.3.js","assets/bank-audit-7.9.1.js","assets/content-warm-audit-7.9.26.js","assets/study-variants-8.0.0-rc.6.js","assets/study-bank-8.0.0-rc.7.js","assets/study-bank-review-8.0.0-rc.7.1.js","assets/app-8.0.0-rc.7.js","assets/workshop-6.1.0.js","assets/biolab-7.6.0.js","assets/bio-systems-7.6.0.js","assets/organs-7.7.0.js","assets/atlas-7.7.0.js","assets/atlas-7.7.2.js","assets/atlas-7.7.8.js","assets/atlas-7.8.3.js","assets/atlas-7.8.4.js","assets/atlas-anatomy-7.9.0.js","assets/atlas-botany-7.9.0.js","assets/atlas-zoology-7.9.0.js","assets/atlas-audit-7.9.21.js","assets/atlas-audit-7.9.23.js","assets/atlas-audit-7.9.25.js","assets/mathlab-7.6.0.js","assets/ruslab-7.6.0.js","assets/intelligence-7.6.0.js","assets/shell-7.1.0.js","assets/deep-7.6.0.js","assets/plus-7.6.1.js","assets/theory-7.6.1.js","assets/deep-7.7.0.js","assets/rus-depth-7.7.0.js","assets/labs-7.7.5.js","assets/audit-7.7.2.js","assets/verification-7.7.3.js","assets/codifier-gaps-7.7.4.js","assets/topics-7.7.5.js","assets/topics-7.7.7.js","assets/exam-depth-7.7.8.js","assets/codifier-targets-7.9.21.js","assets/codifier-supplement-7.9.25.js","assets/genetics-7.9.0.js","assets/math-depth-7.9.2.js","assets/navigation-7.9.25.js","assets/device-check-7.9.25.js","assets/content-plus-audit-7.9.26.js","assets/content-extended-audit-7.9.27.js","assets/content-atlas-theory-7.9.28.js","assets/interface-7.9.29.2.js","assets/quality-7.9.29.css","assets/quality-7.9.25.css","assets/personal-route-7.7.6.js","assets/subject-trials-7.7.9.js","assets/paper-progress-7.8.0.js","assets/bio-papers-7.9.2.js","assets/rus-papers-7.9.2.js","assets/papers-integration-7.9.2.js","assets/queue-detail-7.8.1.js","assets/exam-session-core-7.9.3.js","assets/exam-session-7.9.3.js","assets/adaptive-core-7.9.5.js","assets/adaptive-learning-7.9.5.js","assets/assessment-core-7.9.7.js","assets/assessment-7.9.7.js","assets/sections-core-7.9.7.js","assets/sections-7.9.7.js","assets/relics-core-7.9.12.js","assets/relics-7.9.12.js","assets/day-progress-8.0.0-rc.5.js","assets/error-review-7.9.15.js","assets/daily-route-8.0.0-rc.6.js","assets/insights-core-8.0.0-rc.6.js","assets/insights-8.0.0-rc.6.js","assets/navigation-7.7.5.css","assets/land-bio-7.2.svg","assets/land-math-7.2.svg","assets/land-rus-7.2.svg","assets/sanctuary-7.2.svg","manifest.webmanifest","assets/icon-192.png","assets/icon-512.png"].map(p=>new URL(p,BASE).href);
const INDEX=new URL('index.html',BASE).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll([INDEX,...ASSETS].map(u=>new Request(u,{cache:'reload'})));const page=await cache.match(INDEX);if(!page||!(await page.text()).includes('id="appVersion">8.0.0-rc.7.1</span>'))throw Error("Release HTML does not match cache version");await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('the-mind-quest-static-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(BASE))return;
 if(req.mode==='navigate'){event.respondWith((async()=>{
  const cache=await caches.open(CACHE),matches=async response=>!!response&&response.ok&&response.type==='basic'&&(await response.clone().text()).includes('id="appVersion">8.0.0-rc.7.1</span>');
  const fallback=async()=>{const cached=await cache.match(INDEX);return await matches(cached)?cached:null;};
  const unavailable=()=>new Response('Учебные файлы ещё не готовы. Проверь подключение и перезагрузи страницу.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  try{
   const response=await fetch(req,{cache:'no-store'});
   if(await matches(response)){
    // A failed refresh of the cache must not invalidate an otherwise complete response.
    try{await cache.put(INDEX,response.clone());}catch{}
    return response;
   }
   // GitHub Pages may deliver the next HTML before the new worker has installed
   // every asset. Keep the last complete release until the worker update activates.
   return (await fallback())||(!response.ok?response:unavailable());
  }catch{return (await fallback())||unavailable();}
 })());return;}
 if(ASSETS.includes(u.href)){event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(req);if(cached)return cached;const response=await fetch(req);if(response.ok&&response.type==='basic')await cache.put(req,response.clone());return response;})());}
});
