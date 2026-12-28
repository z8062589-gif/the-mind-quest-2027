'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const app=read('assets/app-8.0.0-rc.7.js');
const portion=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end,app.indexOf(start)));
const context=vm.createContext({console,save(){},renderStudyMap(){},renderStudyLog(){},renderWeekly(){},renderJourney(){}});
vm.runInContext(read('assets/bank-7.7.3.js')+'\n'+read('assets/bank-audit-7.9.1.js')+'\n'+read('assets/study-variants-8.0.0-rc.6.js')+'\n'+read('assets/study-bank-8.0.0-rc.7.js')+'\n'+read('assets/study-bank-review-8.0.0-rc.7.1.js')+'\n'+
"let state={study:{progress:{},focus:{},mocks:[]},days:{old:{bio:true}},answered:{'old-id':true},rest:{},activeStudyTime:{old:{one:120}}};let day='2026-12-28';const intervals=[1,3,7,14];\n"+portion('function studyState()','function node(')+'\n'+portion('function norm(','function statusText(')+'\n'+portion('function total()','function renderStats(')+
"\n globalThis.api={curriculum,mqRC6Extra,mqRC6Variants,mq7Variants,chooseStudy,mqStudyCandidates,mqStudyForPosition,mqStudyVariantEntry,recordStudy,studyFocus,entry,state,total,setDay:d=>day=d};",context);
const a=context.api;
for(const [id,expected] of Object.entries({bio:28,math:19,rus:27})){
 assert.equal(a.curriculum[id].length,expected);assert.equal(a.mqRC6Extra[id].length,expected);
 for(let i=0;i<expected;i++){const vs=a.mqRC6Variants(id,i);assert.equal(vs.length,2);assert.equal(vs[0].q[2]==='~',vs[1].q[2]==='~');assert(vs[1].q.every(x=>typeof x==='string'&&x.trim()));assert.notEqual(vs[0].q[1],vs[1].q[1]);}
}
const oldXP=a.total();
for(let i=0;i<26;i++)a.state.study.progress['rus:'+(i+1)]={result:'ok',last:'2026-12-21',due:'2027-01-04',attempts:2,mistakes:1,stage:2,answer:'old'};
a.state.study.focus['2026-12-28']={rus:26};
let x=a.chooseStudy('rus');assert(x.i<26);assert.equal(x.variantId,'rc6-a');assert(!a.studyFocus('rus').startsWith('№ 27'));
assert.equal(a.chooseStudy('rus','manual').i,26);
const index=x.i;a.recordStudy('rus',index,true,'new answer',false,x.variantId);
assert.equal(a.entry('rus',index).attempts,3);assert.equal(a.entry('rus',index).mistakes,1);
assert.equal(a.mqStudyVariantEntry('rus',index,'base').answer,'old');assert.equal(a.mqStudyVariantEntry('rus',index,'base').due,'2027-01-04');
assert.notEqual(a.chooseStudy('rus').i,index);assert.equal(a.total(),oldXP);assert.equal(a.state.answered['old-id'],true);
assert.equal(a.state.activeStudyTime.old.one,120);
// Due weak variant beats untouched variants, does not reappear automatically after answering today.
a.state.study.variantProgress['rus:9:base']={result:'weak',last:'2026-12-25',due:'2026-12-26',attempts:1,mistakes:1,stage:0};
x=a.chooseStudy('rus');assert.equal(x.i,8);assert.equal(x.variantId,'base');
a.recordStudy('rus',8,false,'wrong',false,'base');assert.equal(a.mqStudyVariantEntry('rus',8,'base').due,'2026-12-29');assert.notEqual(a.chooseStudy('rus').i,8);
a.setDay('2026-12-29');assert.equal(a.chooseStudy('rus').i,8);
for(const id of ['bio','math']){x=a.chooseStudy(id);assert.notEqual(x.q[2],'~');a.recordStudy(id,x.i,true,'ok',false,x.variantId);assert.notEqual(a.chooseStudy(id).i,x.i);assert.equal(a.chooseStudy(id,'manual').q[2],'~');}
const time=vm.createContext({});vm.runInContext(read('assets/insights-core-8.0.0-rc.6.js')+';globalThis.tick=mqInsightTick;globalThis.seconds=mqInsightSeconds;',time);
const tick=(now,last,interaction,extra={})=>time.tick({now,last,interaction,visible:true,focused:true,practice:true,...extra});
let sum=0;for(let i=1;i<=12;i++)sum+=tick(10000+i*5100,10000+(i-1)*5100,10000);assert(Math.abs(sum-61.2)<1e-10);
assert.equal(tick(102000,98000,10000),2);assert.equal(tick(100000,83000,95000),0);
assert.equal(tick(20000,15000,10000,{visible:false}),0);assert.equal(tick(20000,15000,10000,{focused:false}),0);assert.equal(tick(20000,15000,10000,{practice:false}),0);
assert.equal(time.seconds({activeStudyTime:{d:{old:120,rc6:61.2}}},'d'),181.2);
console.log('PASS: 74 positions, preserved original 148 variants, legacy answers/XP, separate sections, due mistakes, no repeat position, fractional active time, idle/hidden guards');
// Merge disjoint variant records and per-tab time without dropping existing keys.
vm.runInContext(portion('const cloneData=','// Client guards')+';globalThis.merge=mergeData;',context);
const mergeBase={study:{progress:{'rus:1':{answer:'legacy'}}},activeStudyTime:{d:{old:120}}};
const local=structuredClone(mergeBase),remote=structuredClone(mergeBase);
local.study.variantProgress={'rus:1:rc6-a':{last:'2026-12-28',answer:'local'}};
remote.study.variantProgress={'math:1:rc6-a':{last:'2026-12-28',answer:'remote'}};
local.activeStudyTime.d.tabA=61.2;remote.activeStudyTime.d.tabB=30.1;
const merged=context.merge(mergeBase,local,remote);
assert.equal(merged.study.progress['rus:1'].answer,'legacy');assert.equal(merged.study.variantProgress['rus:1:rc6-a'].answer,'local');assert.equal(merged.study.variantProgress['math:1:rc6-a'].answer,'remote');
assert.equal(merged.activeStudyTime.d.tabA,61.2);assert.equal(merged.activeStudyTime.d.tabB,30.1);assert.equal(merged.activeStudyTime.d.old,120);
// Exercise the actual RC6 calendar builder and verify a frozen obsolete essay is replaced without removing marks.
const route=read('assets/daily-route-8.0.0-rc.6.js');
vm.runInContext("let intelPlan=()=>[];function mq76SubjectLabel(id){return id};function mq95CalendarDay(){return {kind:'study',subjects:[{id:'rus',minutes:15},{id:'bio',minutes:15},{id:'math',minutes:15}]}};function mq95Config(){};function mq95Weakness(){};"+route.slice(0,route.indexOf('function mqRouteAutoDone'))+";globalThis.routeGet=mqRouteGet;",context);
a.setDay('2026-12-28');
a.state.dailyRoutePlans={'2026-12-28':{light:{calendarSignature:JSON.stringify(['study',[['rus',15],['bio',15],['math',15]]]),items:[{title:'Эссе',desc:'Старый план',action:{type:'academy',id:'rus',index:26}}]}}};
a.state.days['2026-12-28']={math:true};
const plan=context.routeGet([],[],'light');assert(plan.find(x=>x.action.id==='rus').action.index<26);assert.equal(a.state.days['2026-12-28'].math,true);assert.equal(plan.filter(x=>x.action.type==='warm').length,1);assert.equal(context.routeGet([],[],'light').length,plan.length);
const indexHtml=read('index.html'),sw=read('sw.js');
for(const f of ['study-variants','daily-route','insights-core','insights']){const path='assets/'+f+'-8.0.0-rc.6.js';assert(indexHtml.includes(path));assert(sw.includes(path));assert(fs.existsSync(path));}
for(const f of ['study-bank','app']){const path='assets/'+f+'-8.0.0-rc.7.js';assert(indexHtml.includes(path));assert(sw.includes(path));assert(fs.existsSync(path));}
assert(indexHtml.includes('id="appVersion">8.0.0-rc.7.1</span>'));assert(sw.includes('id="appVersion">8.0.0-rc.7.1</span>'));
console.log('PASS: cloud merge preserves old records and independent variants, calendar snapshot repair, manual mark, release assets');
// Verify all 740 slots contain distinct nonempty prompts and stable legacy IDs.
const counts={rus:27,bio:28,math:19};let totalVariants=0;
for(const [id,count] of Object.entries(counts))for(let i=0;i<count;i++){
 const variants=a.mq7Variants(id,i), legacy=a.mqRC6Variants(id,i);
 assert.equal(variants.length,10);assert.equal(new Set(variants.map(x=>x.id)).size,10);
 assert.equal(new Set(variants.map(x=>x.q[1].trim().toLowerCase())).size,10,id+':'+(i+1));
 assert.equal(variants[0].id,'base');assert.equal(variants[1].id,'rc6-a');
 for(let j=0;j<10;j++){const v=variants[j];assert.equal(v.number,j+1);assert(v.q.every(x=>typeof x==='string'&&x.trim()));
  assert.equal(v.q[2]==='~',legacy[0].q[2]==='~');if(j<2)assert.equal(JSON.stringify(v.q),JSON.stringify(legacy[j].q));
  if(j>0)assert(v.level>=variants[j-1].level);
 }
 totalVariants+=variants.length;
}
assert.equal(totalVariants,740);
// User's exact complaint: entire previous bank already solved; still 208 fresh Russian short answers.
a.state.study={progress:{},variantProgress:{},focus:{},mocks:[]};
for(let i=0;i<26;i++)for(const id of ['base','rc6-a']){
 const v={result:'ok',last:'2026-12-20',due:'2027-01-15',attempts:1,mistakes:0,stage:3,answer:'old',variantId:id};
 a.state.study.variantProgress['rus:'+(i+1)+':'+id]=v;a.state.study.progress['rus:'+(i+1)]=v;
}
assert.equal(a.mqStudyCandidates('rus','short').filter(x=>!x.v).length,208);
let first=a.chooseStudy('rus');assert.equal(first.variantId,'rc7-01');assert.equal(first.number,3);
const seen=new Set();for(let i=0;i<26;i++){
 const v=a.chooseStudy('rus');assert(v.i<26);assert.equal(v.variantId,'rc7-01');assert(!seen.has(v.i));seen.add(v.i);
 a.recordStudy('rus',v.i,true,'ok',false,v.variantId);
}
assert.equal(a.chooseStudy('rus').variantId,'rc7-02');assert.equal(a.chooseStudy('rus','manual').i,26);
assert.equal(a.state.study.variantProgress['rus:1:base'].answer,'old');assert.equal(a.state.study.variantProgress['rus:1:rc6-a'].answer,'old');
console.log('PASS: 740 variants, 592 additions, unchanged legacy, 208 fresh Russian short tasks, distributed rotation and essay separation');
// Independent numerical answer expectations for the 96 new short mathematical tasks.
const expected=[
[15,20,25,108,147,192,972,1200],
[15,20,25,4,5,6,-6,5],
[27,64,125,72,98,128,1782,2200],
[.15,.2,.25,.7,.65,.6,.73,.7],
[.01,.04,.09,.64,.75,.84,.441,.384],
[3,4,5,10,15,24,40,54],
[15,20,25,3,4,5,16,18],
[9,13,17,6,5,4,5,5],
[20,26,32,120,140,160,8,8],
[60,60,60,9,10.5,12,20,20],
[3,4,5,-3,-3,-3,5,5],
[2,2,2,10,11,12,-77,-96]
];
for(let i=0;i<12;i++)assert.deepEqual(Array.from(a.mq7Variants('math',i).slice(2),v=>Number(v.q[2])),expected[i],'Math #'+(i+1));
console.log('PASS: all 96 new mathematical short keys against separate expected table');
const reviewAsset='assets/study-bank-review-8.0.0-rc.7.1.js';assert(indexHtml.includes(reviewAsset)&&sw.includes(reviewAsset)&&fs.existsSync(reviewAsset));
const replaced=a.mq7Variants('rus',5).find(v=>v.id==='rc7-07-r1');assert.equal(replaced.q[2],'цен');
a.state.study.variantProgress['rus:6:rc7-07']={result:'ok',answer:'времени',attempts:1};
assert(!a.mqStudyVariantEntry('rus',5,replaced.id)?.result);assert.equal(a.state.study.variantProgress['rus:6:rc7-07'].answer,'времени');
assert.equal(a.mq7Variants('rus',7).find(v=>v.id==='rc7-06-r1').q[2],'6');
assert(a.mq7Variants('bio',5)[9].q[1].includes('простая диффузия'));
assert(a.mq7Variants('math',12)[2].q[3].includes('k∈ℤ'));
console.log('PASS: reviewed answers, revised IDs preserve old records, PWA review asset');
// The dashboard must count today's Academy variants, not count aggregate copies twice,
// and not invent historical events from latest-result-only records.
const dayProgress=read('assets/day-progress-8.0.0-rc.5.js');
vm.runInContext(dayProgress.slice(dayProgress.indexOf('function mqDayAcademyToday'),dayProgress.indexOf('function mqDayEvidence'))+';globalThis.academyToday=mqDayAcademyToday;',context);
const result={last:'2026-12-28',result:'ok',variantId:'base'};
const daily=context.academyToday({progress:{'bio:1':result,'rus:2':result,'math:1':{...result,last:'2026-12-27'}},variantProgress:{'bio:1:base':result,'bio:1:rc6-a':{...result,result:'weak'}}},'2026-12-28');
assert.equal(daily.size,3);assert.equal([...daily.values()].filter(v=>v.ok).length,2);
assert.equal([...daily.values()].filter(v=>v.id==='bio').length,2);
console.log('PASS: daily Academy evidence preserves legacy and distinct variant counts');
