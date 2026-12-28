'use strict';
const mqInsightTab=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
let mqInsightWasActive=false,mqInsightLast=Date.now(),mqInsightInteraction=0,mqInsightPanel=null,mqInsightPending=0,mqInsightDate=dateKey();
const mqInsightSelector='#quiz,#studyCard,#plusPractice,#deepPractice,#wsGame,#journeyTopicPractice,#mq93Question,#organDrawing,#organParts,#mlCorePanel,#mq97SectionLab,#rlTaskPanel,#rlEssayPanel,#bioCellPanel,#bioGenePanel,#bioFlowPanel,#bioReflexPanel,#bioEndocrinePanel,#bioEcologyPanel,#bioAboPanel,#mlParameterPanel,#mlGeometryPanel';
function mqInsightVisible(el){return !!el&&el.isConnected&&el.getClientRects().length>0&&!el.closest('[hidden]')&&[...el.closest('section[data-page]')?.querySelectorAll('details:not([open])')||[]].every(d=>!d.contains(el)||d.querySelector('summary')?.contains(el));}
function mqInsightFlush(sync=true){
 if(!mqInsightPending)return;
 state.activeStudyTime??={};state.activeStudyTime[mqInsightDate]??={};
 state.activeStudyTime[mqInsightDate][mqInsightTab]=Math.min(86400,(state.activeStudyTime[mqInsightDate][mqInsightTab]||0)+mqInsightPending);
 mqInsightPending=0;save(sync);
}
function mqInsightClock(){
 const now=Date.now(),d=dateKey();
 if(d!==mqInsightDate){mqInsightFlush();mqInsightDate=d;mqInsightLast=now;mqInsightInteraction=0;mqInsightWasActive=false;return;}
 const active=document.visibilityState==='visible'&&document.hasFocus()&&mqInsightVisible(mqInsightPanel);
 const n=mqInsightTick({now,last:mqInsightLast,interaction:mqInsightInteraction,visible:active&&mqInsightWasActive,focused:active,practice:active});mqInsightWasActive=active;
 mqInsightLast=now;mqInsightPending+=n;
 if(mqInsightPending>=30)mqInsightFlush();
 mqInsightTimeLabel();
}
function mqInsightTimeLabel(){
 const seconds=mqInsightSeconds(state,dateKey())+(mqInsightDate===dateKey()?mqInsightPending:0);
 $('mqActiveToday').textContent=Math.floor(seconds/60)+' мин';
}
function mqInsightCloseInterval(){const now=Date.now();if(dateKey()===mqInsightDate&&mqInsightWasActive)mqInsightPending+=mqInsightTick({now,last:mqInsightLast,interaction:mqInsightInteraction,visible:true,focused:true,practice:true});mqInsightLast=now;}
function mqInsightReset(sync=true){mqInsightCloseInterval();mqInsightFlush(sync!==false);mqInsightInteraction=0;mqInsightWasActive=false;mqInsightPanel=null;}
function mqInsightInteract(e){
 if(!e.isTrusted)return;
 const target=e.target instanceof Element?e.target.closest(mqInsightSelector):null;
 if(!mqInsightVisible(target)){mqInsightReset();return;}
 if(mqInsightPanel!==target){mqInsightCloseInterval();mqInsightFlush();}
 else mqInsightCloseInterval();
 mqInsightPanel=target;mqInsightInteraction=Date.now();mqInsightWasActive=document.visibilityState==='visible'&&document.hasFocus();mqInsightLast=mqInsightInteraction;
 if(mqInsightPending>=30)mqInsightFlush();
}
for(const type of ['pointerdown','keydown','input'])document.addEventListener(type,mqInsightInteract,{passive:true,capture:true});
document.addEventListener('visibilitychange',mqInsightReset);
window.addEventListener('blur',mqInsightReset);
window.addEventListener('pagehide',()=>mqInsightReset(false));
window.addEventListener('hashchange',mqInsightReset);
setInterval(mqInsightClock,5000);
let mqInsightEnd=null,mqInsightSubject='all',mqInsightReviewDate=null;
const mqInsightFmt=d=>d.slice(8)+'.'+d.slice(5,7);
const mqInsightCanon=e=>e.src==='warm'?mq98WarmCanonical(e.key):e.src==='plus'?mq73Canonical(e.key):e.key;
function mqInsightWeekRender(){
 const host=$('mqWeekChart');if(!$('mqWeekPanel').open)return;
 const end=mqInsightEnd||day,events=intelEvents(),rows=mqInsightWeek(events,end,mqInsightCanon),prior=mqInsightWeek(events,mq95Day(end,-7),mqInsightCanon);
 const read=r=>mqInsightSubject==='all'?r:r.subjects[mqInsightSubject],sum=a=>a.reduce((s,r)=>({attempted:s.attempted+read(r).attempted,clean:s.clean+read(r).clean}),{attempted:0,clean:0}),current=sum(rows),prev=sum(prior),max=Math.max(1,...rows.map(r=>read(r).attempted));
 $('mqWeekRange').textContent=mqInsightFmt(rows[0].day)+' — '+mqInsightFmt(end);
 $('mqWeekNext').disabled=end>=day;
 const rate=current.attempted?Math.round(100*current.clean/current.attempted):null,old=prev.attempted?Math.round(100*prev.clean/prev.attempted):null;
 $('mqWeekTotals').textContent=current.clean+' / '+current.attempted+' чистых вопросо-дней'+(rate===null?'': ' · '+rate+'%')+(old!==null&&rate!==null?' · '+(rate-old>0?'+':'')+(rate-old)+' п.п. к предыдущим 7 дням':'');
 host.replaceChildren();
 for(const r of rows){
  const v=read(r),row=node('div',undefined,'mq-week-row'),bar=node('div',undefined,'mq-week-bar'),all=node('span',undefined,'mq-week-all'),clean=node('span',undefined,'mq-week-clean');
  all.style.width=v.attempted/max*100+'%';clean.style.width=v.clean/max*100+'%';bar.append(all,clean);
  row.append(node('span',mqInsightFmt(r.day)),bar,node('span',v.clean+'/'+v.attempted,'small'));host.append(row);
 }
 const topicGroups=new Map();
 for(const e of events){
  if(e.self||e.day<rows[0].day||e.day>end||!mqInsightSubjects.includes(e.id)||!['ok','wrong','hint'].includes(e.result)||(mqInsightSubject!=='all'&&e.id!==mqInsightSubject))continue;
  const topic=e.topic||'Без темы',key=JSON.stringify([e.id,topic]),group=topicGroups.get(key)||{id:e.id,topic,events:[]};group.events.push(e);topicGroups.set(key,group);
 }
 const topics=[...topicGroups.values()].map(g=>{const w=mqInsightWeek(g.events,end,mqInsightCanon);return {...g,attempted:w.reduce((n,x)=>n+x.attempted,0),clean:w.reduce((n,x)=>n+x.clean,0)};}).sort((a,b)=>b.attempted-a.attempted||a.topic.localeCompare(b.topic,'ru'));
 const topicHost=$('mqWeekTopics');topicHost.replaceChildren();
 for(const g of topics.slice(0,8)){const row=node('div',undefined,'mq-route-status-row');row.append(node('span',mq76SubjectLabel(g.id)+' · '+g.topic),node('span',g.clean+'/'+g.attempted+' чистых','small'));topicHost.append(row);}
 if(!topics.length)topicHost.append(node('p','За выбранную неделю нет автоматических результатов.','small'));
 if(topics.length>8)topicHost.append(node('p','Показано 8 наиболее активно проработанных тем из '+topics.length+'.','small'));
 const totalSeconds=rows.reduce((n,r)=>n+mqInsightSeconds(state,r.day),0);
 $('mqWeekTime').textContent='Активное время в упражнениях (все предметы): '+Math.floor(totalSeconds/60)+' мин · учёт доступен с версии 7.9.18.';
}
function mqInsightCalendarRender(){
 if(!$('mqReviewCalendar').open)return;
 const rows=mqInsightCalendar(mqErrorRows(),day,14),host=$('mqReviewDays'),selected=rows.find(r=>r.day===mqInsightReviewDate)||rows[0];mqInsightReviewDate=selected.day;
 host.replaceChildren();
 for(const r of rows){const b=studyButton('',()=>{mqInsightReviewDate=r.day;mqInsightCalendarRender();});b.className='mq-review-day'+(r.day===selected.day?' selected':'');b.append(node('span',mqInsightFmt(r.day),'small'),node('strong',String(r.items.length)));b.setAttribute('aria-pressed',String(r.day===selected.day));b.setAttribute('aria-label',r.day+' · '+r.items.length+' повторений');host.append(b);}
 const list=$('mqReviewList');list.replaceChildren(node('h4',mqInsightFmt(selected.day)+' · '+selected.items.length+' повторений'));
 if(selected.day===day&&selected.items.some(r=>r.overdue))list.append(node('p','Включены просроченные повторения.','small'));
 for(const r of selected.items.slice(0,20)){const row=node('div',undefined,'mq-route-status-row');row.append(node('span',mq76SubjectLabel(r.id)+' · '+r.topic),node('span',r.status==='mastered'?'Поддержание':r.stage+'/5','small'));if(selected.day===day&&modeToday()!=='rest')row.append(studyButton('Открыть',()=>mqErrorStart(r)));list.append(row);}
 if(selected.items.length>20)list.append(node('p','Показаны первые 20. Остальные доступны в журнале ошибок.','small'));
 if(!selected.items.length)list.append(node('p','На эту дату повторений пока нет.','small'));
}
$('mqWeekPanel').addEventListener('toggle',mqInsightWeekRender);
$('mqReviewCalendar').addEventListener('toggle',mqInsightCalendarRender);
$('mqWeekSubject').onchange=()=>{mqInsightSubject=$('mqWeekSubject').value;mqInsightWeekRender();};
$('mqWeekPrev').onclick=()=>{mqInsightEnd=mq95Day(mqInsightEnd||day,-7);mqInsightWeekRender();};
$('mqWeekNext').onclick=()=>{const next=mq95Day(mqInsightEnd||day,7);mqInsightEnd=next>day?day:next;mqInsightWeekRender();};
const mqInsightOldIntel=intelRender;
intelRender=function(){mqInsightOldIntel();mqInsightWeekRender();mqInsightCalendarRender();};
const mqInsightOldHome=intelHome;
intelHome=function(){mqInsightOldHome();mqInsightTimeLabel();};
mqInsightTimeLabel();
if(location.hash==='#intelligence'){mqInsightWeekRender();mqInsightCalendarRender();}
