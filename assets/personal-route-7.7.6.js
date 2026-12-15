'use strict';
// A single personalized route, built from the existing event stores; no new persistent data.
const mq76BaseQueue=intelQueue,mq76BaseEvents=intelEvents,mq76BaseOpen=intelOpen,mq76BaseHomeRender=renderHome;
function mq76Newest(events,keyFn){
 const out=new Map();
 for(const e of events){if(!e||!e.key||typeof e.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.day)||e.day>day)continue;const k=keyFn(e.key),old=out.get(k);if(!old||String(e.at||e.day)>=String(old.at||old.day))out.set(k,e);}
 return out;
}
function mq76Task(a){
 if(a?.type==='plus')return plusFind(mq73Canonical(a.key));
 if(a?.type==='deep')return dpDeck[a.id]?.find(x=>x.key===a.key);
 return null;
}
function mq76Lesson(id,q){return q?.code?mq74Lessons.find(x=>x.id===id&&x.code===q.code):null;}
function mq76Title(id,q){return mq76Lesson(id,q)?.title||curriculum[id]?.[q.n-1]?.[0]||q.title||'Практика';}
function mq76DeepId(k){return Object.keys(dpDeck).find(id=>dpDeck[id].some(q=>q.key===k));}
function mq76ExactQueue(){
 const short=mq76Newest(plusEvents(),mq73Canonical),deep=mq76Newest(dpEvents(),k=>k),out=[];
 for(const [k,e] of short){
  if(e.result==='ok')continue;
  const q=plusFind(k);if(!q)continue;
  out.push({id:q.id,topic:mq76Title(q.id,q),source:e.result==='hint'?'Была подсказка':'Последний ответ неверный',due:null,priority:2,at:e.at||e.day,action:{type:'plus',key:k}});
 }
 for(const [k,e] of deep){
  if(e.result!=='weak')continue;
  const id=mq76DeepId(k),q=dpDeck[id]?.find(x=>x.key===k);if(!q)continue;
  out.push({id,topic:mq76Title(id,q),source:'Самооценка: нужно повторить',due:null,priority:2,at:e.at||e.day,action:{type:'deep',id,key:k}});
 }
 for(const [k,draft] of Object.entries(state.deepDrafts||{})){
  if(typeof draft!=='string'||!draft.trim()||deep.has(k))continue;
  const id=mq76DeepId(k),q=dpDeck[id]?.find(x=>x.key===k);if(!q)continue;
  out.push({id,topic:mq76Title(id,q),source:'Есть черновик без итоговой отметки',due:null,priority:0,at:'',action:{type:'deep',id,key:k}});
 }
 return out;
}
intelEvents=function(){return mq76BaseEvents().map(e=>{if(e.src!=='plus'&&e.src!=='deep')return e;const q=mq76Task(e.action);return q?{...e,topic:mq76Title(e.id,q)}:e;});};
intelQueue=function(events){
 const q=mq76BaseQueue(events).filter(x=>!['plus','deep'].includes(x.action?.type)).map(x=>({...x,priority:x.due?1:3,at:x.due||''}));
 return [...q,...mq76ExactQueue()].sort((a,b)=>a.priority-b.priority||String(a.at).localeCompare(String(b.at))||a.topic.localeCompare(b.topic,'ru'));
};
function mq76Budget(mode){return {light:1,normal:2,deep:3,rest:0}[mode]??2;}
function mq76Theory(a){
 const q=mq76Task(a),id=a?.id||q?.id;
 if(q&&id){const l=mq76Lesson(id,q);return l?{label:'Теория по теме',open:()=>mq75Topic(id,l.code)}:{label:'Справочник по номеру',open:()=>mq75OpenBase(id,q.n)};}
 if(a?.type==='academy')return {label:'Справочник по номеру',open:()=>mq75OpenBase(a.id,a.index+1)};
 return null;
}
function mq76SubjectLabel(id){return subjects.find(s=>s.id===id)?.name||id;}
function mq76CandidateKey(x){
 const q=mq76Task(x.action);return x.id+'|'+(q?.code?'code:'+q.code:x.topic);
}
function mq76Plan(rows,queue,mode=modeToday()){
 if(mode==='rest')return [{title:'День отдыха',desc:'Очередь сохранится. Обязательных повторений нет.',action:{type:'route',hash:'grace'}}];
 const done=state.warm?.[day]||{},main=subjects.reduce((n,u)=>n+dailyWarm(u.id).slice(0,3).filter(x=>done[x.key]).length,0),plan=[];
 if(main<9)plan.push({title:mode==='light'?'Короткая разминка':'Основная разминка',desc:main+' / 9 выполнено · '+(mode==='light'?'5–10 мин, можно решить часть':'10–15 мин'),action:{type:'warm'}});
 const used=new Set(),usedIds=new Set(),budget=mq76Budget(mode),mins=mode==='light'?'5–10':mode==='deep'?'15–20':'10–15';
 for(let i=0;i<budget;i++){
  const available=queue.filter(x=>x.action&&!used.has(mq76CandidateKey(x)));
  // Maintain the priority order; spread subjects within the same urgency band.
  const first=available[0],x=first&&(available.find(y=>y.priority===first.priority&&!usedIds.has(y.id))||first);
  if(!x)break;
  used.add(mq76CandidateKey(x));usedIds.add(x.id);
  plan.push({title:mq76SubjectLabel(x.id)+' · '+x.topic,desc:x.source+(x.due?' · срок '+x.due:'')+' · '+mins+' мин',action:x.action});
 }
 // With no queued work, offer a new/next curriculum card instead of inventing a weakness.
 if(plan.length===(main<9?1:0)){
  const id=(subjects.find(s=>!state.days?.[day]?.[s.id])||subjects[0]).id,a=chooseStudy(id);
  if(a)plan.push({title:mq76SubjectLabel(id)+' · '+a.q[0],desc:'Плановое изучение · '+mins+' мин',action:{type:'academy',id,index:a.i}});
 }
 return plan;
}
intelPlan=mq76Plan;
intelOpen=function(a){
 if(a?.type==='plus'){
  if(plusMode==='diagnostic'){mq75Route('academy');openAcademy('practice');$('plusPractice').open=true;mq75Scroll('plusPractice');return;}
  const q=mq76Task(a);if(!q)return;
  const l=mq76Lesson(q.id,q);
  if(l){mq75OpenTask(l,q,false);return;}
  mq75Return=null;mq75ReturnButtons();mq75Route('academy');openAcademy('practice');plusSetTask(q,'review');$('plusPractice').open=true;mq75Scroll('plusPractice');return;
 }
 if(a?.type==='deep'){
  const q=mq76Task(a);if(!q)return;
  const l=mq76Lesson(a.id,q);
  if(l){mq75OpenTask(l,{...q,id:a.id},true);return;}
  mq75Return=null;mq75ReturnButtons();mq75Route('academy');openAcademy('practice');dpId=a.id;dpKey=q.key;dpRender();$('deepPractice').open=true;mq75Scroll('deepPractice');return;
 }
 if(a?.type==='bio'&&a.organ&&organModels[a.organ]){mq75OpenAtlas(a.organ);organStart('build');return;}
 mq76BaseOpen(a);
};
intelRouteRow=function(title,desc,action){
 const el=node('div',undefined,'intel-route'),body=node('div');body.append(node('h4',title),node('p',desc,'small'));el.append(body);
 if(action){const controls=node('div',undefined,'row');const theory=mq76Theory(action);if(theory)controls.append(studyButton(theory.label,theory.open));controls.append(studyButton(action.type==='deep'?'Открыть задачу / черновик':'Открыть',()=>intelOpen(action)));el.append(controls);}
 return el;
};
let mq76HomePlan=[];
function mq76ApplyContinue(){
 const first=mq76HomePlan[0];if(!first)return;
 if(modeToday()==='rest'){
  $('homeContinue').textContent='К месту благодати';$('homeContinue').onclick=()=>{location.hash='grace';};return;
 }
 if(first.action.type==='warm'){
  $('homeContinue').textContent='Продолжить разминку';
  $('homeContinue').onclick=()=>{
   const done=state.warm?.[day]||{},u=subjects.find(s=>dailyWarm(s.id).slice(0,3).some(x=>!done[x.key]));
   if(!u){intelHome();return;}
   active=u.id;qi=dailyWarm(active).slice(0,3).findIndex(x=>!done[x.key]);renderQuiz();location.hash='boss';
  };return;
 }
 $('homeContinue').textContent=first.action.type==='deep'?'Продолжить решение':'Открыть следующую тему';
 $('homeContinue').onclick=()=>intelOpen(first.action);
}
intelHome=function(){
 const el=$('intelHome');if(!el)return;
 const {plan}=intelData();mq76HomePlan=plan;
 const link=node('a','Весь маршрут и прогресс →');link.href='#intelligence';
 el.hidden=false;el.replaceChildren(node('h4','Компас искателя · твой маршрут'));
 for(const p of plan){
  if(p.action.type==='warm'){el.append(node('p',p.title+' · '+p.desc,'small'));continue;}
  el.append(intelRouteRow(p.title,p.desc,p.action));
 }
 el.append(link);mq76ApplyContinue();
};
renderHome=function(){mq76BaseHomeRender();if(['','#home','#character'].includes(location.hash))mq76ApplyContinue();};
if(['','#home','#character'].includes(location.hash))intelHome();
if(location.hash==='#intelligence')intelRender();
