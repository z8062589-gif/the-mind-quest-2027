'use strict';
// A local read-only report, except a restored temporary storage probe.
let mqDeviceLast=null;
async function mqDeviceInspect(){
 const probe='mq-device-check-probe';let storage='unavailable';
 try{const before=localStorage.getItem(probe);try{localStorage.setItem(probe,'ok');storage=localStorage.getItem(probe)==='ok'?'ok':'failed';}finally{if(before===null)localStorage.removeItem(probe);else localStorage.setItem(probe,before);}}catch{}
 let offlineCache='unavailable';
 try{if('caches' in globalThis){const names=await caches.keys();offlineCache=names.includes('the-mind-quest-static-'+$('appVersion').textContent)?'release-cache-present':'not-ready';}}catch{}
 return {version:$('appVersion').textContent,viewport:{width:document.documentElement.clientWidth,height:document.documentElement.clientHeight},horizontalOverflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),secureContext:isSecureContext,onlineIndicator:navigator.onLine,localStorage:storage,serviceWorker:'serviceWorker' in navigator?(navigator.serviceWorker.controller?'controlled':'not-controlled'):'unsupported',offlineCache,standalone:matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,cloud:typeof cloudSession==='undefined'||!cloudSession?'local':typeof cloudReady!=='undefined'&&cloudReady?'connected-indicator':'signed-in-not-ready',cloudRoundTrip:'not-tested'};
}
$('mqDeviceRun').onclick=async()=>{
 const b=$('mqDeviceRun');b.disabled=true;$('mqDeviceStatus').textContent='Проверяю локальные возможности…';
 try{mqDeviceLast=await mqDeviceInspect();const report=$('mqDeviceReport');report.textContent=JSON.stringify(mqDeviceLast,null,2);report.hidden=false;$('mqDeviceCopy').disabled=false;$('mqDeviceStatus').textContent='Отчёт готов. Для проверки реальной синхронизации нужны два устройства.';}
 catch{$('mqDeviceStatus').textContent='Не удалось сформировать отчёт. Попробуй ещё раз.';}
 finally{b.disabled=false;}
};
$('mqDeviceCopy').onclick=async()=>{
 if(!mqDeviceLast)return;
 try{await navigator.clipboard.writeText(JSON.stringify(mqDeviceLast,null,2));$('mqDeviceStatus').textContent='Технический отчёт скопирован.';}
 catch{const report=$('mqDeviceReport'),range=document.createRange(),selection=getSelection();range.selectNodeContents(report);selection.removeAllRanges();selection.addRange(range);report.focus();$('mqDeviceStatus').textContent='Отчёт выделен. Скопируй его через меню браузера.';}
};
