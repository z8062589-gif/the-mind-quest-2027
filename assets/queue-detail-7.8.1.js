'use strict';
// Display-only enhancement. The action, original question keys and histories are untouched.
function mq81Compact(value,limit=110){
 const s=typeof value==='string'?value.replace(/\s+/gu,' ').trim():'';
 return s.length>limit?s.slice(0,limit-1).trimEnd()+'…':s;
}
function mq81ActionIdentity(a){
 if(!a)return null;
 if(a.type==='world'&&a.id&&a.key)return JSON.stringify([a.type,a.id,a.key]);
 if(a.type==='academy'&&a.id&&Number.isInteger(a.index))return JSON.stringify([a.type,a.id,a.index]);
 if(a.type==='ws'&&a.id&&a.mode&&Number.isInteger(a.index))return JSON.stringify([a.type,a.id,a.mode,a.index]);
 if(a.type==='plus'&&a.key)return JSON.stringify([a.type,a.key]);
 if(a.type==='deep'&&a.id&&a.key)return JSON.stringify([a.type,a.id,a.key]);
 if(a.type==='author-paper'&&a.paper&&Number.isInteger(a.n))return JSON.stringify([a.type,a.paper,a.n]);
 return null; // broad topic actions are not safe to deduplicate
}
function mq81UniqueQueue(rows){
 const seen=new Set();
 return rows.filter(x=>{const key=mq81ActionIdentity(x.action);if(!key)return true;if(seen.has(key))return false;seen.add(key);return true;});
}
function mq81Detail(a){
 if(!a)return '';
 if(a.type==='world'&&a.key){
  const bank=warmBank(a.id),i=bank.findIndex(x=>x.key===a.key),x=bank[i];
  if(x)return 'Разминка · упражнение '+(i+1)+' · '+mq81Compact(x.kind==='choice'?x.q[0]:x.q[1]);
 }
 if(a.type==='academy'&&Number.isInteger(a.index)){
  const q=curriculum[a.id]?.[a.index];if(q)return 'Академия · № '+(a.index+1)+' · '+mq81Compact(q[1]);
 }
 if(a.type==='ws'&&Number.isInteger(a.index)){
  const x=wsItems(a.id,a.mode)[a.index];if(x)return 'Мастерская · '+({flash:'карточка',match:'соответствия',order:'порядок'}[a.mode]||'задание')+' '+(a.index+1)+' · '+mq81Compact(x.q[0]);
 }
 if(a.type==='plus'||a.type==='deep'){
  const q=mq76Task(a);if(q)return (a.type==='deep'?'Развёрнутое':'Краткое')+' · № '+q.n+' · '+mq81Compact(q.title||q.p||q.prompt);
 }
 if(a.type==='author-paper'){
  const p=mq80Papers[a.paper];if(p){const q=a.n<=p.short.length?p.short[a.n-1]:p.deep[a.n-p.short.length-1];if(q)return 'Вариант '+p.variant+' · № '+a.n+' · '+mq81Compact(q[0]);}
 }
 return '';
}
if(typeof intelRouteRow==='function'&&typeof intelQueue==='function'){
 const mq81OldRow=intelRouteRow,mq81OldQueue=intelQueue;
 intelQueue=function(events){return mq81UniqueQueue(mq81OldQueue(events));};
 intelRouteRow=function(title,desc,action){
  const el=mq81OldRow(title,desc,action),detail=mq81Detail(action);
  if(detail)el.firstElementChild.append(node('p',detail,'small mq81-queue-detail'));
  return el;
 };

 // A confirmed backup restore replaces the state object. Refresh the newer views too.
 const importField=$('import'),mq81Restore=importField?.onchange;
 if(typeof mq81Restore==='function')importField.onchange=async function(event){
  const before=state;
  await mq81Restore.call(this,event);
  if(state!==before)refreshAfterCloud();
 };
 if(['','#home','#character'].includes(location.hash))intelHome();
 if(location.hash==='#intelligence')intelRender();
}
