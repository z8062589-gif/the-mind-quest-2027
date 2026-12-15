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
const app=read('assets/app-7.8.0.js'),start=app.indexOf('const cloneData='),end=app.indexOf('function cloudNotice(',start);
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
 const out=merge({authorExamAttempts:{x:a}},{authorExamAttempts:{x:b}},{authorExamAttempts:{x:c,y:c}},[],[]);
 assert.equal(out.authorExamAttempts.x.finished,1500);assert.equal(out.authorExamAttempts.x.answers[1],'135');assert.equal(out.authorExamAttempts.x.answers[2],undefined);assert.ok(out.authorExamAttempts.y);
});
console.log('Passed '+passed+' regression groups. Structure checks do not prove subject accuracy.');
