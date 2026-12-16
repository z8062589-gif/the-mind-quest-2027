'use strict';
// Isolated service-worker event harness. No browser, account or network is used.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const version=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/id="appVersion">([^<]+)</)[1];
const base='https://example.invalid/quest/',index=base+'index.html',cacheName='the-mind-quest-static-'+version;
const marker=v=>'<span id="appVersion">'+v+'</span>';
const current=marker(version),next=marker(version+'-next');
const response=(body,status=200)=>({ok:status>=200&&status<300,type:'basic',status,text:async()=>body,clone:()=>response(body,status)});
function harness(){
 const entries=new Map(),storage=new Map([[cacheName,entries],['the-mind-quest-static-previous',new Map([[index,response('previous')]])],['unrelated',new Map()]]);
 const handlers={};let network=response(current),installMarkup=current,assetFailure=false,skip=0,claim=0;
 const caches={open:async name=>{
   if(!storage.has(name))storage.set(name,new Map());const map=storage.get(name);
   return {match:async req=>map.get(typeof req==='string'?req:req.url),
    put:async(req,res)=>map.set(typeof req==='string'?req:req.url,res),
    addAll:async requests=>{if(assetFailure)throw Error('missing asset');for(const req of requests)map.set(req.url,response(req.url===index?installMarkup:'asset'));}
   };
  },keys:async()=>[...storage.keys()],delete:async key=>storage.delete(key)};
 const self={registration:{scope:base},location:{origin:new URL(base).origin},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>{skip++},clients:{claim:async()=>{claim++}}};
 vm.runInNewContext(source,{self,caches,URL,Request,Response,fetch:async()=>{if(network instanceof Error)throw network;return network;}});
 async function dispatch(name){let promise;handlers[name]({waitUntil:p=>{promise=p}});return promise;}
 async function navigate(){let promise;handlers.fetch({request:{method:'GET',mode:'navigate',url:base},respondWith:p=>{promise=p}});return promise;}
 return {entries,storage,dispatch,navigate,setNetwork:v=>{network=v},setInstall:v=>{installMarkup=v},failAsset:()=>{assetFailure=true},counts:()=>({skip,claim})};
}
async function main(){
 const h=harness();await h.dispatch('install');assert.equal(h.counts().skip,1);
 await h.dispatch('activate');assert.equal(h.counts().claim,1);assert.deepEqual([...h.storage.keys()],[cacheName,'unrelated']);
 assert.equal(await (await h.navigate()).text(),current);
 h.setNetwork(response(next));assert.equal(await (await h.navigate()).text(),current,'A worker must not serve a different release HTML before its cache is ready');
 assert.equal(await h.entries.get(index).text(),current);
 h.setNetwork(new Error('offline'));assert.equal(await (await h.navigate()).text(),current);
 h.setNetwork(response('deployment error',503));assert.equal(await (await h.navigate()).text(),current);
 const wrong=harness();wrong.setInstall(next);await assert.rejects(wrong.dispatch('install'),/Release HTML does not match/);assert.equal(wrong.counts().skip,0);assert.ok(wrong.storage.has('the-mind-quest-static-previous'));
 const missing=harness();missing.failAsset();await assert.rejects(missing.dispatch('install'),/missing asset/);assert.equal(missing.counts().skip,0);assert.ok(missing.storage.has('the-mind-quest-static-previous'));
 const empty=harness();empty.setNetwork(response(next));const unavailable=await empty.navigate();assert.equal(unavailable.status,503,'Without a complete cache, fail closed instead of serving mismatched HTML');
 console.log('PWA release boundary: install, activation, online refresh, mismatched deploy, offline, 503, rejected install and absent cache PASS');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
