'use strict';
// UI-only changes. No state or cloud writes, no new storage keys.
function mq29CurrentHeading(){
 const pages=[...document.querySelectorAll('section[data-page]')].filter(s=>!s.hidden&&s.getClientRects().length);
 const page=pages[0];return page?.querySelector('h2,h1')||page||null;
}
for(const section of document.querySelectorAll('section[data-page]')){
 const heading=section.querySelector('h2,h1');
 if(heading){if(!heading.id)heading.id='mq29-heading-'+section.id;heading.tabIndex=-1;heading.classList.add('mq29-route-heading');if(!section.hasAttribute('aria-label')&&!section.hasAttribute('aria-labelledby'))section.setAttribute('aria-labelledby',heading.id);}
}
function mq29FocusContent(){
 const heading=mq29CurrentHeading();if(!heading)return false;
 if(!heading.hasAttribute('tabindex'))heading.tabIndex=-1;
 heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'instant'});return document.activeElement===heading;
}
$('mq29Skip').onclick=mq29FocusContent;
// Keyboard activation of main navigation: move focus to the new heading rather than the old dock.
// Pointer activation keeps the existing navigation and scrolling behavior.
document.querySelectorAll('[data-shell-nav]').forEach(a=>{
 const activate=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented)return;e.preventDefault();mq75Route(a.dataset.shellNav);mq29FocusContent();};
 a.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.repeat)activate(e);});
 a.addEventListener('click',e=>{if(e.detail===0)activate(e);});
});
$('mq29ContinueStudy').onclick=()=>{mq75Route('home');$('homeContinue').click();};
// Reuse the new reference cards in the existing global search. Do not duplicate the underlying content.
function mq29OpenTheory(r){
 mq75Route('academy');openAcademy('info');$('thSubject').value=r[0];$('thSearch').value=mq28TheoryTitle(r);$('theoryLibrary').open=true;thRender();
 const el=[...$('thBlocks').querySelectorAll('details')].find(x=>x.querySelector('summary')?.textContent===mq28TheoryTitle(r));
 if(!el)return;el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary')?.focus({preventScroll:true});
}
const mq29PriorIndex=mq75BuildIndex;
let mq29IndexSource=null,mq29Index=null;
mq75BuildIndex=function(){
 const base=mq29PriorIndex();
 if(base!==mq29IndexSource){
  mq29IndexSource=base;
  mq29Index=[...base,...mq28Theory.map(r=>({kind:'theory',id:r[0],title:r[2],meta:'Справочник · код '+r[1],search:mq28TheoryTitle(r)+' '+r[3],open:()=>mq29OpenTheory(r)}))];
 }
 return mq29Index;
};
// Coalesce rapid search input within one animation frame. Explicit selection/clear still works immediately.
function mq29Coalesce(fn){let frame=0;return ()=>{if(frame)return;frame=requestAnimationFrame(()=>{frame=0;fn();});};}
$('mq75Search').oninput=mq29Coalesce(mq75Search);
$('thSearch').oninput=mq29Coalesce(thRender);
$('mq75TopicSearch').oninput=mq29Coalesce(mq74Render);
