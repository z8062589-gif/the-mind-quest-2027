'use strict';
// Self-assessment only: never infer the quality of an essay from word count.
function mq97Rubric(root,txt,load,store){
 const old=load()||{},box=node('details',undefined,'bio-description'),out=node('p',undefined,'small');
 box.append(node('summary','Самопроверка сочинения · К1–К10'),node('p','Выставь баллы после чтения исходного текста и своей работы. Подсчёт слов приблизительный; исключи переписанные фрагменты и формулировку проблемы. Это не экспертная проверка.','small'));
 const count=node('input');count.type='number';count.min=0;count.max=20000;count.step=1;count.value=old.words??mq97Words(txt);const countLabel=node('label','Количество собственных слов (уточни вручную)');countLabel.append(count);box.append(countLabel);
 const eligible=node('select');for(const [v,t] of [['','Не проверено'],['yes','Есть опора на текст и собственный комментарий'],['no','Нет опоры на текст / только пересказ или переписывание']]){const o=node('option',t);o.value=v;eligible.append(o);}eligible.value=old.eligible===true?'yes':old.eligible===false?'no':'';const el=node('label','Допуск к оцениванию');el.append(eligible);box.append(el);
 const selects=mq97EssayMax.map((max,i)=>{const label=node('label','К'+(i+1)+' · '+mq97EssayLabels[i]+' (до '+max+')'),s=node('select');let o=node('option','Не оценено');o.value='';s.append(o);for(let n=0;n<=max;n++){o=node('option',String(n));o.value=String(n);s.append(o);}s.value=old.values?.[i]??'';label.append(s,node('small',mq97EssayHelp[Math.min(i,6)]));box.append(label);return s;});
 const button=studyButton('Сохранить самооценку',()=>{const v=read();if(!v.result){out.textContent='Уточни объём, допуск и оценки по всем критериям.';return;}store({words:v.words,eligible:v.eligible,values:v.result.scores});draw();});box.append(out,button);
 function read(){const words=count.value===''?NaN:Number(count.value),e=eligible.value==='yes'?true:eligible.value==='no'?false:null,vals=selects.map(s=>s.value===''?null:Number(s.value));return {words,eligible:e,result:mq97EssayScore(vals,words,e)};}
 function draw(){if(selects[0].value==='0'){selects[1].value='0';selects[2].value='0';}const v=read(),r=v.result;const gate=v.words<150||v.eligible===false;selects.forEach((s,i)=>s.disabled=gate||((i===1||i===2)&&selects[0].value==='0'));out.textContent=r?'Ориентировочная самооценка: '+r.total+'/22'+(r.zero?' · работа не засчитывается по указанным условиям':''):'Не все критерии проверены. Итог пока не определён.';}
 count.oninput=eligible.onchange=()=>draw();selects.forEach(s=>s.onchange=draw);draw();root.append(box);return box;
}
function mq97ExamShort(s){return s.snapshot.short.map((q,i)=>mq97Short(s.subject,i+1,q,s.answers?.[i+1],mq93Correct(s,i+1,s.answers?.[i+1])));}
function mq97ExamTotals(s,id){const short=mq97ExamShort(s),deep=s.snapshot.deep.map((q,i)=>{const n=s.snapshot.short.length+i+1,max=mq97Max(s.subject,n),v=state.authorExamScores?.[id]?.[n];if(!String(s.answers?.[n]||'').trim())return {score:0,max};if(s.subject==='rus'){const r=mq97EssayScore(v?.values,v?.words,v?.eligible);return {score:r?.total??null,max};}return {score:Number.isInteger(v)&&v>=0&&v<=max?v:null,max};});return {short:short.reduce((a,b)=>a+b.score,0),shortMax:short.reduce((a,b)=>a+b.max,0),deep:deep.reduce((a,b)=>a+(b.score??0),0),deepMax:deep.reduce((a,b)=>a+b.max,0),pending:deep.filter(x=>x.score===null).length};}
function mq97Store(id,n,v){state.authorExamScores??={};state.authorExamScores[id]??={};state.authorExamScores[id][n]=v;save();}
const mq97OldArchive=mq93ArchiveRender;
mq93ArchiveRender=function(){
 mq97OldArchive();const rows=$('mq93ArchiveRows').children;
 mq93Entries().forEach(([id,s],i)=>{if(!s.finished||!rows[i]?.firstElementChild)return;const t=mq97ExamTotals(s,id);rows[i].firstElementChild.append(node('p','Учебные баллы: '+t.short+'/'+t.shortMax+' (краткая часть) · '+t.deep+'/'+t.deepMax+' (самооценка)'+(t.pending?' · не оценено: '+t.pending:''),'small'));});
};
const mq97OldExamRender=mq93Render;
mq93Render=function(){mq97OldExamRender();const s=mq93Get(mq93Selected),root=$('mq93Question');if(!s?.finished||!root)return;root.querySelector('#mq97ExamScore')?.remove();const id=mq93Selected,n=mq93Number,el=node('div',undefined,'bio-description');el.id='mq97ExamScore';const totals=mq97ExamTotals(s,id);el.append(node('h4','Учебное оценивание · ориентир ФИПИ 2027'),node('p','Краткая часть: '+totals.short+'/'+totals.shortMax+' · развёрнутая: '+totals.deep+'/'+totals.deepMax+' · без самооценки: '+totals.pending,'small'),node('p','Авторские задания отличаются от КИМ. Общий балл не переводится в официальную шкалу.','small'));
 if(n<=s.snapshot.short.length){const v=mq97ExamShort(s)[n-1];el.append(node('p','№ '+n+': '+v.score+'/'+v.max+' · '+({exact:'полное совпадение',set:'выбор элементов',sequence:'порядок элементов',match1:'соответствие, одна ошибка',match2:'соответствие, до двух ошибок'})[v.mode]));}
 else if(String(s.answers?.[n]||'').trim()){if(s.subject==='rus')mq97Rubric(el,s.answers[n],()=>state.authorExamScores?.[id]?.[n],v=>{mq97Store(id,n,v);mq93Mounted='';mq93Render();});else{const max=mq97Max(s.subject,n),sel=node('select');for(let i=-1;i<=max;i++){const o=node('option',i<0?'Не оценено':String(i));o.value=String(i);sel.append(o);}sel.value=String(state.authorExamScores?.[id]?.[n]??-1);const label=node('label','Самостоятельная оценка решения (макс. '+max+')');label.append(sel);el.append(node('p','Сравни ход решения с эталоном выше. Баллы за отдельные элементы авторского задания требуют экспертного решения; число совпавших шагов не равно баллу.','small'),label,studyButton('Сохранить самооценку',()=>{mq97Store(id,n,Number(sel.value));mq93Mounted='';mq93Render();}));}}
 root.append(el);
};
const mq97OldEssay=rlRenderEssay;
rlRenderEssay=function(){mq97OldEssay();mq97RenderDraftRubric();};
function mq97RenderDraftRubric(){const host=$('mq97EssayRubric');if(!host)return;host.replaceChildren();const txt=rlEssayText(),i=rlEssayIndex;mq97Rubric(host,txt,()=>{const r=rlDraft(i).rubric97;return r?.text===txt?r:null;},v=>{rlDraft(i,true).rubric97={...v,text:txt};save();});}
const mq97OldUpdate=rlUpdateEssay;
rlUpdateEssay=function(){mq97OldUpdate();if($('mq97EssayRubric')&&rlMode==='essay')mq97RenderDraftRubric();};
mq93Render();if(window.mqRusReady&&rlMode==='essay')mq97RenderDraftRubric();
