'use strict';
function mqRelicLevel(){return 1+Math.floor(total()/100);}
function mqRelicEvidence(){return mqRelicMetrics(state,intelEvents(),day,e=>e.src==='warm'?mq98WarmCanonical(e.key):e.src==='plus'?mq73Canonical(e.key):e.key);}
function mqRelicTake(id){
 if(!mqRelicClaim(state,id,mqRelicLevel(),mqRelicEvidence()))return;
 save();mqRelicRender();$('mqRelicNotice').textContent='Получен артефакт: '+mqRelicCatalog().find(r=>r.id===id).name+'.';
}
function mqRelicEquip(id){
 if(id&&!mqRelicOwned(state,id))return;
 state.relics??={};state.relics.equipped=id;save();mqRelicRender();
}
let mqRelicTab='levels',mqRelicFilter='all',mqRelicSelected=null;
function mqPathRelics(){return relicData().map(([glyph,name,desc,n,target],i)=>({id:'path-'+i,glyph,name,desc,n,target,path:true}));}
function mqRelicAll(){return [...mqRelicCatalog(),...mqPathRelics()];}
function mqRelicHas(r){return r.path?r.n>=r.target:mqRelicOwned(state,r.id);}
function mqRelicReady(r,level,m){return !r.path&&mqRelicEligible(r.id,level,m);}
function mqRelicCard(r,eligible,owned){
 const card=node('article',undefined,'mq-relic-card mq-relic-tile'),b=studyButton('',()=>{mqRelicSelected=r.id;mqRelicRenderDetail();$('mqRelicDetail').scrollIntoView({block:'nearest'});});
 b.className='mq-relic-tile-button';b.setAttribute('aria-label',r.name+' · '+(owned?'Получен':eligible?'Доступен':r.path?Math.min(r.n,r.target)+' / '+r.target:'Уровень '+r.level));b.setAttribute('aria-pressed',String(mqRelicSelected===r.id));
 const icon=node('span',r.glyph,'mq-relic-glyph');icon.setAttribute('aria-hidden','true');
 b.append(icon,node('strong',r.name),node('span',owned?'Получен':eligible?'Забрать':r.path?Math.min(r.n,r.target)+' / '+r.target:'Ур. '+r.level,'mq-relic-status'));
 card.classList.toggle('mq-relic-locked',!eligible&&!owned);card.classList.toggle('mq-relic-ready',eligible&&!owned);card.append(b);return card;
}
function mqRelicRenderDetail(){
 const root=$('mqRelicDetail'),r=mqRelicAll().find(r=>r.id===mqRelicSelected);root.replaceChildren();root.hidden=!r;if(!r)return;
 const q=mqLevelQuests.find(q=>mqRewardId(q)===r.id),level=mqRelicLevel(),m=mqRelicEvidence(),owned=mqRelicHas(r),ready=mqRelicReady(r,level,m);
 const head=node('div',undefined,'mq-relic-heading'),icon=node('span',r.glyph,'mq-relic-glyph'),info=node('div');icon.setAttribute('aria-hidden','true');info.append(node('h4',r.name),node('p',owned?'В коллекции':ready?'Доступен':r.path?'В процессе':'Уровень '+r.level,'small'));head.append(icon,info,studyButton('Закрыть',()=>{mqRelicSelected=null;mqRelicRender();}));root.append(head);
 if(r.path){root.append(node('p',r.desc),node('p',Math.min(r.n,r.target)+' / '+r.target+' · '+(owned?'Получен автоматически':'Условие ещё не выполнено'),'small'));return;}
 if(q){root.append(node('p',q.name+' · '+q.desc,'small'),node('p',Math.min(q.goal,m[q.metric]||0)+' / '+q.goal+' '+q.unit,'small'));}
 if(!owned&&!ready){if(q&&level>=q.level&&modeToday()!=='rest')root.append(studyButton('Перейти к практике',()=>{mq75Route(q.route);if(q.route==='boss'&&['bio','math','rus'].includes(q.metric))selectQuiz(q.metric);}));return;}
 root.append(node('p',r.lore,'mq-relic-lore'),node('p','Секрет: '+r.gift,'small'));
 if(owned){const active=state.relics?.equipped===r.id;root.append(node('p','Титул: '+r.title,'small'),studyButton(active?'Снять титул':'Носить титул',()=>mqRelicEquip(active?'':r.id)));}
 else root.append(studyButton('Забрать артефакт',()=>mqRelicTake(r.id)));
}
function mqRelicRender(){
 const root=$('mqRelicCollection');if(!root)return;
 const level=mqRelicLevel(),catalog=mqRelicAll(),owned=catalog.filter(mqRelicHas),next=mqRelics.find(r=>r.level>level&&!mqRelicOwned(state,r.id)),ready=mqRelics.filter(r=>r.level<=level&&!mqRelicOwned(state,r.id));
 const eq=owned.find(r=>r.id===state.relics?.equipped),label=$('mqRelicTitle');label.hidden=!eq;label.textContent=eq?eq.glyph+' '+eq.title:'';
 $('mqRelicSummary').textContent='Артефакты · '+owned.length+'/'+catalog.length+(ready.length?' · доступно '+ready.length:next?' · следующий на '+next.level+' уровне':'');
 const world=$('mqRelicWorldSummary');if(world)world.textContent=owned.length+' из '+catalog.length+' артефактов в коллекции · '+(ready.length?'доступно за уровень: '+ready.length:next?'следующий артефакт — уровень '+next.level:'все награды за уровень доступны');
 if(!$('homeCharacterDetails').open)return;
 const m=mqRelicEvidence(),levels=$('mqRelicLevels'),quests=$('mqRelicQuests'),path=$('journeyRelics');
 const allReady=catalog.filter(r=>!mqRelicHas(r)&&mqRelicReady(r,level,m));
 $('mqRelicCounts').textContent=owned.length+' / '+catalog.length+' получено · '+allReady.length+' можно забрать';
 for(const b of root.querySelectorAll('[data-relic-tab]')){const active=b.dataset.relicTab===mqRelicTab;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));}
 $('mqRelicFilter').value=mqRelicFilter;levels.hidden=mqRelicTab!=='levels';quests.hidden=mqRelicTab!=='quests';path.hidden=mqRelicTab!=='path';
 levels.replaceChildren();quests.replaceChildren();path.replaceChildren();
 const pass=r=>mqRelicFilter==='all'||(mqRelicFilter==='ready'&&!mqRelicHas(r)&&mqRelicReady(r,level,m))||(mqRelicFilter==='owned'&&mqRelicHas(r));
 for(const r of mqRelics.filter(pass))levels.append(mqRelicCard(r,level>=r.level,mqRelicOwned(state,r.id)));
 for(const q of mqLevelQuests){
  const r=catalog.find(x=>x.id===mqRewardId(q));if(!pass(r))continue;
  const has=mqRelicOwned(state,r.id),ready=mqRelicEligible(r.id,level,m),unlocked=level>=q.level||has,value=Math.min(q.goal,m[q.metric]||0),c=node('article',undefined,'mq-level-quest');
  const b=studyButton('',()=>{mqRelicSelected=r.id;mqRelicRenderDetail();$('mqRelicDetail').scrollIntoView({block:'nearest'});});b.className='mq-quest-tile';b.append(node('span',r.glyph,'mq-relic-glyph'),node('strong',q.name),node('span',has?'Получен':ready?'Забрать':unlocked?value+' / '+q.goal:'Ур. '+q.level,'mq-relic-status'));c.append(b);
  if(unlocked){const bar=node('div',undefined,'bar'),fill=node('span');fill.style.width=(has?1:value/q.goal)*100+'%';bar.append(fill);c.append(bar);}
  quests.append(c);
 }
 for(const r of catalog.filter(r=>r.path&&pass(r)))path.append(mqRelicCard(r,false,mqRelicHas(r)));
 const visible=mqRelicTab==='levels'?levels:mqRelicTab==='quests'?quests:path;if(!visible.children.length)visible.append(node('p','Нет наград с таким статусом.','small'));
 mqRelicRenderDetail();
}
for(const b of $('mqRelicCollection').querySelectorAll('[data-relic-tab]'))b.onclick=()=>{mqRelicTab=b.dataset.relicTab;mqRelicSelected=null;mqRelicRender();};
$('mqRelicFilter').onchange=()=>{mqRelicFilter=$('mqRelicFilter').value;mqRelicSelected=null;mqRelicRender();};
const mqRelicOldStats=renderStats;
renderStats=function(){mqRelicOldStats();mqRelicRender();};
const mqRelicOldIntelChanged=intelChanged;
intelChanged=function(){mqRelicOldIntelChanged();if(!$('homeCharacterProgress')?.closest('[hidden]'))mqRelicRender();};
$('homeCharacterDetails').addEventListener('toggle',mqRelicRender);
function mqRelicOpen(){
 mq75Route('home');
 $('homeCharacterDetails').open=true;mqRelicRender();
 $('mqRelicCollection').scrollIntoView({block:'start'});
}
$('mqRelicWorldOpen').onclick=mqRelicOpen;
mqRelicRender();
