'use strict';
// Preserve all existing 12-question diagnostic attempts and exercise keys.
const mq95Extra=[{"key":"mq95-diag-bio-3","id":"bio","n":3,"p":"В клетках диплоидного вида 2n=18. Сколько молекул ядерной ДНК в одной клетке после нормального мейоза II и цитокинеза?","ans":"9","ex":"Гаплоидная клетка имеет n=9 однохроматидных хромосом.","level":2},{"key":"mq95-diag-bio-4","id":"bio","n":4,"p":"При полном доминировании скрестили Aa × aa. Какой процент потомства имеет рецессивный фенотип при одинаковой жизнеспособности?","ans":"50","ex":"Гаметы первого родителя A и a по 1/2, второго — только a; половина потомства aa.","level":2},{"key":"mq95-diag-bio-21","id":"bio","n":21,"p":"В одинаковых условиях в контроле проросло 18 семян из 30, в опыте — 12 из 30. На сколько процентных пунктов уменьшилась доля проросших?","ans":"20","ex":"60%−40%=20 процентных пунктов.","level":2},{"key":"mq95-diag-math-2","id":"math","n":2,"p":"Найди скалярное произведение векторов (4; −3) и (2; 5).","ans":"-7","ex":"4·2+(−3)·5=8−15=−7.","level":2},{"key":"mq95-diag-math-5","id":"math","n":5,"p":"Два независимых события имеют вероятности 0,6 и 0,75. Найди вероятность того, что ни одно из них не произойдёт.","ans":"0,1","ex":"(1−0,6)(1−0,75)=0,4·0,25=0,1.","level":2},{"key":"mq95-diag-math-12","id":"math","n":12,"p":"Найди наименьшее значение f(x)=x²−6x+11 на отрезке [−1;4].","ans":"2","ex":"f(x)=(x−3)²+2; точка x=3 входит в отрезок.","level":2},{"key":"mq95-diag-rus-4","id":"rus","n":4,"p":"Выбери нормативные ударения: 1) свЁкла; 2) тортЫ; 3) красИвее; 4) облегчИть; 5) кУхонный. Запиши цифры по возрастанию.","ans":"1345","ex":"Нормативно тОрты; остальные отмеченные ударения верны.","level":2},{"key":"mq95-diag-rus-15","id":"rus","n":15,"p":"Вставь Н или НН: «ветре..ый день». Запиши прилагательное целиком.","ans":"ветреный","ex":"Ветреный — исключение с одной Н.","level":2},{"key":"mq95-diag-rus-20","id":"rus","n":20,"p":"Укажи позиции запятых: Я заметил (1) что (2) когда ветер стих (3) море стало спокойнее. Цифры по возрастанию.","ans":"123","ex":"Выделяется изъяснительное придаточное, а внутри него — придаточное времени; при отсутствии соотносительного «то» запятая на стыке союзов нужна.","level":2}];
for(const q of mq95Extra){if(plusByKey.has(q.key))throw Error('Duplicate '+q.key);plusDeck[q.id].push(q);plusByKey.set(q.key,q);}
dpCoverage();
let mq95Selection=null,mq95Cache=null;
function mq95State(){
 const raw=plusEvents();
 if(mq95Cache?.raw===raw&&mq95Cache.day===day)return mq95Cache;
 const events=raw.map(e=>({...e,key:mq73Canonical(e.key)})),grouped=new Map(),reviews=new Map(),latest=new Map();
 for(const e of events){if(!grouped.has(e.key))grouped.set(e.key,[]);grouped.get(e.key).push(e);if(!latest.has(e.key)||String(e.at)>=String(latest.get(e.key).at))latest.set(e.key,e);}
 for(const [k,rows] of grouped)reviews.set(k,mq95Review(rows,day));
 return mq95Cache={raw,events,day,reviews,latest};
}
function mq95ExamWeak(id){
 return [...new Set(mq93Diagnostics(mq93Entries(),state.authorExamMarks,{}).filter(x=>x.subject===id&&['wrong','blank','self-weak'].includes(x.result)).map(x=>x.n))];
}
plusSession=function(id){
 return Object.entries(state.plusSessions||{}).filter(([,s])=>s?.id===id&&!s.finished&&Array.isArray(s.keys)&&s.keys.length>0&&s.keys.length<=100&&new Set(s.keys).size===s.keys.length&&s.keys.every(k=>plusFind(k)?.id===id)).sort((a,b)=>String(b[1].at).localeCompare(String(a[1].at)))[0];
};
plusDiagKeys=function(id){return mq95DiagnosticKeys(mq73Pool(id),mq95State().events,finalConfig[id].short,day);};
const mq95OldPlusRender=plusRender;
plusRender=function(){
 mq95OldPlusRender();const q=plusTask(),s=plusActiveSession();
 $('plusDiagnose').textContent=plusSession(plusId)?'Продолжить диагностику':'Диагностика · '+plusDiagKeys(plusId).length;
 if(plusMode==='diagnostic'&&s){
  $('plusStatus').textContent='Диагностика · '+(Object.keys(s.answers||{}).length+1)+' / '+s.keys.length+' · ответы и объяснения после завершения';
 }else if(mq95Selection?.q.key===q.key){
  const x=mq95Selection,reason=x.r.dueNow?'Наступил срок повторения':x.r.bad&&x.r.last===day?'Разбор сегодняшней ошибки':x.r.due===null?'Новый вариант':'Повтор раньше срока — по желанию';
  $('plusStatus').textContent=reason+' · '+(x.l.level===3?'повышенная':'базовая')+' рекомендованная сложность · '+x.l.clean+'/'+x.l.recent+' чистых вопросо-дней, '+x.l.varied+' разных заданий; '+(x.l.examWeak?'есть слабый результат последнего экзамена':'без автоматической оценки уровня ЕГЭ');
 }
};
plusAdaptive=function(id,number=null){
 const x=mq95Choose(mq73Pool(id),mq95State().events,day,mq73Canonical(plusKey),number,mq95ExamWeak(id));mq95Selection=x;return x?.q||plusDeck[id][0];
};
plusReview=function(){
 const {reviews,latest}=mq95State(),all=mq73Pool(plusId).filter(q=>{const r=reviews.get(q.key);return r&&(r.dueNow||(r.bad&&r.last===day&&latest.get(q.key)?.result!=='ok'));});
 if(!all.length){plusSetTask(plusAdaptive(plusId),'practice');$('plusStatus').textContent='Нет повторений со сроком на сегодня. Новая практика по желанию.';return;}
 const q=all.sort((a,b)=>String(reviews.get(a.key).due).localeCompare(String(reviews.get(b.key).due))||a.n-b.n)[0];
 mq95Selection=null;plusSetTask(q,'review');$('plusStatus').textContent='Интервальное повторение · срок '+reviews.get(q.key).due+' · этап '+(reviews.get(q.key).stage+1)+' из 5';
};
plusFinish=function(early){
 const s=plusActiveSession();if(!s)return;
 if(!s.finished){s.finished=new Date().toISOString();s.partial=!!early;save();}
 const answered=s.keys.filter(k=>typeof s.answers?.[k]==='boolean'),correct=answered.filter(k=>s.answers[k]),missing=s.keys.filter(k=>!answered.includes(k)),wrong=answered.filter(k=>!s.answers[k]);
 plusMode='practice';mq95Selection=null;plusSetTask(plusFind(s.keys[0]));
 $('plusStatus').textContent='Диагностика '+(s.partial?'остановлена':'завершена')+': '+correct.length+' верно из '+answered.length+' отвеченных; охват '+answered.length+'/'+s.keys.length+'. Не баллы ЕГЭ.';
 const root=$('plusResult');root.replaceChildren(node('h4','Результаты диагностики'));
 for(const k of [...wrong,...missing]){const q=plusFind(k),row=node('div',undefined,'plus-diagnostic-row');row.append(node('p','№ '+q.n+' · '+(answered.includes(k)?'ошибка':'не проверено')+' · '+q.p));if(answered.includes(k))row.append(node('p','Ответ: '+q.ans.split(';')[0]+'. '+q.ex,'small'));row.append(studyButton('Тренировать номер',()=>plusSetTask(q,'review')));root.append(row);}
 if(!wrong.length&&!missing.length)root.append(node('p','Все задания этого набора решены верно. Это не гарантирует освоения всего кодификатора.','small'));
 plusSessionKey=null;mq95DiagnosticArchive();
};
function mq95OpenDiagnostic(id){
 if(plusMode==='diagnostic'&&plusActiveSession()&&!plusActiveSession().finished&&plusId!==id){if(!confirm('Переключить предмет? Незавершённая диагностика сохранится.'))return;}
 mq75Route('academy');openAcademy('practice');plusId=id;plusStartDiag();$('plusPractice').open=true;mq75Scroll('plusPractice');
}
function mq95DiagnosticArchive(){
 const root=$('mq95DiagnosticHistory');if(!root)return;
 root.replaceChildren();
 for(const id of mq95Subjects){
  const items=Object.entries(state.plusSessions||{}).filter(([,s])=>s?.id===id&&Array.isArray(s.keys)).sort((a,b)=>String(b[1].at).localeCompare(String(a[1].at))),last=items.find(([,s])=>s.finished)?.[1],active=plusSession(id),p=plusDiagKeys(id);
  const el=node('div',undefined,'bio-description');
  el.append(node('h4',finalConfig[id].name+' · '+p.length+' номеров краткой части'),node('p',active?'Незавершённая диагностика · '+Object.keys(active[1].answers||{}).length+'/'+active[1].keys.length:last?'Последняя завершённая: '+last.keys.filter(k=>last.answers?.[k]===true).length+' верно из '+last.keys.filter(k=>typeof last.answers?.[k]==='boolean').length+' отвеченных; охват '+last.keys.filter(k=>typeof last.answers?.[k]==='boolean').length+'/'+last.keys.length:'Нет завершённой диагностики','small'),studyButton(active?'Продолжить':'Начать диагностику',()=>mq95OpenDiagnostic(id)));
  if(items.some(([,s])=>s.finished)){
   const h=node('details');h.append(node('summary','История диагностик'));
   for(const [,s] of items.filter(([,s])=>s.finished).slice(0,10)){const done=s.keys.filter(k=>typeof s.answers?.[k]==='boolean'),good=done.filter(k=>s.answers[k]);h.append(node('p',String(s.finished).slice(0,10)+' · '+good.length+'/'+done.length+' · охват '+done.length+'/'+s.keys.length+(s.partial?' · остановлена':''),'small'));}
   el.append(h);
  }
  root.append(el);
 }
}
const mq95OldQueue=intelQueue;
intelQueue=function(events){
 const q=mq95OldQueue(events).filter(x=>x.action?.type!=='plus'),{reviews,latest}=mq95State();
 for(const [k,r] of reviews){
  const task=plusFind(k);if(!task)continue;
  const immediate=r.bad&&r.last===day&&latest.get(k)?.result!=='ok';
  if(!r.dueNow&&!immediate)continue;
  q.push({id:task.id,topic:mq76Title(task.id,task),source:r.dueNow?'Интервальное повторение · этап '+(r.stage+1)+'/5':'Разбор сегодняшней ошибки',due:r.dueNow?r.due:null,priority:r.dueNow?1:2,at:r.due||'',action:{type:'plus',key:k}});
 }
 return q.sort((a,b)=>(a.priority??3)-(b.priority??3)||(b.repeats||0)-(a.repeats||0)||String(a.at||'').localeCompare(String(b.at||'')));
};
function mq95Config(){const c=state.studyCalendar||{};return {dates:Object.fromEntries(mq95Subjects.map(id=>[id,mq95Date(c.dates?.[id])?c.dates[id]:mq95Dates[id]])),anchor:Object.hasOwn(c,'anchor')?(mq95Date(c.anchor)?c.anchor:''):'2026-12-15',overrides:c.overrides&&typeof c.overrides==='object'&&!Array.isArray(c.overrides)?{...c.overrides}:{}};}
const mq95Kind={shift:'Смена',recovery:'После смены · восстановление',normal:'Обычный день',deep:'Свободный день',rest:'Отдых',light:'Лёгкий день',exam:'Экзамен',eve:'Накануне экзамена',done:'Все даты прошли'};
function mq95Weakness(){
 const out={bio:0,math:0,rus:0};for(const id of mq95Subjects)out[id]=mq95ExamWeak(id).length;
 for(const [k,r] of mq95State().reviews)if(r.dueNow||r.bad){const q=plusFind(k);if(q)out[q.id]++;}
 return out;
}
function mq95CalendarFields(){
 const c=mq95Config();for(const id of mq95Subjects)$('mq95Date-'+id).value=c.dates[id];
 $('mq95Anchor').value=c.anchor;if(!mq95Date($('mq95CalendarFrom').value))$('mq95CalendarFrom').value=day;if(!mq95Date($('mq95OverrideDate').value))$('mq95OverrideDate').value=day;
}
function mq95CalendarRender(){
 const c=mq95Config(),weak=mq95Weakness(),start=mq95Date($('mq95CalendarFrom').value)?$('mq95CalendarFrom').value:day,root=$('mq95CalendarRows'),today=mq95CalendarDay(day,c,weak);
 $('mq95CalendarToday').textContent=mq95Kind[today.kind]+' · '+today.minutes+' мин'+(today.subjects.length?' · '+today.subjects.map(s=>finalConfig[s.id].name).join(', '):'');
 $('mq95CalendarApply').disabled=today.kind==='done';
 root.replaceChildren();
 for(let i=0;i<14;i++){const d=mq95CalendarDay(mq95Day(start,i),c,weak),el=node('div',undefined,'bio-description');el.append(node('h4',d.date+' · '+mq95Kind[d.kind]+(d.minutes?' · '+d.minutes+' мин':'')));if(d.exams?.length)el.append(node('p',d.exams.map(id=>finalConfig[id].name).join(', ')+(d.conflict?' · проверь график: '+mq95Kind[d.conflict]:''),'small'));for(const s of d.subjects)el.append(node('p',finalConfig[s.id].name+' · '+s.minutes+' мин · '+s.stage,'small'));root.append(el);}
 const end=Object.values(c.dates).filter(mq95Date).sort().at(-1),summary=$('mq95CalendarSummary');summary.replaceChildren();
 if(!end||day>end){$('mq95CalendarOverrides').replaceChildren();return;}
 let days=0,minutes=0,rest=0,byId={bio:0,math:0,rus:0};
 for(let d=day;d<=end&&days<730;d=mq95Day(d,1)){const a=mq95CalendarDay(d,c,weak);days++;minutes+=a.minutes;if(!a.minutes)rest++;for(const s of a.subjects)byId[s.id]+=s.minutes;}
 summary.append(node('p','До последней введённой даты: '+days+' календарных дней (включая сегодня), '+Math.round(minutes/60*10)/10+' ч плановой подготовки, '+rest+' дней без учебной нагрузки, включая экзамены. Прогноз пересчитывается, это не фактические часы.','small'));
 for(const id of mq95Subjects)summary.append(node('p',finalConfig[id].name+' · '+Math.round(byId[id]/60*10)/10+' ч','small'));
 const rows=$('mq95CalendarOverrides');rows.replaceChildren();
 for(const [d,kind] of Object.entries(c.overrides).sort((a,b)=>a[0].localeCompare(b[0]))){if(!mq95Date(d)||!mq95Kind[kind]||d<day)continue;const row=node('div',undefined,'row');row.append(node('span',d+' · '+mq95Kind[kind],'small'),studyButton('Убрать исключение',()=>{state.studyCalendar=mq95Config();delete state.studyCalendar.overrides[d];save();mq95CalendarRender();}));rows.append(row);}
}
$('mq95CalendarSave').onclick=()=>{
 const dates=Object.fromEntries(mq95Subjects.map(id=>[id,$('mq95Date-'+id).value])),anchor=$('mq95Anchor').value;
 if(!Object.values(dates).every(d=>mq95Date(d)&&d>='2026-12-01'&&d<='2027-12-31')||(anchor&&!mq95Date(anchor))){$('mq95CalendarStatus').textContent='Проверь даты экзаменов и дату смены.';return;}
 state.studyCalendar={...mq95Config(),dates,anchor};save();$('mq95CalendarStatus').textContent=storageOK?'Настройки сохранены в браузере.':'Локальное сохранение недоступно; экспортируй резервную копию.';mq95CalendarRender();
};
$('mq95OverrideSave').onclick=()=>{
 const date=$('mq95OverrideDate').value,kind=$('mq95OverrideKind').value;
 if(!mq95Date(date)||date<day||!['shift','recovery','normal','deep','rest','light'].includes(kind)){$('mq95CalendarStatus').textContent='Укажи будущую дату или сегодня и тип дня.';return;}
 state.studyCalendar=mq95Config();state.studyCalendar.overrides[date]=kind;save();mq95CalendarRender();
};
$('mq95CalendarFrom').onchange=mq95CalendarRender;
$('mq95CalendarPrev').onclick=()=>{$('mq95CalendarFrom').value=mq95Day($('mq95CalendarFrom').value||day,-14);mq95CalendarRender();};
$('mq95CalendarNext').onclick=()=>{$('mq95CalendarFrom').value=mq95Day($('mq95CalendarFrom').value||day,14);mq95CalendarRender();};
$('mq95CalendarApply').onclick=()=>{
 const k=mq95CalendarDay(day,mq95Config(),mq95Weakness()).kind,m={shift:'light',recovery:'rest',normal:'normal',deep:'deep',rest:'rest',light:'light',exam:'rest',eve:'light'}[k];
 if(!m)return;if(!state.studyCalendar)state.studyCalendar=mq95Config();state.modes[day]=m;save();renderQuests();renderHome();intelRender();
};
const mq95OldPlan=intelPlan;
intelPlan=function(rows,queue,mode=modeToday()){
 if(!state.studyCalendar||mode==='rest'||mq93Active().length)return mq95OldPlan(rows,queue,mode);
 const focus=mq95CalendarDay(day,mq95Config(),mq95Weakness()).subjects.map(s=>s.id);
 if(!focus.length)return mq95OldPlan(rows,queue,mode);
 const rank=x=>focus.includes(x.id)?focus.indexOf(x.id):99;
 return mq95OldPlan(rows,queue.slice().sort((a,b)=>(a.priority??3)-(b.priority??3)||(b.repeats||0)-(a.repeats||0)||rank(a)-rank(b)||String(a.at||'').localeCompare(String(b.at||''))),mode);
};
const mq95OldIntelRender=intelRender;
intelRender=function(){mq95OldIntelRender();mq95DiagnosticArchive();mq95CalendarRender();};
const mq95OldCloudRefresh=refreshAfterCloud;
refreshAfterCloud=function(){mq95Cache=null;mq95OldCloudRefresh();mq95CalendarFields();mq95CalendarRender();mq95DiagnosticArchive();};
$('plusReview').onclick=plusReview;$('plusDiagnose').onclick=plusStartDiag;
mq95CalendarFields();mq95CalendarRender();mq95DiagnosticArchive();
if(location.hash==='#intelligence')intelRender();else if(['','#home','#character'].includes(location.hash))intelHome();
