'use strict';
// Separate, additive state: attempts never overwrite training drafts.
// The paper content and answer keys are frozen at start.
function mq93Obj(v){return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}
function mq93Create(paper,p,now,minutes,texts){
 return {paper,subject:p.id,variant:p.variant,start:now,end:now+minutes*60000,snapshot:JSON.parse(JSON.stringify({short:p.short,deep:p.deep,texts:texts||[]})),answers:{},flags:{}};
}
function mq93Valid(s){return !!(s&&['bio','math','rus'].includes(s.subject)&&typeof s.paper==='string'&&Number.isFinite(s.start)&&Number.isFinite(s.end)&&s.end>s.start&&Array.isArray(s.snapshot?.short)&&Array.isArray(s.snapshot?.deep)&&s.snapshot.short.length+s.snapshot.deep.length>0);}
function mq93Remaining(s,now){return Math.max(0,Math.ceil((s.end-now)/1000));}
function mq93Open(s,now){return mq93Valid(s)&&!s.finished&&now<s.end;}
function mq93Count(s){return s.snapshot.short.length+s.snapshot.deep.length;}
function mq93Write(s,n,value,now,flag=false){
 if(!mq93Open(s,now)||!Number.isInteger(n)||n<1||n>mq93Count(s))return false;
 const k=flag?'flags':'answers';s[k]=mq93Obj(s[k]);s[k][n]=flag?!!value:String(value).slice(0,20000);return true;
}
function mq93Close(s,now,reason){
 if(!mq93Valid(s)||s.finished)return false;
 s.finished=Math.min(Math.max(now,s.start),s.end);s.reason=now>=s.end?'timeout':reason||'submitted';return true;
}
function mq93Correct(s,n,value){
 const q=s.snapshot.short[n-1];if(!q||!String(value??'').trim())return false;
 if(s.subject==='math'){const raw=String(value).trim().replace(',','.').replace('−','-');return /^[+-]?\d+(?:\.\d+)?$/.test(raw)&&Number(raw)===Number(q[1].replace(',','.'));}
 const normalize=x=>String(x??'').toLowerCase().replace(/ё/g,'е').trim().replace(/\s+/g,' ');
 return q[1].split(';').some(a=>{let k=normalize(a),v=normalize(value);if(/^\d+$/.test(k)){v=v.replace(/\s+/g,'');if(!/^\d+$/.test(v))return false;if(q[3])return [...v].sort().join('')===[...k].sort().join('');}return k===v;});
}
function mq93Results(s,marks={}){
 if(!mq93Valid(s)||!s.finished)return [];
 return Array.from({length:mq93Count(s)},(_,i)=>{
 const n=i+1,v=String(s.answers?.[n]??''),auto=n<=s.snapshot.short.length;
 return {n,auto,answer:v,result:!v.trim()?'blank':auto?(mq93Correct(s,n,v)?'ok':'wrong'):['self-ok','self-weak'].includes(marks[n])?marks[n]:'pending'};
 });
}
function mq93Diagnostics(entries,marks={},reviews={}){
 // Latest completed attempt per subject determines current priorities; history is retained.
 const latest=new Map(),history=new Map();
 for(const [id,s] of entries){if(!mq93Valid(s)||!s.finished)continue;const list=history.get(s.subject)||[];list.push([id,s]);history.set(s.subject,list);const old=latest.get(s.subject);if(!old||s.finished>old[1].finished||(s.finished===old[1].finished&&id>old[0]))latest.set(s.subject,[id,s]);}
 const out=[];
 for(const [id,s] of latest.values())for(const r of mq93Results(s,marks[id]))if(['wrong','blank','self-weak','pending'].includes(r.result)&&!reviews[id]?.[r.n]){const recent=history.get(s.subject).sort((a,b)=>b[1].finished-a[1].finished||b[0].localeCompare(a[0])).slice(0,3);const repeats=recent.filter(([k,v])=>['wrong','self-weak'].includes(mq93Results(v,marks[k])[r.n-1]?.result)).length;out.push({...r,attempt:id,subject:s.subject,paper:s.paper,finished:s.finished,repeats,sample:recent.length,priority:r.result==='wrong'||r.result==='self-weak'?1:r.result==='blank'?2:3});}
 return out.sort((a,b)=>a.priority-b.priority||b.repeats-a.repeats||b.finished-a.finished||a.n-b.n);
}
