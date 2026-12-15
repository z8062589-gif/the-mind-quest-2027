
'use strict';
const shellGroups={home:'home',study:'study',quests:'study',academy:'study',boss:'study',workshop:'study',final:'study',admission:'study',journey:'journey',intelligence:'intelligence',more:'more',account:'more',codex:'more',grace:'more',letters:'more'};
const shellNames={home:'Сегодня',study:'Учёба',quests:'Квесты и таймер',academy:'Академия',boss:'Разминка',workshop:'Мастерская',final:'Экзамен',admission:'Поступление',journey:'Мир',intelligence:'Прогресс',more:'Ещё',account:'Профиль',codex:'Кодекс психолога',grace:'Отдых',letters:'Послания'};
let shellView='general';
function shellWorkshop(view=shellView){if(!['general','bio','math','rus'].includes(view))view='general';shellView=view;document.querySelectorAll('[data-workshop-panel]').forEach(p=>p.hidden=p.dataset.workshopPanel!==view);document.querySelectorAll('[data-workshop-view]').forEach(a=>{if(a.dataset.workshopView===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});}
function shellRoute(p,view){const group=shellGroups[p]||'home';document.querySelectorAll('[data-shell-nav]').forEach(a=>{if(a.dataset.shellNav===group)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});const ctx=$('shellContext');ctx.hidden=p===group;const back=$('shellBack');back.href='#'+group;back.textContent='← '+shellNames[group];$('shellCurrent').textContent=shellNames[p]||'';if(p==='workshop')shellWorkshop(view||shellView);}
function initShell(){window.mqShellReady=true;
 for(const id of ['bioLabJump','mathLabJump','rusLabJump'])$(id).onclick=null;
 document.querySelectorAll('[data-workshop-view]').forEach(a=>a.addEventListener('click',()=>shellWorkshop(a.dataset.workshopView)));
 showRoute(false);
}
initShell();
