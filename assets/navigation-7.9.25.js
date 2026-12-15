'use strict';
// Navigation is session-only. No account data, draft IDs or storage keys are changed.
const mq75Names={bio:'Биология',math:'Профмат',rus:'Русский язык'};
const mq75Norm=s=>String(s??'').toLowerCase().replace(/ё/g,'е').trim();
const mq75Match=(text,query)=>mq75Norm(query).split(/\s+/).filter(Boolean).every(w=>mq75Norm(text).includes(w));
let mq75Index=null,mq75Return=null;
function mq75Route(hash){
 if(location.hash!=='#'+hash)history.pushState(null,'','#'+hash);
 showRoute(false);
}
function mq75Scroll(id){const el=$(id);if(el)el.scrollIntoView({block:'start'});}
function mq75Topic(id,code=null){
 mq75Route('academy');openAcademy('info');$('mq74Subject').value=id;
 $('mq75TopicSearch').value='';$('mq74Library').open=true;mq74Render();
 if(code){const el=$('mq75-topic-'+id+'-'+code.replaceAll('.','-'));if(el){el.open=true;el.scrollIntoView({block:'start'});return;}}
 mq75Scroll('mq74Library');
}
function mq75ReturnButtons(){for(const id of ['mq75BackShort','mq75BackDeep'])$(id).hidden=!mq75Return;}
function mq75OpenTask(l,q,developed){
 if(!developed&&plusMode==='diagnostic'){alert('Сначала заверши или останови диагностику.');return;}
 mq75Return={id:l.id,code:l.code};mq75ReturnButtons();
 mq75Route('academy');openAcademy('practice');
 if(developed){dpId=q.id;dpKey=q.key;dpRender();$('deepPractice').open=true;mq75Scroll('deepPractice');}
 else{plusSetTask(q);$('plusPractice').open=true;mq75Scroll('plusPractice');}
}
for(const id of ['mq75BackShort','mq75BackDeep'])$(id).onclick=()=>{if(mq75Return)mq75Topic(mq75Return.id,mq75Return.code);};
mq74Render=function(){
 const id=$('mq74Subject').value,root=$('mq74Lessons'),query=$('mq75TopicSearch').value;
 const lessons=mq74Lessons.filter(x=>x.id===id&&mq75Match(x.code+' '+x.title+' '+x.notes.join(' '),query));
 const supplemental=mq22Supplement.filter(l=>l[0]===id&&mq75Match(l.slice(1,4).join(' '),query));
 root.replaceChildren();
 $('mq75TopicCount').textContent='Найдено тем: '+(lessons.length+supplemental.length);
 for(const l of lessons){
  const el=node('details',undefined,'bio-description');el.id='mq75-topic-'+id+'-'+l.code.replaceAll('.','-');
  el.append(node('summary',l.code+' · '+l.title));for(const note of l.notes)el.append(node('p',note));
  const buttons=node('div',undefined,'row');
  l.tasks.forEach((q,i)=>buttons.append(studyButton('Практика '+(i+1),()=>mq75OpenTask(l,q,false))));
  for(const q of mq74Deep.filter(x=>x.id===id&&x.code===l.code))buttons.append(studyButton('Развёрнутая · '+q.title,()=>mq75OpenTask(l,q,true)));
  el.append(buttons);root.append(el);
 }
 if(supplemental.length){
  root.append(node('h4','Дополнительная теория и самопроверка'));
  root.append(node('p','Эти темы не имеют назначенного номера КИМ в нашем банке; самопроверка не начисляет XP, не меняет статистику и не входит в обязательный маршрут.','small'));
  for(const [sid,code,title,note,...questions] of supplemental){
   const el=node('details',undefined,'bio-description');
   el.id='mq75-topic-'+sid+'-'+code.replaceAll('.','-');el.dataset.supplementCode=code;
   el.append(node('summary',code+' · '+title),node('p',note));
   questions.forEach(([prompt,answer],i)=>{const ex=node('details',undefined,'bio-description');ex.append(node('summary','Самопроверка '+(i+1)+' · '+prompt),node('p',answer));el.append(ex);});
   root.append(el);
  }
 }
 const link=node('a','Кодификатор 2027 · раздел 2');link.href=mq74Sources[id];link.target='_blank';link.rel='noopener';root.append(link);
};
$('mq74Subject').onchange=mq74Render;$('mq75TopicSearch').oninput=mq74Render;
$('mq74Library').ontoggle=()=>{if($('mq74Library').open&&!$('mq74Lessons').children.length)mq74Render();};
function mq75OpenBase(id,n){mq75Route('academy');openAcademy('info');$('thSubject').value=id;$('thSearch').value='';$('theoryLibrary').open=true;thRender();const el=$('th-'+id+'-'+n);if(el){el.open=true;el.scrollIntoView({block:'start'});}}
function mq75OpenAtlas(key){
 mq75Route('workshop-bio');bioTab('anatomy');
 const group=organGroup(key),target=group==='anatomy'?'heart':group;
 const btn=document.querySelector('[data-atlas-jump="'+target+'"]');
 if(!btn)return;btn.click();
 const select=$('organSelect');if(!Array.from(select.options).some(o=>o.value===key))return;
 select.value=key;select.dispatchEvent(new Event('change'));mq75Scroll('organConstructor');
}
function mq75BuildIndex(){
 if(mq75Index)return mq75Index;
 const rows=[];
 for(const l of mq74Lessons)rows.push({kind:'topic',id:l.id,title:l.title,meta:'Тема · код '+l.code,search:l.code+' '+l.title+' '+l.notes.join(' '),open:()=>mq75Topic(l.id,l.code)});
 for(const [id,code,title,note] of mq22Supplement)rows.push({kind:'topic',id,title,meta:'Самопроверка · код '+code,search:code+' '+title+' '+note,open:()=>mq75Topic(id,code)});
 for(const [id,items] of Object.entries(curriculum))items.forEach((x,i)=>rows.push({kind:'base',id,title:x[0],meta:'Справочник · № '+(i+1),search:x[0]+' '+thNotes[id][i]+' № '+(i+1),open:()=>mq75OpenBase(id,i+1)}));
 for(const [key,m] of Object.entries(organModels))rows.push({kind:'atlas',id:'bio',title:m.title,meta:'Интерактивный атлас',search:m.title+' '+m.parts.map(p=>p.name).join(' '),open:()=>mq75OpenAtlas(key)});
 mq75Index=rows;return rows;
}
function mq75Find(q,id='all'){
 if(!mq75Norm(q))return [];
 const query=mq75Norm(q);
 return mq75BuildIndex().filter(r=>(id==='all'||r.id===id)&&mq75Match(r.search,q)).map(r=>({r,score:mq75Norm(r.title)===query?0:mq75Norm(r.title).includes(query)?1:r.kind==='topic'?2:3})).sort((a,b)=>a.score-b.score).map(x=>x.r);
}
function mq75Search(){
 const q=$('mq75Search').value,root=$('mq75Results');root.replaceChildren();
 if(!mq75Norm(q)){$('mq75SearchStatus').textContent='Напиши тему, орган или код кодификатора.';return;}
 const results=mq75Find(q,$('mq75SearchSubject').value);
 $('mq75SearchStatus').textContent=results.length?'Найдено: '+results.length+(results.length>12?' · показаны первые 12':''):'Ничего не найдено. Попробуй другое слово.';
 for(const r of results.slice(0,12)){
  const b=studyButton(r.title,r.open);b.className='mq75-result';b.append(node('small',mq75Names[r.id]+' · '+r.meta));root.append(b);
 }
}
$('mq75Search').oninput=mq75Search;$('mq75SearchSubject').onchange=mq75Search;
$('mq75SearchClear').onclick=()=>{$('mq75Search').value='';mq75Search();$('mq75Search').focus();};
for(const id of ['bio','math','rus'])$('mq75Topics-'+id).onclick=()=>mq75Topic(id);
// Update simulation initialization only after the actual route and tab visibility have settled.
const mq75RouteOriginal=showRoute;
showRoute=function(scroll=true){mq75RouteOriginal(scroll);mq75InitVisible();};
document.addEventListener('click',e=>{if(e.target.closest?.('[data-math-extra],[data-ml-mode],[data-bio-extra],#bioCellTab,#bioGeneTab,[data-workshop-view]'))mq75InitVisible();});
mq75InitVisible();
