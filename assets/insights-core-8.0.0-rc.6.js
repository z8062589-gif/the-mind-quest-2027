'use strict';
// Pure helpers; time is an estimate based on visible, recently interacted-with practice.
const mqInsightSubjects=['bio','math','rus'];
function mqInsightWeek(events,end,canonical=e=>e.key){
 const days=Array.from({length:7},(_,i)=>mq95Day(end,i-6)),map=new Map(days.map(d=>[d,{day:d,attempted:0,clean:0,subjects:Object.fromEntries(mqInsightSubjects.map(id=>[id,{attempted:0,clean:0}]))}]));
 const groups=new Map();
 for(const e of events||[]){
  if(e.self||!map.has(e.day)||!mqInsightSubjects.includes(e.id)||!['ok','wrong','hint'].includes(e.result))continue;
  const k=[e.day,e.id,e.src,canonical(e)].join('|'),g=groups.get(k)||{day:e.day,id:e.id,ok:false,bad:false};
  if(e.result==='ok')g.ok=true;else g.bad=true;groups.set(k,g);
 }
 for(const g of groups.values()){const d=map.get(g.day),s=d.subjects[g.id];d.attempted++;s.attempted++;if(g.ok&&!g.bad){d.clean++;s.clean++;}}
 return [...map.values()];
}
function mqInsightSeconds(s,d){
 const v=s?.activeStudyTime?.[d];if(!v||typeof v!=='object')return 0;
 return Math.min(86400,Object.values(v).filter(x=>Number.isFinite(x)&&x>=0&&x<=86400).reduce((a,b)=>a+b,0));
}
function mqInsightTick({now,last,interaction,visible,focused,practice}){
 if(!visible||!focused||!practice||![now,last,interaction].every(Number.isFinite)||now<=last||interaction>now||interaction<=0)return 0;
 // Count the eligible portion of a real interval, including fractional seconds;
 // long suspension gaps are not evidence of continuous practice.
 if(now-last>15000)return 0;
 const start=Math.max(last,interaction),end=Math.min(now,interaction+90000);
 return Math.max(0,(end-start)/1000);
}
function mqInsightCalendar(rows,start,count=14){
 const days=Array.from({length:count},(_,i)=>({day:mq95Day(start,i),items:[]}));
 for(const r of rows||[]){
  let due=r.due;
  if(r.status==='mastered'){const last=mq95Group(r.events,start).filter(g=>g.ok&&!g.bad).at(-1)?.day;due=last?mq95Day(last,30):null;}
  if(!mq95Date(due))continue;
  const i=Math.max(0,mq95Diff(due,start));if(i<count)days[i].items.push({...r,scheduled:due,overdue:due<start});
 }
 return days;
}
