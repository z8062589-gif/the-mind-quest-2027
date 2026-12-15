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
function mqRelicCard(r,eligible,owned){
 const card=node('article',undefined,'mq-relic-card'),head=node('div',undefined,'mq-relic-heading'),icon=node('span',r.glyph,'mq-relic-glyph'),info=node('div');
 icon.setAttribute('aria-hidden','true');
 info.append(node('h4',r.name),node('p',owned?'В коллекции':eligible?'Доступен к получению':'Уровень '+r.level,'small'));
 head.append(icon,info);card.append(head);
 if(!eligible&&!owned){card.classList.add('mq-relic-locked');return card;}
 card.append(node('p',r.lore,'mq-relic-lore'));
 const bonus=node('details');bonus.append(node('summary','Секрет артефакта'),node('p',r.gift,'small'));card.append(bonus);
 if(owned){
  const active=state.relics?.equipped===r.id;
  card.append(node('p','Титул: '+r.title,'small'),studyButton(active?'Снять титул':'Носить титул',()=>mqRelicEquip(active?'':r.id)));
 }else card.append(studyButton('Забрать артефакт',()=>mqRelicTake(r.id)));
 return card;
}
function mqRelicRender(){
 const root=$('mqRelicCollection');if(!root)return;
 const level=mqRelicLevel(),catalog=mqRelicCatalog(),owned=catalog.filter(r=>mqRelicOwned(state,r.id)),next=mqRelics.find(r=>r.level>level&&!mqRelicOwned(state,r.id)),ready=mqRelics.filter(r=>r.level<=level&&!mqRelicOwned(state,r.id));
 const eq=owned.find(r=>r.id===state.relics?.equipped),label=$('mqRelicTitle');
 label.hidden=!eq;label.textContent=eq?eq.glyph+' '+eq.title:'';
 $('mqRelicSummary').textContent='Артефакты · '+owned.length+'/'+catalog.length+(ready.length?' · доступно '+ready.length:next?' · следующий на '+next.level+' уровне':'');
 const world=$('mqRelicWorldSummary');if(world)world.textContent=owned.length+' из '+catalog.length+' новых артефактов в коллекции · '+(ready.length?'доступно за уровень: '+ready.length:next?'следующий артефакт — уровень '+next.level:'все награды за уровень доступны');
 if(!$('homeCharacterDetails').open||!root.open)return;
 const m=mqRelicEvidence(),levels=$('mqRelicLevels'),quests=$('mqRelicQuests');levels.replaceChildren();quests.replaceChildren();
 for(const r of mqRelics)levels.append(mqRelicCard(r,level>=r.level,mqRelicOwned(state,r.id)));
 for(const q of mqLevelQuests){
  const id=mqRewardId(q),r=catalog.find(x=>x.id===id),has=mqRelicOwned(state,id),unlocked=level>=q.level||has,value=Math.min(q.goal,m[q.metric]||0);
  const c=node('article',undefined,'mq-level-quest');c.append(node('h4',q.name),node('p','Уровень '+q.level+' · награда: '+r.name,'small'));
  if(!unlocked){c.append(node('p','Испытание ещё закрыто.','small'));quests.append(c);continue;}
  c.append(node('p',q.desc,'small'));
  const progress=node('p',has?'Испытание пройдено · награда сохранена':value+' / '+q.goal+' '+q.unit,'small'),bar=node('div',undefined,'bar'),fill=node('span');
  bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',q.name);bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(q.goal));bar.setAttribute('aria-valuenow',String(has?q.goal:value));fill.style.width=(has?1:value/q.goal)*100+'%';bar.append(fill);c.append(progress,bar);
  if(has||value>=q.goal)c.append(mqRelicCard(r,true,has));
  else if(modeToday()==='rest'&&q.metric!=='rest')c.append(node('p','Сегодня можно отдохнуть. Испытание останется доступным.','small'));
  else c.append(studyButton('Перейти к практике',()=>{mq75Route(q.route);if(q.route==='home')$('dailyDashboard').scrollIntoView({block:'start'});if(q.route==='boss'&&['bio','math','rus'].includes(q.metric))selectQuiz(q.metric);}));
  quests.append(c);
 }
}
const mqRelicOldStats=renderStats;
renderStats=function(){mqRelicOldStats();mqRelicRender();};
const mqRelicOldIntelChanged=intelChanged;
intelChanged=function(){mqRelicOldIntelChanged();if(!$('homeCharacterProgress')?.closest('[hidden]'))mqRelicRender();};
$('mqRelicCollection').addEventListener('toggle',mqRelicRender);
$('homeCharacterDetails').addEventListener('toggle',mqRelicRender);
function mqRelicOpen(){
 mq75Route('home');
 $('homeCharacterDetails').open=true;$('mqRelicCollection').open=true;mqRelicRender();
 $('mqRelicCollection').scrollIntoView({block:'start'});
}
$('mqRelicWorldOpen').onclick=mqRelicOpen;
mqRelicRender();
