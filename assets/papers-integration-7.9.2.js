'use strict';
// Preserve the original A keys; B/C are separate autosaved author practices.
for(const v of ['B','C']){
 const b=mq92Bio[v],r=mq92Rus[v];
 r.short[25][3]=false; // one sentence number, not a set of digits
 mq80Papers['bio-'+v]={id:'bio',variant:v,short:b.short,deep:b.deep,root:'mq79BioContent',panel:'mq79BioTrial'};
 mq80Papers['rus-'+v]={id:'rus',variant:v,short:r.short,deep:[r.essay],texts:r.texts,root:'mq79RusContent',panel:'mq79RusTrial'};
 for(let i=22;i<26;i++){
  const [prompt,ans,ex,unordered]=r.short[i],q={id:'rus',n:i+1,key:'mq92-reading-'+v+'-'+(i+1),level:3,p:r.texts[1]+'\n\n'+prompt,ans,ex,unordered:i!==25&&!!unordered};
  if(plusByKey.has(q.key))throw Error('Duplicate '+q.key);plusDeck.rus.push(q);plusByKey.set(q.key,q);
 }
}
mq79Build=function(id){
 const v=$('mq92Variant-'+id)?.value;
 return mq80Render(id+'-'+(['A','B','C'].includes(v)?v:'A'));
};
for(const id of ['bio','rus'])$('mq92Variant-'+id).onchange=()=>mq79Build(id);
const mq92EssayStart=rlEssays.length,mq92EssaySources=[
 {title:'Умение слушать',text:mq92Rus.B.texts[1],problem:'Почему важно уметь слушать других людей?',analysis:mq92Rus.B.essay[2]},
 {title:'Ответственное творчество',text:mq92Rus.C.texts[1],problem:'Почему при создании нового важно сохранять ценное из уже существующего?',analysis:mq92Rus.C.essay[2]}
];
rlEssays.push(...mq92EssaySources.map(({title,text,problem})=>({title,text,problem})));
const mq92OldEssay=rlRenderEssay;
rlRenderEssay=function(){
 mq92OldEssay();const e=mq92EssaySources[rlEssayIndex-mq92EssayStart];if(!e)return;
 const panel=$('mq78EssayGuide'),body=$('mq78EssayGuideBody');panel.open=false;panel.hidden=false;body.replaceChildren(...e.analysis.map(t=>node('p',t)));
};
if(window.mqRusReady){const sel=$('rlEssaySource');for(let i=mq92EssayStart;i<rlEssays.length;i++){const o=node('option',rlEssays[i].title);o.value=String(i);sel.append(o);}}
const mq92PreviousPlusAnswer=plusAnswerOk;
plusAnswerOk=function(q,raw){return q.key.startsWith('mq92-reading-')?mq79Answer(raw,q.ans,q.unordered):mq92PreviousPlusAnswer(q,raw);};
dpCoverage();mq80ResumeRender();
