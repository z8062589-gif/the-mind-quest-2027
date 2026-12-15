'use strict';
// Pure helpers: derive recommendations from existing immutable events.
const mq95Intervals=[1,3,7,14,30];
const mq95Subjects=['bio','math','rus'];
const mq95Dates={rus:'2027-06-04',math:'2027-06-07',bio:'2027-06-15'};
function mq95Date(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;}
function mq95Day(d,n){return new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);}
function mq95Diff(a,b){return Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);}
function mq95Group(events,today){
 const map=new Map();
 for(const e of events||[]){if(!e||!mq95Date(e.day)||e.day>today||!['ok','wrong','hint'].includes(e.result))continue;
  const g=map.get(e.day)||{day:e.day,bad:false,ok:false};if(e.result==='ok')g.ok=true;else g.bad=true;map.set(e.day,g);}
 return [...map.values()].sort((a,b)=>a.day.localeCompare(b.day));
}
function mq95Review(events,today){
 let stage=-1,due=null,last=null,bad=false;
 for(const g of mq95Group(events,today)){
  last=g.day;bad=g.bad;
  if(g.bad){stage=0;due=mq95Day(g.day,1);}
  else if(g.ok&&(due===null||g.day>=due)){
   stage=stage<0?0:Math.min(stage+1,mq95Intervals.length-1);
   due=mq95Day(g.day,mq95Intervals[stage]);
  }
 }
 return {stage,due,last,bad,dueNow:due!==null&&due<=today};
}
function mq95DiagnosticKeys(deck,events,shortCount,today){
 const history=new Map();for(const e of events||[])if(e&&e.key&&mq95Date(e.day)&&e.day<=today){const old=history.get(e.key)||'';if(e.day>old)history.set(e.key,e.day);}
 const keys=[];
 for(let n=1;n<=shortCount;n++){
  const all=deck.filter(q=>q.n===n&&q.key),basic=all.filter(q=>q.level===2),arr=basic.length?basic:all;
  if(arr.length)keys.push(arr.slice().sort((a,b)=>String(history.get(a.key)||'').localeCompare(String(history.get(b.key)||''))||a.key.localeCompare(b.key))[0].key);
 }
 return keys;
}
function mq95Level(deck,events,n,today,examWeak=false){
 const keys=new Set(deck.filter(q=>q.n===n).map(q=>q.key)),map=new Map();
 for(const e of events||[])if(keys.has(e.key)&&mq95Date(e.day)&&e.day<=today&&['ok','wrong','hint'].includes(e.result)){
  const k=e.key+'|'+e.day,g=map.get(k)||{key:e.key,day:e.day,bad:false,ok:false};if(e.result==='ok')g.ok=true;else g.bad=true;map.set(k,g);}
 const recent=[...map.values()].sort((a,b)=>b.day.localeCompare(a.day)||a.key.localeCompare(b.key)).slice(0,8),clean=recent.filter(g=>g.ok&&!g.bad);
 const varied=new Set(clean.map(g=>g.key)).size,days=new Set(clean.map(g=>g.day)).size;
 const latestDay=recent[0]?.day,latestBad=recent.some(g=>g.day===latestDay&&g.bad);
 return {level:!examWeak&&!latestBad&&recent.length>=4&&varied>=3&&days>=2&&clean.length/recent.length>=.8?3:2,recent:recent.length,clean:clean.length,varied,days,examWeak};
}
function mq95Choose(deck,events,today,current,number=null,weakNumbers=[]){
 const all=deck.filter(q=>number===null||q.n===number),byKey=new Map(),levels=new Map();
 for(const e of events||[]){if(!byKey.has(e.key))byKey.set(e.key,[]);byKey.get(e.key).push(e);}
 const rank=q=>{
  const r=mq95Review(byKey.get(q.key)||[],today);
  if(!levels.has(q.n))levels.set(q.n,mq95Level(deck,events,q.n,today,weakNumbers.includes(q.n)));
  const l=levels.get(q.n),priority=r.dueNow?0:r.bad&&r.last===today?1:r.due===null&&!(q.level===3&&l.level===2)?2:q.level===3&&l.level===2?4:3;
  return {q,r,l,priority,levelPenalty:q.level===l.level?0:1,weakPenalty:weakNumbers.includes(q.n)?0:1};
 };
 const ranked=all.map(rank).sort((a,b)=>a.priority-b.priority||a.weakPenalty-b.weakPenalty||a.levelPenalty-b.levelPenalty||String(a.r.due||'').localeCompare(String(b.r.due||''))||a.q.n-b.q.n||a.q.key.localeCompare(b.q.key));
 // Never replace a due review with an unrelated future item just to avoid repeating the current key.
 const first=ranked[0];return ranked.find(x=>x.priority===first?.priority&&x.q.key!==current)||first||null;
}
const mq95Minutes={shift:15,recovery:0,normal:45,deep:90,rest:0,light:15,exam:0,eve:15,done:0};
function mq95CalendarDay(date,config,weak={}){
 const dates={...mq95Dates,...(config?.dates||{})},open=mq95Subjects.filter(id=>mq95Date(dates[id])&&date<dates[id]);
 const exams=mq95Subjects.filter(id=>date===dates[id]);
 
 const anchor=config?.anchor,cycle=mq95Date(anchor)?((mq95Diff(date,anchor)%5)+5)%5:null;
 const dow=new Date(date+'T00:00:00Z').getUTCDay();
 let kind=cycle===null?['rest','normal','normal','normal','normal','light','deep'][dow]:['shift','recovery','normal','deep','normal'][cycle];
 const override=config?.overrides?.[date];if(['shift','recovery','normal','deep','rest','light'].includes(override))kind=override;
 if(exams.length)return {date,kind:'exam',minutes:0,subjects:[],exams,conflict:['shift','recovery'].includes(kind)?kind:null};
 if(!open.length)return {date,kind:'done',minutes:0,subjects:[]};
 const eve=open.filter(id=>mq95Diff(dates[id],date)===1);
 if(eve.length&&mq95Minutes[kind]>0)kind='eve';
 const minutes=mq95Minutes[kind],count=minutes>=90?3:minutes>=45?2:minutes>0?1:0;
 const seed=Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
 const rotate=((seed%3)+3)%3;
 const score=id=>Math.min(4,Math.max(0,Number(weak[id])||0))+(mq95Diff(dates[id],date)<=14?4:mq95Diff(dates[id],date)<=55?2:0);
 const selected=(eve.length?eve:open.slice().sort((a,b)=>score(b)-score(a)||((mq95Subjects.indexOf(a)-rotate+3)%3)-((mq95Subjects.indexOf(b)-rotate+3)%3))).slice(0,count);
 return {date,kind,minutes,subjects:selected.map((id,i)=>({id,minutes:Math.floor(minutes/selected.length)+(i<minutes%selected.length?1:0),stage:mq95Diff(dates[id],date)<=14?'Закрепление':mq95Diff(dates[id],date)<=55?'Части пробников и ошибки':'Теория и практика'}))};
}
