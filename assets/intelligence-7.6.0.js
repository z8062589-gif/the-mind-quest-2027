
'use strict';
let intelSubject='bio',intelPending=false;
const intelSources={warm:'Разминка / Мир / Страж',academy:'Академия',ws:'Мастерская',bio:'Био-лаборатория',math:'Лаборатория логики',rus:'Архив слова',plus:'Дополнительные варианты',deep:'Развёрнутые варианты'};
const intelBio={anatomy:'Анатомия и физиология человека',flow:'Анатомия и физиология человека',reflex:'Анатомия и физиология человека',endocrine:'Анатомия и физиология человека',genetics:'Генетика и деление клеток',abo:'Генетика и деление клеток',cell:'Клетка и молекулярная биология',ecology:'Эволюция и экология',botany:'Ботаника и зоология',zoology:'Ботаника и зоология'};
const intelMath={plane:'Планиметрия',solid:'Стереометрия',trig:'Тригонометрия',derivative:'Производная и экстремумы',probability:'Вероятность'};
const intelRus={punct:'Пунктуация',base:'Морфология и синтаксис',stress:'Ударения'};
function intelCanon(id,t){
 const s=String(t||'').trim();if(!s)return 'Без уточнения темы';
 if(id==='bio'&&/кровообращ|рефлектор|гормон|дыхательная|пищевар|мочевыдел|эндокрин/i.test(s))return intelBio.anatomy;
 if(id==='bio'&&/деление|митоз|мейоз|групп[аы] крови/i.test(s))return intelBio.genetics;
 if(id==='rus'&&/управлен|формы слов|числительн|грамматик|согласован/i.test(s))return 'Морфология и синтаксис';
 if(id==='rus'&&/лексическ|сочетаемост|избыточност/i.test(s))return 'Лексика и паронимы';
 return canonicalTopic(id,{kind:'short',q:[s]});
}
function intelEvents(){
 const out=[],bank=new Map();
 for(const u of subjects)for(const x of warmBank(u.id))bank.set(u.id+'|'+x.key,x);
 function add(src,id,t,k,d,result,self,action){
  if(!subjects.some(u=>u.id===id)||typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>day||!['ok','wrong','hint'].includes(result))return;
  out.push({src,id,topic:intelCanon(id,t),key:String(k),day:d,result,self:!!self,action});
 }
 for(const e of Object.values(warmEvents())){if(!e)continue;const x=bank.get(e.subject+'|'+e.question);if(x){const t=canonicalTopic(e.subject,x);add('warm',e.subject,t,e.question,e.day,e.result,false,{type:'world',id:e.subject,topic:t,key:x.key});}}
 for(const e of wsEvents()){const m=String(e.key).match(/^ws:(bio|math|rus):(flash|match|order):(\d+)$/);if(!m||m[1]!==e.subject||m[2]!==e.mode)continue;const i=Number(m[3]),q=wsDeck[e.subject]?.[e.mode]?.[i];if(q)add('ws',e.subject,q[0],e.key,e.day,e.result==='retry'?'wrong':e.result,e.mode==='flash',{type:'ws',id:e.subject,mode:e.mode,index:i});}
 for(const e of bioEvents()){const t=intelBio[e.module];if(t)add('bio','bio',t,e.key,e.day,e.result,false,{type:'bio',module:['botany','zoology'].includes(e.module)?'anatomy':e.module,organ:e.key?.startsWith('organ:')?e.key.split(':')[1]:null});}
 for(const e of mlEvents()){const t=intelMath[e.mode];if(t)add('math','math',t,e.key||e.mode,e.day,e.result,false,{type:'math',mode:e.mode});}
 for(const e of rlEvents()){const m=String(e.key).match(/^(punct|base|edit|stress):(\d+)$/),i=m?Number(m[2]):-1,q=m&&rlDeck[m[1]]?.[i];if(q)add('rus','rus',intelRus[e.mode]||q[0],e.key,e.day,e.result,false,{type:'rus',mode:e.mode,index:i});}
 if(window.mqPlusReady){for(const e of plusEvents()){const t=plusFind(e.key);if(t)add('plus',t.id,curriculum[t.id][t.n-1][0],t.key,e.day,e.result,false,{type:'plus',key:t.key});}for(const e of dpEvents()){const t=dpDeck[e.subject]?.find(x=>x.key===e.key);if(t)add('deep',e.subject,curriculum[e.subject][t.n-1][0],t.key,e.day,e.result==='ok'?'ok':'wrong',true,{type:'deep',id:e.subject,key:t.key});}}
 return out;
}
function intelGroups(events,from,to){
 const map=new Map();
 for(const e of events){if(e.day<from||e.day>to)continue;const k=[e.src,e.id,e.key,e.day].join('|');let g=map.get(k);if(!g){g={...e,ok:0,wrong:0,hint:0};map.set(k,g);}g[e.result]++;}
 return [...map.values()];
}
function intelQueue(events){
 const q=[];
 for(const u of subjects){
  for(const v of adaptiveCandidates(u.id,day)){const t=canonicalTopic(u.id,v.x);q.push({id:u.id,topic:intelCanon(u.id,t),source:'Разминка',due:v.due,action:{type:'world',id:u.id,topic:t,key:v.x.key}});}
  for(const x of allStudy().filter(x=>x.id===u.id&&studyDue(x.v)))q.push({id:u.id,topic:intelCanon(u.id,x.q[0]),source:'Академия · № '+(x.i+1),due:x.v.due,action:{type:'academy',id:u.id,index:x.i}});
  for(const m of ['flash','match','order'])for(const x of wsItems(u.id,m)){const due=wsDue(x.key);if(due&&due<=day)q.push({id:u.id,topic:intelCanon(u.id,x.q[0]),source:'Мастерская',due,action:{type:'ws',id:u.id,mode:m,index:Number(x.key.split(':').at(-1))}});}
 }
 const latest=new Map();for(const e of intelGroups(events,'0000-01-01',day)){if(!['bio','math','rus','plus','deep'].includes(e.src))continue;const k=e.src+'|'+e.key,prev=latest.get(k);if(!prev||e.day>prev.day)latest.set(k,e);}
 for(const e of latest.values())if(e.wrong||e.hint)q.push({id:e.id,topic:e.topic,source:intelSources[e.src]+' · ошибка / подсказка',due:null,action:e.action});
 return q.sort((a,b)=>Number(!a.due)-Number(!b.due)||String(a.due||'').localeCompare(String(b.due||''))||a.topic.localeCompare(b.topic,'ru'));
}
function intelRows(events,queue){
 const map=new Map();
 function row(id,topic){const k=id+'|'+topic;if(!map.has(k))map.set(k,{id,topic,auto:0,clean:0,hard:0,self:0,selfWeak:0,keys:new Set(),dates:new Set(),academy:0,weak:0,old:0,due:0,action:null});return map.get(k);}
 for(const u of subjects)for(const x of warmBank(u.id)){const t=canonicalTopic(u.id,x),r=row(u.id,intelCanon(u.id,t));if(state.answered[x.key])r.old++;if(!r.action)r.action={type:'world',id:u.id,topic:t};}
 for(const g of intelGroups(events,plusDays(day,-29),day)){const r=row(g.id,g.topic);if(g.self){r.self++;if(g.wrong||g.hint)r.selfWeak++;}else{r.auto++;r.keys.add(g.src+'|'+g.key);r.dates.add(g.day);if(g.ok&&!g.wrong&&!g.hint)r.clean++;else r.hard++;}if(g.wrong||g.hint||!r.action)r.action=g.action||r.action;}
 for(const a of allStudy()){const r=row(a.id,intelCanon(a.id,a.q[0]));if(a.v){r.academy++;if(a.v.result==='weak')r.weak++;}if(!r.action)r.action={type:'academy',id:a.id,index:a.i};}
 for(const e of queue){const r=row(e.id,e.topic);r.due++;r.action=e.action;}
 for(const r of map.values()){r.rate=r.auto?r.clean/r.auto:null;r.status=!r.auto?'Нет автоматических данных':r.hard&&r.rate<.8?'Нужно закрепить':r.keys.size>=5&&r.dates.size>=2&&r.rate>=.8?'Уверенная практика':'Недостаточно данных';r.priority=4*r.due+3*r.weak+2*r.hard+r.selfWeak;}
 return [...map.values()];
}
function intelWeek(events){
 const from=plusDays(day,-6),groups=intelGroups(events,from,day),auto=groups.filter(g=>!g.self),days=new Set(groups.map(g=>g.day));
 for(const field of ['days','warm'])for(const [d,v] of Object.entries(state[field]||{}))if(d>=from&&d<=day&&Object.values(v).some(Boolean))days.add(d);
 const academy=allStudy().filter(a=>a.v?.last>=from&&a.v.last<=day);for(const a of academy)days.add(a.v.last);
 let focus=0;for(const [d,v] of Object.entries(state.timer?.completed||{}))if(d>=from&&d<=day){focus+=Number(v.minutes)||0;if(v.count>0||v.minutes>0)days.add(d);}
 return {days,focus,auto:auto.length,clean:auto.filter(g=>g.ok&&!g.wrong&&!g.hint).length,self:groups.filter(g=>g.self).length,academy:academy.length};
}
function intelPlan(rows,queue){
 const mode=modeToday(),done=state.warm?.[day]||{},main=subjects.reduce((n,u)=>n+dailyWarm(u.id).slice(0,3).filter(x=>done[x.key]).length,0),plan=[];
 if(mode==='rest')return [{title:'День отдыха',desc:'Очередь сохранится. Обязательных повторений нет.',action:{type:'route',hash:'grace'}}];
 if(main<9)plan.push({title:mode==='light'?'Короткая разминка':'Основная разминка',desc:main+' / 9 выполнено · '+(mode==='light'?'5–10 мин, можно решить часть':'10–15 мин'),action:{type:'warm'}});
 const used=new Set(),ids=mode==='deep'?subjects.map(u=>u.id):Array(mode==='light'?1:2).fill(null);
 for(const id of ids){const r=queue.find(x=>(!id||x.id===id)&&!used.has(x.id+'|'+x.topic))||rows.filter(x=>(!id||x.id===id)&&x.priority>0&&x.action&&!used.has(x.id+'|'+x.topic)).sort((a,b)=>b.priority-a.priority)[0];if(!r)continue;used.add(r.id+'|'+r.topic);plan.push({title:subjects.find(u=>u.id===r.id).name+' · '+r.topic,desc:(r.due?'Срок: '+r.due:r.source||'Тема для закрепления')+' · '+(mode==='light'?'5–10 мин':mode==='normal'?'10–15 мин':'15–20 мин'),action:r.action});}
 if(!plan.length||(mode!=='light'&&plan.length<(mode==='normal'?3:4))){const u=subjects.find(u=>!state.days[day]?.[u.id])||subjects[0],a=chooseStudy(u.id);if(a)plan.push({title:'Академия · '+u.name,desc:'№ '+(a.i+1)+' · '+a.q[0]+' · '+(mode==='light'?'5 мин':'15–25 мин'),action:{type:'academy',id:u.id,index:a.i}});}
 return plan;
}
function intelOpen(a){
 if(!a)return;
 if(a.type==='plus'&&window.mqPlusReady){plusOpen(a.key);return;}if(a.type==='deep'&&window.mqPlusReady){location.hash='academy';showRoute(false);openAcademy('practice');dpId=a.id;dpKey=a.key;dpRender();$('deepPractice').open=true;$('deepPractice').scrollIntoView({block:'start'});return;}
 if(a.type==='route'){location.hash=a.hash;return;}
 if(a.type==='warm'){$('homeContinue').click();return;}
 if(a.type==='world'){location.hash='journey';showRoute(false);setTimeout(()=>{if(location.hash==='#journey')openTopic(a.id,a.topic,null,a.key||null);},50);return;}
 if(a.type==='academy'){studySubject=a.id;studyIndex=a.index;openAcademy('practice');location.hash='academy';renderStudy();return;}
 location.hash='workshop-'+({ws:'general',bio:'bio',math:'math',rus:'rus'}[a.type]||'general');
 // Defer scrolling until the hash route has made the workshop visible.
 setTimeout(()=>{
  if(window.mqPlusReady)plusActivate('workshop',{ws:'general',bio:'bio',math:'math',rus:'rus'}[a.type]);
  if(window.mqShellReady)shellWorkshop({ws:'general',bio:'bio',math:'math',rus:'rus'}[a.type]||'general');
  if(a.type==='ws'){wsSubject=a.id;wsMode=a.mode;wsRound=null;wsRefresh(true);const x=wsItems(a.id,a.mode)[a.index];if(x){wsItem=x;wsRound={revealed:false,done:false,left:null,pairs:new Set(),mistakes:0,order:[],shuffled:wsShuffle(Array.from({length:a.mode==='match'?x.q[1].length:a.mode==='order'?x.q[2].length:0},(_,i)=>i))};wsDraw();}$('wsGame').scrollIntoView({block:'center'});}
  if(a.type==='bio'){bioTab(a.module);if(a.organ&&organModels[a.organ]){organId=a.organ;$('organSelect').value=a.organ;organStart('build');}$('bioLab').scrollIntoView({block:'start'});}
  if(a.type==='math'){mlSwitch(a.mode);$('mathLab').scrollIntoView({block:'start'});}
  if(a.type==='rus'){rlSwitch(a.mode);if(Number.isInteger(a.index)&&rlDeck[a.mode]?.[a.index]){rlIndex=a.index;rlSelected=new Set();rlReplacement=-1;rlLocked=false;rlDraw();}$('rusLab').scrollIntoView({block:'start'});}
 },50);
}
function intelRouteRow(title,desc,action){const el=node('div',undefined,'intel-route'),body=node('div');body.append(node('h4',title),node('p',desc,'small'));el.append(body);if(action)el.append(studyButton('Открыть',()=>intelOpen(action)));return el;}
function intelData(){const es=intelEvents(),q=intelQueue(es),rows=intelRows(es,q);return {es,q,rows,plan:intelPlan(rows,q)};}
function intelHome(){const el=$('intelHome');if(!el)return;const {plan}=intelData(),a=node('a','Весь персональный маршрут →');a.href='#intelligence';el.hidden=false;el.replaceChildren(node('h4','Компас искателя'),node('p',plan[0]?.title||'Выбери удобную тренировку','small'),a);}
function intelRender(){
 const {es,q,rows,plan}=intelData(),w=intelWeek(es);
 $('intelLoad').textContent=foundationModes[modeToday()].label+' · '+foundationModes[modeToday()].time;
 $('intelRoute').replaceChildren(...plan.map(p=>intelRouteRow(p.title,p.desc,p.action)));
 const metrics=[[w.days.size+'/7','Дней с активностью'],[w.focus+' мин','Завершённый фокус'],[w.clean+'/'+w.auto,'Чистых автоматических решений / вопросо-дней'],[w.self,'Самооценок за неделю'],[w.academy,'Позиций Академии с последней записью за неделю']];
 $('intelWeek').replaceChildren(...metrics.map(([n,t])=>{const el=node('div',undefined,'intel-metric');el.append(node('strong',String(n)),node('span',t,'small'));return el;}));
 $('intelCalendar').replaceChildren(...Array.from({length:7},(_,i)=>{const d=plusDays(day,i-6),el=node('div',d.slice(8)+'.'+d.slice(5,7),'intel-day'+(w.days.has(d)?' intel-active':''));el.setAttribute('aria-label',d+(w.days.has(d)?' — есть учебная активность':' — не зарегистрирована'));return el;}));
 document.querySelectorAll('[data-intel-subject]').forEach(b=>{b.classList.toggle('selected',b.dataset.intelSubject===intelSubject);b.setAttribute('aria-pressed',String(b.dataset.intelSubject===intelSubject));});
 const list=rows.filter(r=>r.id===intelSubject).sort((a,b)=>b.priority-a.priority||a.topic.localeCompare(b.topic,'ru'));
 $('intelTopics').replaceChildren(...list.map(r=>{const el=node('div',undefined,'intel-topic');el.append(node('h4',r.topic),node('span',r.status,'intel-label'));if(r.auto){const bar=node('div',undefined,'intel-bar'),f=node('span');f.style.width=(100*r.rate)+'%';bar.append(f);el.append(bar,node('p',r.clean+' / '+r.auto+' чистых вопросо-дней · '+r.keys.size+' разных заданий · '+r.dates.size+' дней','small'));}el.append(node('p','Исторически решено в банке: '+r.old+' · самооценок за 30 дней: '+r.self+' · записей Академии: '+r.academy+' (требуют закрепления: '+r.weak+')','small'));if(r.due)el.append(node('p','В очереди закрепления: '+r.due,'small'));if(r.action)el.append(studyButton('Тренировать тему',()=>intelOpen(r.action)));return el;}));
 const queueEl=$('intelQueue');queueEl.replaceChildren(node('p',q.length+' записей в очереди · показано до 15','small'));for(const x of q.slice(0,15))queueEl.append(intelRouteRow(subjects.find(u=>u.id===x.id).name+' · '+x.topic,x.source+(x.due?' · '+x.due:' · без установленного срока'),x.action));if(!q.length)queueEl.append(node('p','Нет назначенных повторений. Можно изучать новую тему.','small'));
 const sourceEl=$('intelSources');sourceEl.replaceChildren();for(const [k,t] of Object.entries(intelSources)){const n=k==='academy'?allStudy().filter(x=>x.v).length+' текущих записей':es.filter(e=>e.src===k).length+' событий';sourceEl.append(node('p',t+': '+n,'small'));}
}
function intelChanged(){if(intelPending)return;intelPending=true;setTimeout(()=>{intelPending=false;const p=location.hash.slice(1)||'home';if(p==='intelligence')intelRender();else if(p==='home')intelHome();},120);}
function initIntel(){document.querySelectorAll('[data-intel-subject]').forEach(b=>b.onclick=()=>{intelSubject=b.dataset.intelSubject;intelRender();});window.mqIntelReady=true;intelHome();if(location.hash==='#intelligence')intelRender();}
initIntel();
