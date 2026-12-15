'use strict';
// Learning scores, not an official exam grade. Rules based on 2027 subject specifications.
const mq97EssayMax=[1,3,2,1,2,1,3,3,3,3];
const mq97EssayLabels=['Позиция автора','Комментарий к позиции автора','Собственное отношение и аргумент','Фактическая точность','Логика','Этические нормы','Орфография','Пунктуация','Грамматика','Речевые нормы'];
const mq97EssayHelp=['Позиция верна — 1, отсутствует или искажена — 0.','3: два уместных пояснённых примера и объяснённая связь; 2: оба примера пояснены, связь не объяснена корректно; 1: один пояснённый пример; 0: нет такого примера или только пересказ.','2: обоснованное отношение и уместный самостоятельный пример; 1: обоснованное отношение без примера или аргумент без выраженного отношения; 0: формальное согласие или отсутствие обоснования. Аргумент должен опираться на читательский, историко-культурный или жизненный опыт, не повторять суждения автора; примеры из игр, комиксов, манги и подобных форм не засчитываются по правилам экзамена.','1: нет фактических ошибок; 0: есть хотя бы одна.','2: нет логических ошибок; 1: одна-две; 0: три и более.','1: нормы соблюдены; 0: обнаружено нарушение.','3: нет ошибок; 2: одна-две; 1: три-четыре; 0: пять и более.'];
function mq97Words(t){return (String(t||'').match(/[\p{L}]+(?:[-‑][\p{L}]+)*/gu)||[]).length;}
function mq97EssayScore(values,ownWords,eligible){
 if(!Number.isInteger(ownWords)||ownWords<0||typeof eligible!=='boolean')return null;
 if(ownWords<150||!eligible)return {scores:Array(10).fill(0),total:0,zero:true};
 if(!Array.isArray(values)||values.length!==10||values.some((v,i)=>!Number.isInteger(v)||v<0||v>mq97EssayMax[i]))return null;
 const scores=values.slice();if(scores[0]===0)scores[1]=scores[2]=0;
 return {scores,total:scores.reduce((a,b)=>a+b,0),zero:false};
}
function mq97Max(subject,n){
 if(subject==='math')return n<=12?1:({13:2,14:3,15:2,16:2,17:3,18:4,19:4}[n]||0);
 if(subject==='rus')return n===27?22:[8,22].includes(n)?2:n<=26?1:0;
 if(subject==='bio')return n===26?4:n>=22&&n<=28?3:n<=21?([1,3,4,5,9,13,21].includes(n)?1:2):0;
 return 0;
}
function mq97Mode(subject,n,q){
 if(mq97Max(subject,n)!==2)return 'exact';
 // Author papers have some simplified forms that differ from the official line.
 // Use the actual explicit response format; do not infer a digit sequence from a word answer.
 if(!/^\d+$/.test(q?.[1]||''))return 'exact';
 if(subject==='rus')return [8,22].includes(n)&&!q[3]?'match2':'exact';
 if(subject!=='bio')return 'exact';
 if(q[3])return 'set';
 if([8,12,16].includes(n)||/расположи|последовательност/i.test(q[0]))return 'sequence';
 if([2,6,10,14,18,19,20].includes(n)&&/соотнеси|соответствие|пропуск|АБВГ/i.test(q[0]))return 'match1';
 return 'exact';
}
function mq97Partial(mode,key,raw){
 const a=String(raw||'').trim().replace(/\s+/g,''),b=String(key||'');
 if(!/^\d+$/.test(a)||!/^\d+$/.test(b))return 0;
 if(mode==='set'){
  const counts=new Map();for(const x of b)counts.set(x,(counts.get(x)||0)+1);let hit=0;
  for(const x of a)if((counts.get(x)||0)>0){hit++;counts.set(x,counts.get(x)-1);}
  return a.length===b.length&&hit===b.length?2:Math.max(a.length,b.length)-hit===1?1:0;
 }
 const diff=[...b].filter((x,i)=>a[i]!==x).length;
 if(mode==='sequence')return Math.max(0,(diff===0?2:diff<=2?1:0)-(a.length>b.length?1:0));
 if(a.length>b.length)return 0;
 return diff===0?2:diff<=(mode==='match2'?2:1)?1:0;
}
function mq97Short(subject,n,q,raw,correct){
 const max=mq97Max(subject,n),mode=mq97Mode(subject,n,q);
 if(!String(raw??'').trim())return {score:0,max,mode};
 const score=correct?max:mode==='exact'?0:mq97Partial(mode,q[1],raw);
 return {score,max,mode};
}
