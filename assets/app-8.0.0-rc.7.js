
'use strict';const $=id=>document.getElementById(id);const key='mind-quest-sasha-v1';const fresh=()=>({version:1,days:{},modes:{},answered:{},rest:{},journal:{}});let state=fresh();let storageOK=true,mq31StoredRaw=null,mq31Loaded=false,mq31Blocked=false;
try{mq31StoredRaw=localStorage.getItem(key);if(mq31StoredRaw!==null)state=JSON.parse(mq31StoredRaw);mq31Loaded=true;}catch(e){storageOK=false}
function valid(s){return s&&s.version===1&&['days','modes','answered','rest','journal'].every(k=>s[k]&&typeof s[k]==='object'&&!Array.isArray(s[k]))}
if(!valid(state)){state=fresh();if(mq31StoredRaw!==null)mq31Loaded=false;}
function mq31Block(message){
 mq31Blocked=true;storageOK=false;
 $('mq31TabMessage').textContent=message;
 $('mq31TabNotice').hidden=false;
 $('storageStatus').textContent=message;
 $('cloudBadge').textContent='◌ Локально';
}
function mq31CheckCurrent(){
 if(mq31Blocked)return false;
 if(!mq31Loaded){mq31Block('Не удалось безопасно прочитать локальный прогресс. Хранилище не будет перезаписано. Скачай копию и проверь данные.');return false;}
 try{
  if(localStorage.getItem(key)!==mq31StoredRaw){
   mq31Block('Прогресс изменён в другой вкладке. Здесь сохранение и отправка в облако остановлены. Скачай копию этой вкладки, если в ней есть новые ответы, и открой сайт заново.');
   return false;
  }
  return true;
 }catch{mq31Block('Локальное хранилище недоступно. Скачай копию этой вкладки перед перезагрузкой.');return false;}
}
function save(sync=true){
 if(!mq31CheckCurrent())return false;
 try{const raw=JSON.stringify(state);localStorage.setItem(key,raw);mq31StoredRaw=raw;storageOK=true;}catch(e){storageOK=false}
 $('storageStatus').textContent=storageOK?'Прогресс сохранён в этом браузере.':'Локальное сохранение недоступно. Скачай резервную копию.';
 if(storageOK&&sync&&window.mqScheduleCloud)window.mqScheduleCloud();if(window.mqIntelReady)intelChanged();return storageOK;
}
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)mq31CheckCurrent();});
$('mq31TabExport').onclick=()=>{
 const raw=!mq31Loaded&&mq31StoredRaw!==null?mq31StoredRaw:JSON.stringify(state,null,2);
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.href=u;a.download='mind-quest-tab-recovery.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
};
const dateKey=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());let day=dateKey();const subjects=[{id:'bio',name:'Биология',subtitle:'Лес живых систем',rune:'✧',topics:['Клетка и её органоиды','Генетика и наследование','Анатомия и физиология человека','Эволюция','Экология','Обмен веществ','Нервная и эндокринная системы']},{id:'math',name:'Профильная математика',subtitle:'Цитадель логики',rune:'◇',topics:['Уравнения и неравенства','Функции и графики','Вероятность','Производная','Планиметрия','Стереометрия','Текстовые задачи']},{id:'rus',name:'Русский язык',subtitle:'Архив слова',rune:'✦',topics:['Орфография','Пунктуация','Паронимы','Ударения','Грамматические нормы','Анализ текста','Аргументация и сочинение']}];const topic=(s)=>studyFocus(s.id);const modes={light:{mins:'5 минут',tasks:['Открой номер в Академии, вспомни понятия и реши мини-упражнение.','Открой номер в Академии и реши задачу без подсказки.','Открой номер в Академии, вспомни правило и ответь.']},normal:{mins:'12–18 минут',tasks:['Реши мини-упражнение в Академии и 2–4 задания этого типа в банке ФИПИ.','Реши мини-упражнение и несколько задач этого типа из банка ФИПИ.','Повтори правило и реши задания выбранного номера в Академии и банке ФИПИ.']}};

const examMax={bio:57,math:32,rus:50}, shortCount={bio:21,math:12,rus:26};
const intervals=[1,3,7,14];
let studySubject='bio', studyIndex=0, studyFilter='all';
function studyState(){if(!state.study||typeof state.study!=='object'||Array.isArray(state.study))state.study={};let t=state.study;if(!t.progress||typeof t.progress!=='object'||Array.isArray(t.progress))t.progress={};if(!t.focus||typeof t.focus!=='object'||Array.isArray(t.focus))t.focus={};if(!Array.isArray(t.mocks))t.mocks=[];return t;}
function studyKey(id,i){return id+':'+(i+1)}
function plusDays(d,n){let t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)}
function entry(id,i){let v=studyState().progress[studyKey(id,i)];return v&&typeof v==='object'?v:null;}
function studyDue(v){return v&&typeof v.due==='string'&&v.due<=day;}
// Keep legacy aggregate progress and XP keys intact; each variant now has its own schedule.
function mqStudyVariantKey(id,i,k){return studyKey(id,i)+':'+k;}
function mqStudyVariantState(){const t=studyState();if(!t.variantProgress||typeof t.variantProgress!=='object'||Array.isArray(t.variantProgress))t.variantProgress={};return t.variantProgress;}
function mqStudyVariantEntry(id,i,k){
 const stored=studyState().variantProgress?.[mqStudyVariantKey(id,i,k)];if(stored&&typeof stored==='object')return stored;
 const legacy=entry(id,i);return legacy&&(legacy.variantId||'base')===k?legacy:null;
}
function mqStudyCandidates(id,section='short',index=null){
 return Object.keys(curriculum).flatMap(subject=>!id||id===subject?curriculum[subject].flatMap((base,i)=>{
  if(index!==null&&i!==index||section==='short'&&base[2]==='~'||section==='manual'&&base[2]!=='~')return [];
  return mq7Variants(subject,i).map(x=>({id:subject,i,q:x.q,variantId:x.id,number:x.number,level:x.level,v:mqStudyVariantEntry(subject,i,x.id)}));
 }):[]);
}
function mqStudyPriority(x){return studyDue(x.v)&&x.v.result==='weak'?0:!x.v?1:studyDue(x.v)?2:3;}
function mqStudyCompare(a,b){const priority=mqStudyPriority(a)-mqStudyPriority(b);if(priority)return priority;return (a.v?.due||'').localeCompare(b.v?.due||'')||(a.v?.last||'').localeCompare(b.v?.last||'')||(a.level-b.level)||(a.number-b.number)||a.i-b.i||a.variantId.localeCompare(b.variantId);}
function allStudy(){return Object.keys(curriculum).flatMap(id=>curriculum[id].map((q,i)=>{
 const v=entry(id,i),due=mqStudyCandidates(id,'all',i).filter(x=>studyDue(x.v)).sort(mqStudyCompare)[0];return {id,i,q,v:due?.v||v};
}));}
function chooseStudy(id,section='short'){
 const all=mqStudyCandidates(id,section),pool=all.filter(x=>x.v?.last!==day);
 const weak=pool.filter(x=>mqStudyPriority(x)===0);if(weak.length)return weak.sort(mqStudyCompare)[0];
 const other=pool.filter(x=>entry(x.id,x.i)?.last!==day);
 const candidates=other.length?other:pool;
 const attempts=new Map();for(const x of all)if(x.v){const key=studyKey(x.id,x.i);attempts.set(key,(attempts.get(key)||0)+1);}
 return candidates.sort((a,b)=>{const ap=mqStudyPriority(a),bp=mqStudyPriority(b);if(ap!==bp)return ap-bp;
 if(ap===1){const spread=(attempts.get(studyKey(a.id,a.i))||0)-(attempts.get(studyKey(b.id,b.i))||0);if(spread)return spread;}
 return mqStudyCompare(a,b);})[0]||null;
}
function mqStudyForPosition(id,i){const pool=mqStudyCandidates(id,'all',i);return pool.filter(x=>x.v?.last!==day).sort(mqStudyCompare)[0]||pool.sort(mqStudyCompare)[0];}
function studyFocus(id){let t=studyState();t.focus[day]??={};let i=t.focus[day][id];if(!Number.isInteger(i)||!curriculum[id][i]||curriculum[id][i][2]==='~'){const a=chooseStudy(id);if(!a)return 'На сегодня задания проработаны';i=a.i;t.focus[day][id]=i;}return '№ '+(i+1)+' · '+curriculum[id][i][0];}
function recordStudy(id,i,ok,answer,manual=false,variantId='base'){
 const t=studyState(),old=entry(id,i),v=mqStudyVariantEntry(id,i,variantId),progress=mqStudyVariantState();
 if(old){const legacyId=old.variantId||'base',k=mqStudyVariantKey(id,i,legacyId);if(!progress[k])progress[k]={...old,variantId:legacyId};}
 const stage=ok?Math.min(v&&v.result==='ok'&&v.last!==day?(v.stage||0)+1:v&&v.result==='ok'?(v.stage||0):0,3):0;
 const record={result:ok?'ok':'weak',stage,last:day,due:plusDays(day,ok?intervals[stage]:1),attempts:(v?.attempts||0)+1,mistakes:(v?.mistakes||0)+(ok?0:1),answer:String(answer).slice(0,12000),manual,variantId};
 progress[mqStudyVariantKey(id,i,variantId)]=record;
 t.progress[studyKey(id,i)]={...old,...record,attempts:(old?.attempts||0)+1,mistakes:(old?.mistakes||0)+(ok?0:1)};
 save();renderStudyMap();renderStudyLog();renderWeekly();renderJourney();
}
function node(tag,txt,cls){let n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;}
function studyButton(txt,fn){let b=node('button',txt);b.type='button';b.onclick=fn;return b;}
function norm(x){return String(x).toLowerCase().trim().replace(/ё/g,'е').replace(/−/g,'-').replace(/\s+/g,'').replace(/,/g,'.');}
function checkShort(id,i,answer,expected){if(id==='rus'){const fmt=s=>String(s).toLowerCase().trim().replace(/ё/g,'е').replace(/\s+/g,' ');return expected.split(';').some(e=>/^\d+$/.test(e)?norm(answer)===e:fmt(answer)===fmt(e));}return expected.split(';').some(a=>{const e=norm(a),v=norm(answer);if(e===v)return true;if(id==='math'&&/^-?\d+(?:\.\d+)?$/.test(e)&&/^-?\d+(?:\.\d+)?$/.test(v))return Number(e)===Number(v);return false;});}
function statusText(v){return !v?'Новая':(v.result==='weak'?'Повторить ошибку':v.manual?'Самопроверка':'Решено')+' · '+v.due;}
function renderStudyMap(){let arr=allStudy(),attempted=arr.filter(x=>x.v).length,due=arr.filter(x=>studyDue(x.v)).length;$('studyCounts').textContent=attempted+' из 74 позиций опробовано · '+due+' позиций к повторению · '+mqStudyCandidates(null,'all').filter(x=>!x.v).length+' из 740 вариантов ещё не опробовано · не оценка готовности к ЕГЭ';$('studyTabs').replaceChildren(...subjects.map(s=>{let b=studyButton(s.name,()=>{studySubject=s.id;studyIndex=0;renderStudy()});b.classList.toggle('selected',s.id===studySubject);return b}));let a=arr.filter(x=>x.id===studySubject).filter(x=>studyFilter==='all'||studyFilter==='new'&&mqStudyCandidates(x.id,'all',x.i).some(y=>!y.v)||studyFilter==='due'&&studyDue(x.v)||studyFilter==='weak'&&x.v?.result==='weak');$('studyMap').replaceChildren(...a.map(x=>{let b=studyButton('',()=>{studyIndex=x.i;renderStudy();$('studyCard').scrollIntoView({block:'nearest'});});b.className=[x.i===studyIndex?'active':'',studyDue(x.v)?'due':'',x.v?.result==='weak'?'weak':x.v?'ok':''].join(' ');b.append(node('strong','№ '+(x.i+1)),node('span',x.q[0]),node('div',statusText(x.v)+' · '+mqStudyCandidates(x.id,'all',x.i).filter(y=>y.v).length+'/10 опробовано','small'));return b}));if(!a.length)$('studyMap').append(node('p','В этой категории пока ничего нет.','small'));}
function renderStudyCard(){let id=studySubject,i=studyIndex,variant=mqStudyForPosition(id,i),q=variant.q,manual=q[2]==='~',v=variant.v,c=$('studyCard');c.replaceChildren(node('div','№ '+(i+1)+' · Вариант '+variant.number+'/10 · '+['','Базовая практика','Применение','Усложнённая практика'][variant.level]+' · '+(manual?'Развёрнутый ответ / самопроверка':'Краткий ответ / авторская тренировка'),'eyebrow'),node('h3',q[0]),node('p',q[1],'study-prompt'),node('p',statusText(v),'small'));let label=node('label',manual?'Твоё решение или тезисы (можно устно, затем сравнить)':'Твой ответ');label.htmlFor='studyAnswer';let input=node(manual?'textarea':'input');input.id='studyAnswer';input.setAttribute('aria-label','Ответ на упражнение');if(!manual){input.type='text';input.autocomplete='off';input.spellcheck=false;}c.append(label,input);let controls=node('div',undefined,'row'),feedback=node('div',undefined,'study-feedback');feedback.setAttribute('aria-live','polite');let check=studyButton(manual?'Показать ориентир для самопроверки':'Проверить ответ',()=>{let answer=input.value.trim();if(!manual&&!answer){feedback.textContent='Сначала введи ответ.';return;}if(manual){feedback.textContent=q[3]+'\n\nОцени самостоятельно, все ли ключевые элементы присутствуют. Это не экспертная проверка.';self.hidden=false;weak.hidden=false;check.disabled=true;}else{let ok=checkShort(id,i,answer,q[2]);recordStudy(id,i,ok,answer,false,variant.variantId);feedback.textContent=(ok?'Верно. ':'Пока не совпадает. Ответ: '+q[2]+'\n')+q[3];check.disabled=true;input.disabled=true;}});let self=studyButton('Получилось самостоятельно',()=>{recordStudy(id,i,true,input.value,true,variant.variantId);feedback.textContent+='\nОтмечено: самопроверка. Следующий повтор '+entry(id,i).due+'.';self.disabled=weak.disabled=true;});let weak=studyButton('Нужно повторить',()=>{recordStudy(id,i,false,input.value,true,variant.variantId);feedback.textContent+='\nДобавлено в очередь повторения.';self.disabled=weak.disabled=true;});self.hidden=weak.hidden=true;controls.append(check,self,weak,studyButton('Следующее задание',()=>mqStudyOpenNext(id,manual?'manual':'short')),studyButton(id==='rus'?'Сочинение (отдельно)':'Развёрнутый ответ (отдельно)',()=>mqStudyOpenNext(id,'manual')),studyButton('Краткие ответы',()=>mqStudyOpenNext(id,'short')));c.append(controls,feedback);if(!manual)input.onkeydown=e=>{if(e.key==='Enter'&&!check.disabled)check.click()};}
function renderStudyLog(){let a=allStudy().filter(x=>x.v).sort((a,b)=>String(a.v.due).localeCompare(String(b.v.due)));let el=$('studyLog');el.replaceChildren();if(!a.length){el.append(node('p','Записей пока нет.','small'));return;}for(let x of a){let line=node('div',undefined,'study-line'),history=entry(x.id,x.i)||x.v;line.append(studyButton(subjects.find(s=>s.id===x.id).name+' № '+(x.i+1)+' · '+x.q[0],()=>{studySubject=x.id;studyIndex=x.i;renderStudy();openAcademy('practice');$('studyCard').scrollIntoView({block:'start'})}),node('div',statusText(x.v)+' · попыток: '+history.attempts+' · ошибок / отметок на повтор: '+history.mistakes,'small'));if(history.answer)line.append(node('div','Последний ответ: '+history.answer,'small'));el.append(line)}}
function renderMocks(){let a=studyState().mocks.filter(x=>x&&examMax[x.id]&&Number.isInteger(x.score)&&x.score>=0&&x.score<=examMax[x.id]);$('mockLog').replaceChildren(...a.slice().reverse().map(x=>node('div',x.date+' · '+subjects.find(s=>s.id===x.id).name+' · '+x.score+' / '+examMax[x.id]+' первичных баллов','study-line')));if(window.mqFinalReady)renderFinalScores();}
function renderStudy(){renderStudyMap();renderStudyCard();renderStudyLog();renderMocks();renderWeekly();}
function mqStudyOpenNext(id,section='short'){
 const x=chooseStudy(id,section);
 if(!x){$('studyCounts').textContent='Все варианты этой части уже проработаны сегодня. Можно закончить или открыть номер вручную.';return;}
 studySubject=x.id;studyIndex=x.i;renderStudy();openAcademy('practice');$('studyCard').scrollIntoView({block:'start'});
}
$('studyFilter').onchange=()=>{studyFilter=$('studyFilter').value;renderStudyMap()};
$('studyReview').onclick=()=>{const x=mqStudyCandidates(null,'all').filter(x=>studyDue(x.v)&&x.v.last!==day).sort(mqStudyCompare)[0];if(!x){$('studyCounts').textContent='Сегодня нет просроченных повторений. Можно взять новый вариант или отдохнуть.';return;}studySubject=x.id;studyIndex=x.i;renderStudy();openAcademy('practice');$('studyCard').scrollIntoView({block:'start'});};
$('studyNext').onclick=()=>mqStudyOpenNext(studySubject,'short');
$('mockSubject').onchange=()=>{let max=examMax[$('mockSubject').value];$('mockScore').max=max;$('mockScore').placeholder='0–'+max};$('mockAdd').onclick=()=>{let id=$('mockSubject').value,val=$('mockScore').value.trim(),score=Number(val);if(!val||!Number.isInteger(score)||score<0||score>examMax[id]){$('mockMsg').textContent='Введи целый первичный балл от 0 до '+examMax[id]+'.';return;}studyState().mocks.push({id,score,date:day,uid:globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random()});save();renderMocks();$('mockScore').value='';$('mockMsg').textContent='Результат сохранён.';};

function total(){return Object.values(state.days).reduce((a,d)=>a+Object.keys(d).filter(k=>d[k]===true).length*20,0)+Object.values(state.answered).filter(v=>v===true).length*15+Object.values(state.rest).filter(v=>v===true).length*10}function renderStats(){let xp=total(),lvl=1+Math.floor(xp/100);$('xp').textContent=xp;$('level').textContent=lvl;$('count').textContent=Object.values(state.days).reduce((a,d)=>a+Object.values(d).filter(v=>v===true).length,0);$('rank').textContent=['Пробуждённый','Хранитель искры','Искатель истины','Исследователь разума','Мастер терпения'][Math.min(lvl-1,4)];$('next').textContent=(100-xp%100)+' XP до нового уровня';$('xpbar').style.width=xp%100+'%';const ach=[['Первая искра',xp>0],['У костра',Object.values(state.rest).some(Boolean)],['Три пути',subjects.every(s=>Object.values(state.days).some(d=>d[s.id]))],['Первое испытание',Object.values(state.answered).some(Boolean)],['Терпение',lvl>=3]];$('achievements').replaceChildren(...ach.map(([n,yes])=>{let e=document.createElement('span');e.className='tag '+(yes?'':'locked');e.textContent=(yes?'◆ ':'◇ ')+n;return e}));renderSubjects();renderHome();renderJourney();$('restbtn').disabled=!!state.rest[day];$('restmsg').textContent=state.rest[day]?'Ты уже отдохнул сегодня. Можешь возвращаться сюда сколько угодно.':''}
function renderSubjects(){$('subjects').innerHTML=subjects.map(s=>{let days=Object.values(state.days).filter(d=>d[s.id]).length,bank=warmBank(s.id),answers=bank.filter(q=>state.answered[q.key]).length;return `<article class="card"><div class="rune">${s.rune}</div><div class="eyebrow">${s.subtitle}</div><h3>${s.name}</h3><p class="small">${days} дней с отмеченным квестом · ${answers} из ${bank.length} испытаний</p><div class="bar"><span style="width:${answers/bank.length*100}%"></span></div><p class="small">Разминка, не процент готовности к ЕГЭ</p><details><summary>Основные направления (полная карта — в Академии)</summary>${s.topics.map(t=>`<div class="small">• ${t}</div>`).join('')}</details><a href="#boss" data-subject="${s.id}">К разминке</a></article>`}).join('');document.querySelectorAll('[data-subject]').forEach(a=>a.onclick=()=>selectQuiz(a.dataset.subject))}
function modeToday(){const m=state.modes[day];return ['light','normal','deep','rest'].includes(m)?m:'light';}
function renderQuests(){let mode=modeToday();$('date').textContent=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'full'}).format(new Date());document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode))});let tasks=mode==='rest'?[['restday','Свободный день','Без обязательной учёбы.']]:(typeof mqRouteCalendar==='function'?mqRouteCalendar().subjects.map(s=>[s.id,subjects.find(u=>u.id===s.id).name+' · '+topic(subjects.find(u=>u.id===s.id)),s.minutes+' мин']):subjects.map((s,i)=>[s.id,s.name+' · '+topic(s),modes[mode].mins+' — '+modes[mode].tasks[i]]));if(mode!=='rest')tasks.push(['reflection','Разбор ошибок','2–5 минут: что стало понятнее? Что повторить позже?']);const done=state.days[day]||{};$('questlist').replaceChildren(...tasks.map(([id,n,d])=>{let label=document.createElement('label');label.className='quest';let c=document.createElement('input');c.type='checkbox';c.checked=!!done[id];let t=document.createElement('span');let main=document.createElement('span');main.className='qtext';main.textContent=n;let sub=document.createElement('small');sub.textContent=d+' · 20 XP';t.append(main,sub);label.append(c,t);c.onchange=()=>{state.days[day]??={};state.days[day][id]=c.checked;save();renderStats()};return label}));renderHome();}
modes.deep={mins:'25–30 минут',tasks:['Разбери тему, реши задания ФИПИ и проверь объяснение.','Реши несколько задач, затем разбери трудную задачу по шагам.','Повтори правило, реши задания ФИПИ и проанализируй ошибки.']};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{state.modes[day]=b.dataset.mode;save();renderQuests();renderHome()});let active='bio',qi=0;
function legacyWarmBank(id){return [...quizzes[id].map((q,i)=>({kind:'choice',key:id+':'+i,q})),...curriculum[id].map((q,i)=>({kind:'short',key:'warm:'+id+':'+i,q,i})).filter(x=>x.q[2]!=='~')];}
function extraWarmBank(id){return ['choice','short'].flatMap(kind=>extraWarm[id][kind].map((q,i)=>({kind,key:'warm-extra:'+id+':'+kind+':'+i,q})));}
// Confirmed equivalent same-format exercises; old IDs and frozen daily plans are retained.
const mq98WarmAliases=new Map([["academy51:bio:89","academy51:bio:13"],["academy51:bio:58","academy51:bio:39"],["academy51:bio:62","academy51:bio:38"],["academy51:bio:84","academy51:bio:54"],["academy51:bio:82","academy51:bio:47"],["academy51:bio:81","academy51:bio:46"],["warm-extra:math:short:2","warm:math:3"]]);
const mq98WarmCanonical=k=>mq98WarmAliases.get(k)||k;
const mq98WarmPool=id=>warmBank(id).filter(x=>!mq98WarmAliases.has(x.key));
const warmBankCache={};function warmBank(id){return warmBankCache[id]??=(legacyWarmBank(id).concat(extraWarmBank(id),academyExtra[id].map((x,i)=>({...x,key:'academy51:'+id+':'+i}))));}
function legacyDailyWarm(id,d){const bank=legacyWarmBank(id),n=Math.floor(Date.parse(d+'T00:00:00Z')/86400000);
  if(d<'2026-12-14')return Array.from({length:3},(_,i)=>bank[((n*3+i)%bank.length+bank.length)%bank.length]);
  const tests=bank.filter(x=>x.kind==='choice'),shorts=bank.filter(x=>x.kind==='short'),phase=id==='math'?1:0;
  const start=Math.floor((3*n+phase)/2),end=Math.floor((3*(n+1)+phase)/2),count=end-start;
  const pick=(a,i)=>a[((i%a.length)+a.length)%a.length];
  const result=[pick(tests,start),pick(shorts,3*n-start)];result.push(count===2?pick(tests,start+1):pick(shorts,3*n-start+1));return result;
}
function baseDailyWarm(id,d=day){
  if(d<'2026-12-14')return legacyDailyWarm(id,d);
  if(d==='2026-12-14'){const more=extraWarmBank(id);return [...legacyDailyWarm(id,d),more[8],more[18]];}
  const n=Math.floor((Date.parse(d+'T00:00:00Z')-Date.UTC(2026,11,15))/86400000),phase=id==='math'?1:0;
  const bank=d<'2026-12-16'?[...extraWarmBank(id),...legacyWarmBank(id)]:[...warmBank(id).filter(x=>x.key.startsWith('academy51:')),...extraWarmBank(id),...legacyWarmBank(id)],tests=bank.filter(x=>x.kind==='choice'),shorts=bank.filter(x=>x.kind==='short');
  const start=Math.floor((5*n+phase)/2),end=Math.floor((5*(n+1)+phase)/2),count=end-start,shortStart=5*n-start;
  const pick=(a,i)=>a[((i%a.length)+a.length)%a.length];
  const first=[pick(tests,start),pick(shorts,shortStart)];
  if(count===3)first.push(pick(tests,start+1));else first.push(pick(shorts,shortStart+1));
  return [...first,pick(tests,end-1),pick(shorts,shortStart+4-count)];
}

const warmAdaptiveStart='2026-12-15';
const warmTopics={
 bio:['Клетка и обмен веществ','Генетика','Нервная система','Молекулярная биология','Генетика'],
 math:['Производная','Вероятность','Уравнения','Планиметрия','Функции'],
 rus:['Ударения','Лексические нормы','Пунктуация','Слитное и раздельное написание','Лексические нормы']
};
const extraChoiceTopics={
 bio:['Фотосинтез','Ботаника','Кровь','Эндокринная система','Кровообращение','Экология','Молекулярная биология','Клетка','Выделительная система','Эволюция'],
 math:['Логарифмы','Производная','Уравнения','Вероятность','Прогрессии','Планиметрия','Функции','Стереометрия','Тригонометрия','Проценты'],
 rus:['Ударения','Паронимы','Н и НН','Орфография','Грамматика','Пунктуация','Приставки','Грамматика','Грамматика','Орфография']
};
function warmTopic(id,x){
 if(x.topic)return x.topic;
 if(x.kind==='short')return x.q[0];
 const n=Number(x.key.split(':').pop());
 return (x.key.startsWith('warm-extra:')?extraChoiceTopics[id]:warmTopics[id])[n]||'Разминка';
}
const emptyWarmEvents={};let warmIndexSource=null,warmIndex=new Map(),warmHistoryCache=new Map();
function warmEvents(){return state.warmAttempts&&typeof state.warmAttempts==='object'&&!Array.isArray(state.warmAttempts)?state.warmAttempts:emptyWarmEvents;}
function ensureWarmIndex(){const source=warmEvents();if(source===warmIndexSource)return;warmIndexSource=source;warmIndex=new Map();warmHistoryCache=new Map();for(const e of Object.values(source)){if(!e||!['bio','math','rus'].includes(e.subject)||typeof e.question!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.day)||!['wrong','hint','ok'].includes(e.result))continue;const k=e.subject+'|'+mq98WarmCanonical(e.question);let days=warmIndex.get(k);if(!days){days=new Map();warmIndex.set(k,days);}let g=days.get(e.day);if(!g){g={wrong:0,hint:0,ok:0};days.set(e.day,g);}g[e.result]++;}}
function warmHistory(id,x,cutoff){
 ensureWarmIndex();const key=id+'|'+mq98WarmCanonical(x.key),cacheKey=key+'|'+cutoff;if(warmHistoryCache.has(cacheKey))return warmHistoryCache.get(cacheKey);const grouped=warmIndex.get(key)||new Map();
 const dates=[...grouped.keys()].filter(d=>d<cutoff).sort();let active=false,stage=-1,due=null,last=null,errors=0,hints=0,clean=0;
 for(const d of dates){const g=grouped.get(d);errors+=g.wrong;hints+=g.hint;last=d;
  if(g.wrong||g.hint){active=true;stage=-1;due=plusDays(d,1);}
  else if(g.ok&&active){if(d>=due){stage=Math.min(stage+1,4);due=plusDays(d,[3,7,14,30,30][stage]);clean++;if(stage===4)active=false;}}
 }
 const result={active,stage,due,last,errors,hints,clean,days:dates.length};warmHistoryCache.set(cacheKey,result);return result;
}
function warmReview(id,x,d){
 const h=warmHistory(id,x,d);
 const academy=Number.isInteger(x.i)?state.study?.progress?.[studyKey(id,x.i)]:null;
 const academyDue=academy?.last<d&&academy?.result==='weak'&&typeof academy.due==='string'&&academy.due<=d&&!(h.last>academy.last&&!h.active&&h.days>0);
 const ownDue=h.active&&h.due<=d;
 return {x,h,academyDue,ownDue,due:ownDue?h.due:academyDue?academy.due:null};
}
function adaptiveCandidates(id,d){
 return mq98WarmPool(id).map(x=>warmReview(id,x,d)).filter(v=>v.ownDue||v.academyDue).sort((a,b)=>a.due.localeCompare(b.due)||Number(b.ownDue)-Number(a.ownDue)||(b.h.errors+b.h.hints)-(a.h.errors+a.h.hints)||a.x.key.localeCompare(b.x.key));
}
function dailyWarm(id,d=day){
 const base=baseDailyWarm(id,d);
 if(d<warmAdaptiveStart)return base;
 const saved=state.warmPlans?.[d]?.[id],bank=warmBank(id);
 if(saved&&Array.isArray(saved.keys)&&saved.keys.length===5&&new Set(saved.keys).size===5){
  const found=saved.keys.map(k=>bank.find(x=>x.key===k));if(found.every(Boolean))return found;
 }
 const candidates=adaptiveCandidates(id,d),out=base.slice(),used=new Set();
 if(d>='2026-12-16'){
  const pool=mq98WarmPool(id);
  for(let i=0;i<out.length;i++){
   const current=out[i],canonical=mq98WarmCanonical(current.key);
   const picked=pool.find(x=>x.key===canonical&&!used.has(x.key)&&x.kind===current.kind)||pool.find(x=>x.kind===current.kind&&!used.has(x.key));
   if(picked)out[i]=picked;
   used.add(out[i].key);
  }
 }else for(const x of out)used.add(x.key);
 const recent=new Map();for(const e of Object.values(warmEvents()))if(e?.subject===id&&e.day<d){const k=mq98WarmCanonical(e.question);if(!recent.has(k)||recent.get(k)<e.day)recent.set(k,e.day);}
 if(d>='2026-12-17'){const pool=mq98WarmPool(id);for(let i=0;i<out.length;i++){const x=out[i];if(candidates.some(v=>v.x.key===x.key)||!recent.has(mq98WarmCanonical(x.key)))continue;const options=pool.filter(q=>q.kind===x.kind&&!used.has(q.key)).sort((a,b)=>(recent.get(a.key)||'').localeCompare(recent.get(b.key)||''));const next=options[0];if(next&&(recent.get(next.key)||'')<(recent.get(mq98WarmCanonical(x.key))||'')){used.delete(x.key);out[i]=next;used.add(next.key);}}}
 const scores=d>=academyStart?topicScores(id,d):new Map();
 // Keep two rotating exercises and use up to three slots for due reviews.
 for(const i of [2,3,4]){
  const current=out[i];if(candidates.some(v=>v.x.key===current.key))continue;
  const exact=candidates.find(v=>v.x.kind===current.kind&&!used.has(v.x.key));
  const related=i===4?relatedExercise(id,d,current.kind,used,scores):null;
  const hit=(i===4&&related)?related:exact?.x||related;if(!hit)continue;
  used.delete(current.key);out[i]=hit;used.add(hit.key);
 }
 return out;
}
function freezeWarmPlan(id,set,d=day){
 if(d<warmAdaptiveStart)return;
 state.warmPlans??={};state.warmPlans[d]??={};
 if(!state.warmPlans[d][id])state.warmPlans[d][id]={keys:set.map(x=>x.key),at:new Date().toISOString()};
}
function recordWarm(id,x,result,set,d){
 if(d!==day)return;
 freezeWarmPlan(id,set,d);
 state.warmAttempts??={};
 const eventId=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 state.warmAttempts[eventId]={subject:id,question:x.key,day:d,result};warmIndexSource=null;
 save();renderWarmReview();renderHome();renderWeekly();renderJourney();
}
function renderWarmReview(){
 const el=$('warmReview');if(!el)return;
 const events=Object.values(warmEvents()).filter(e=>e&&['wrong','hint','ok'].includes(e.result));
 const wrong=events.filter(e=>e.result==='wrong').length,hints=events.filter(e=>e.result==='hint').length;
 const activeRows=subjects.flatMap(s=>mq98WarmPool(s.id).map(x=>({s,x,h:warmHistory(s.id,x,plusDays(day,1))})).filter(v=>v.h.active));
 const due=subjects.flatMap(s=>adaptiveCandidates(s.id,day).map(v=>({s,...v})));
 el.replaceChildren(node('p','Неверные попытки: '+wrong+' · Открытия ответов: '+hints+' · В очереди повторения: '+activeRows.length,'small'));
 if(!wrong&&!hints&&!due.length){el.append(node('p','Пока нет данных о трудностях. Решай задания в своём темпе — программа начнёт подстраиваться после первых ошибок.','small'));return;}
 const topics={};for(const v of activeRows){const k=v.s.name+' · '+warmTopic(v.s.id,v.x);topics[k]=(topics[k]||0)+1;}
 if(Object.keys(topics).length){el.append(node('h3','Темы для закрепления'));for(const [k,n] of Object.entries(topics).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,8))el.append(node('p',k+' · '+n+' в очереди','small'));}
 if(due.length)el.append(node('p','К повторению сегодня: '+due.length+'. Часть этих упражнений попадёт в подборку; остальные останутся в очереди.','small'));
 if(activeRows.length){const next=activeRows.map(v=>v.h.due).filter(d=>d>day).sort()[0];if(next)el.append(node('p','Ближайшее запланированное повторение: '+next.split('-').reverse().join('.')+'.','small'));}
}


const foundationModes={light:{label:'Лёгкий день',time:'Ориентир: 15–20 минут',steps:['Разминка по силам','Короткое повторение']},normal:{label:'Обычный день',time:'Ориентир: 40–60 минут',steps:['Основная разминка','Слабая тема','Основное занятие']},deep:{label:'Свободный день',time:'Ориентир: 90–110 минут',steps:['Основная разминка','Повторение','Три предмета и разбор ошибок']},rest:{label:'День отдыха',time:'Без обязательной учебной нагрузки',steps:['Отдых']}}; 
function renderHome(){
 const el=$('dailyDashboard');if(!el)return;
 const m=modeToday(),p=foundationModes[m],done=state.warm?.[day]||{},main=subjects.reduce((n,u)=>n+dailyWarm(u.id).slice(0,3).filter(x=>done[x.key]).length,0);
 const review=subjects.reduce((n,u)=>n+adaptiveCandidates(u.id,day).length,0),academyDue=allStudy().filter(x=>studyDue(x.v)).length,completed=subjects.filter(u=>state.days[day]?.[u.id]).length;
 $('homeDate').textContent=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long'}).format(new Date());
 $('homeModeLabel').textContent=p.label;$('homePlanTime').textContent=p.time;
 document.querySelectorAll('#dailyDashboard [data-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.mode===m);b.setAttribute('aria-pressed',String(b.dataset.mode===m))});
 const f=state.timer?.completed?.[day]||{count:0,minutes:0};$('homeFocus').textContent=(f.minutes||0)+' мин';$('homeFocusSessions').textContent='Сессий сегодня: '+(f.count||0);
 const rows=m==='rest'?[['Отдых без обязательств','Можно продолжить завтра','#grace']]:[
  [p.steps[0],main+' / 9 основных','#boss'],
  [p.steps[1],review+' в разминке · '+academyDue+' в Академии (включая просроченные)','#academy'],
  ...(p.steps[2]?[[p.steps[2],completed+' / 3 предметов','#quests']]:[])
 ];
 if(window.mqIntelReady&&['','#home','#character'].includes(location.hash))intelHome();$('homePlanRows').replaceChildren(...rows.map(([t,d,href])=>{const row=node('div',undefined,'foundation-step'),a=node('a',t);a.href=href;row.append(a,node('span',d,'small'));return row}));
 $('homeContinue').textContent=m==='rest'?'К месту благодати':main<9?'Продолжить разминку':review||academyDue?'Закрепить темы':'К основным квестам';
 $('homeContinue').onclick=()=>{
  if(m==='rest'){location.hash='grace';return;}
  if(main<9){const u=subjects.find(u=>dailyWarm(u.id).slice(0,3).some(x=>!done[x.key]));if(u){active=u.id;qi=dailyWarm(active).slice(0,3).findIndex(x=>!done[x.key]);renderQuiz();location.hash='boss';return;}}
  if(academyDue){$('studyReview').click();location.hash='academy';return;}
  if(review){const u=subjects.find(u=>dailyWarm(u.id).some(x=>!done[x.key]&&adaptiveCandidates(u.id,day).some(v=>v.x.key===x.key)));if(u){active=u.id;qi=dailyWarm(active).findIndex(x=>!done[x.key]&&adaptiveCandidates(active,day).some(v=>v.x.key===x.key));renderQuiz();location.hash='boss';return;}}
  location.hash='quests';
 };
}


const academyStart='2026-12-16';
function canonicalTopic(id,x){
 const raw=warmTopic(id,x).toLowerCase();
 const tests=id==='bio'?[
 ['Генетика и деление клеток',/генет|хромосом|митоз|мейоз|наслед|клеточный цикл|селекц/],
 ['Эксперимент и анализ данных',/эксперимент|наблюден|анализ данных|метод/],
 ['Обмен веществ и фотосинтез',/фотосинтез|обмен веществ|дыхание/],
 ['Анатомия и физиология человека',/анатом|физиолог|нерв|кров|эндокрин|выдел|органов чувств|в организме/],
 ['Эволюция и экология',/эволюц|эколог|биосфер/],
 ['Ботаника и зоология',/ботан|зоолог|системат|таксон|многообраз/],
 ['Клетка и молекулярная биология',/клетк|молекул|общая биология|последовательност/]
 ]:id==='math'?[
 ['Производная и экстремумы',/производн|экстремум|касательн/],
 ['Планиметрия',/планиметр/],['Стереометрия',/стереометр/],['Вероятность',/вероятност/],
 ['Тригонометрия',/тригонометр/],['Уравнения и логарифмы',/уравнен|логарифм|преобразован/],
 ['Текстовые задачи и проценты',/текстов|процент|прикладн|финансов/],
 ['Векторы и прогрессии',/вектор|прогресс/],['Функции и графики',/функц|график/]
 ]:[
 ['Ударения',/ударен|орфоэп/],['НЕ, НИ и слитность',/слит|раздель|не и ни/],
 ['Морфология и синтаксис',/морфолог|граммат|синтакс/],
 ['Лексика и паронимы',/лексик|пароним|фразеолог/],
 ['Пунктуация',/пунктуа|обособ|вводн|однород|сложноподчин|сложное предложен/],
 ['Орфография',/орфограф|пристав|суффик|корн|глагол|н и нн/]
 ];
 return x.topic||tests.find(v=>v[1].test(raw))?.[0]||warmTopic(id,x);
}
function exerciseLevel(x){return x.level||1;}
function levelName(n){return ['','Базовый','Практический','Усложнённый'][n]||'Базовый';}
function topicScores(id,d){
 const out=new Map();for(const x of warmBank(id)){const h=warmHistory(id,x,d);if(!h.active)continue;const t=canonicalTopic(id,x);out.set(t,(out.get(t)||0)+1);}
 for(const a of allStudy().filter(x=>x.id===id&&x.v?.result==='weak'&&x.v.last<d)){const t=canonicalTopic(id,{kind:'short',q:a.q});out.set(t,(out.get(t)||0)+1);}
 return out;
}
function relatedExercise(id,d,kind,used,scores){
 const pool=mq98WarmPool(id).filter(x=>x.kind===kind&&!used.has(x.key)&&scores.has(canonicalTopic(id,x)));
 const last=x=>warmHistory(id,x,d).last||'';
 pool.sort((a,b)=>(scores.get(canonicalTopic(id,b))-scores.get(canonicalTopic(id,a)))||Number(!!state.answered[a.key])-Number(!!state.answered[b.key])||last(a).localeCompare(last(b))||exerciseLevel(a)-exerciseLevel(b)||a.key.localeCompare(b.key));
 return pool[0];
}
function appendTheory(el,id,x,locked=()=>false){
 const t=canonicalTopic(id,x),body=academyTheory[id]?.[t];if(!body)return;
 const d=node('details',undefined,'academy-theory');d.append(node('summary','Теория · '+t),node('p',body,'small'));el.append(d);
 // Viewing theory is an assisted attempt, not an independently correct answer.
 let recorded=false;const stamp=day;d.ontoggle=()=>{if(d.open&&!recorded&&!locked()&&stamp===day&&d.isConnected!==false){const set=dailyWarm(id);if(set.some(z=>z.key===x.key)&&active===id){recorded=true;recordWarm(id,x,'hint',set,stamp);}}};
}
function weeklyStats(from,to){
 const days=new Map(),rows=Object.fromEntries(subjects.map(u=>[u.id,{ok:0,wrong:0,hint:0,independent:0,solved:0,topics:new Map()}]));
 for(const e of Object.values(warmEvents())){if(!e||!rows[e.subject]||e.day<from||e.day>to||!['ok','wrong','hint'].includes(e.result))continue;
  const r=rows[e.subject];r[e.result]++;const key=e.day+'|'+e.subject+'|'+e.question;let a=days.get(key);if(!a){a={id:e.subject,ok:0,wrong:0,hint:0};days.set(key,a);}a[e.result]++;
  if(e.result!=='ok'){const x=warmBank(e.subject).find(q=>q.key===e.question);if(x){const t=canonicalTopic(e.subject,x);r.topics.set(t,(r.topics.get(t)||0)+1);}}
 }
 for(const v of days.values())if(v.ok){rows[v.id].solved++;if(!v.wrong&&!v.hint)rows[v.id].independent++;}
 const focus=Object.entries(state.timer?.completed||{}).filter(([d])=>d>=from&&d<=to).reduce((a,[,v])=>a+(Number(v.minutes)||0),0);
 const solvedDays=Object.entries(state.warm||{}).filter(([d,v])=>d>=from&&d<=to&&Object.values(v).some(Boolean)).map(([d])=>d);
 const questDays=Object.entries(state.days||{}).filter(([d,v])=>d>=from&&d<=to&&subjects.some(u=>v[u.id])).map(([d])=>d);
 const activity=new Set([...solvedDays,...questDays,...[...days.keys()].map(k=>k.split('|')[0]),...Object.entries(state.timer?.completed||{}).filter(([d,v])=>d>=from&&d<=to&&v.count>0).map(([d])=>d)]);
 return {rows,focus,days:activity.size};
}
function renderWeekly(){
 const el=$('weeklyReport');if(!el)return;const from=plusDays(day,-6),data=weeklyStats(from,day);
 el.replaceChildren(node('p','Последние 7 дней · '+from.split('-').reverse().join('.')+' — '+day.split('-').reverse().join('.'),'small'),node('p','Фокус: '+data.focus+' мин · дней с зафиксированной активностью: '+data.days,'small'));
 for(const u of subjects){const r=data.rows[u.id],card=node('article',undefined,'study-line');card.append(node('h3',u.name),node('p','Верных попыток: '+r.ok+' · неверных: '+r.wrong+' · открытий подсказок: '+r.hint,'small'),node('p',r.solved?'Самостоятельно решено без ошибок и подсказок за день: '+r.independent+' / '+r.solved+' (учтённые пары «задание–день»)':'Пока нет зарегистрированных верных попыток.','small'));const tops=[...r.topics].sort((a,b)=>b[1]-a[1]).slice(0,3);if(tops.length)card.append(node('p','Темы для внимания: '+tops.map(([t,n])=>t+' ('+n+')').join(' · '),'small'));el.append(card);}
 el.append(node('p','История до внедрения регистрации ошибок неполная. Это показатели практики, не прогноз баллов ЕГЭ. Самопроверка развёрнутых ответов и пробники остаются в Академии.','small'));
}


let journeyRegion='bio',journeyTopic='',bossOpen=false;
function weekStart(d=day){const n=new Date(d+'T00:00:00Z').getUTCDay();return plusDays(d,-((n+6)%7));}
function journeyQuestion(k){for(const u of subjects){const q=warmBank(u.id).find(x=>x.key===k);if(q)return {id:u.id,x:q};}return null;}
function journeyTopics(id){const m=new Map();for(const x of warmBank(id)){const t=canonicalTopic(id,x);if(!m.has(t))m.set(t,[]);m.get(t).push(x);}return [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],'ru'));}
function bossPlan(w=weekStart()){
 const saved=state.journeyPlans?.[w];if(saved&&Array.isArray(saved.keys)&&saved.keys.length===9&&new Set(saved.keys).size===9&&saved.keys.every(k=>journeyQuestion(k)))return saved.keys;
 const keys=[];for(const u of subjects){const id=u.id,bank=warmBank(id),scores=topicScores(id,day),due=new Set(adaptiveCandidates(id,day).map(v=>v.x.key));
 const sort=(a,b)=>Number(due.has(b.key))-Number(due.has(a.key))||((scores.get(canonicalTopic(id,b))||0)-(scores.get(canonicalTopic(id,a))||0))||Number(!!state.answered[a.key])-Number(!!state.answered[b.key])||(warmHistory(id,a,day).last||'').localeCompare(warmHistory(id,b,day).last||'')||a.key.localeCompare(b.key);
 const pool=bank.slice().sort(sort),chosen=['choice','short'].map(kind=>pool.find(v=>v.kind===kind)).filter(Boolean);const third=pool.find(v=>!chosen.some(q=>q.key===v.key));if(third)chosen.push(third);keys.push(...chosen.map(x=>x.key));}return keys;
}
function startBoss(w=weekStart()){state.journeyPlans??={};if(!state.journeyPlans[w]){state.journeyPlans[w]={keys:bossPlan(w),at:new Date().toISOString()};save();}return bossPlan(w);}
function bossSolved(w,k){return state.journeyWins?.[w]?.[k]===true;}
function bossCount(w=weekStart()){if(!state.journeyPlans?.[w]&&!Object.values(state.journeyWins?.[w]||{}).some(Boolean))return 0;return bossPlan(w).filter(k=>bossSolved(w,k)).length;}
function finishedBosses(){return Object.entries(state.journeyPlans||{}).filter(([w,p])=>Array.isArray(p?.keys)&&p.keys.length===9&&new Set(p.keys).size===9&&p.keys.every(k=>bossSolved(w,k))).length;}
function journeyAttempt(id,x,result,w=null){state.warmAttempts??={};const eid=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);state.warmAttempts[eid]={subject:id,question:x.key,day,result,source:w?'weekly-boss':'world-map'};warmIndexSource=null;
 if(result==='ok'){state.answered[x.key]=true;if(w){state.journeyWins??={};state.journeyWins[w]??={};state.journeyWins[w][x.key]=true;}}save();renderStats();renderWarmReview();renderWeekly();}
function renderChallenge(el,id,x,onNext,w=null){
 el.hidden=false;el.replaceChildren();const stamp=day,q=x.q,feedback=node('p','', 'feedback'),controls=node('div',undefined,'row');feedback.setAttribute('aria-live','polite');el.append(node('div',canonicalTopic(id,x)+' · '+levelName(exerciseLevel(x))+' · '+(x.kind==='choice'?'Выбор ответа':'Краткий ответ'),'eyebrow'),node('h3',x.kind==='choice'?q[0]:q[1]));
 let locked=false;const interactive=[];function record(result){if(stamp!==day||(w&&w!==weekStart())){feedback.textContent='Начался новый день или новая неделя. Открой упражнение заново.';return false;}journeyAttempt(id,x,result,w);return true;}
 function correct(){if(locked||!record('ok'))return;locked=true;for(const b of interactive)b.disabled=true;feedback.textContent='Верно. '+q[3];}
 if(x.kind==='choice'){q[1].forEach((opt,i)=>{const b=node('button',opt,'quizopt');b.type='button';b.onclick=()=>{if(locked)return;if(i===q[2]){correct();if(locked)b.classList.add('good');}else if(record('wrong')){b.disabled=true;b.classList.add('bad');feedback.textContent='Пока неверно. Можно попробовать ещё раз.';}};interactive.push(b);el.append(b);});}
 else{const input=node('input');input.type='text';input.className='warm-input';input.placeholder='Твой ответ';input.setAttribute('aria-label','Ответ на упражнение');input.autocomplete='off';const check=studyButton('Проверить',()=>{if(locked||!input.value.trim())return;if(checkShort(id,x.i,input.value,q[2]))correct();else if(record('wrong'))feedback.textContent='Пока неверно. Можно попробовать ещё раз.';});input.onkeydown=e=>{if(e.key==='Enter'&&!check.disabled)check.click();};interactive.push(input,check);el.append(input,check);}
 const theory=academyTheory[id]?.[canonicalTopic(id,x)];if(theory){const det=node('details',undefined,'academy-theory');det.append(node('summary','Вспомнить правило'),node('p',theory,'small'));let read=false;det.ontoggle=()=>{if(det.open&&!read&&!locked&&record('hint'))read=true;};el.append(det);}
 const hint=studyButton('Показать ответ',()=>{if(locked||!record('hint'))return;hint.disabled=true;feedback.textContent='Ответ: '+(x.kind==='choice'?q[1][q[2]]:q[2])+'. '+q[3];});interactive.push(hint);controls.append(hint,studyButton('Следующее упражнение',onNext));el.append(controls,feedback);
}
function openTopic(id,t,previous=null,preferred=null){journeyRegion=id;journeyTopic=t;const qs=journeyTopics(id).find(([name])=>name===t)?.[1]||[];if(!qs.length)return;const recent=x=>warmHistory(id,x,plusDays(day,1)).last||'';const sorted=qs.slice().sort((a,b)=>Number(!!state.answered[a.key])-Number(!!state.answered[b.key])||recent(a).localeCompare(recent(b))||a.key.localeCompare(b.key));const x=sorted.find(q=>q.key===preferred)||sorted.find(q=>q.key!==previous)||sorted[0];renderJourney();renderChallenge($('journeyTopicPractice'),id,x,()=>openTopic(id,t,x.key));$('journeyTopicPractice').scrollIntoView({block:'nearest'});}
function closeTopic(){const el=$('journeyTopicPractice');el.hidden=true;el.replaceChildren();}
function openBossQuestion(previous=null){const w=weekStart(),keys=startBoss(w);bossOpen=true;const k=keys.find(k=>!bossSolved(w,k)&&k!==previous)||keys.find(k=>!bossSolved(w,k));if(!k){const el=$('journeyBossPractice');el.hidden=false;el.replaceChildren(node('h3','Страж побеждён'),node('p','Все девять заданий решены. Артефакт в коллекции. Можно отдохнуть или вернуться к обычной подготовке.'));renderJourney();return;}const obj=journeyQuestion(k);if(!obj)return;renderChallenge($('journeyBossPractice'),obj.id,obj.x,()=>openBossQuestion(k),w);renderJourney();}
function closeBoss(){bossOpen=false;const el=$('journeyBossPractice');el.hidden=true;el.replaceChildren();renderJourney();}
function relicData(){
 const solved=subjects.reduce((n,u)=>n+warmBank(u.id).filter(x=>state.answered[x.key]).length,0),totalFocus=Object.values(state.timer?.completed||{}).reduce((n,x)=>n+(Number(x.minutes)||0),0),corrections=subjects.reduce((n,u)=>n+warmBank(u.id).filter(x=>warmHistory(u.id,x,plusDays(day,1)).clean>0).length,0),complete=subjects.every(u=>warmBank(u.id).some(x=>state.answered[x.key])),marks=allStudy().filter(x=>x.v?.result==='ok').length,bosses=finishedBosses();
 return [['✧','Первая искра','Решить первое упражнение',solved,1],['◇','Печать трёх земель','Решить по заданию каждого предмета',complete?1:0,1],['✦','Летопись искателя','Решить 25 разных упражнений',solved,25],['◈','Кристалл познания','Решить 100 разных упражнений',solved,100],['☼','Огонь сосредоточения','Завершить 60 минут фокус-сессий',totalFocus,60],['↟','Кольцо терпения','Самостоятельно решить задание при интервальном повторении',corrections,1],['▣','Ключ Академии','Отметить 10 позиций Академии решёнными',marks,10],['♜','Печать Стража','Победить одного недельного Стража',bosses,1],['✵','Три победы','Завершить три недельных испытания',bosses,3],['☾','Место благодати','Отметить день отдыха',Object.values(state.rest||{}).filter(Boolean).length,1]];
}
function renderJourney(){if(window.mqWorkshopReady)wsMapHighlight();
 if(!$('journeyRegions'))return;
 $('journeyRegions').replaceChildren(...subjects.map(u=>{const b=studyButton('',()=>{journeyRegion=u.id;journeyTopic='';closeTopic();renderJourney();});b.className='journey-region'+(u.id===journeyRegion?' selected':'');b.setAttribute('aria-pressed',String(u.id===journeyRegion));const qs=warmBank(u.id),n=qs.filter(x=>state.answered[x.key]).length;const art=node('img');art.src='./assets/land-'+u.id+'-7.2.svg';art.alt='';art.loading='lazy';art.decoding='async';art.width=640;art.height=320;art.className='land-art';const body=node('span',undefined,'land-body');body.append(node('span',u.subtitle,'land-title'),node('strong',u.name),node('small',n+' / '+qs.length+' упражнений'));b.append(art,body);return b;}));
 $('journeyTopics').replaceChildren(...journeyTopics(journeyRegion).map(([t,qs])=>{const n=qs.filter(x=>state.answered[x.key]).length,weak=qs.filter(x=>warmHistory(journeyRegion,x,plusDays(day,1)).active).length,b=studyButton('',()=>openTopic(journeyRegion,t));b.className='journey-topic'+(journeyTopic===t?' selected':'');b.append(node('strong',t),node('span',n+' / '+qs.length+' решено'+(weak?' · '+weak+' к закреплению':''),'small'));const bar=node('div',undefined,'bar'),fill=node('span');fill.style.width=(100*n/qs.length)+'%';bar.append(fill);b.append(bar);return b;}));
 const w=weekStart(),n=bossCount(w),fmt=d=>d.split('-').reverse().join('.');$('journeyBossPeriod').textContent=fmt(w)+' — '+fmt(plusDays(w,6))+' · московское время';const bar=node('div',undefined,'bar'),fill=node('span');fill.style.width=(100*n/9)+'%';bar.append(fill);$('journeyBossProgress').replaceChildren(node('p',n===9?'Страж побеждён · 9 / 9':n+' / 9 решено','small'),bar);
 $('journeyBossStart').textContent=n===9?'Посмотреть завершённое испытание':state.journeyPlans?.[w]?'Продолжить испытание':'Начать испытание';$('journeyBossStart').onclick=()=>openBossQuestion();$('journeyBossClose').hidden=!bossOpen;$('journeyBossClose').onclick=closeBoss;
 const relics=relicData();$('journeyHomeStatus').textContent='Страж недели: '+n+' / 9 · артефакты '+relics.filter(r=>r[3]>=r[4]).length+' / '+relics.length;
}

function warmSummary(done){const sets=subjects.map(s=>dailyWarm(s.id));const main=sets.reduce((n,a)=>n+a.slice(0,3).filter(v=>done[v.key]).length,0),bonus=sets.reduce((n,a)=>n+a.slice(3).filter(v=>done[v.key]).length,0),bonusTotal=sets.reduce((n,a)=>n+Math.max(0,a.length-3),0);return 'Основная '+main+' / 9'+(bonusTotal?' · Бонус '+bonus+' / '+bonusTotal:'');}
function warmState(){state.warm??={};state.warm[day]??={};return state.warm[day];}
function selectQuiz(id){active=id;qi=0;renderQuiz()}
function renderQuiz(){const set=dailyWarm(active);qi=Math.min(qi,set.length-1);const x=set[qi],q=x.q,done=warmState(),subject=active,quizDay=day;$('warmDate').textContent=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'long'}).format(new Date());$('warmCount').textContent=warmSummary(done);renderWarmReview();
$('quiztabs').replaceChildren(...subjects.map(s=>{let b=node('button',s.name);b.classList.toggle('selected',s.id===active);b.setAttribute('aria-pressed',String(s.id===active));b.onclick=()=>selectQuiz(s.id);return b}));
$('feedback').textContent=done[x.key]?'Уже решено сегодня. Можно повторить.':'';$('nextq').classList.remove('hidden');$('nextq').textContent=qi===set.length-1?'С начала подборки':qi===2&&set.length>3?'К бонусным заданиям (по желанию)':'Следующее задание';$('nextq').onclick=()=>{qi=(qi+1)%set.length;renderQuiz()};
$('quiz').replaceChildren(node('div',(qi<3?'Основная разминка '+(qi+1)+' / 3':'Бонус '+(qi-2)+' / '+(set.length-3))+' · '+(x.kind==='choice'?'Выбор ответа':'Краткий ответ')+' · '+levelName(exerciseLevel(x)),'eyebrow'),node('h3',x.kind==='choice'?q[0]:q[1]));if(adaptiveCandidates(subject,quizDay).some(v=>v.x.key===x.key))$('quiz').prepend(node('p','Повторение · '+warmTopic(subject,x),'small'));
let quizLocked=false;appendTheory($('quiz'),subject,x,()=>quizLocked);
function correct(btn){if(quizLocked)return;if(quizDay!==day){renderQuiz();return;}quizLocked=true;recordWarm(subject,x,'ok',set,quizDay);let first=!state.answered[x.key];state.answered[x.key]=true;warmState()[x.key]=true;save();renderStats();$('warmCount').textContent=warmSummary(warmState());$('feedback').textContent=(first?'Верно! +15 XP. ':'Верно. ')+q[3];btn.classList.add('good');$('quiz').querySelectorAll('button,input').forEach(e=>e.disabled=true);}
if(x.kind==='choice'){q[1].forEach((opt,i)=>{let b=node('button',opt,'quizopt');b.onclick=()=>{if(i===q[2])correct(b);else{if(quizDay!==day){renderQuiz();return;}recordWarm(subject,x,'wrong',set,quizDay);b.classList.add('bad');b.disabled=true;$('feedback').textContent='Не совсем. Попробуй ещё раз. Задание добавлено к повторению.';}};$('quiz').append(b)});}else{let input=node('input');input.type='text';input.className='warm-input';input.placeholder='Твой ответ';input.setAttribute('aria-label','Ответ на разминку');input.autocomplete='off';let check=node('button','Проверить'),hint=node('button','Показать ответ');check.onclick=()=>{if(quizDay!==day){renderQuiz();return;}if(!input.value.trim()){$('feedback').textContent='Введи ответ.';return;}if(checkShort(subject,x.i,input.value,q[2]))correct(check);else{recordWarm(subject,x,'wrong',set,quizDay);$('feedback').textContent='Пока не совпадает. Задание добавлено к повторению. Можно попробовать снова.';}};hint.onclick=()=>{if(quizDay!==day){renderQuiz();return;}recordWarm(subject,x,'hint',set,quizDay);hint.disabled=true;$('feedback').textContent='Ответ: '+q[2]+'. '+q[3];};input.onkeydown=e=>{if(e.key==='Enter')check.click()};let controls=node('div',undefined,'row');controls.append(check,hint);$('quiz').append(input,controls);}}

const facts=[['Память','Вспоминать, а не перечитывать','Активное извлечение из памяти помогает закреплять материал. Закрой конспект и объясни тему своими словами.'],['Нейропластичность','Мозг меняется с опытом','Связи между нейронами способны меняться под влиянием обучения. Но это не обещание быстрого или безграничного восстановления.'],['Клиническая психология','Не только разговор','Клинический психолог изучает психическое функционирование, участвует в психологической диагностике и помощи; его работа отличается от работы врача-психиатра.'],['Обучение','Распределённая практика','Возвращайся к теме через день, затем через несколько дней и неделю. Это полезнее, чем пытаться выучить всё за один вечер.'],['Этика','Человек важнее диагноза','Уважение автономии, конфиденциальность и профессиональные границы — важные принципы психологической помощи.'],['Сон','Часть учебного процесса','Сон участвует в консолидации памяти. Ночь без сна ради конспекта — не лучший обмен.']];
const moreCodex=[["Исследования","Корреляция не равна причинности","Связь двух показателей сама по себе не доказывает, что изменение одного вызывает изменение другого. Возможен общий третий фактор.","https://openstax.org/books/psychology-2e/pages/2-3-analyzing-findings"],["Исследования","Экспериментальная переменная","В эксперименте исследователь управляет независимой переменной, измеряет зависимую и старается исключить альтернативные объяснения результата.","https://openstax.org/books/psychology-2e/pages/2-3-analyzing-findings"],["Исследования","Случайное распределение","Случайное распределение участников по условиям помогает уменьшить систематические различия между группами. Это не то же самое, что случайная выборка.","https://openstax.org/books/psychology-2e/pages/2-3-analyzing-findings"],["Исследования","Кейс и обобщение","Подробное изучение одного человека полезно для постановки новых вопросов, но не позволяет автоматически переносить выводы на всех людей.","https://openstax.org/books/psychology-2e/pages/2-2-approaches-to-research"],["Исследования","Операционализация","Чтобы проверить гипотезу, нужно определить, каким наблюдаемым способом измерить понятие. Например, внимание можно изучать с помощью определённой задачи.","https://openstax.org/books/psychology-2e/pages/2-3-analyzing-findings"],["Исследования","Наблюдение и опрос","Наблюдение даёт сведения о поведении, а опрос — о сообщениях участников. Оба метода имеют ограничения, поэтому их выбор зависит от вопроса исследования.","https://openstax.org/books/psychology-2e/pages/2-2-approaches-to-research"]];
function codexCategory(x){return x[0]==='Исследования'?'research':['Память','Нейропластичность','Обучение','Сон'].includes(x[0])?'learning':'practice';}
function codexCard(x,featured=false){const el=node('article',undefined,featured?'':'card');el.append(node('div',x[0],'eyebrow'),node('h3',x[1]),node('p',x[2]));if(x[3]){const a=node('a','Источник · OpenStax');a.href=x[3];a.target='_blank';a.rel='noopener';el.append(a);}return el;}
function renderCodex(){const all=[...facts,...moreCodex],n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000),filter=$('codexFilter').value||'all';$('codexFeatured').replaceChildren(codexCard(all[((n%all.length)+all.length)%all.length],true));$('facts').replaceChildren(...all.filter(x=>filter==='all'||codexCategory(x)===filter).map(x=>codexCard(x)));}
$('codexFilter').onchange=renderCodex;renderCodex();
$('restbtn').onclick=()=>{state.rest[day]=true;save();renderStats()};$('journal').value=state.journal[day]||'';$('journal').oninput=()=>{state.journal[day]=$('journal').value;save();$('saved').textContent=storageOK?'Запись сохранена на этом устройстве.':'Запись пока только в этой вкладке.'};const letters=['Саш, я верю в тебя. Не потому, что ты обязан всё сдать идеально, а потому, что вижу, как ты стараешься и выбираешь свой путь.','Если сегодня ничего не хочется делать, это не означает, что ты потерял всё, к чему шёл. Можно отдохнуть и продолжить потом.','Ты уже многое умеешь. И не обязан каждый день доказывать, что заслуживаешь уважения, любви или отдыха.','Мне нравится, что тебе интересно понимать людей. Надеюсь, новый путь принесёт тебе много открытий. Я хочу быть рядом.','Саш, мне нравится твоё упорство. Но я ещё больше люблю наши обычные вечера, когда можно никуда не спешить.','Какой бы ни была следующая глава, я хочу, чтобы у тебя оставалось место для игр, сна, радости и нас двоих.','Мой любимый искатель, даже если босс не побеждён с первой попытки, это ещё не конец истории.'];let li=0,gi=0;const gifts=['Вечер вдвоём: игра или фильм на твой выбор.','Домашний ужин и разговоры без обсуждения дедлайнов.','Вместе выбрать игру или посмотреть лор Elden Ring.','Чай, любимые вкусняшки и вечер без планов.','Прогулка вдвоём, если захочется.'];$('letterbtn').onclick=()=>{$('letter').classList.remove('hidden');$('letter').textContent=letters[li++%letters.length];$('letterbtn').textContent='Следующее письмо'};$('giftbtn').onclick=()=>{$('gift').textContent=gifts[gi++%gifts.length];$('giftbtn').textContent='Другое сокровище'};$('export').onclick=()=>{let a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.href=u;a.download='mind-quest-backup-'+dateKey()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};$('importbtn').onclick=()=>$('import').click();$('import').onchange=async()=>{try{let f=$('import').files[0];if(!f)return;let s=JSON.parse(await f.text());if(!valid(s)||!plusSafeBackup(s))throw Error();if(!confirm('Заменить текущий прогресс данными из резервной копии? Сначала будет сохранена локальная копия текущих данных.'))return;if(!mq31CheckCurrent())return;localStorage.setItem(key+'-pre-restore',JSON.stringify(state));state=s;save();renderQuests();renderStats();renderQuiz();renderStudy();adLoad();renderTimer();$('journal').value=state.journal[day]||'';if(window.mqPlusReady)plusCloudRefresh()}catch(e){$('storageStatus').textContent='Не удалось прочитать резервную копию.'}$('import').value=''};renderQuests();renderStats();renderQuiz();renderStudy();save();

const adSchools=[['МИП',28,250,265,'https://inpsycho.ru/higher_education/klinicheskaya-psihologiya-specialitet','https://vuz.lancmanschool.ru/vuzy/inpsycho/programmy/37-05-01'],['МГППУ',99,253,265,'https://pk.mgppu.ru/','https://vuz.lancmanschool.ru/vuzy/mgppu/programmy/37-05-01'],['РосУниМед',36,254,270,'https://rosunimed.ru/obrazovatelnye-programmy/klinicheskaya-psikhologiya/','https://vuzradar.ru/vuzy/msmsu/37-05-01-klinicheskaya-psikhologiya'],['РГГУ',18,254,270,'https://priem.rggu.ru/','https://vuz.lancmanschool.ru/specialnosti/37-05-01'],['РНИМУ им. Пирогова',80,266,280,'https://rsmu.ru/academics/undergraduate/clinical-psychology/','https://rsmu.ru/sveden/education/informacija-o-rezultatakh-priema/'],['Сеченовский',34,266,280,'https://www.sechenov.ru/','https://vuz.lancmanschool.ru/vuzy/sechenov/programmy/37-05-01'],['МПГУ',5,280,290,'https://mpgu.su/','https://vuz.lancmanschool.ru/specialnosti/37-05-01'],['МГУ (с ДВИ)','40 осн.',346,360,'https://psy-msu.ru/abiturientam/','https://smyslit.ru/prohodnye-bally/msu/']];
const adIds=['adBio','adRus','adMath','adExtra','adDvi'], adDefaults=[90,90,89,0,80], adTasks=['Первого диплома о высшем образовании нет','Заявление на ЕГЭ-2027 подано','Получить подтверждение регистрации и проверить набор экзаменов','Проверить даты, место и время ЕГЭ по уведомлению','Сверить утверждённые правила приёма, предметы и минимумы 2027 у каждого вуза','Сверить КЦП и количество основных конкурсных мест 2027','Определить подтверждённые индивидуальные достижения и баллы отдельно по вузам','Если выбран МГУ — изучить условия и программу ДВИ','Выбрать до пяти вузов по действующим правилам приёма','Подготовить документы и подать заявления в вузы в срок','Отслеживать конкурсные списки и приоритеты, подать согласие на зачисление в срок'];
function adState(){if(!state.admission||typeof state.admission!=='object'||Array.isArray(state.admission))state.admission={};if(!Array.isArray(state.admission.scores))state.admission.scores=adDefaults.slice();if(!Array.isArray(state.admission.done))state.admission.done=[];return state.admission;}
function adNumber(v,i){let n=Number(v);return Math.max(0,Math.min(i===3?10:100,Number.isFinite(n)?Math.round(n):adDefaults[i]));}
function adLink(txt,url){let a=node('a',txt);a.href=url;a.target='_blank';a.rel='noopener';return a;}
function adRender(){let vals=adState().scores.map(adNumber);if(vals.length!==5)vals=adDefaults.slice();let sum=vals[0]+vals[1]+vals[2]+vals[3];$('adTotal').textContent=sum+' / 310 · МГУ: '+(sum+vals[4])+' / 410';let tb=$('adRows');tb.replaceChildren();adSchools.forEach((v,i)=>{let tr=node('tr'),td=node('td');td.append(adLink(v[0],v[4]),node('br'),adLink('Данные 2026',v[5]));tr.append(td);[v[1],v[2],v[3]].forEach(n=>tr.append(node('td',String(n))));let delta=sum+(i===7?vals[4]:0)-v[2];tr.append(node('td',(delta>0?'+':'')+delta,delta>=0?'ad-pos':'ad-neg'));tb.append(tr);});}
function adLoad(){adIds.forEach((id,i)=>{$(id).value=adNumber(adState().scores[i]??adDefaults[i],i);$(id).onchange=()=>{let a=adState();a.scores=adIds.map((id,i)=>adNumber($(id).value,i));$(id).value=a.scores[i];save();adRender();};});let el=$('adChecklist');el.replaceChildren();adTasks.forEach((task,i)=>{let l=node('label',undefined,'ad-check'),c=node('input');c.type='checkbox';c.checked=i<2||adState().done.includes(i);c.disabled=i<2;c.onchange=()=>{let a=adState();a.done=a.done.filter(n=>n!==i);if(c.checked)a.done.push(i);save();};l.append(c,node('span',task));el.append(l);});adRender();}
function adPreset(vals){adState().scores=vals;adLoad();save();} $('adReset').onclick=()=>adPreset(adDefaults.slice());$('adHigh').onclick=()=>adPreset([95,95,90,0,80]);adLoad();save();

// Page navigation with browser history and deep links.
const routes=['home','study','more','quests','journey','workshop','intelligence','academy','final','boss','admission','codex','grace','letters','account'];
let academyTab='practice';
function openAcademy(tab){academyTab=tab;document.querySelectorAll('[data-academy]').forEach(x=>x.hidden=x.dataset.academy!==tab);document.querySelectorAll('[data-academy-tab]').forEach(x=>{x.classList.toggle('selected',x.dataset.academyTab===tab);x.setAttribute('aria-pressed',String(x.dataset.academyTab===tab))});}
document.querySelectorAll('[data-academy-tab]').forEach(b=>b.onclick=()=>openAcademy(b.dataset.academyTab));
function showRoute(scroll=true){let p=location.hash.slice(1)||'home';const view=/^workshop-(general|bio|math|rus)$/.exec(p)?.[1];if(view)p='workshop';if(p==='character')p='home';if(p==='map')p='study';if(!routes.includes(p))p='home';document.querySelectorAll('[data-page]').forEach(el=>el.hidden=el.dataset.page!==p);if(window.mqPlusReady)plusActivate(p,view);if(window.mqShellReady)shellRoute(p,view);else document.querySelectorAll('.nav a').forEach(a=>{if(a.hash==='#'+p)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});if(p==='intelligence'&&window.mqIntelReady){intelRender();if(window.mqPlusReady)plusRoad();}if(p==='home'&&window.mqIntelReady)intelHome();if(p==='journey')renderJourney();if(p==='codex')renderCodex();if(p==='workshop'&&window.mqWorkshopReady)wsRefresh(false);if(p==='workshop'&&window.mqBioReady)bioStats();if(p==='workshop'&&window.mqMathReady)mlStats();if(p==='workshop'&&window.mqRusReady)rlCloudRefresh();if(p==='final'&&window.mqFinalReady)renderFinal();if(scroll)window.scrollTo({top:0,behavior:'instant'});}
window.addEventListener('hashchange',()=>showRoute());openAcademy('practice');showRoute(false);
// Timestamp-based timer. Pausing, closing and switching sections preserve remaining time.
function timerState(){let t=state.timer;if(!t||![5,15,25,50].includes(t.minutes)||!Number.isFinite(t.remaining)||t.remaining<0||t.remaining>t.minutes*60||!Number.isFinite(t.end)||!t.completed||typeof t.completed!=='object'){t=state.timer={minutes:25,remaining:1500,end:0,completed:{}};}return t;}
function timerLeft(t){return t.end?Math.max(0,Math.ceil((t.end-Date.now())/1000)):t.remaining;}
function clock(seconds){return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
function mq32SetText(el,value){if(el.textContent!==value)el.textContent=value;}
function renderTimer(){let t=timerState(),left=timerLeft(t);if(t.end&&left===0){let finishDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t.end));t.end=0;t.remaining=0;if(t.minutes!==5){let v=t.completed[finishDay]||{count:0,minutes:0};v.count++;v.minutes+=t.minutes;t.completed[finishDay]=v;renderHome();}$('timerNotice').textContent=t.minutes===5?'Перерыв окончен. Можно продолжить в своём темпе.':'Фокус завершён. Хороший момент для паузы.';save();}let text=clock(left);mq32SetText($('timerFace'),text);mq32SetText($('miniTimer'),t.end?'◷ '+text:'◷ Таймер');mq32SetText($('timerLabel'),t.minutes===5?'Перерыв':'Фокус · '+t.minutes+' мин');mq32SetText($('timerStart'),t.end?'Пауза':left===0?'Начать заново':left<t.minutes*60?'Продолжить':'Начать');document.querySelectorAll('[data-timer]').forEach(b=>{const selected=Number(b.dataset.timer)===t.minutes,pressed=String(selected);if(b.classList.contains('selected')!==selected)b.classList.toggle('selected',selected);if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);});let d=t.completed[day]||{count:0,minutes:0};mq32SetText($('timerSummary'),'Сегодня: '+d.count+' завершённых фокус-сессий · '+d.minutes+' мин');}
document.querySelectorAll('[data-timer]').forEach(b=>b.onclick=()=>{let t=timerState(),n=Number(b.dataset.timer);if(n===t.minutes)return;if(t.end&&!confirm('Завершить текущий таймер и выбрать другой?'))return;t.minutes=n;t.remaining=n*60;t.end=0;save();renderTimer();});
$('timerStart').onclick=()=>{let t=timerState();if(t.end){t.remaining=timerLeft(t);t.end=0;}else{if(t.remaining===0)t.remaining=t.minutes*60;t.end=Date.now()+t.remaining*1000;$('timerNotice').textContent='Отсчёт идёт. Можно переключаться между разделами.';}save();renderTimer();};
$('timerBreak').onclick=()=>{let t=timerState();if(t.end&&!confirm('Завершить текущий фокус и начать перерыв?'))return;t.minutes=5;t.remaining=300;t.end=Date.now()+300000;save();renderTimer();};
$('timerReset').onclick=()=>{let t=timerState();t.remaining=t.minutes*60;t.end=0;save();renderTimer();$('timerNotice').textContent='Таймер сброшен.';};
function dayRefresh(){let now=dateKey();if(now!==day){day=now;qi=0;if(window.mqWorkshopReady)wsRefresh(false);closeTopic();closeBoss();renderCodex();if(typeof window.mqScheduleCloud==='function')renderVault();renderQuests();renderQuiz();renderStats();renderStudy();$('journal').value=state.journal[day]||'';$('saved').textContent='Записи сохраняются на устройстве; при подключённом облаке — также в аккаунте.';save();}renderTimer();if($('homeWarm'))mq32SetText($('homeWarm'),$('warmCount').textContent+' · разминка дня');}
renderTimer();dayRefresh();setInterval(dayRefresh,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)dayRefresh()});

// Chapter IV: optional cloud sync. Public client key + Supabase Auth + per-user RLS.
const cloudConfigKey=key+'-cloud-config', cloudSessionKey=key+'-cloud-session', cloudBaseKey=key+'-cloud-base', mq30OwnerKey=key+'-cloud-owner';
const embeddedCloud={url:'https://mjvtiqacrmqimwtubqsg.supabase.co',publicKey:'sb_publishable_y5FsR9Vd8NRmRMwiXUjtWA_qxY24Fxr'}; // Optional: set only public project URL and publishable key before publishing.
const readLocal=(k,f=null)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const writeLocal=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
function mq30WriteRequired(k,v){if(!writeLocal(k,v))throw Error('Не удалось сохранить служебную или резервную копию. Скачай резервную копию прогресса и освободи место в браузере.');}
function mq30ReadStrict(k){const raw=localStorage.getItem(k);return raw===null?null:JSON.parse(raw);}
const previousCloudConfig=readLocal(cloudConfigKey);
let cloudConfig={...embeddedCloud}, cloudSession=readLocal(cloudSessionKey), cloudBase=readLocal(cloudBaseKey), cloudBusy=false, cloudDebounce=0, cloudReady=false, cloudPending=false, cloudFailures=0, cloudRetryAt=0;
let mq30Epoch=0;
// Migrate the existing owner without changing progress or authentication credentials.
if(cloudBase?.account&&cloudBase?.url&&!readLocal(mq30OwnerKey))writeLocal(mq30OwnerKey,{account:cloudBase.account,url:cloudBase.url});
if(previousCloudConfig && previousCloudConfig.url!==embeddedCloud.url){cloudSession=null;writeLocal(cloudSessionKey,null);/* Retain the prior baseline/owner: never silently upload to a different project. */}
writeLocal(cloudConfigKey,cloudConfig);
const cloneData=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
function sameData(a,b){if(a===b)return true;if(a===null||b===null||typeof a!==typeof b||typeof a!=='object'||Array.isArray(a)!==Array.isArray(b))return false;let ak=Object.keys(a).sort(),bk=Object.keys(b).sort();return ak.length===bk.length&&ak.every((k,i)=>k===bk[i]&&sameData(a[k],b[k]));}
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const safeKeys=(...objects)=>[...new Set(objects.flatMap(o=>plain(o)?Object.keys(o):[]))].filter(k=>!['__proto__','constructor','prototype'].includes(k));
function mergeData(base,local,remote,path=[],conflicts=[]){
 if(sameData(local,remote))return cloneData(local);
 if(sameData(local,base))return cloneData(remote);
 if(sameData(remote,base))return cloneData(local);
 if(path.length===3&&path[0]==='activeStudyTime'&&Number.isFinite(local)&&Number.isFinite(remote))return Math.max(local,remote);
 if(path.length===3&&path[0]==='dailyRoutePlans'&&plain(local)&&plain(remote)){const l=typeof local.calendarSignature==='string',r=typeof remote.calendarSignature==='string';if(l!==r)return cloneData(l?local:remote);const a=String(local.at||''),b=String(remote.at||'');const newer=l&&local.calendarSignature!==remote.calendarSignature;return cloneData(a!==b?(newer?(a>b?local:remote):(a<b?local:remote)):JSON.stringify(local)<=JSON.stringify(remote)?local:remote);}
 if(((path.length===3&&path[0]==='warmPlans')||(path.length===2&&path[0]==='journeyPlans'))&&plain(local)&&plain(remote)){const a=String(local.at||''),b=String(remote.at||'');return cloneData(a<b?local:a>b?remote:JSON.stringify(local.keys)<=JSON.stringify(remote.keys)?local:remote);}
 if(path.length===2&&path[0]==='authorExamAttempts'&&plain(local)&&plain(remote)&&(local.finished||remote.finished)){conflicts.push(path.join('.'));const a=local.finished||Infinity,b=remote.finished||Infinity;if(a===b){return cloneData(JSON.stringify(local)<=JSON.stringify(remote)?local:remote);}return cloneData(a<b?local:remote);}
 if(path.length===2&&path[0]==='finalTrials'&&plain(local)&&plain(remote)&&(local.finished||remote.finished)){conflicts.push(path.join('.'));const a=local.finished||Infinity,b=remote.finished||Infinity;if(a===b)return cloneData(JSON.stringify(local)<=JSON.stringify(remote)?local:remote);return cloneData(a<b?local:remote);}
 if(path.join('.')==='study.mocks'&&Array.isArray(local)&&Array.isArray(remote)){return [...remote,...local.filter(x=>!remote.some(y=>sameData(x,y)))];}
 if(path.join('.')==='admission.done'&&Array.isArray(local)&&Array.isArray(remote)){
  const b=Array.isArray(base)?base:[];return [...new Set([...b,...local,...remote])].filter(x=>b.includes(x)?local.includes(x)&&remote.includes(x):local.includes(x)||remote.includes(x)).sort((a,b)=>a-b);
 }
 // An active countdown and an exercise attempt are indivisible records, not independent fields.
 if(path.join('.')==='timer'||(path.length===3&&path[0]==='study'&&['progress','variantProgress'].includes(path[1]))||(path.length===3&&path[0]==='authorExamScores')||(path.length===3&&path[0]==='rusLabDrafts'&&path[2]==='rubric97')){conflicts.push(path.join('.'));return cloneData(local);}
 if(plain(local)&&plain(remote)&&(plain(base)||base===undefined)){
  let out={};for(const k of safeKeys(base,local,remote)){let v=mergeData(base?.[k],local[k],remote[k],[...path,k],conflicts);if(v!==undefined)out[k]=v;}return out;
 }
 conflicts.push(path.join('.'));return cloneData(local);
}
// Client guards complement, but do not replace, server-side row-level security.
function mq30SafePayload(s){
 if(!valid(s))return false;
 let count=0;const scan=(value,depth)=>{
  if(++count>300000||depth>32)return false;
  if(value===null||typeof value!=='object')return typeof value!=='number'||Number.isFinite(value);
  return Object.keys(value).every(k=>!['__proto__','prototype','constructor'].includes(k)&&scan(value[k],depth+1));
 };
 return scan(s,0);
}
function mq30BindOwner(account,url){
 if(typeof account!=='string'||!account||typeof url!=='string'||!url)throw Error('Сервис не подтвердил владельца профиля.');
 const stored=mq30ReadStrict(mq30OwnerKey),prior=stored||mq30ReadStrict(cloudBaseKey)||cloudBase;
 if(prior&&(prior.account!==account||prior.url!==url))throw Error('Этот браузер уже связан с другим аккаунтом или проектом. Используй прежний аккаунт либо отдельный профиль браузера.');
 if(!stored)mq30WriteRequired(mq30OwnerKey,{account,url});
 return true;
}
function mq30AssertSession(epoch,uid,url){
 if(!mq31CheckCurrent())throw Error('Локальный прогресс изменился в другой вкладке; отправка остановлена.');
 if(epoch!==mq30Epoch||cloudSession?.user?.id!==uid||cloudConfig.url!==url)throw Error('Сессия изменилась. Синхронизация остановлена.');
 mq30BindOwner(uid,url);
}
function mq30CloudRow(rows){
 if(!Array.isArray(rows)||rows.length>1)throw Error('Сервис вернул неожиданный набор данных. Ничего не перезаписано.');
 if(!rows.length)return null;
 const row=rows[0];
 if(!row||!Number.isSafeInteger(row.revision)||row.revision<1||row.revision>=Number.MAX_SAFE_INTEGER||!mq30SafePayload(row.payload))throw Error('Облачная копия или её номер версии несовместимы. Ничего не перезаписано.');
 return row;
}
function mq30Ack(rows,revision){
 if(!Array.isArray(rows)||rows.length>1||rows.length===1&&rows[0]?.revision!==revision)throw Error('Сервис не подтвердил ожидаемую версию. Повтори синхронизацию.');
 return rows.length===1;
}
function mq30DropSession(message,erase=true){
 mq30Epoch++;cloudSession=null;cloudReady=false;cloudPending=false;clearTimeout(cloudDebounce);
 let removed=true;
 if(erase){try{localStorage.removeItem(cloudSessionKey);removed=localStorage.getItem(cloudSessionKey)===null;}catch{removed=false;}}
 cloudUI();renderVault();
 if(!removed)cloudNotice('Не удалось удалить сохранённый вход. Скачай резервную копию, затем очисти данные сайта или используй отдельный профиль браузера.');
 else cloudNotice(message);
 return removed;
}
window.addEventListener('storage',e=>{
 if(e.key!==cloudSessionKey||!cloudSession)return;
 let next=null;try{next=e.newValue===null?null:JSON.parse(e.newValue);}catch{}
 if(!next||next.user?.id!==cloudSession.user?.id){
  mq30DropSession('Вход изменён в другой вкладке. Здесь синхронизация остановлена.',false);
 }else if(typeof next.access_token==='string'&&typeof next.refresh_token==='string'&&Number.isFinite(next.expires_at)){
  cloudSession=next;
 }
});

function cloudNotice(msg){$('cloudStatus').textContent=msg;$('cloudBadge').textContent=cloudSession?(cloudReady?'● Облако':'◌ Локально'):'◌ Локально';}
function cloudUI(){let signed=!!cloudSession;$('cloudForm').hidden=signed;$('cloudActions').hidden=!signed;$('cloudAccount').textContent=signed?'Аккаунт: '+(cloudSession.user?.email||'подключён'):'';}
function configValid(url,k){if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))return false;if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(k))return true;try{return JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{return false}}
async function cloudRequest(path,{method='GET',body,token,prefer}={}){const h={apikey:cloudConfig.publicKey,'Content-Type':'application/json'};if(token)h.Authorization='Bearer '+token;if(prefer)h.Prefer=prefer;const ac=new AbortController(),timeout=setTimeout(()=>ac.abort(),12000);try{const res=await fetch(cloudConfig.url+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),signal:ac.signal,cache:'no-store'});let raw=await res.text();if(!res.ok){let e=new Error('Ошибка облачного сервиса (HTTP '+res.status+').');e.status=res.status;throw e;}try{return raw?JSON.parse(raw):null;}catch{throw Error('Облачный сервис вернул неверный формат ответа.');}}finally{clearTimeout(timeout);}}
function setSession(s){
 const user=s.user||cloudSession?.user;
 if(!user?.id||typeof s.access_token!=='string'||!s.access_token||typeof s.refresh_token!=='string'||!s.refresh_token)throw Error('Сервис не вернул полноценную сессию.');
 const next={access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+(s.expires_in||3600),user};
 if(!Number.isFinite(next.expires_at))throw Error('Сервис вернул неверный срок действия сессии.');
 mq30BindOwner(user.id,cloudConfig.url);mq30WriteRequired(cloudSessionKey,next);cloudSession=next;
}
async function cloudToken(){
 if(!cloudSession)throw Error('Войди в аккаунт.');
 const uid=cloudSession.user.id,url=cloudConfig.url,epoch=mq30Epoch;
 mq30AssertSession(epoch,uid,url);
 if(cloudSession.expires_at>Date.now()/1000+60)return cloudSession.access_token;
 let latest=readLocal(cloudSessionKey);
 if(latest?.user?.id===uid&&latest.expires_at>Date.now()/1000+60&&typeof latest.access_token==='string'){cloudSession=latest;return latest.access_token;}
 const refresh=cloudSession.refresh_token;
 try{
  let s=await cloudRequest('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:refresh}});
  mq30AssertSession(epoch,uid,url);if(s?.user?.id&&s.user.id!==uid)throw Error('Сервис вернул другой аккаунт.');
  setSession(s);return cloudSession.access_token;
 }catch(e){
  if(epoch===mq30Epoch&&(e.status===400||e.status===401)){
   // A concurrent tab may already have rotated the refresh token.
   latest=readLocal(cloudSessionKey);
   if(latest?.user?.id===uid&&latest.refresh_token!==refresh&&latest.expires_at>Date.now()/1000+60&&typeof latest.access_token==='string'){cloudSession=latest;return latest.access_token;}
   mq30DropSession('Срок входа истёк. Войди снова; локальный прогресс остаётся на устройстве.');
  }
  throw e;
 }
}
function refreshAfterCloud(){const route=location.hash.slice(1)||'home';renderWeekly();renderQuests();renderStats();if(route==='boss'||$('quiz').querySelector('input')?.value||$('feedback').textContent){$('warmCount').textContent=warmSummary(warmState());renderWarmReview();}else renderQuiz();if(route==='academy'||$('studyAnswer')?.value){renderStudyMap();renderStudyLog();renderMocks();}else renderStudy();if(adIds.includes(document.activeElement?.id))adRender();else adLoad();renderTimer();if(document.activeElement!==$('journal'))$('journal').value=state.journal[day]||'';renderVault();if(window.mqPlusReady)plusCloudRefresh();if(window.mqWorkshopReady)wsRefresh(false);if(window.mqBioReady)bioStats();if(window.mqMathReady)mlStats();if(window.mqRusReady)rlCloudRefresh();if(window.mqDeepReady)dpCloudRefresh();if(window.mqIntelReady)intelChanged();if(window.mqFinalReady){renderAdVerification();renderFinal();}}
function localProgressExists(s){return Object.values(plain(s.activeStudyTime)?s.activeStudyTime:{}).some(v=>plain(v)&&Object.values(v).some(n=>Number.isFinite(n)&&n>0))||Object.values(plain(s.dayFinished)?s.dayFinished:{}).some(v=>v===true)||Object.values(plain(s.relics?.earned)?s.relics.earned:{}).some(v=>v===true)||Object.keys(plain(s.authorExamScores)?s.authorExamScores:{}).length>0||Object.keys(plain(s.studyCalendar)?s.studyCalendar:{}).length>0||Object.keys(plain(s.authorExamAttempts)?s.authorExamAttempts:{}).length>0||Object.keys(plain(s.authorPaperChecks)?s.authorPaperChecks:{}).length>0||Object.values(plain(s.authorPaperDrafts)?s.authorPaperDrafts:{}).some(p=>plain(p)&&Object.values(p).some(v=>typeof v==='string'&&v.trim()))||Object.keys(s.plusEvents||{}).length>0||Object.keys(s.plusSessions||{}).length>0|| Object.keys(s.deepEvents||{}).length>0||Object.keys(s.deepDrafts||{}).length>0|| Object.keys(s.rusLabEvents||{}).length>0||Object.keys(s.rusLabDrafts||{}).length>0||Object.keys(s.mathLabEvents||{}).length>0||Object.keys(s.bioLabEvents||{}).length>0||Object.keys(s.workshopEvents||{}).length>0||Object.keys(s.finalTrials||{}).length>0||Object.keys(s.admission?.verified2027||{}).length>0||Object.keys(s.journeyPlans||{}).length>0||Object.keys(s.journeyWins||{}).length>0||Object.keys(s.privateLetters||{}).length>0||Object.keys(s.warmAttempts||{}).length>0||Object.values(s.days||{}).some(x=>Object.values(x).some(Boolean))||Object.values(s.answered||{}).some(Boolean)||Object.values(s.rest||{}).some(Boolean)||Object.values(s.journal||{}).some(Boolean)||Object.keys(s.study?.progress||{}).length>0||(s.study?.mocks||[]).length>0||Object.values(s.warm||{}).some(x=>Object.values(x).some(Boolean))||(s.admission?.done||[]).length>0||!sameData(s.admission?.scores||adDefaults,adDefaults)||Object.keys(s.timer?.completed||{}).length>0||!!s.timer?.end||Object.keys(s.modes||{}).length>0||(typeof s.plusGoal==='string'&&s.plusGoal!=='2027-06-01')||([5,15,25,50].includes(s.timer?.minutes)&&Number.isFinite(s.timer.remaining)&&(s.timer.minutes!==25||s.timer.remaining!==1500));}
function cloudBaseline(payload){const next={account:cloudSession.user.id,url:cloudConfig.url,payload:cloneData(payload)};mq30WriteRequired(cloudBaseKey,next);cloudBase=next;}
function mq30ConflictPair(record){return record?{local:record.local,remote:record.remote,paths:record.paths,at:record.at}:null;}
function mq30ConflictRead(previous=false){
 const k=key+'-cloud-conflict',record=readLocal(k);
 return previous?mq30ConflictPair(record?.previous||readLocal(k+'-previous')):mq30ConflictPair(record);
}
function keepConflict(local,remote,paths){
 const k=key+'-cloud-conflict',old=mq30ReadStrict(k);
 if(old&&sameData(old.local,local)&&sameData(old.remote,remote))return;
 // One atomic localStorage write. On a quota error neither old pair is overwritten.
 const previous=mq30ConflictPair(old)||mq30ConflictPair(mq30ReadStrict(k+'-previous'));
 mq30WriteRequired(k,{local:cloneData(local),remote:cloneData(remote),paths,at:new Date().toISOString(),previous});
 $('cloudConflict').hidden=false;$('mq30ConflictPrevious').hidden=!previous;
}
async function cloudSync(force=false){if(!cloudSession)return;if(!mq31CheckCurrent()){cloudReady=false;cloudNotice('Синхронизация остановлена. Скачай копию этой вкладки перед перезагрузкой.');return;}if(cloudBusy){if(force)cloudPending=true;return;}if(!force&&(document.hidden||Date.now()<cloudRetryAt))return;if(navigator.onLine===false){cloudReady=false;cloudNotice('Нет сети · прогресс сохранён на устройстве.');return;}cloudBusy=true;cloudPending=false;cloudNotice('Синхронизация…');let collision=false;const epoch=mq30Epoch,uid=cloudSession.user?.id,url=cloudConfig.url;try{
 mq30AssertSession(epoch,uid,url);if(!storageOK||!mq30SafePayload(state))throw Error('Локальные данные не готовы к безопасной синхронизации. Скачай резервную копию.');
 const token=await cloudToken();mq30AssertSession(epoch,uid,url);const route='/rest/v1/mind_quest_progress?user_id=eq.'+encodeURIComponent(uid);
 for(let retry=0;retry<4;retry++){
  let rows=await cloudRequest(route+'&select=payload,revision',{token});mq30AssertSession(epoch,uid,url);const row=mq30CloudRow(rows);
  let local=cloneData(state),remote=row?.payload,base=cloudBase?.account===uid&&cloudBase?.url===cloudConfig.url?cloudBase.payload:undefined,conflicts=[],merged;
  if(!row&&base)throw Error('Ранее синхронизированная строка не найдена. Проверь доступ к облаку; автоматически создавать новую копию не буду.');
  if(!row)merged=local;
  else if(!base){
   if(!localProgressExists(local))merged=cloneData(remote);
   else if(sameData(local,remote))merged=local;
   else {let preferLocal=confirm('На этом устройстве и в облаке есть прогресс. Объединить данные? При совпадении одного поля: OK — оставить данные этого устройства; Отмена — облачные. Обе исходные копии будут сохранены локально.');merged=preferLocal?mergeData(undefined,local,remote,[],conflicts):mergeData(undefined,remote,local,[],conflicts);keepConflict(local,remote,conflicts);collision=true;}
  }else{merged=mergeData(base,local,remote,[],conflicts);if(conflicts.length){keepConflict(local,remote,conflicts);collision=true;}}
  if(!mq30SafePayload(merged))throw Error('Не удалось безопасно объединить данные. Локальная копия сохранена.');
  mq30AssertSession(epoch,uid,url);
  if(!row||!sameData(merged,remote)){
   if(!row){try{const inserted=await cloudRequest('/rest/v1/mind_quest_progress?select=revision',{method:'POST',token,body:{user_id:uid,payload:merged,revision:1},prefer:'return=representation'});mq30AssertSession(epoch,uid,url);if(!mq30Ack(inserted,1))throw Error('Сервис не подтвердил создание облачной копии.');}catch(e){if(e.status===409)continue;throw e;}}
   else {let updated=await cloudRequest(route+'&revision=eq.'+row.revision+'&select=revision',{method:'PATCH',token,body:{payload:merged,revision:row.revision+1},prefer:'return=representation'});mq30AssertSession(epoch,uid,url);if(!mq30Ack(updated,row.revision+1))continue;}
  }
  // Retain input made while the network request was running; send it on the next cycle.
  let lateConflicts=[],newer=mergeData(local,state,merged,[],lateConflicts);if(lateConflicts.length){keepConflict(state,merged,lateConflicts);collision=true;}let changed=!sameData(state,newer);if(!mq30SafePayload(newer))throw Error('Новая локальная копия не прошла проверку.');mq30AssertSession(epoch,uid,url);state=newer;if(changed)refreshAfterCloud();save(false);if(!storageOK)throw Error('Облако ответило, но локальное сохранение не подтверждено. Скачай резервную копию.');cloudBaseline(merged);cloudReady=true;cloudFailures=0;cloudRetryAt=0;cloudNotice(collision?'Сохранено в облаке. При совпадении полей сохранена резервная копия.':'Синхронизировано · '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}));renderVault();return;
 }
 throw Error('Одновременное изменение на другом устройстве. Повторим позже.');
 }catch(e){if(epoch!==mq30Epoch)return;cloudReady=false;cloudFailures++;cloudRetryAt=Date.now()+Math.min(120000,15000*Math.pow(2,Math.min(cloudFailures-1,3)));cloudNotice(mq31Blocked?'Синхронизация остановлена. Скачай копию этой вкладки перед перезагрузкой.':'Облако недоступно: '+(e.message||'ошибка сети')+'. Прогресс остаётся на устройстве.');}finally{cloudBusy=false;renderVault();if(cloudSession&&!sameData(state,cloudBase?.payload)&&(cloudPending||cloudReady))scheduleCloud();}}
function scheduleCloud(){if(!cloudSession||!storageOK||!mq31CheckCurrent())return;if(cloudBusy){cloudPending=true;return;}if(sameData(state,cloudBase?.payload))return;clearTimeout(cloudDebounce);const delay=Math.max(1200,cloudRetryAt-Date.now());cloudDebounce=setTimeout(()=>cloudSync(false),delay);}
$('cloudUrl').value=cloudConfig.url||'';$('cloudKey').value=cloudConfig.publicKey||'';
$('cloudForm').onsubmit=async e=>{e.preventDefault();if(cloudBusy)return;let url=$('cloudUrl').value.trim().replace(/\/+$/,''),pk=$('cloudKey').value.trim(),email=$('cloudEmail').value.trim(),password=$('cloudPassword').value;if(!configValid(url,pk)){cloudNotice('Нужны URL проекта Supabase и публичный publishable (или anon) key. Секретные ключи запрещены.');return;}if(!confirm('Синхронизировать результаты, заметки и учебный прогресс с облаком Supabase для этого аккаунта? На общем компьютере не сохраняй вход.'))return;cloudBusy=true;$('cloudPassword').value='';cloudConfig={url,publicKey:pk};cloudNotice('Вход…');try{let s=await cloudRequest('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});if(!s?.user?.id||!s.access_token)throw Error('Сервис не вернул сессию.');mq30BindOwner(s.user.id,url);setSession(s);writeLocal(cloudConfigKey,cloudConfig);$('cloudPassword').value='';cloudUI();}catch(e){cloudNotice('Не удалось войти: '+e.message);}finally{cloudBusy=false;}if(cloudSession)cloudSync(true);};
$('cloudNow').onclick=()=>cloudSync(true);
$('cloudLogout').onclick=async()=>{
 if(!cloudSession||!confirm('Выйти из облачного аккаунта? Локальная история останется в этом браузере без шифрования. На общем устройстве сначала скачай резервную копию.'))return;
 if(!cloudBusy)await cloudSync(true);
 const token=cloudSession?.access_token,canRevoke=!!token&&navigator.onLine!==false;
 const removed=mq30DropSession(storageOK?'Выход выполнен в браузере. Локальная история сохранена.':'Выход выполнен в браузере. Локальное сохранение не подтверждено: скачай резервную копию.');
 if(canRevoke){try{await cloudRequest('/auth/v1/logout?scope=local',{method:'POST',token});if(removed&&!cloudSession)cloudNotice('Выход выполнен в браузере; облачная сессия завершена. '+(storageOK?'Локальная история остаётся на устройстве.':'Локальное сохранение не подтверждено: скачай резервную копию.'));}catch{if(removed&&!cloudSession)cloudNotice('Локальный выход выполнен; завершение сессии на сервере не подтверждено. Сохрани резервную копию.');}}
};
function mq30DownloadConflict(previous=false){let data=mq30ConflictRead(previous);if(!data)return;let a=node('a'),u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=u;a.download=previous?'mind-quest-conflict-previous.json':'mind-quest-conflict-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('cloudConflict').onclick=()=>mq30DownloadConflict(false);$('mq30ConflictPrevious').onclick=()=>mq30DownloadConflict(true);$('mq30ConflictPrevious').hidden=!mq30ConflictRead(true);

function vaultAllowed(){return !!(cloudSession?.user?.id&&cloudBase?.account===cloudSession.user.id&&cloudBase?.url===cloudConfig.url);}
function vaultEntries(){return state.privateLetters&&typeof state.privateLetters==='object'&&!Array.isArray(state.privateLetters)?state.privateLetters:{};}

function validUnlockDate(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const t=new Date(v+'T00:00:00Z');return Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===v;}
function renderVaultCalendar(entries){const el=$('vaultCalendar'),dated=entries.filter(([,v])=>validUnlockDate(v.unlockDate||'')).sort((a,b)=>a[1].unlockDate.localeCompare(b[1].unlockDate)||a[0].localeCompare(b[0]));if(!dated.length){el.replaceChildren(node('p','Пока нет запланированных посланий. Можно выбрать дату при создании нового письма.','small'));return;}el.replaceChildren(...dated.map(([id,v])=>{const row=node('div',undefined,'calendar-item');row.append(node('span',v.unlockDate.split('-').reverse().join('.')+(v.unlockDate<=day?' · Открыто':' · Запечатано')),node('span',v.unlockDate<=day?'Доступно в архиве':'Откроется в эту дату','small'));if(v.unlockDate>day)row.append(studyButton('Отменить',()=>{if(!vaultAllowed()||!confirm('Удалить запланированное послание?'))return;delete state.privateLetters[id];save();renderVault();}));return row;}));}
function renderVault(){const controls=$('vaultControls'),status=$('vaultStatus');if(!controls||!status)return;const allowed=vaultAllowed();controls.hidden=!allowed;
 if(!allowed){$('vaultList').replaceChildren();$('vaultCalendar').replaceChildren();status.textContent='Войди в профиль и дождись первой синхронизации, чтобы открыть личный архив.';return;}
 const entries=Object.entries(vaultEntries()).filter(([k,v])=>v&&typeof v.text==='string').sort((a,b)=>String(b[1].at||'').localeCompare(String(a[1].at||''))||a[0].localeCompare(b[0]));
 status.textContent=entries.length+' записей · '+(cloudReady?'облачная синхронизация активна':'локальная копия; синхронизация при восстановлении связи');
 const migrated=letters.every((_,i)=>!!vaultEntries()['legacy-letter-'+i])&&gifts.every((_,i)=>!!vaultEntries()['legacy-gift-'+i]);
 $('vaultMigrate').disabled=migrated;$('vaultMigrate').textContent=migrated?'Прежние материалы скопированы':'Скопировать прежние послания и подарки';
 renderVaultCalendar(entries);$('vaultList').replaceChildren(...entries.filter(([,v])=>!v.unlockDate||v.unlockDate<=day).map(([id,v])=>{const item=node('article',undefined,'vault-item'),label=node('p',v.kind==='gift'?'Маленькое сокровище':'Послание','small'),body=node('p',v.text),del=node('button','Удалить запись');del.type='button';del.onclick=()=>{if(!vaultAllowed()||!confirm('Удалить запись из личного архива?'))return;delete state.privateLetters[id];save();renderVault();};item.append(label,body,del);return item;}));
}
$('vaultAdd').onclick=()=>{if(!vaultAllowed())return;const t=$('vaultText').value.trim();if(!t)return;state.privateLetters??={};const id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);const date=$('vaultDate').value;if(date&&!validUnlockDate(date))return;state.privateLetters[id]={kind:'letter',text:t.slice(0,4000),at:new Date().toISOString(),...(date?{unlockDate:date}:{})};$('vaultText').value='';$('vaultDate').value='';save();renderVault();};
$('vaultMigrate').onclick=()=>{if(!vaultAllowed())return;state.privateLetters??={};const at=new Date().toISOString();letters.forEach((v,i)=>{state.privateLetters['legacy-letter-'+i]??={kind:'letter',text:v,at};});gifts.forEach((v,i)=>{state.privateLetters['legacy-gift-'+i]??={kind:'gift',text:v,at};});save();renderVault();};

$('cloudConflict').hidden=!readLocal(key+'-cloud-conflict');cloudUI();renderVault();if(cloudSession&&configValid(cloudConfig.url,cloudConfig.publicKey))cloudSync(true);else cloudNotice('Локальный режим · облако не подключено.');
setInterval(()=>cloudSync(),45000);window.addEventListener('online',()=>{cloudRetryAt=0;cloudSync(true);});window.addEventListener('focus',()=>cloudSync());document.addEventListener('visibilitychange',()=>{if(!document.hidden)cloudSync();});window.addEventListener('offline',()=>{cloudReady=false;cloudNotice('Нет сети · локальное сохранение активно.');renderVault();});

window.mqScheduleCloud=scheduleCloud;

const finalConfig={
 bio:{name:'Биология',count:28,max:57,minutes:235,short:21,zip:'bi',strategy:[['Первый проход: краткие ответы',65],['Развёрнутые ответы и задачи',125],['Возврат к отложенным и проверка бланков',45]]},
 math:{name:'Профильная математика',count:19,max:32,minutes:235,short:12,zip:'ma',strategy:[['Первый проход: краткие ответы',45],['Развёрнутые решения',145],['Проверка вычислений, ОДЗ и записи',45]]},
 rus:{name:'Русский язык',count:27,max:50,minutes:210,short:26,zip:'ru',strategy:[['Краткие ответы и работа с текстом',65],['Сочинение',105],['Проверка текста и бланков',40]]}
};
let finalSubject='bio',finalIndex=0,finalSelected=null,finalRendered=null;
function finalState(){if(!state.finalTrials||typeof state.finalTrials!=='object'||Array.isArray(state.finalTrials))state.finalTrials={};return state.finalTrials;}
function finalEntries(){return Object.entries(state.finalTrials||{}).filter(([id,v])=>v&&finalConfig[v.subject]&&['official','mini'].includes(v.kind)&&typeof v.start==='number'&&Number.isFinite(v.end));}
function finalCurrent(){const entries=finalEntries().filter(([,v])=>!v.finished).sort((a,b)=>b[1].start-a[1].start||a[0].localeCompare(b[0]));return entries[0]||null;}
function finalSessionId(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
function finalStart(kind){
 const current=finalCurrent();if(current){finalSelected=current[0];finalSubject=current[1].subject;finalIndex=0;renderFinal();return;}
 const c=finalConfig[finalSubject],now=Date.now(),id=finalSessionId(),label=$('finalVariant').value.trim().slice(0,160);
 if(kind==='official'&&!label){$('finalScoreMsg').textContent='Укажи название или номер официального варианта.';$('finalVariant').focus?.();return;}
 finalState()[id]={subject:finalSubject,kind,label:kind==='mini'?'Авторский мини-вариант · '+c.name:label,start:now,end:now+c.minutes*60000,day,answers:{},flags:{},marks:{}};
 finalSelected=id;finalIndex=0;save();renderFinal();
}
function finalFinish(id,expired=false){const v=state.finalTrials?.[id];if(!v||v.finished)return;if(!expired&&!confirm('Завершить работу? После этого ответы нельзя менять.'))return;v.finished=Math.min(Date.now(),v.end);save();finalRendered=null;finalSelected=id;renderFinal();}
function finalTick(){const current=finalCurrent();if(!current)return;const [id,v]=current;if(Date.now()>=v.end){finalFinish(id,true);return;}const sec=Math.max(0,Math.ceil((v.end-Date.now())/1000));if($('finalClock'))$('finalClock').textContent=Math.floor(sec/3600)+':'+String(Math.floor(sec/60)%60).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}
function finalDone(v,i){return v.kind==='official'?v.marks?.[i]===true:typeof v.answers?.[i]==='string'&&v.answers[i].trim()!=='';}
function finalSummary(v){const c=finalConfig[v.subject];let answered=0,flags=0;for(let i=0;i<c.count;i++){if(finalDone(v,i))answered++;if(v.flags?.[i])flags++;}return {answered,flags};}
function finalAnswer(id,i,value,flag=false){const v=state.finalTrials?.[id];if(!v||v.finished||Date.now()>=v.end)return false;const k=flag?'flags':v.kind==='official'?'marks':'answers';v[k]??={};v[k][i]=value;save();renderFinalNav(id,v);return true;}
function renderFinalNav(id,v){
 const c=finalConfig[v.subject],a=finalSummary(v);$('finalSessionInfo').textContent='Заполнено / отмечено '+a.answered+' из '+c.count+' · отложено '+a.flags;
 $('finalNumberMap').replaceChildren(...Array.from({length:c.count},(_,i)=>{const b=studyButton(String(i+1),()=>{finalIndex=i;finalRendered=null;renderFinal();});b.className=[i===finalIndex?'selected':'',finalDone(v,i)?'answered':'',v.flags?.[i]?'flagged':''].join(' ');b.setAttribute('aria-label','Задание '+(i+1)+(finalDone(v,i)?', заполнено':'')+(v.flags?.[i]?', отложено':''));return b;}));
 $('finalFlag').textContent=v.flags?.[finalIndex]?'Снять отметку':'Отложить';$('finalPrev').disabled=finalIndex===0;$('finalNext').disabled=finalIndex===c.count-1;
}
function renderFinalQuestion(id,v){const el=$('finalQuestion'),i=finalIndex,c=finalConfig[v.subject];if(finalRendered===id+':'+i)return;finalRendered=id+':'+i;el.replaceChildren(node('h3','Задание '+(i+1)+' · '+(i<c.short?'Краткий ответ':'Развёрнутый ответ')));
 if(v.kind==='official'){el.append(node('p','Решай задание в выбранном официальном варианте. Здесь отмечай, что ответ перенесён на твой тренировочный бланк.'));const label=node('label',undefined,'final-check'),inp=node('input');inp.type='checkbox';inp.checked=!!v.marks?.[i];inp.onchange=()=>finalAnswer(id,i,inp.checked);label.append(inp,node('span','Ответ записан'));el.append(label);}
 else{const q=curriculum[v.subject][i];el.append(node('p',q[1],'study-prompt'));const inp=node(q[2]==='~'?'textarea':'input');inp.className=q[2]==='~'?'notes':'warm-input';inp.value=v.answers?.[i]||'';inp.maxLength=12000;inp.autocomplete='off';inp.setAttribute('aria-label','Твой ответ');inp.oninput=()=>finalAnswer(id,i,inp.value);el.append(inp);}
}
function miniResult(v){const qs=curriculum[v.subject];let correct=0,answered=0;const items=qs.map((q,i)=>{const answer=String(v.answers?.[i]||'');if(q[2]==='~')return {i,q,answer,manual:true};const ok=answer.trim()!==''&&checkShort(v.subject,i,answer,q[2]);if(answer.trim())answered++;if(ok)correct++;return {i,q,answer,ok,manual:false};});return {items,correct,answered,short:qs.filter(q=>q[2]!=='~').length};}
function renderFinalReview(id,v){const el=$('finalReviewBody');$('finalReview').hidden=false;el.replaceChildren(node('p',v.label+' · '+v.day,'small'));if(v.kind==='official'){const a=finalSummary(v);el.append(node('p','Отмечено ответов: '+a.answered+' / '+finalConfig[v.subject].count+'. Проверь работу по оригинальным критериям ФИПИ и занеси первичные баллы ниже.'));const b=studyButton('Записать результат этого пробника',()=>{$('finalScoreSubject').value=v.subject;$('finalScoreDate').value=v.day;$('finalScoreSource').value=v.label;$('finalPrimary').max=finalConfig[v.subject].max;$('finalPrimary').focus?.();});el.append(b);}
 else{const m=miniResult(v);el.append(node('h3','Краткие ответы: '+m.correct+' / '+m.short),node('p','Это количество правильных авторских мини-упражнений, не первичные баллы ЕГЭ. Развёрнутые ответы сравни с ориентиром самостоятельно.','small'));for(const x of m.items){const d=node('details',undefined,'final-review-item');d.append(node('summary','№ '+(x.i+1)+' · '+(x.manual?'Самопроверка':x.ok?'Верно':x.answer?'Ошибка':'Пропуск')),node('p',x.q[1]),node('p','Твой ответ: '+(x.answer||'—'),'small'),node('p',(x.manual?'Ориентир: ':'Ответ: '+x.q[2]+' · ')+x.q[3]));el.append(d);}}
}
function renderFinal(){
 if(!$('finalTitle'))return;const current=finalCurrent(),sel=finalSelected&&state.finalTrials?.[finalSelected];if(current){finalSelected=current[0];finalSubject=current[1].subject;}const c=finalConfig[finalSubject];document.querySelectorAll('[data-final-subject]').forEach(b=>{b.classList.toggle('selected',b.dataset.finalSubject===finalSubject);b.setAttribute('aria-pressed',String(b.dataset.finalSubject===finalSubject));b.disabled=!!current;});$('finalTitle').textContent=c.name+' · полный вариант';$('finalDownload').href='https://doc.fipi.ru/ege/demoversii-specifikacii-kodifikatory/2027/'+c.zip+'_11_2027.zip';
 $('finalMeta').replaceChildren(...[[c.count+'','Заданий'],[c.minutes+' мин','Время'],[c.max+'','Максимум первичных'],[c.short+'','Кратких ответов']].map(([n,t])=>{const el=node('article');el.append(node('span',t,'small'),node('strong',n));return el;}));
 $('finalStrategy').replaceChildren(...c.strategy.map(([t,m])=>{const row=node('div',undefined,'final-strategy-step');row.append(node('span',t),node('strong',m+' мин'));return row;}));
 $('finalStart').disabled=!!current;$('finalMiniStart').disabled=!!current;$('finalSession').hidden=!current;
 if(current){const [id,v]=current;finalIndex=Math.max(0,Math.min(finalIndex,c.count-1));$('finalSessionKind').textContent=v.kind==='official'?'Официальный вариант · внешний КИМ':'Авторская мини-тренировка';$('finalSessionName').textContent=v.label;renderFinalNav(id,v);renderFinalQuestion(id,v);$('finalPrev').onclick=()=>{finalIndex--;finalRendered=null;renderFinal();};$('finalNext').onclick=()=>{finalIndex++;finalRendered=null;renderFinal();};$('finalFlag').onclick=()=>finalAnswer(id,finalIndex,!v.flags?.[finalIndex],true);$('finalFinish').onclick=()=>finalFinish(id);$('finalReview').hidden=true;}
 else{finalRendered=null;const finished=finalEntries().filter(([,v])=>v.finished).sort((a,b)=>b[1].finished-a[1].finished);const row=sel?.finished?[finalSelected,sel]:finished[0];if(row)renderFinalReview(...row);else $('finalReview').hidden=true;}
 renderFinalScores();
}
function validScoreDate(d){return validUnlockDate(d)&&d<=day;}
function addFinalScore(id,primary,secondary,date,source,note){
 if(!finalConfig[id]||!Number.isInteger(primary)||primary<0||primary>finalConfig[id].max||secondary!==null&&(!Number.isInteger(secondary)||secondary<0||secondary>100)||!validScoreDate(date)||!source.trim())return false;
 studyState().mocks.push({id,score:primary,date,uid:finalSessionId(),...(secondary===null?{}:{testScore:secondary}),source:source.trim().slice(0,160),note:note.slice(0,2000),kind:'full-manual'});save();renderMocks();return true;
}
function finalScoreRows(id){return studyState().mocks.filter(x=>x&&x.id===id&&Number.isInteger(x.score)&&x.score>=0&&x.score<=finalConfig[id].max).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));}
function renderFinalScores(){const el=$('finalChart'),log=$('finalScoreLog');if(!el||!log)return;el.replaceChildren();log.replaceChildren();
 for(const u of subjects){const rows=finalScoreRows(u.id),c=finalConfig[u.id],card=node('div',undefined,'final-scorelog');card.append(node('h3',u.name));if(!rows.length){card.append(node('p','Полные пробники ещё не записаны.','small'));el.append(card);continue;}
 const last=rows[rows.length-1],prev=rows[rows.length-2],delta=prev?last.score-prev.score:null;card.append(node('p','Последний: '+last.score+' / '+c.max+' первичных'+(delta===null?'':' · изменение '+(delta>0?'+':'')+delta),'small'));for(const r of rows.slice(-8)){const row=node('div',undefined,'final-chartrow'),bar=node('div',undefined,'final-chartbar'),fill=node('span');fill.style.width=(100*r.score/c.max)+'%';bar.append(fill);row.append(node('p',r.date+' · '+r.score+' / '+c.max+(Number.isInteger(r.testScore)?' · '+r.testScore+' / 100 тестовых':''),'small'),bar);card.append(row);}el.append(card);}
 const all=subjects.flatMap(u=>finalScoreRows(u.id)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));for(const r of all.slice(0,30)){const row=node('div',undefined,'final-scorelog');row.append(node('p',finalConfig[r.id].name+' · '+r.date+' · '+r.score+' / '+finalConfig[r.id].max+' первичных'),node('p',r.source||'Ранее внесённый результат (источник не указан)','small'));if(r.note)row.append(node('p',r.note,'small'));log.append(row);}
 const tests=subjects.map(u=>finalScoreRows(u.id).filter(r=>Number.isInteger(r.testScore)).at(-1));if(tests.every(Boolean)){const sum=tests.reduce((n,r)=>n+r.testScore,0);el.prepend(node('p','Сумма последних известных тестовых баллов по трём предметам: '+sum+' / 300 · до цели 269: '+Math.max(0,269-sum)+'. Результаты могут относиться к разным датам.','small'));}
}
function renderAdVerification(){const el=$('adVerification');if(!el)return;el.replaceChildren(...adSchools.map((v,i)=>{const row=node('div',undefined,'final-scorelog'),label=node('label',undefined,'final-check'),c=node('input');c.type='checkbox';c.checked=!!state.admission?.verified2027?.[i];c.onchange=()=>{adState().verified2027??={};if(c.checked)adState().verified2027[i]=day;else delete adState().verified2027[i];save();renderAdVerification();};label.append(c,node('span',v[0]));row.append(label,adLink('Официальный сайт / программа',v[4]),node('p',c.checked?'Отмечено пользователем: '+state.admission.verified2027[i]:'Правила 2027 не подтверждены в трекере.','small'));return row;}));}
function initFinal(){document.querySelectorAll('[data-final-subject]').forEach(b=>b.onclick=()=>{if(finalCurrent())return;finalSubject=b.dataset.finalSubject;renderFinal();});$('finalStart').onclick=()=>finalStart('official');$('finalMiniStart').onclick=()=>finalStart('mini');$('finalScoreDate').value=day;$('finalScoreDate').max=day;$('finalScoreSubject').onchange=()=>{$('finalPrimary').max=finalConfig[$('finalScoreSubject').value].max;};$('finalScoreForm').onsubmit=e=>{e.preventDefault();const p=$('finalPrimary').value.trim(),t=$('finalSecondary').value.trim();const ok=p!==''&&addFinalScore($('finalScoreSubject').value,Number(p),t===''?null:Number(t),$('finalScoreDate').value,$('finalScoreSource').value,$('finalScoreNote').value);$('finalScoreMsg').textContent=ok?'Результат сохранён.':'Проверь дату, баллы и название варианта.';if(ok){$('finalPrimary').value='';$('finalSecondary').value='';$('finalScoreNote').value='';}};renderAdVerification();renderFinal();finalTick();}

initFinal();window.mqFinalReady=true;setInterval(finalTick,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)finalTick();});

let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('installApp').hidden=false;});
$('installApp').onclick=async()=>{if(!installPrompt)return;const p=installPrompt;installPrompt=null;$('installApp').hidden=true;try{await p.prompt();await p.userChoice;}catch{}};
window.addEventListener('appinstalled',()=>{$('installApp').hidden=true;$('installStatus').textContent='Приложение установлено.';});
if(window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true)$('installStatus').textContent='Приложение открыто в отдельном окне.';
if('serviceWorker' in navigator&&location.protocol==='https:'){
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{$('offlineStatus').textContent='Учебные файлы готовы к офлайн-доступу. Для синхронизации необходим интернет.';}).catch(()=>{$('offlineStatus').textContent='Офлайн-кеш пока недоступен. Сайт продолжает работать в браузере.';});
}

