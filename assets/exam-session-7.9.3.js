'use strict';
// Integrated author exam: no answers/solutions rendered before submission.
const mq93Root=$('mq93Exam'),mq93Archive=$('mq93Archive');
let mq93Selected=null,mq93Number=1,mq93Mounted='',mq93Field=null;
function mq93Entries(){return Object.entries(mq93Obj(state.authorExamAttempts)).filter(([,s])=>mq93Valid(s)).sort((a,b)=>b[1].start-a[1].start||b[0].localeCompare(a[0]));}
function mq93Active(){return mq93Entries().filter(([,s])=>!s.finished);}
function mq93Get(id){return mq93Obj(state.authorExamAttempts)[id];}
function mq93Label(s){return finalConfig[s.subject].name+' · '+s.variant;}
function mq93Date(t){return new Date(t).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'short',timeStyle:'short'});}
function mq93Clock(s){const sec=mq93Remaining(s,Date.now());return Math.floor(sec/3600)+':'+String(Math.floor(sec/60)%60).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}
function mq93Select(id,n=1){const active=mq93Active();if(active.length&&!active.some(([k])=>k===id))id=active[0][0];const s=mq93Get(id);if(!mq93Valid(s))return;mq93Selected=id;mq93Number=Math.max(1,Math.min(mq93Count(s),n));mq93Mounted='';mq93Render();}
function mq93Start(paper){
 mq93Expire();const active=mq93Active();
 if(active.length){mq93Select(active[0][0]);return;}
 if(finalCurrent()){alert('Сначала заверши уже начатый пробник ФИПИ или мини-вариант.');return;}
 const p=mq80Papers[paper];if(!p)return;
 if(!confirm('Начать '+mq80Name(p)+'? Таймер не останавливается при закрытии вкладки. Черновики тренировки не будут перенесены.'))return;
 const id=finalSessionId(),s=mq93Create(paper,p,Date.now(),finalConfig[p.id].minutes,p.id==='rus'?(p.texts||mq79RusTexts):[]);
 state.authorExamAttempts=mq93Obj(state.authorExamAttempts);state.authorExamAttempts[id]=s;
 mq93Selected=id;mq93Number=1;mq93Mounted='';save();renderFinal();
}
function mq93Finish(id,expired=false){
 const s=mq93Get(id);if(!s||s.finished)return;
 if(!expired&&Date.now()<s.end&&!confirm('Завершить попытку? Ответы будут зафиксированы, после этого откроется разбор.'))return;
 if(mq93Close(s,Date.now(),expired?'timeout':'submitted')){mq93Mounted='';save();renderFinal();}
}
function mq93Expire(){
 let changed=false;
 for(const [,s] of mq93Active())if(Date.now()>=s.end)changed=mq93Close(s,Date.now(),'timeout')||changed;
 if(changed){mq93Mounted='';save();return true;}return false;
}
function mq93Mark(id,n,value){
 const s=mq93Get(id);if(!s?.finished||n<=s.snapshot.short.length||n>mq93Count(s)||!String(s.answers?.[n]||'').trim())return;
 state.authorExamMarks=mq93Obj(state.authorExamMarks);state.authorExamMarks[id]=mq93Obj(state.authorExamMarks[id]);state.authorExamMarks[id][n]=value;
 save();mq93Mounted='';mq93Render();
}
function mq93Reviewed(id,n,value=true){
 const s=mq93Get(id);if(!s?.finished||n<1||n>mq93Count(s))return;
 state.authorExamReviewed=mq93Obj(state.authorExamReviewed);state.authorExamReviewed[id]=mq93Obj(state.authorExamReviewed[id]);state.authorExamReviewed[id][n]=!!value;
 save();mq93Mounted='';mq93Render();
}
function mq93Text(s,n){
 const p=s.snapshot;if(s.subject!=='rus'||!p.texts.length)return null;
 return n<=3?mq79Text('Исходный текст · задания 1–3',p.texts[0]):n>=23?mq79Text('Исходный текст · задания 23–27',p.texts[1]):null;
}
function mq93Nav(s){
 const total=mq93Count(s),map=$('mq93Numbers');if(!map)return;
 map.replaceChildren(...Array.from({length:total},(_,i)=>{
 const n=i+1,b=studyButton(String(n),()=>{mq93Number=n;mq93Mounted='';mq93Render();});b.classList.toggle('selected',n===mq93Number);
 b.setAttribute('aria-pressed',String(n===mq93Number));b.setAttribute('aria-label','Задание '+n+(String(s.answers?.[n]||'').trim()?', ответ записан':'')+(s.flags?.[n]?', отложено':''));
 if(String(s.answers?.[n]||'').trim())b.classList.add('done');if(s.flags?.[n])b.classList.add('flagged');return b;}));
 const filled=Object.values(mq93Obj(s.answers)).filter(x=>typeof x==='string'&&x.trim()).length;
 $('mq93Progress').textContent='Заполнено: '+filled+'/'+total+' · отложено: '+Object.values(mq93Obj(s.flags)).filter(Boolean).length;
}
function mq93ArchiveRender(){
 const rows=$('mq93ArchiveRows');rows.replaceChildren();
 const entries=mq93Entries();
 if(!entries.length){rows.append(node('p','Экзаменационных попыток пока нет.','small'));return;}
 for(const [id,s] of entries){
  const rs=mq93Results(s,state.authorExamMarks?.[id]),correct=rs.filter(r=>r.result==='ok').length,answered=rs.filter(r=>r.auto&&r.result!=='blank').length;
  const row=node('div',undefined,'intel-route'),body=node('div');
  body.append(node('h4',mq93Label(s)),node('p',mq93Date(s.start)+' · '+(s.finished?'затрачено '+Math.ceil((s.finished-s.start)/60000)+' мин · ':'')+(s.finished?'верно '+correct+'/'+s.snapshot.short.length+' кратких; отвечено '+answered+'; '+(s.reason==='timeout'?'время истекло':'завершено'):'незавершённая попытка'),'small'));
  row.append(body,studyButton(s.finished?'Разбор':'Продолжить',()=>mq93Select(id)));rows.append(row);
 }
}
function mq93DiagnosticRender(){
 const root=$('mq93Diagnostic');root.replaceChildren();
 const entries=mq93Entries(),rows=mq93Diagnostics(entries,state.authorExamMarks,state.authorExamReviewed);
 if(!entries.some(([,s])=>s.finished)){root.append(node('p','После первой завершённой попытки появятся рекомендации по номерам.','small'));return;}
 if(!rows.length){root.append(node('p','В последних попытках нет неразобранных ошибок, пропусков или ответов без самооценки. Это не гарантия освоения всех тем.','small'));return;}
 for(const r of rows.slice(0,12)){
  const title=finalConfig[r.subject].name+' · № '+r.n,desc=({wrong:'Неверный ответ',blank:'Пропущено', 'self-weak':'Нужно повторить',pending:'Ожидает самопроверки'})[r.result]+' · вариант '+mq93Get(r.attempt).variant+(r.repeats>1?' · ошибки/слабая самооценка в '+r.repeats+' из '+r.sample+' последних попыток':'');
  root.append(intelRouteRow(title,desc,{type:'exam-review',id:r.subject,n:r.n,attempt:r.attempt}));
 }
}
function mq93Render(){
 const active=mq93Active();
 if(active.length&&!active.some(([id])=>id===mq93Selected))mq93Selected=active[0][0];
 if(!mq93Get(mq93Selected))mq93Selected=active[0]?.[0]||null;
 mq93Archive.hidden=!!active.length;$('mq93DiagnosticCard').hidden=!!active.length;
 let s=mq93Get(mq93Selected);
 $('mq93StartBtn').disabled=!!active.length||!!finalCurrent();
 $('mq93Paper').disabled=!!active.length||!!finalCurrent();
 $('mq93ActiveNotice').textContent=active.length?'Активных попыток: '+active.length+'. Таймер идёт независимо от выбранной страницы.':'Начни отдельную попытку. Тренировочные черновики не изменятся.';
 if(active.length>1){
  const notice=$('mq93ActiveNotice');notice.append(node('p','После синхронизации обнаружено несколько активных попыток. Их данные сохранены. Выбери нужную; время во всех продолжает идти.','small'));
  const buttons=node('div',undefined,'row');for(const [id,v] of active)buttons.append(studyButton(mq93Label(v)+' · '+mq93Date(v.start),()=>mq93Select(id)));notice.append(buttons);
 }
 const pane=$('mq93Session');
 if(!s){pane.hidden=true;mq93Mounted='';mq93ArchiveRender();mq93DiagnosticRender();return;}
 pane.hidden=false;mq93Number=Math.max(1,Math.min(mq93Count(s),mq93Number));
 const stamp=mq93Selected+':'+mq93Number+':'+String(s.finished||'active')+':'+String(state.authorExamMarks?.[mq93Selected]?.[mq93Number]||'')+':'+String(!!state.authorExamReviewed?.[mq93Selected]?.[mq93Number])+':'+JSON.stringify(s.snapshot.short[mq93Number-1]||s.snapshot.deep[mq93Number-s.snapshot.short.length-1]);
 $('mq93SessionTitle').textContent=mq93Label(s)+(s.finished?' · разбор':' · экзамен');
 $('mq93Time').textContent=s.finished?'Завершено':mq93Clock(s);
 mq93Nav(s);
 if(stamp!==mq93Mounted){
  mq93Mounted=stamp;mq93Field=null;const root=$('mq93Question');root.replaceChildren();
  const n=mq93Number,short=n<=s.snapshot.short.length,q=short?s.snapshot.short[n-1]:s.snapshot.deep[n-s.snapshot.short.length-1],passage=mq93Text(s,n);
  if(passage)root.append(passage);
  root.append(node('h4','№ '+n+(short?'':' · '+q[0])),node('p',short?q[0]:q[1],'rl-reading'));
  const diagram=short?q[4]:q[3];if(diagram&&mq79Diagrams[diagram])root.append(mq79Diagram(diagram));
  const field=node(short?'input':'textarea');if(short){field.type='text';field.autocomplete='off';}else field.rows=s.subject==='rus'?12:6;
  field.maxLength=20000;field.value=String(s.answers?.[n]||'');field.readOnly=!!s.finished;field.setAttribute('aria-label','Экзамен: ответ на задание '+n);root.append(field);mq93Field=field;
  if(!s.finished){field.oninput=()=>{const v=mq93Get(mq93Selected);if(mq93Write(v,n,field.value,Date.now())){save();mq93Nav(v);}else{mq93Expire();mq93Mounted='';mq93Render();}};}
  else{
   const r=mq93Results(s,state.authorExamMarks?.[mq93Selected])[n-1],label={ok:'Верно',wrong:'Неверно',blank:'Без ответа',pending:'Не проверено', 'self-ok':'Самооценка: решено','self-weak':'Самооценка: повторить'}[r.result];
   root.append(node('p',label),...(short?[node('p','Ответ: '+q[1].replaceAll(';',' / ')),node('p',q[2])]:q[2].map(t=>node('p',t))));
   if(!short&&r.answer.trim()){const marks=node('div',undefined,'row');marks.append(studyButton('Самопроверка: решено',()=>mq93Mark(mq93Selected,n,'self-ok')),studyButton('Нужно повторить',()=>mq93Mark(mq93Selected,n,'self-weak')));root.append(marks);}
   if(r.result!=='ok'&&!state.authorExamReviewed?.[mq93Selected]?.[n])root.append(studyButton('Разобрано · убрать из очереди',()=>mq93Reviewed(mq93Selected,n)));
   else if(state.authorExamReviewed?.[mq93Selected]?.[n])root.append(node('p','Разбор отмечен. Это не меняет экзаменационный результат.','small'),studyButton('Вернуть в очередь',()=>mq93Reviewed(mq93Selected,n,false)));
   const total=mq93Results(s,state.authorExamMarks?.[mq93Selected]);root.append(node('p','Итог: '+total.filter(x=>x.result==='ok').length+'/'+s.snapshot.short.length+' полностью верных кратких; '+total.filter(x=>x.result==='pending').length+' развёрнутых ожидают самооценки. Не первичные и не тестовые баллы ЕГЭ.','small'));
  }
 }else if(mq93Field&&document.activeElement!==mq93Field)mq93Field.value=String(s.answers?.[mq93Number]||'');
 $('mq93Prev').disabled=mq93Number===1;$('mq93Next').disabled=mq93Number===mq93Count(s);
 $('mq93Flag').hidden=!!s.finished;$('mq93Flag').textContent=s.flags?.[mq93Number]?'Снять отметку':'Отложить';$('mq93Finish').hidden=!!s.finished;
 mq93ArchiveRender();mq93DiagnosticRender();
}
function mq93Go(id,n){mq75Route('final');mq93Select(id,n);mq93Root.scrollIntoView({block:'start'});}
$('mq93Paper').replaceChildren(...Object.entries(mq80Papers).map(([k,p])=>{const o=node('option',mq80Name(p)+' · '+finalConfig[p.id].minutes+' мин');o.value=k;return o;}));
$('mq93StartBtn').onclick=()=>mq93Start($('mq93Paper').value);
$('mq93Prev').onclick=()=>{mq93Number--;mq93Mounted='';mq93Render();};
$('mq93Next').onclick=()=>{mq93Number++;mq93Mounted='';mq93Render();};
$('mq93Flag').onclick=()=>{const s=mq93Get(mq93Selected);if(mq93Write(s,mq93Number,!s.flags?.[mq93Number],Date.now(),true)){save();mq93Render();}};
$('mq93Finish').onclick=()=>mq93Finish(mq93Selected);
const mq93OldFinal=renderFinal;
renderFinal=function(){
 mq93OldFinal();const busy=!!mq93Active().length;
 if(busy){for(const id of ['mqMathTrial','mq79BioTrial','mq79RusTrial','mq80Resume','finalReview'])$(id).hidden=true;$('finalStart').disabled=true;$('finalMiniStart').disabled=true;}
 else $('mq80Resume').hidden=false;
 mq93Render();
};
const mq93OldStart=finalStart;
finalStart=function(kind){if(mq93Active().length){mq93Select(mq93Active()[0][0]);return;}mq93OldStart(kind);};
const mq93OldPractice=mq80Go;
mq80Go=function(paper,n){if(mq93Active().length){mq93Go(mq93Active()[0][0],1);return;}mq93OldPractice(paper,n);};
const mq93OldQueue=intelQueue;
intelQueue=function(events){
 const q=mq93OldQueue(events);
 for(const r of mq93Diagnostics(mq93Entries(),state.authorExamMarks,state.authorExamReviewed)){
  const topic=curriculum[r.subject]?.[r.n-1]?.[0]||'Практика по номеру';
  q.push({id:r.subject,topic:'№ '+r.n+' · '+topic,source:'Экзаменационная попытка · '+({wrong:'ошибка',blank:'пропуск','self-weak':'повторить',pending:'самопроверка'})[r.result],priority:r.priority+1,repeats:r.repeats,at:new Date(r.finished).toISOString(),action:{type:'exam-review',id:r.subject,n:r.n,attempt:r.attempt}});
 }
 return q.sort((a,b)=>(a.priority??3)-(b.priority??3)||(b.repeats||0)-(a.repeats||0)||String(a.at||'').localeCompare(String(b.at||'')));
};
const mq93OldPlan=intelPlan;
intelPlan=function(rows,queue,mode=modeToday()){
 const active=mq93Active();
 if(active.length)return [{title:'Продолжить начатый экзамен',desc:mq93Label(active[0][1])+' · таймер продолжает идти',action:{type:'exam-resume',attempt:active[0][0]}}];
 return mq93OldPlan(rows,queue,mode);
};
const mq93OldOpen=intelOpen;
intelOpen=function(a){if(a?.type==='exam-review'||a?.type==='exam-resume')mq93Go(a.attempt,a.n||1);else mq93OldOpen(a);};
const mq93OldTheory=mq76Theory;
mq76Theory=function(a){return a?.type==='exam-review'?{label:'Справочник по номеру',open:()=>mq75OpenBase(a.id,a.n)}:mq93OldTheory(a);};
const mq93OldDetail=mq81Detail;
mq81Detail=function(a){if(a?.type==='exam-review'){const s=mq93Get(a.attempt),q=s?.snapshot;if(!q)return '';return 'Экзамен · '+s.variant+' · № '+a.n+' · '+mq81Compact(a.n<=q.short.length?q.short[a.n-1][0]:q.deep[a.n-q.short.length-1][1]);}return mq93OldDetail(a);};
const mq93OldRefresh=refreshAfterCloud;
refreshAfterCloud=function(){mq93Mounted='';mq93OldRefresh();mq93Expire();mq93Render();};
function mq93Tick(){if(mq93Expire())renderFinal();else{const s=mq93Get(mq93Selected);if(s&&!s.finished)$('mq93Time').textContent=mq93Clock(s);}}
setInterval(mq93Tick,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)mq93Tick();});
mq93Expire();renderFinal();if(['','#home','#character'].includes(location.hash))intelHome();if(location.hash==='#intelligence')intelRender();
