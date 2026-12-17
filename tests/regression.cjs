'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
let passed=0;
function check(name,fn){fn();passed++;console.log('PASS '+name);}
const html=read('index.html'),sw=read('sw.js');
const scripts=[...html.matchAll(/<script\b[^>]*\bsrc="(\.\/[^"]+)"[^>]*>/g)].map(m=>m[1].slice(2));
const assets=JSON.parse(sw.match(/const ASSETS=(\[[^\n]+\])\.map/)[1]);
check('release/cache version match',()=>{const v=html.match(/id="appVersion">([^<]+)</)[1];assert.ok(sw.includes('the-mind-quest-static-'+v));assert.ok(sw.includes('id="appVersion">'+v+'</span>'));});
check('cache contains every local script and linked stylesheet/manifest',()=>{for(const p of [...scripts,...[...html.matchAll(/<link\b[^>]*href="\.\/([^"]+)"[^>]*>/g)].map(m=>m[1])])assert.ok(assets.includes(p),p);for(const p of assets)assert.ok(fs.existsSync(path.join(root,p)),p);});
check('all loaded classic scripts and inline scripts parse',()=>{for(const p of [...scripts,'sw.js'])new vm.Script(read(p),{filename:p});for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(!/\bsrc=/.test(m[1]))new vm.Script(m[2],{filename:'inline index'});});
check('timer and home warm-up only mutate changed values',()=>{
 const app=read(process.env.MQ_TIMER_TEST_APP||scripts.find(p=>p.startsWith('assets/app-')));
 const clockSource=app.slice(app.indexOf('function timerState(){'),app.indexOf("document.querySelectorAll('[data-timer]').forEach(b=>b.onclick="));
 const daySource=app.slice(app.indexOf('function dayRefresh(){'),app.indexOf('renderTimer();dayRefresh();setInterval'));
 let writes=0,saves=0,homes=0,now=Date.parse('2026-12-16T12:00:00Z');const nodes=new Map();
 function element(minutes){let value='',selected=false,attrs=new Map();return {dataset:{timer:String(minutes)},get textContent(){return value},set textContent(v){writes++;value=v},classList:{contains:()=>selected,toggle:(key,flag)=>{writes++;selected=flag}},getAttribute:k=>attrs.get(k)??null,setAttribute:(k,v)=>{writes++;attrs.set(k,v)}};}
 function $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);}
 class FakeDate extends Date {static now(){return now}}
 const day='2026-12-16',buttons=[5,15,25,50].map(element),state={};
 const c=vm.createContext({state,$,day,Date:FakeDate,document:{querySelectorAll:()=>buttons},dateKey:()=>day,renderHome:()=>homes++,save:()=>saves++});
 vm.runInContext(clockSource+'\n'+daySource,c);
 const run=()=>vm.runInContext('dayRefresh()',c);
 $('warmCount').textContent='0 / 5';run();assert.equal($('timerFace').textContent,'25:00');assert.equal(buttons[2].getAttribute('aria-pressed'),'true');
 writes=0;run();run();assert.equal(writes,0,'idle ticks must not rewrite unchanged DOM');
 $('warmCount').textContent='1 / 5';writes=0;run();assert.equal(writes,1);assert.equal($('homeWarm').textContent,'1 / 5 · разминка дня');
 state.timer.end=now+1000;run();assert.equal($('timerFace').textContent,'00:01');assert.equal($('timerStart').textContent,'Пауза');
 now+=1000;run();assert.equal($('timerFace').textContent,'00:00');assert.equal(state.timer.completed[day].minutes,25);assert.equal(saves,1);assert.equal(homes,1);
 writes=0;run();assert.equal(writes,0);assert.equal(saves,1,'completion must not be duplicated');
 state.timer.minutes=15;state.timer.remaining=900;run();assert.equal($('timerFace').textContent,'15:00');assert.equal(buttons[1].getAttribute('aria-pressed'),'true');assert.equal(buttons[2].getAttribute('aria-pressed'),'false');
});
check('no duplicate static DOM IDs',()=>{const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);});
const bank=vm.runInNewContext(read('assets/bank-7.7.3.js')+'\n'+read('assets/bank-audit-7.9.1.js')+'\n;({quizzes,curriculum,extraWarm,academyExtra})');
function validChoice(q){assert.ok(typeof q[0]==='string'&&q[0].trim());assert.ok(Array.isArray(q[1])&&q[1].length>=2&&q[1].every(v=>typeof v==='string'&&v.trim()));assert.ok(Number.isInteger(q[2])&&q[2]>=0&&q[2]<q[1].length);assert.ok(typeof q[3]==='string'&&q[3].trim());}
function validShort(q){assert.ok(typeof q[0]==='string'&&q[0].trim());assert.ok(typeof q[1]==='string'&&q[1].trim());assert.ok(typeof q[2]==='string'&&q[2].trim());assert.ok(typeof q[3]==='string'&&q[3].trim());}
const counts={base:0,warm:0},duplicates=[];
for(const id of ['bio','math','rus']){
 const entries=[];
 check(id+' base and warm structure',()=>{
  const base=bank.curriculum[id];counts.base+=base.length;
  bank.quizzes[id].forEach((q,i)=>entries.push({key:id+':'+i,kind:'choice',q}));
  base.forEach((q,i)=>{validShort(q);if(q[2]!=='~')entries.push({key:'warm:'+id+':'+i,kind:'short',q});});
  for(const kind of ['choice','short'])bank.extraWarm[id][kind].forEach((q,i)=>entries.push({key:'warm-extra:'+id+':'+kind+':'+i,kind,q}));
  bank.academyExtra[id].forEach((x,i)=>entries.push({key:'academy51:'+id+':'+i,kind:x.kind,q:x.q}));
  assert.equal(new Set(entries.map(x=>x.key)).size,entries.length);
  const seen=new Map();
  for(const x of entries){assert.ok(['choice','short'].includes(x.kind));(x.kind==='choice'?validChoice:validShort)(x.q);const signature=JSON.stringify([x.kind,x.kind==='choice'?x.q.slice(0,3):x.q.slice(1,3)]);if(seen.has(signature))duplicates.push([seen.get(signature),x.key]);else seen.set(signature,x.key);}
  counts.warm+=entries.length;
 });
}
check('reviewed bank preserves expected keys and correct option indexes',()=>{assert.equal(bank.academyExtra.rus[8].q[2],2);assert.equal(bank.academyExtra.rus[8].q[1][2],'экономный');assert.ok(bank.academyExtra.bio[26].q[2].split(';').includes('триплоидный'));assert.ok(bank.academyExtra.bio[84].q[2].split(';').includes('митральный клапан'));assert.ok(bank.curriculum.bio[0][2].split(';').includes('генетики'));});
console.log('Bank counts:',JSON.stringify(counts),'exact duplicate candidates:',JSON.stringify(duplicates));
const app=read(scripts.find(p=>/^assets\/app-/.test(p))),start=app.indexOf('const cloneData='),end=app.indexOf('// Client guards complement',start);
assert.ok(start>=0&&end>start);
const merge=vm.runInNewContext(app.slice(start,end)+'\n;mergeData');
const json=x=>JSON.stringify(x);
check('merge distinct paper drafts',()=>{const c=[];const b={authorPaperDrafts:{'bio-A':{1:'a'}}};const l={authorPaperDrafts:{'bio-A':{1:'b'}}},r={authorPaperDrafts:{'bio-A':{1:'a',2:'c'}}};assert.equal(json(merge(b,l,r,[],c)),json({authorPaperDrafts:{'bio-A':{1:'b',2:'c'}}}));assert.deepEqual(c,[]);});
check('merge reports same-field conflict and preserves local value',()=>{const c=[];const x=merge({authorPaperDrafts:{'bio-A':{1:'a'}}},{authorPaperDrafts:{'bio-A':{1:'b'}}},{authorPaperDrafts:{'bio-A':{1:'c'}}},[],c);assert.equal(x.authorPaperDrafts['bio-A'][1],'b');assert.deepEqual(c,['authorPaperDrafts.bio-A.1']);});
check('merge distinct immutable check events',()=>{const c=[],x=merge({}, {authorPaperChecks:{a:{result:'ok'}}},{authorPaperChecks:{b:{result:'wrong'}}},[],c);assert.equal(x.authorPaperChecks.a.result,'ok');assert.equal(x.authorPaperChecks.b.result,'wrong');assert.deepEqual(c,[]);});
check('merge explicit cleared draft',()=>{const c=[],x=merge({authorPaperDrafts:{'rus-A':{27:'old'}}},{authorPaperDrafts:{'rus-A':{27:''}}},{authorPaperDrafts:{'rus-A':{27:'old',1:'2'}}},[],c);assert.equal(x.authorPaperDrafts['rus-A'][27],'');assert.equal(x.authorPaperDrafts['rus-A'][1],'2');assert.deepEqual(c,[]);});
const queueFile=read('assets/queue-detail-7.8.1.js');
const fakeBank=[{key:'bio:0',kind:'choice',q:['Митоз?', ['A','B'],0,'why']},{key:'warm:bio:3',kind:'short',q:['Генетика','Сколько хромосом?','46','why']}];
const queue=vm.runInNewContext(queueFile+'\n;({mq81Compact,mq81ActionIdentity,mq81UniqueQueue,mq81Detail})',{warmBank:()=>fakeBank,curriculum:{bio:[['Генетика','Как наследуется признак?']]},wsItems:()=>[{q:['Термин']}],mq76Task:()=>({n:22,title:'Контроль'}),mq80Papers:{'bio-A':{variant:'A',short:[['Условие']],deep:[['Эксперимент']]}}});
check('same topic, different questions remain distinguishable',()=>{const a={type:'world',id:'bio',key:'bio:0'},b={type:'world',id:'bio',key:'warm:bio:3'};assert.notEqual(queue.mq81Detail(a),queue.mq81Detail(b));assert.match(queue.mq81Detail(a),/Митоз/);assert.match(queue.mq81Detail(b),/Сколько хромосом/);assert.equal(queue.mq81UniqueQueue([{action:a},{action:b}]).length,2);});
check('duplicate exact action suppressed, original rows untouched',()=>{const a={type:'world',id:'bio',key:'bio:0'},rows=[{action:a,source:'one'},{action:{...a},source:'two'},{action:{type:'academy',id:'bio',index:0}}];const out=queue.mq81UniqueQueue(rows);assert.equal(out.length,2);assert.equal(rows.length,3);assert.equal(out[0],rows[0]);});
check('broad topic actions are not deduplicated',()=>{const a={type:'world',id:'bio',topic:'Генетика'};assert.equal(queue.mq81UniqueQueue([{action:a},{action:a}]).length,2);});
check('labels support Academy, workshop, deep and paper',()=>{assert.match(queue.mq81Detail({type:'academy',id:'bio',index:0}),/№ 1/);assert.match(queue.mq81Detail({type:'ws',id:'bio',mode:'flash',index:0}),/карточка 1/);assert.match(queue.mq81Detail({type:'deep',id:'bio',key:'x'}),/Контроль/);assert.match(queue.mq81Detail({type:'author-paper',paper:'bio-A',n:2}),/Эксперимент/);});
const practice=vm.runInNewContext(read('assets/bio-papers-7.9.2.js')+'\n'+read('assets/rus-papers-7.9.2.js')+'\n;({bio:mq92Bio,rus:mq92Rus})');
check('four new paper structures, original texts and complete solutions',()=>{
 const diagramKeys=new Set(['chloroplast','flower','heart','nephron']);
 for(const v of ['B','C'])for(const id of ['bio','rus']){
  const p=practice[id][v],deep=id==='bio'?p.deep:[p.essay];
  assert.equal(p.short.length,id==='bio'?21:26);assert.equal(deep.length,id==='bio'?7:1);
  for(const [prompt,key,ex,unordered,diagram] of p.short){assert.ok([prompt,key,ex].every(x=>typeof x==='string'&&x.trim()));assert.ok(key.split(';').every(x=>x.trim()));if(unordered)assert.match(key,/^\d+$/);if(diagram)assert.ok(diagramKeys.has(diagram));}
  for(const [title,prompt,steps,diagram] of deep){assert.ok(title&&prompt&&Array.isArray(steps)&&steps.length>=3&&steps.every(x=>typeof x==='string'&&x.trim()));if(diagram)assert.ok(diagramKeys.has(diagram));}
  if(id==='rus')assert.ok(p.texts.length===2&&p.texts[1].length>1000);
 }
 assert.notEqual(practice.rus.B.texts[1],practice.rus.C.texts[1]);
});
check('advanced math task keys and worked solutions',()=>{
 const sandbox={dpDeck:{math:[]},dpCoverage:()=>{}};
 vm.runInNewContext(read('assets/math-depth-7.9.2.js'),sandbox);
 const tasks=sandbox.dpDeck.math;assert.equal(tasks.length,9);assert.equal(new Set(tasks.map(x=>x.key)).size,9);
 assert.ok(tasks.every(x=>x.n>=13&&x.n<=19&&x.prompt&&x.steps.length>=3));
});
const exam=vm.runInNewContext(read('assets/exam-session-core-7.9.3.js')+'\n;({mq93Create,mq93Write,mq93Close,mq93Remaining,mq93Results,mq93Diagnostics,mq93Correct})');
const examPaper={id:'bio',variant:'B',short:[['Question','135','Explanation',true],['Question2','12','Explanation']],deep:[['Title','Prompt',['Step']]]};
check('exam snapshot and independent attempts',()=>{
 const a=exam.mq93Create('bio-B',examPaper,1000,1,[]),b=exam.mq93Create('bio-B',examPaper,2000,1,[]);
 assert.ok(exam.mq93Write(a,1,'531',1500));assert.equal(b.answers[1],undefined);
 const changed=JSON.parse(JSON.stringify(examPaper));changed.short[0][1]='999';const c=exam.mq93Create('bio-B',changed,3000,1,[]);
 assert.equal(a.snapshot.short[0][1],'135');assert.equal(c.snapshot.short[0][1],'999');assert.equal(exam.mq93Remaining(a,16000),45);
 assert.equal(exam.mq93Results(a).length,0);
});
check('exam immutable submission, blanks and manual assessment',()=>{
 const a=exam.mq93Create('bio-B',examPaper,1000,1,[]);
 exam.mq93Write(a,1,'531',2000);exam.mq93Write(a,3,'draft',2000);
 assert.ok(exam.mq93Close(a,3000,'submitted'));assert.equal(exam.mq93Write(a,1,'bad',4000),false);
 assert.equal(exam.mq93Close(a,4000,'submitted'),false);assert.equal(json(exam.mq93Results(a).map(x=>x.result)),json(['ok','blank','pending']));
 assert.equal(json(exam.mq93Results(a,{3:'self-weak'}).map(x=>x.result)),json(['ok','blank','self-weak']));
});
check('exam expiry and answer sequence',()=>{
 const a=exam.mq93Create('bio-B',examPaper,1000,1,[]);
 assert.equal(exam.mq93Write(a,1,'135',61000),false);assert.ok(exam.mq93Close(a,90000,'timeout'));assert.equal(a.finished,61000);assert.equal(a.reason,'timeout');
 assert.equal(exam.mq93Correct(a,2,'21'),false);assert.equal(exam.mq93Correct(a,1,'531'),true);
});
check('diagnostic latest attempt, review removal, old history retained',()=>{
 const a=exam.mq93Create('bio-B',examPaper,1000,1,[]),b=exam.mq93Create('bio-B',examPaper,3000,1,[]);
 exam.mq93Write(a,1,'bad',1100);exam.mq93Close(a,2000);
 exam.mq93Write(b,1,'135',3100);exam.mq93Write(b,2,'21',3100);exam.mq93Close(b,4000);
 const rows=exam.mq93Diagnostics([['a',a],['b',b]],{},{b:{3:true}});
 assert.equal(rows.length,1);assert.equal(rows[0].attempt,'b');assert.equal(rows[0].n,2);assert.equal(exam.mq93Results(a)[0].result,'wrong');
});
check('cloud merge preserves independent exams and finished answer snapshot',()=>{
 const a=exam.mq93Create('bio-B',examPaper,1000,1,[]),b=JSON.parse(JSON.stringify(a)),c=JSON.parse(JSON.stringify(a));exam.mq93Write(b,1,'135',1200);exam.mq93Close(b,1500);exam.mq93Write(c,2,'12',1300);
 const conflicts=[],out=merge({authorExamAttempts:{x:a}},{authorExamAttempts:{x:b}},{authorExamAttempts:{x:c,y:c}},[],conflicts);
 assert.deepEqual(conflicts,['authorExamAttempts.x']);
 assert.equal(out.authorExamAttempts.x.finished,1500);assert.equal(out.authorExamAttempts.x.answers[1],'135');assert.equal(out.authorExamAttempts.x.answers[2],undefined);assert.ok(out.authorExamAttempts.y);
});
check('conflicting finished official attempts choose deterministically and retain conflict path',()=>{
 const b={start:1,answers:{1:'base'}},l={start:1,finished:2,answers:{1:'left'}},r={start:1,finished:2,answers:{1:'right'}},wrap=x=>({finalTrials:{attempt:x}}),c=[],d=[];
 assert.equal(json(merge(wrap(b),wrap(l),wrap(r),[],c)),json(merge(wrap(b),wrap(r),wrap(l),[],d)));
 assert.deepEqual(c,['finalTrials.attempt']);assert.deepEqual(d,c);
});
const adapt=vm.runInNewContext(read('assets/adaptive-core-7.9.5.js')+'\n;({mq95Date,mq95Day,mq95Review,mq95DiagnosticKeys,mq95Level,mq95Choose,mq95CalendarDay})');
const de=(key,day,result)=>({key,day,result});
const syntheticDeck=[{key:'a',n:1,level:2},{key:'b',n:1,level:2},{key:'c',n:1,level:2},{key:'hard',n:1,level:3},{key:'d',n:2,level:2}];
check('expanded diagnostics choose one distinct key per number and rotate prior questions',()=>{
 const keys=adapt.mq95DiagnosticKeys(syntheticDeck,[de('a','2026-12-14','ok')],2,'2026-12-15');
 assert.equal(json(keys),json(['b','d']));assert.equal(adapt.mq95DiagnosticKeys(syntheticDeck,[],3,'2026-12-15').length,2);
});
check('spaced reviews use independent days and 1,3,7,14,30 intervals',()=>{
 const events=[de('a','2026-12-01','ok'),de('a','2026-12-01','ok')];
 assert.equal(adapt.mq95Review(events,'2026-12-01').due,'2026-12-02');
 events.push(de('a','2026-12-02','ok'));assert.equal(adapt.mq95Review(events,'2026-12-02').due,'2026-12-05');
 events.push(de('a','2026-12-03','ok'));assert.equal(adapt.mq95Review(events,'2026-12-03').due,'2026-12-05');
 events.push(de('a','2026-12-05','ok'));assert.equal(adapt.mq95Review(events,'2026-12-05').due,'2026-12-12');
 events.push(de('a','2026-12-12','ok'));assert.equal(adapt.mq95Review(events,'2026-12-12').due,'2026-12-26');
 events.push(de('a','2026-12-26','ok'));assert.equal(adapt.mq95Review(events,'2026-12-26').due,'2027-01-25');
 assert.equal(adapt.mq95Review(events,'2027-01-25').dueNow,true);
});
check('hints and wrong answers reset interval even if solved again on the same day',()=>{
 const ev=[de('a','2026-12-01','ok'),de('a','2026-12-02','ok'),de('a','2026-12-05','hint'),de('a','2026-12-05','ok'),de('a','2026-12-31','wrong')];
 const r=adapt.mq95Review(ev,'2026-12-05');assert.equal(r.stage,0);assert.equal(r.due,'2026-12-06');assert.equal(r.bad,true);
 assert.equal(adapt.mq95Review(ev,'2026-12-06').dueNow,true);
});
check('difficulty promotion requires different questions and days; weakness demotes',()=>{
 const events=[de('a','2026-12-01','ok'),de('b','2026-12-01','ok'),de('c','2026-12-02','ok'),de('a','2026-12-02','ok')];
 assert.equal(adapt.mq95Level(syntheticDeck,events,1,'2026-12-03').level,3);
 assert.equal(adapt.mq95Level(syntheticDeck,events,1,'2026-12-03',true).level,2);
 assert.equal(adapt.mq95Level(syntheticDeck,events.concat(de('b','2026-12-03','wrong')),1,'2026-12-03').level,2);
 assert.equal(adapt.mq95Level(syntheticDeck,Array.from({length:10},()=>de('a','2026-12-01','ok')),1,'2026-12-03').level,2);
 assert.equal(adapt.mq95Choose(syntheticDeck,[], '2026-12-03','',1).q.level,2);
 const due=adapt.mq95Choose(syntheticDeck,[de('b','2026-12-01','wrong')],'2026-12-02','a',1);assert.equal(due.q.key,'b');
});
check('shift-aware calendar, recovery and exceptions do not exceed daily budget',()=>{
 const c={anchor:'2026-12-15',dates:{bio:'2027-06-15',math:'2027-06-07',rus:'2027-06-04'},overrides:{}};
 const pattern=Array.from({length:5},(_,i)=>adapt.mq95CalendarDay(adapt.mq95Day('2026-12-15',i),c));
 assert.equal(json(pattern.map(d=>d.minutes)),json([15,0,45,90,45]));
 for(const d of pattern)assert.equal(d.subjects.reduce((n,x)=>n+x.minutes,0),d.minutes);
 c.overrides['2026-12-18']='rest';assert.equal(adapt.mq95CalendarDay('2026-12-18',c).minutes,0);
 assert.equal(adapt.mq95CalendarDay('2027-06-04',c).kind,'exam');
 assert.ok(adapt.mq95CalendarDay('2027-06-05',c).subjects.every(x=>x.id!=='rus'));
 assert.equal(adapt.mq95CalendarDay('2027-06-16',c).kind,'done');
 c.anchor='2027-06-04';assert.equal(adapt.mq95CalendarDay('2027-06-04',c).conflict,'shift');
 assert.equal(adapt.mq95Date('2027-02-30'),false);
});
const rubric=vm.runInNewContext(read('assets/assessment-core-7.9.7.js')+'\n;({mq97EssayMax,mq97Words,mq97EssayScore,mq97Max,mq97Mode,mq97Partial,mq97Short})');
check('2027 learning score caps, biology changed weights and partial answer formats',()=>{
 assert.equal(Array.from({length:28},(_,i)=>rubric.mq97Max('bio',i+1)).reduce((a,b)=>a+b),57);
 assert.equal(Array.from({length:19},(_,i)=>rubric.mq97Max('math',i+1)).reduce((a,b)=>a+b),32);
 assert.equal(Array.from({length:27},(_,i)=>rubric.mq97Max('rus',i+1)).reduce((a,b)=>a+b),50);
 assert.equal(rubric.mq97Max('bio',21),1);assert.equal(rubric.mq97Max('bio',26),4);
 for(const [mode,key,answer,score] of [['set','135','531',2],['set','135','134',1],['set','135','13',1],['set','135','1356',1],['set','135','11356',0],['set','135','114',0],['match1','1234','1235',1],['match1','1234','12345',0],['match2','12345','21345',1],['match2','12345','213456',0],['sequence','12345','21345',1],['sequence','12345','123456',1],['sequence','12345','213456',0]])assert.equal(rubric.mq97Partial(mode,key,answer),score,JSON.stringify([mode,key,answer]));
 assert.equal(rubric.mq97Short('bio',20,['Term','редуценты'],'редуцент',false).score,0);
 assert.equal(rubric.mq97Short('bio',2,['Выбери три','135','',true],'13',false).score,1);
});
check('essay self-assessment requires explicit marks and applies eligibility gates',()=>{
 const full=[...rubric.mq97EssayMax];
 assert.equal(rubric.mq97EssayScore(full,150,true).total,22);
 assert.equal(rubric.mq97EssayScore(full,149,true).total,0);
 assert.equal(rubric.mq97EssayScore(full,200,false).total,0);
 assert.equal(rubric.mq97EssayScore(full,200,null),null);
 assert.equal(rubric.mq97EssayScore([null,...full.slice(1)],150,true),null);
 const zero=[...full];zero[0]=0;assert.equal(rubric.mq97EssayScore(zero,160,true).total,16);
 assert.equal(rubric.mq97EssayScore([2,...full.slice(1)],160,true),null);
 assert.equal(rubric.mq97Words('всё-таки он пришёл 2027'),3);
});
const section=vm.runInNewContext(read('assets/sections-core-7.9.7.js')+'\n;({mq97Points,mq97Presets,mq97Section,mq97Project,mq97Dot})');
check('exact cube sections, scale, coplanarity and degenerate points',()=>{
 const a=6,expected={corner:[3,9*Math.sqrt(3)/2],diagonal:[4,36*Math.SQRT2],horizontal:[4,36],hexagon:[6,27*Math.sqrt(3)]};
 for(const [k,p] of Object.entries(section.mq97Presets)){
  const r=section.mq97Section(p.points.map(i=>section.mq97Points[i].p),a),[n,area]=expected[k];
  assert.equal(r.vertices.length,n);assert.ok(Math.abs(r.area-area)<1e-8,k);
  assert.ok(r.vertices.every(v=>Math.abs(section.mq97Dot(r.normal,v)-r.d)<1e-8&&v.every(x=>x>=-1e-8&&x<=1+1e-8)));
 }
 assert.equal(section.mq97Section([[0,0,0],[.5,0,0],[1,0,0]],6),null);
 assert.equal(section.mq97Section([[0,0,0],[1,0,0],[1,1,0]],6).area,36);
 // All non-collinear triples from vertices and midpoints yield a section polygon.
 for(let i=0;i<20;i++)for(let j=i+1;j<20;j++)for(let k=j+1;k<20;k++){const r=section.mq97Section([i,j,k].map(x=>section.mq97Points[x].p),1);if(r)assert.ok(r.vertices.length>=3&&r.vertices.length<=6&&r.area>0&&Number.isFinite(r.perimeter));}
});
check('concurrent essay rubrics remain atomic, with a recorded conflict',()=>{
 const b={words:160,eligible:true,values:[1,1,1]},l={words:150,eligible:true,values:[1,2,1]},r={words:170,eligible:false,values:[0,0,0]};
 for(const [key,wrap] of [['authorExamScores.x.27',v=>({authorExamScores:{x:{27:v}}})],['rusLabDrafts.1.rubric97',v=>({rusLabDrafts:{1:{rubric97:v}}})]]){
  const c=[],out=merge(wrap(b),wrap(l),wrap(r),[],c);assert.equal(json(out),json(wrap(l)));assert.deepEqual(c,[key]);
 }
});
check('partial score for author biology correspondence number 18',()=>{
 const q=['Соотнеси взаимодействия','2143','Объяснение'];assert.equal(rubric.mq97Short('bio',18,q,'2144',false).score,1);
});
const insights=vm.runInNewContext(read('assets/adaptive-core-7.9.5.js')+'\n'+read('assets/insights-core-7.9.18.js')+'\n;({mqInsightWeek,mqInsightSeconds,mqInsightTick,mqInsightCalendar})');
check('weekly dynamics groups aliases and counts only clean automatic question-days',()=>{
 const d='2026-12-15',base={day:d,id:'bio',src:'warm',key:'a'},rows=insights.mqInsightWeek([{...base,result:'ok'},{...base,key:'alias',result:'wrong'},{...base,key:'b',result:'ok'},{...base,key:'self',result:'ok',self:true},{...base,key:'future',day:'2026-12-16',result:'ok'},{...base,day:'2026-12-09',id:'rus',result:'ok'}],d,e=>e.key==='alias'?'a':e.key);
 assert.equal(rows.length,7);assert.equal(rows[6].attempted,2);assert.equal(rows[6].clean,1);assert.equal(rows[0].subjects.rus.clean,1);
});
check('active practice estimator excludes hidden, unfocused, idle and suspended time',()=>{
 const b={now:100000,last:95000,interaction:90000,visible:true,focused:true,practice:true};
 assert.equal(insights.mqInsightTick(b),5);for(const field of ['visible','focused','practice'])assert.equal(insights.mqInsightTick({...b,[field]:false}),0);
 assert.equal(insights.mqInsightTick({...b,interaction:0}),0);assert.equal(insights.mqInsightTick({...b,last:0}),0);
 assert.equal(insights.mqInsightSeconds({activeStudyTime:{'2026-12-15':{a:35,b:25,bad:-1}}},'2026-12-15'),60);
 const c=[],b0={activeStudyTime:{d:{a:30}}},l={activeStudyTime:{d:{a:60,b:10}}},r={activeStudyTime:{d:{a:45,c:20}}};
 assert.equal(json(merge(b0,l,r,[],c)),json({activeStudyTime:{d:{a:60,b:10,c:20}}}));assert.deepEqual(c,[]);
});
check('review calendar shows overdue today, future dates and maintenance separately',()=>{
 const rows=insights.mqInsightCalendar([{due:'2026-12-14',status:'due'},{due:'2026-12-18',status:'waiting'},{status:'mastered',events:[{day:'2026-11-15',result:'ok'}]},{due:'2027-01-20',status:'waiting'}],'2026-12-15',14);
 assert.equal(rows.length,14);assert.equal(rows[0].items.length,2);assert.equal(rows[0].items.filter(x=>x.overdue).length,1);assert.equal(rows[3].items.length,1);assert.equal(rows.flatMap(r=>r.items).length,3);
});
console.log('Passed '+passed+' regression groups. Structure checks do not prove subject accuracy.');

check('calendar route merge prefers migrated plan and newer changed calendar',()=>{const old={at:'2026-12-17T08:00:00Z',items:[]},a={at:'2026-12-17T09:00:00Z',calendarSignature:'a',items:[]},b={at:'2026-12-17T10:00:00Z',calendarSignature:'b',items:[]};const wrap=x=>({dailyRoutePlans:{d:{light:x}}});for(const [l,r,w] of [[old,a,a],[a,old,a],[a,b,b],[b,a,b]])assert.equal(json(merge({},wrap(l),wrap(r))),json(wrap(w)));});

check('academy rotation prioritizes due errors then unseen material',()=>{const src=app.slice(app.indexOf('function chooseStudy('),app.indexOf('function studyFocus('));const choose=vm.runInNewContext(src+';chooseStudy',{day:'2026-12-17',allStudy:()=>[{id:'rus',i:0,v:{result:'ok',last:'2026-12-16',due:'2026-12-17'}},{id:'rus',i:1},{id:'rus',i:2,v:{result:'weak',last:'2026-12-16',due:'2026-12-17'}}],studyDue:v=>v&&v.due<='2026-12-17'});assert.equal(choose('rus').i,2);});
