'use strict';
// A separate observable error ledger; only clean scheduled solutions count as consolidation.
const mqErrorIntervals=[1,3,7,14,30];
function mqErrorProgress(events,today){
 let due=null,stage=0,hadError=false,lastError=null,lastClean=null,corrected=false;
 for(const g of mq95Group(events,today)){
  if(g.bad){hadError=true;stage=0;lastError=g.day;due=mq95Day(g.day,1);lastClean=null;corrected=g.ok;continue;}
  if(!hadError||!g.ok)continue;
  corrected=true;
  if(stage<5&&g.day>=due){stage++;lastClean=g.day;due=stage<5?mq95Day(g.day,mqErrorIntervals[stage]):null;}
 }
 return {hadError,stage,due,lastError,lastClean,corrected,status:stage===5?'mastered':!hadError?'none':due<=today?'due':'waiting'};
}
function mqErrorRows(events=intelEvents()){

 const grouped=new Map();
 for(const e of events){
  if(e.self||!['warm','plus','ws','rus'].includes(e.src))continue;
  const key=e.src==='warm'?mq98WarmCanonical(e.key):e.src==='plus'?mq73Canonical(e.key):e.key,k=e.src+'|'+e.id+'|'+key;
  if(!grouped.has(k)){
   const a=e.src==='warm'?{...e.action,key}:e.src==='plus'?{type:'plus',key}:e.action;grouped.set(k,{...e,key,action:a,events:[]});
  }grouped.get(k).events.push(e);
 }
 return [...grouped.values()].map(e=>({...e,...mqErrorProgress(e.events,day)})).filter(e=>e.hadError).sort((a,b)=>({due:0,waiting:1,mastered:2}[a.status]-{due:0,waiting:1,mastered:2}[b.status])||String(a.due||'').localeCompare(String(b.due||''))||a.topic.localeCompare(b.topic,'ru'));
}

// Keep the calendar and the queue consistent with the ledger for identifiable exercises.
function mqErrorIdentity(a){
 if(a?.type==='world'&&a.key)return JSON.stringify(['world',a.id,mq98WarmCanonical(a.key)]);
 if(a?.type==='plus'&&a.key)return JSON.stringify(['plus',mq73Canonical(a.key)]);
 if(a?.type==='rus'&&Number.isInteger(a.index))return JSON.stringify(['rus',a.mode,a.index]);
 return mq81ActionIdentity(a);
}
const mqErrorPreviousQueue=intelQueue;
intelQueue=function(events){
 const ledger=mqErrorRows(events),ids=new Set(ledger.map(r=>mqErrorIdentity(r.action)).filter(Boolean));
 const old=mqErrorPreviousQueue(events),q=old.filter(x=>!ids.has(mqErrorIdentity(x.action)));
 for(const r of ledger){
  if(r.status==='due')q.push({id:r.id,topic:r.topic,source:'Интервальное закрепление · '+r.stage+'/5',due:r.due,priority:1,at:r.due,action:r.action});
  // Already mastered items can appear for maintenance at 30-day intervals only.
  else if(r.status==='mastered'){
   const latest=mq95Group(r.events,day).filter(g=>g.ok&&!g.bad).at(-1)?.day;
   if(latest&&mq95Day(latest,30)<=day)q.push({id:r.id,topic:r.topic,source:'Поддерживающее повторение · закреплено',due:mq95Day(latest,30),priority:3,at:latest,action:r.action});
  }
 }
 return q.sort((a,b)=>(a.priority??3)-(b.priority??3)||(b.repeats||0)-(a.repeats||0)||String(a.due||a.at||'9999').localeCompare(String(b.due||b.at||'9999')));
};

// The matching/order workshop uses the same dates for its own counter.
const mqErrorPreviousWsDue=wsDue;
wsDue=function(key){
 if(!/^ws:(bio|math|rus):(match|order):\d+$/.test(key))return mqErrorPreviousWsDue(key);
 const history=wsHistory(key).map(e=>({...e,result:e.result==='retry'?'wrong':e.result})),r=mqErrorProgress(history,day);
 if(!r.hadError)return mqErrorPreviousWsDue(key);
 if(r.status!=='mastered')return r.due;
 const last=mq95Group(history,day).filter(g=>g.ok&&!g.bad).at(-1)?.day;
 return last?mq95Day(last,30):null;
};
let mqErrorCurrent=null;
function mqErrorStart(r){mqErrorCurrent=mqErrorIdentity(r.action);intelOpen(r.action);mqErrorReturnRender();}
function mqErrorReturnRender(){
 const bar=$('mqErrorReturn');if(!bar)return;
 const page=document.querySelector('section[data-page]:not([hidden])');
 const r=mqErrorCurrent&&mqErrorRows().find(x=>mqErrorIdentity(x.action)===mqErrorCurrent);
 bar.hidden=!r||!page||!['journey','academy','workshop'].includes(page.dataset.page);
 if(bar.hidden)return;
 if(bar.parentElement!==page)page.prepend(bar);
 $('mqErrorReturnText').textContent=r.topic+' · '+r.stage+'/5'+(r.status==='mastered'?' · закреплено':r.due?' · следующее повторение '+r.due.split('-').reverse().join('.'):'');
}
const mqErrorRoute=showRoute;
showRoute=function(scroll=true){mqErrorRoute(scroll);mqErrorReturnRender();};
let mqErrorFilter='due',mqErrorSubject='all',mqErrorLimit=12;
function mqErrorRender(){
 const root=$('mqErrorRows');if(!root)return;
 const rows=mqErrorRows(),counts=Object.fromEntries(['due','waiting','mastered'].map(k=>[k,rows.filter(r=>r.status===k).length]));
 $('mqErrorSummary').textContent=counts.due+' к повторению · '+counts.waiting+' на закреплении · '+counts.mastered+' закреплено';
 $('mqErrorHomeSummary').textContent=counts.due+' к повторению · '+counts.waiting+' на закреплении · '+counts.mastered+' закреплено';
 for(const b of $('mqErrorPanel').querySelectorAll('[data-error-filter]')){const active=b.dataset.errorFilter===mqErrorFilter;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));}
 const filtered=rows.filter(r=>(mqErrorFilter==='all'||r.status===mqErrorFilter)&&(mqErrorSubject==='all'||r.id===mqErrorSubject));root.replaceChildren();
 for(const r of filtered.slice(0,mqErrorLimit)){
  const el=node('article',undefined,'mq-error-row'),label=r.status==='mastered'?'Закреплено':r.status==='due'?'Пора повторить':r.corrected?'Разобрано · ждём повторения':'Ошибка записана';
  el.append(node('h4',mq76SubjectLabel(r.id)+' · '+r.topic),node('p',mq81Detail(r.action)||r.key,'small'),node('p',label+' · '+r.stage+'/5 чистых повторений','small'));
  const progress=node('div',undefined,'mq-error-steps');for(let i=0;i<5;i++){const step=node('span',String(i+1));step.className=i<r.stage?'done':'';progress.append(step);}progress.setAttribute('aria-label',r.stage+' из 5 повторений');el.append(progress);
  if(r.due)el.append(node('p','Следующее повторение: '+r.due.split('-').reverse().join('.')+' · осталось '+(5-r.stage),'small'));
  else el.append(node('p','Пять самостоятельных повторений в разные назначенные дни. Новая ошибка откроет цикл заново.','small'));
  if(r.status!=='mastered'&&modeToday()!=='rest')el.append(studyButton(r.status==='due'?'Повторить':'Открыть упражнение',()=>mqErrorStart(r)));
  root.append(el);
 }
 if(!filtered.length)root.append(node('p',mqErrorFilter==='due'?'На сегодня нет назначенных повторений в этом списке.':'Здесь пока нет заданий с таким статусом.','small'));
 $('mqErrorMore').hidden=filtered.length<=mqErrorLimit;
}
function mqErrorOpen(){mq75Route('intelligence');mqErrorRender();$('mqErrorPanel').scrollIntoView({block:'start'});}
$('mqErrorHomeOpen').onclick=mqErrorOpen;
$('mqErrorReturnButton').onclick=()=>{mqErrorCurrent=null;mqErrorReturnRender();mqErrorOpen();};
$('mqErrorMore').onclick=()=>{mqErrorLimit+=12;mqErrorRender();};
$('mqErrorSubject').onchange=()=>{mqErrorSubject=$('mqErrorSubject').value;mqErrorLimit=12;mqErrorRender();};
for(const b of $('mqErrorPanel').querySelectorAll('[data-error-filter]'))b.onclick=()=>{mqErrorFilter=b.dataset.errorFilter;mqErrorLimit=12;mqErrorRender();};
const mqErrorOldIntelRender=intelRender;
intelRender=function(){mqErrorOldIntelRender();mqErrorRender();};
const mqErrorChanged=intelChanged;
intelChanged=function(){mqErrorChanged();if(mqErrorCurrent)mqErrorReturnRender();};
const mqErrorOldHome=intelHome;
intelHome=function(){mqErrorOldHome();mqErrorRender();};
mqErrorRender();
