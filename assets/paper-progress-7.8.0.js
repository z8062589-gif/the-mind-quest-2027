'use strict';
// Author paper practice: additive data inside the existing v1 progress payload.
// The paper definitions and the official FIPI trial mechanism are unchanged.
const mq80Papers={
 'bio-A':{id:'bio',variant:'A',short:mq79BioShort,deep:mq79BioDeep,root:'mq79BioContent',panel:'mq79BioTrial'},
 'rus-A':{id:'rus',variant:'A',short:mq79RusShort,deep:[mq79RusEssay],root:'mq79RusContent',panel:'mq79RusTrial'},
};
for(const variant of ['A','B','C']){
 const short=variant==='A'?mqMathFirst:variant==='B'?mqMathFirstB:mq78First;
 const deep=Array.from({length:7},(_,i)=>{const n=i+13,q=variant==='A'?mqDeepAdd.math.find(t=>t.n===n):variant==='B'?dpDeck.math.find(t=>t.n===n&&!t.key.startsWith('mq77-')):mq78Deep.find(t=>t.id==='math'&&t.n===n);return [q.title,q.prompt,q.steps];});
 mq80Papers['math-'+variant]={id:'math',variant,short,deep,root:'mqTrialContent',panel:'mqMathTrial'};
}
const mq80Views=new Map();
const mq80Name=p=>subjects.find(s=>s.id===p.id)?.name+' · вариант '+p.variant;
const mq80Object=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
function mq80Draft(paper){return mq80Object(mq80Object(state.authorPaperDrafts)[paper]);}
function mq80AnswerValue(paper,n){const a=mq80Draft(paper)[n];return typeof a==='string'?a:'';}
function mq80ValidNumber(paper,n){const p=Object.hasOwn(mq80Papers,paper)?mq80Papers[paper]:null;return p&&Number.isInteger(n)&&n>=1&&n<=p.short.length+p.deep.length;}
function mq80Write(paper,n,value){
 if(!mq80ValidNumber(paper,n))return;
 const text=String(value).slice(0,20000);
 if(mq80AnswerValue(paper,n)===text)return;
 state.authorPaperDrafts=mq80Object(state.authorPaperDrafts);
 state.authorPaperDrafts[paper]=mq80Object(state.authorPaperDrafts[paper]);
 // Empty strings intentionally remain: a deletion can then merge across devices.
 state.authorPaperDrafts[paper][n]=text;save();
}
function mq80Events(){
 return Object.values(mq80Object(state.authorPaperChecks)).filter(e=>e&&mq80ValidNumber(e.paper,e.n)&&typeof e.answer==='string'&&typeof e.at==='string'&&typeof e.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.day)&&e.day<=day&&['ok','wrong','self-ok','self-weak'].includes(e.result)&&((e.n<=mq80Papers[e.paper].short.length)===['ok','wrong'].includes(e.result)));
}
function mq80Latest(events=mq80Events()){
 const out=new Map();
 for(const e of events){const key=e.paper+':'+e.n,old=out.get(key);if(!old||e.at>old.at||(e.at===old.at&&String(e.uid)>String(old.uid)))out.set(key,e);}
 return out;
}
function mq80Compare(paper,n,value){
 const p=mq80Papers[paper],q=p.short[n-1];
 if(p.id==='math'){const raw=String(value).trim().replace(',','.').replace('−','-');return /^[+-]?\d+(?:\.\d+)?$/.test(raw)&&Number(raw)===Number(q[1].replace(',','.'));}
 return mq79Answer(value,q[1],q[3]);
}
function mq80AnswerSignature(paper,n,value){
 const p=mq80Papers[paper];
 if(n>p.short.length)return String(value).trim();
 if(p.id==='math'){const s=String(value).trim().replace(',','.').replace('−','-');return /^[+-]?\d+(?:\.\d+)?$/.test(s)?String(Number(s)):s;}
 const q=p.short[n-1],s=mq79Normalize(value);
 if(/^\d+$/.test(q[1])){const compact=s.replace(/\s+/g,'');return q[3]?[...compact].sort().join(''):compact;}
 return s;
}
function mq80Record(paper,n,result,value,latest){
 if(!mq80ValidNumber(paper,n))return false;
 const p=mq80Papers[paper],auto=n<=p.short.length;
 if(auto&&!String(value).trim())return false;
 if(!(auto?['ok','wrong']:['self-ok','self-weak']).includes(result))return false;
 const answer=String(value).slice(0,20000),old=latest.get(paper+':'+n);
 if(old&&old.result===result&&mq80AnswerSignature(paper,n,old.answer)===mq80AnswerSignature(paper,n,answer))return false;
 const uid=finalSessionId(),event={uid,paper,n,result,answer,day,at:new Date().toISOString()};
 state.authorPaperChecks=mq80Object(state.authorPaperChecks);
 state.authorPaperChecks[uid]=event;latest.set(paper+':'+n,event);return true;
}
function mq80Check(paper){
 const p=mq80Papers[paper],latest=mq80Latest();let changed=false;
 for(let n=1;n<=p.short.length;n++){const v=mq80AnswerValue(paper,n);if(v.trim())changed=mq80Record(paper,n,mq80Compare(paper,n,v)?'ok':'wrong',v,latest)||changed;}
 if(changed)save();mq80Refresh();return changed;
}
function mq80Manual(paper,n,result){
 if(mq80Record(paper,n,result,mq80AnswerValue(paper,n),mq80Latest()))save();
 mq80Refresh();
}
function mq80Label(paper,n,last){
 const v=mq80AnswerValue(paper,n),e=last.get(paper+':'+n),deep=n>mq80Papers[paper].short.length;
 if(!e)return v.trim()?'Черновик · не проверен':deep?'Нет самооценки':'Без ответа';
 if(mq80AnswerSignature(paper,n,e.answer)!==mq80AnswerSignature(paper,n,v))return 'Изменено после проверки · проверь снова';
 return {ok:'Верно',wrong:'Неверно · повторить','self-ok':'Самопроверка: решено','self-weak':'Самопроверка: нужно повторить'}[e.result];
}
function mq80UpdateView(paper,view,latest){
 const p=mq80Papers[paper];let filled=0,checked=0,correct=0,manual=0;
 for(const [n,field] of view.fields){
  const v=mq80AnswerValue(paper,n);if(field.input.value!==v)field.input.value=v;
  if(v.trim())filled++;
  const e=latest.get(paper+':'+n),same=e&&mq80AnswerSignature(paper,n,e.answer)===mq80AnswerSignature(paper,n,v);
  field.feedback.textContent=mq80Label(paper,n,latest);
  if(same){if(n<=p.short.length){checked++;if(e.result==='ok')correct++;}else manual++;}
  if(field.count){const count=rlWordCount(v);field.count.textContent='Примерно '+count+' слов · '+(count>=150?'ориентир объёма достигнут':'до 150 слов: '+(150-count));}
 }
 view.status.textContent='Заполнено: '+filled+'/'+(p.short.length+p.deep.length)+' · текущих кратких проверено: '+checked+'/'+p.short.length+' · верно: '+correct+' · самооценок: '+manual+'/'+p.deep.length+'. Не баллы ЕГЭ.';
 if(view.jump)view.jump.textContent=filled?'Продолжить вариант':'Начать вариант';
}
function mq80Refresh(){
 const latest=mq80Latest();
 for(const [paper,view] of mq80Views)mq80UpdateView(paper,view,latest);
 if($('mq80Stats')?.open)mq80StatsRender();
 if($('mq80Resume'))mq80ResumeRender();
}
function mq80Next(paper){
 const p=mq80Papers[paper],latest=mq80Latest();
 for(let n=1;n<=p.short.length+p.deep.length;n++){
  const v=mq80AnswerValue(paper,n),e=latest.get(paper+':'+n);
  if(v.trim()&&(!e||mq80AnswerSignature(paper,n,v)!==mq80AnswerSignature(paper,n,e.answer)))return n;
 }
 for(let n=1;n<=p.short.length+p.deep.length;n++)if(!mq80AnswerValue(paper,n).trim()&&!latest.has(paper+':'+n))return n;
 return 1;
}
function mq80Render(paper){
 const p=mq80Papers[paper],root=$(p.root);
 const existing=mq80Views.get(paper);
 // Math variants share one container, so only reuse its currently mounted view.
 if(existing&&existing.root===root&&root.dataset.authorPaper===paper){mq80UpdateView(paper,existing,mq80Latest());return existing;}
 if(root.dataset.authorPaper)mq80Views.delete(root.dataset.authorPaper);
 root.dataset.authorPaper=paper;root.replaceChildren();
 const view={root,fields:new Map(),status:node('p','','small')};view.status.setAttribute('role','status');
 view.jump=studyButton('Продолжить вариант',()=>mq80Go(paper,mq80Next(paper)));
 const nav=node('div',undefined,'row');nav.append(view.jump,studyButton('Проверить краткие ответы',()=>mq80Check(paper)));root.append(nav,view.status,node('p','Автосохранение в существующий прогресс. Для развёрнутых заданий — черновик и добровольная самооценка, без автоматического балла.','small'));
 function field(n,deep,title,prompt,solution,diagram){
  const item=node('div',undefined,'bio-description'),input=node(deep?'textarea':'input'),feedback=node('p','','small'),sol=node('details');
  item.id='mq80-'+paper+'-'+n;item.style.scrollMarginTop='84px';input.maxLength=20000;input.placeholder=deep?'Черновик решения (можно решать на бумаге)':'Ответ';input.setAttribute('aria-label','Ответ на задание '+n);feedback.setAttribute('role','status');
  if(deep){input.rows=p.id==='rus'?12:5;}else{input.type='text';input.autocomplete='off';if(p.id==='math')input.inputMode='decimal';}
  sol.append(node('summary',deep?'Ориентир для самопроверки':'Ответ и пояснение'),...solution.map(t=>node('p',t)));
  item.append(node('h4','№ '+n+(title?' · '+title:'')),node('p',prompt,'rl-reading'));if(diagram)item.append(mq79Diagram(diagram));item.append(input,feedback);
  const rec={input,feedback};
  if(deep&&p.id==='rus'){rec.count=node('p','','small');item.append(rec.count);}
  item.append(sol);
  if(deep){const row=node('div',undefined,'row');row.append(studyButton('Самопроверка: решено',()=>mq80Manual(paper,n,'self-ok')),studyButton('Нужно повторить',()=>mq80Manual(paper,n,'self-weak')));item.append(row);}
  input.oninput=()=>{mq80Write(paper,n,input.value);mq80UpdateView(paper,view,mq80Latest());mq80ResumeRender();};
  view.fields.set(n,rec);root.append(item);
 }
 root.append(node('h4','Часть 1 · краткие ответы'));
 for(const [i,[q,a,ex,unordered,diagram]] of p.short.entries()){
  if(p.id==='rus'&&(i===0||i===22))root.append(mq79Text(i===0?'Текст 1 · задания 1–3':'Текст 2 · задания 23–27',mq79RusTexts[i===0?0:1]));
  field(i+1,false,'',q,[a.replaceAll(';',' / ')+' · '+ex],diagram);
 }
 root.append(studyButton('Проверить краткие ответы',()=>mq80Check(paper)),node('h4','Часть 2 · развёрнутые ответы'));
 for(const [i,[title,q,steps,diagram]] of p.deep.entries())field(p.short.length+i+1,true,title,q,steps,diagram);
 mq80Views.set(paper,view);mq80UpdateView(paper,view,mq80Latest());return view;
}
function mq80Go(paper,n){
 const p=mq80Papers[paper];if(!p)return;
 mq75Route('final');
 if(finalCurrent()){alert('Сначала заверши активный вариант в экзаменационном режиме. Авторская практика и черновики сохранены.');return;}
 finalSubject=p.id;renderFinal();
 if(p.id==='math')$('mqTrialVariant').value=p.variant;
 $(p.panel).open=true;mq80Render(paper);
 const el=$('mq80-'+paper+'-'+(mq80ValidNumber(paper,n)?n:mq80Next(paper)));el?.scrollIntoView({block:'start'});
}
mqTrialRender=function(){mq80Render('math-'+(['A','B','C'].includes($('mqTrialVariant').value)?$('mqTrialVariant').value:'A'));};
mq79Build=function(id){mq80Render(id+'-A');};
$('mqTrialVariant').onchange=mqTrialRender;
$('mqMathTrial').ontoggle=()=>{if($('mqMathTrial').open)mqTrialRender();};
for(const id of ['bio','rus'])$(id==='bio'?'mq79BioTrial':'mq79RusTrial').ontoggle=()=>{if($(id==='bio'?'mq79BioTrial':'mq79RusTrial').open)mq79Build(id);};
function mq80ResumeRender(){
 const root=$('mq80Resume'),last=mq80Latest();root.replaceChildren();
 for(const [paper,p] of Object.entries(mq80Papers).filter(([,p])=>p.id===finalSubject)){
  const filled=Object.values(mq80Draft(paper)).filter(v=>typeof v==='string'&&v.trim()).length,checked=[...last.values()].filter(e=>e.paper===paper&&e.n<=p.short.length).length;
  const row=node('div',undefined,'row');row.append(node('span','Вариант '+p.variant+' · заполнено '+filled+'/'+(p.short.length+p.deep.length)+' · когда-либо проверено '+checked+'/'+p.short.length,'small'),studyButton(filled||checked?'Продолжить':'Открыть',()=>mq80Go(paper,mq80Next(paper))));root.append(row);
 }
}
function mq80StatsData(id,events=mq80Events()){
 const out=Array.from({length:curriculum[id].length},(_,i)=>({id,n:i+1,auto:0,wrong:0,self:0,weak:0,open:0,last:null}));
 for(const e of events){if(mq80Papers[e.paper].id!==id)continue;const r=out[e.n-1];if(!r)continue;if(['ok','wrong'].includes(e.result)){r.auto++;if(e.result==='wrong')r.wrong++;}else{r.self++;if(e.result==='self-weak')r.weak++;}if(!r.last||e.at>r.last.at||(e.at===r.last.at&&String(e.uid)>String(r.last.uid)))r.last=e;}
 for(const e of mq80Latest(events).values())if(mq80Papers[e.paper].id===id&&['wrong','self-weak'].includes(e.result)&&out[e.n-1])out[e.n-1].open++;
 return out;
}
function mq80StatsRender(){
 const root=$('mq80StatsRows'),id=$('mq80StatsSubject').value||'bio';root.replaceChildren();
 const events=mq80Events(),rows=mq80StatsData(id,events),last=mq80Latest(events);
 const any=rows.some(r=>r.auto||r.self);
 if(!any)root.append(node('p','Проверок пока нет. После проверки авторского варианта здесь появится статистика по номерам.','small'));
 for(const r of rows){
  const el=node('div',undefined,'bio-description');el.append(node('h4','№ '+r.n+' · '+curriculum[id][r.n-1][0]),node('p',r.auto?'Краткие: '+r.wrong+' ошибок из '+r.auto+' проверок':r.self?'':'Краткие: нет данных','small'));
  if(r.self)el.append(node('p','Самооценки: '+r.weak+' требуют повторения из '+r.self,'small'));
  if(r.last){el.append(node('p','Последняя отметка: '+mq80Label(r.last.paper,r.n,last)+' · '+r.last.day+' · незакрытых заданий этого номера: '+r.open,'small'));el.append(studyButton('Открыть последний вариант',()=>mq80Go(r.last.paper,r.n)));}
  root.append(el);
 }
}
$('mq80StatsSubject').onchange=mq80StatsRender;
$('mq80Stats').ontoggle=()=>{if($('mq80Stats').open)mq80StatsRender();};
const mq80OldQueue=intelQueue;
intelQueue=function(events){
 const q=mq80OldQueue(events),byNumber=new Map();
 for(const e of mq80Latest().values()){
  if(!['wrong','self-weak'].includes(e.result))continue;
  const p=mq80Papers[e.paper],key=p.id+':'+e.n,old=byNumber.get(key);
  if(!old||e.at<old.at)byNumber.set(key,e);
 }
 for(const e of byNumber.values()){
  const p=mq80Papers[e.paper];q.push({id:p.id,topic:'№ '+e.n+' · '+curriculum[p.id][e.n-1][0],source:'Авторский вариант '+p.variant+' · '+(e.result==='wrong'?'неверный ответ':'самооценка: повторить'),due:null,priority:2,at:e.at,action:{type:'author-paper',id:p.id,paper:e.paper,n:e.n}});
 }
 return q.sort((a,b)=>(a.priority??3)-(b.priority??3)||String(a.at||'').localeCompare(String(b.at||''))||a.topic.localeCompare(b.topic,'ru'));
};
const mq80OldTheory=mq76Theory;
mq76Theory=function(a){return a?.type==='author-paper'?{label:'Справочник по номеру',open:()=>mq75OpenBase(a.id,a.n)}:mq80OldTheory(a);};
const mq80OldOpen=intelOpen;
intelOpen=function(a){if(a?.type==='author-paper')mq80Go(a.paper,a.n);else mq80OldOpen(a);};
const mq80OldFinal=renderFinal;
renderFinal=function(){mq80OldFinal();mq80ResumeRender();};
const mq80OldRefresh=refreshAfterCloud;
refreshAfterCloud=function(){mq80OldRefresh();mq80Refresh();};
const mq80OldProgress=localProgressExists;
localProgressExists=function(s){return mq80OldProgress(s)||Object.keys(mq80Object(s.authorPaperChecks)).length>0||Object.values(mq80Object(s.authorPaperDrafts)).some(p=>Object.values(mq80Object(p)).some(v=>typeof v==='string'&&v.trim()));};
const mq80OldIntelRender=intelRender;
intelRender=function(){mq80OldIntelRender();if($('mq80Stats').open)mq80StatsRender();};
mq80ResumeRender();
if(location.hash==='#home'||!location.hash||location.hash==='#character')intelHome();
if(location.hash==='#intelligence')intelRender();
