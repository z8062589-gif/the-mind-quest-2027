'use strict';
// Finite world practice, visible daily activity and explicit end-of-day confirmation.
function mqDayEventKey(e){return [e.src,e.id,e.src==='warm'?mq98WarmCanonical(e.key):e.src==='plus'?mq73Canonical(e.key):e.key].join('|');}
// The Academy records its latest result per variant in study.variantProgress; legacy
// aggregate records are used only when their matching variant has no stored record.
function mqDayAcademyToday(study,date){
 const records=new Map(Object.entries(study?.variantProgress||{}));
 for(const [key,v] of Object.entries(study?.progress||{})){
  if(!v)continue;
  const variantKey=key+':'+(v.variantId||'base');
  if(!records.has(variantKey))records.set(variantKey,v);
 }
 const today=new Map();
 for(const [key,v] of records){
  const m=key.match(/^(bio|math|rus):(\d+):[a-zA-Z0-9-]+$/);
  if(!m||!curriculum[m[1]]?.[Number(m[2])-1]||v?.last!==date||!['ok','weak'].includes(v.result))continue;
  today.set('academy|'+m[1]+'|'+key,{id:m[1],ok:v.result==='ok',bad:v.result==='weak'});
 }
 return today;
}
function mqDayEvidence(){
 const events=intelEvents(),prior=new Set(),today=new Map(),days=state.days?.[day]||{};
 for(const e of events){const k=mqDayEventKey(e);if(e.day<day&&['wrong','hint'].includes(e.result))prior.add(k);if(e.day===day){const g=today.get(k)||{id:e.id,ok:false,bad:false};if(e.result==='ok')g.ok=true;else g.bad=true;today.set(k,g);}}
 for(const [k,v] of mqDayAcademyToday(state.study,day))today.set(k,v);
 const reviews=[...today].filter(([k])=>prior.has(k));
 const warmKeys=new Set(subjects.flatMap(u=>dailyWarm(u.id).slice(0,3).map(x=>['warm',u.id,mq98WarmCanonical(x.key)].join('|'))));
 const practice=[...today].filter(([k])=>!prior.has(k)&&!warmKeys.has(k));
 const practiceSubjects=subjects.map(u=>({id:u.id,name:u.name,attempted:practice.filter(([,g])=>g.id===u.id).length,solved:practice.filter(([,g])=>g.id===u.id&&g.ok).length,marked:days[u.id]===true}));
 return {today,prior,practiceSubjects,reviewed:reviews.length,clean:reviews.filter(([,g])=>g.ok&&!g.bad).length,sameDay:[...today.values()].filter(g=>g.ok&&g.bad).length,solved:[...today.values()].filter(g=>g.ok).length,subjects:subjects.map(u=>({id:u.id,name:u.name,attempted:[...today.values()].filter(g=>g.id===u.id).length,solved:[...today.values()].filter(g=>g.id===u.id&&g.ok).length,marked:days[u.id]===true})),manual:days.reflection===true};
}
function mqDayCompleteAction(a,evidence){
 if(!a)return false;
 const k=(src,id,key)=>evidence.today.has([src,id,key].join('|'));
 if(a.type==='world'&&a.key)return k('warm',a.id,mq98WarmCanonical(a.key));
 if(a.type==='plus'&&a.key){const q=plusFind(a.key);return q&&k('plus',q.id,mq73Canonical(a.key));}
 if(a.type==='deep'&&a.key)return k('deep',a.id,a.key);
 if(a.type==='ws'&&Number.isInteger(a.index))return k('ws',a.id,'ws:'+a.id+':'+a.mode+':'+a.index);
 if(a.type==='academy'&&Number.isInteger(a.index))return state.study?.progress?.[studyKey(a.id,a.index)]?.last===day;
 if(a.type==='exam-review')return !!state.authorExamReviewed?.[a.attempt]?.[a.n];
 return false;
}
let mqWorldSession=null;
function mqWorldToday(id){return new Map(Object.values(warmEvents()).filter(e=>e?.subject===id&&e.day===day).map(e=>[mq98WarmCanonical(e.question),true]));}
function mqWorldSolved(id,key){return Object.values(warmEvents()).some(e=>e?.subject===id&&e.day===day&&e.result==='ok'&&mq98WarmCanonical(e.question)===key);}
function mqWorldDraw(){
 const ss=mqWorldSession;if(!ss||ss.day!==day)return;
 const el=$('journeyTopicPractice'),attempted=mqWorldToday(ss.id),done=ss.keys.filter(k=>attempted.has(k)),solved=ss.keys.filter(k=>mqWorldSolved(ss.id,k)),key=ss.keys.find(k=>!ss.visited.has(k)&&(!attempted.has(k)||ss.force));
 if(!key){
  el.hidden=false;el.replaceChildren(node('h3',ss.exact?(done.length?'Разбор задания завершён':'Разбор закрыт без ответа'):done.length===ss.keys.length?'Тема пройдена на сегодня':'Подборка завершена'),node('p','Проработано сегодня: '+done.length+'/'+ss.keys.length+' · решено: '+solved.length+' · без попытки: '+(ss.keys.length-done.length),'small'),node('p','Ошибки остаются в очереди закрепления; решать всё заново сегодня не нужно.','small'));
  el.append(studyButton('К плану на сегодня',()=>mq75Route('home')),studyButton('К темам мира',()=>closeTopic()));
  if(!ss.exact)el.append(studyButton('Повторить тему ещё раз',()=>{ss.visited=new Set();ss.force=true;mqWorldDraw();}));
  renderJourney();return;
 }
 const x=warmBank(ss.id).find(q=>q.key===key);if(!x)return;
 renderChallenge(el,ss.id,x,()=>{ss.visited.add(key);mqWorldDraw();});
 const head=node('p','Сегодня: '+done.length+'/'+ss.keys.length+' проработано · '+solved.length+' решено · упражнение '+(ss.keys.indexOf(key)+1)+'/'+ss.keys.length,'small');el.prepend(head);
 const next=el.querySelector('.row button:last-child');if(next)next.textContent=ss.exact?'Завершить разбор':ss.keys.every(k=>k===key||ss.visited.has(k)||(!ss.force&&attempted.has(k)))?'Завершить тему':'Следующее упражнение';
 el.append(studyButton('Закончить на сегодня',()=>{ss.keys.forEach(k=>ss.visited.add(k));mqWorldDraw();}));
}
openTopic=function(id,t,previous=null,preferred=null){
 const qs=journeyTopics(id).find(([name])=>name===t)?.[1]||[],pool=mq98WarmPool(id).filter(x=>qs.some(q=>mq98WarmCanonical(q.key)===x.key));
 if(!pool.length&&!preferred)return;
 const exact=preferred&&warmBank(id).find(q=>q.key===preferred),keys=exact?[mq98WarmCanonical(exact.key)]:pool.map(q=>q.key);
 journeyRegion=id;journeyTopic=t;
 mqWorldSession={id,t,day,keys,visited:new Set(),force:!!exact,exact:!!exact};
 renderJourney();mqWorldDraw();$('journeyTopicPractice').scrollIntoView({block:'nearest'});
};
const mqDayOldPlan=intelPlan;
intelPlan=function(rows,queue,mode=modeToday()){
 if(mode==='rest'||mq93Active().length)return mqDayOldPlan(rows,queue,mode);
 const evidence=mqDayEvidence(),remaining=queue.filter(x=>!mqDayCompleteAction(x.action,evidence));
 return mqDayOldPlan(rows,remaining,mode).filter(x=>!mqDayCompleteAction(x.action,evidence));
};
function mqDayRender(){
 const root=$('mqDayProgress');if(!root)return;
 const e=mqDayEvidence(),mode=modeToday(),done=state.dayFinished?.[day]===true,warm=subjects.reduce((n,u)=>n+dailyWarm(u.id).slice(0,3).filter(x=>state.warm?.[day]?.[x.key]).length,0);
 root.replaceChildren(node('h4',done?'Учебный день завершён':mode==='rest'?'Сегодня день отдыха':'Что сделано сегодня'));
 root.append(node('p','Разминка: '+warm+'/9 · всего разных заданий за сегодня (включая повторения): '+e.today.size+' · решено: '+e.solved,'small'));
 root.append(node('p','Практика вне разминки и подтверждённых повторений (Академия — по последним сохранённым результатам; не означает выполнение программы):','small'));
 for(const s of e.practiceSubjects)root.append(node('p',s.name+': '+s.attempted+' проработано, '+s.solved+' решено'+(s.marked?' · занятие отмечено':''),'small'));
 root.append(node('p','Работа над прежними ошибками: '+e.reviewed+' заданий · чистых повторений сегодня: '+e.clean+' · '+(e.manual?'разбор отмечен вручную':'ручной разбор не отмечен'),'small'));
 root.append(node('p','Верные ответы и попытки в один день после ошибки/подсказки: '+e.sameDay+' (не считаются чистым повторением).','small'));
 if(mode!=='rest'){
  const marks=node('div',undefined,'mq-day-marks');
  const current=state.days?.[day]||{};
  for(const [id,title] of [...subjects.filter(u=>typeof mqRouteCalendar!=='function'||mqRouteCalendar().subjects.some(s=>s.id===u.id)).map(u=>[u.id,u.name+' · занятие выполнено']),['reflection','Разбор ошибок выполнен']]){
   const label=node('label',undefined,'quest'),c=node('input');c.type='checkbox';c.checked=current[id]===true;label.append(c,node('span',title));c.onchange=()=>{state.days[day]??={};state.days[day][id]=c.checked;save();renderQuests();renderStats();intelHome();};marks.append(label);
  }root.append(marks);
 }
 const link=node('a','Подробный список квестов →');link.href='#quests';root.append(link);
 const button=studyButton(done?'Вернуться к плану':mode==='rest'?'Отметить день отдыха завершённым':'Завершить учебный день',()=>{
  if(!done&&mode!=='rest'&&!confirm('Завершить учебный день? Невыполненные повторения останутся в очереди.'))return;
  state.dayFinished??={};state.dayFinished[day]=!done;save();mqDayRender();intelHome();
 });root.append(button);
 if(!done&&mode!=='rest'&&!mq76HomePlan.length){$('homeContinue').textContent='К итогам дня';$('homeContinue').onclick=()=>root.scrollIntoView({block:'center'});}
 if(done){$('homeContinue').textContent='День завершён · к отдыху';$('homeContinue').onclick=()=>mq75Route('grace');}
}
const mqDayOldHome=intelHome;
intelHome=function(){mqDayOldHome();mqDayRender();};
const mqDayOldRenderHome=renderHome;
renderHome=function(){mqDayOldRenderHome();mqDayRender();};
const mqDayOldIntelChanged=intelChanged;
intelChanged=function(){mqDayOldIntelChanged();if(['','#home','#character'].includes(location.hash))mqDayRender();};
mqDayRender();

const mqDayOldQuiz=renderQuiz;
renderQuiz=function(){
 mqDayOldQuiz();
 const set=dailyWarm(active),stamp=day,id=active;
 $('nextq').textContent=qi===set.length-1?'Завершить подборку':qi===2&&set.length>3?'К бонусным заданиям (по желанию)':'Следующее задание';
 $('nextq').onclick=()=>{
  if(stamp!==day||id!==active){renderQuiz();return;}
  if(qi<set.length-1){qi++;renderQuiz();return;}
  const n=set.filter(x=>state.warm?.[day]?.[x.key]).length;
  $('quiz').replaceChildren(node('h3','Подборка завершена'),node('p',subjects.find(u=>u.id===id).name+' · решено '+n+'/'+set.length+' заданий. Нерешённые задания можно открыть позже.','small'),studyButton('К плану на сегодня',()=>mq75Route('home')),studyButton('Повторить подборку',()=>{qi=0;renderQuiz();}));
  $('feedback').textContent='';$('nextq').classList.add('hidden');
 };
};
const mqDayOldJourney=renderJourney;
renderJourney=function(){
 mqDayOldJourney();
 const attempted=mqWorldToday(journeyRegion);
 const topics=journeyTopics(journeyRegion);
 [...$('journeyTopics').children].forEach((b,i)=>{
  const qs=topics[i]?.[1]||[],keys=[...new Set(qs.map(x=>mq98WarmCanonical(x.key)))],n=keys.filter(k=>attempted.has(k)).length;
  b.append(node('span',n===keys.length&&n?'Сегодня пройдено: '+n+'/'+keys.length:'Сегодня: '+n+'/'+keys.length+' проработано','small'));
 });
};
renderJourney();renderQuiz();
