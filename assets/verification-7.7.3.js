'use strict';
// Preserve all historical IDs. Four confirmed equivalent groups share future practice.
const mq73Aliases=new Map([
 ['mq77-plus-math-1-0','plus:math:1:1'],
 ['mq77-plus-bio-4-1','plus:bio:4:2'],
 ['mq77-plus-bio-9-3','plus:bio:9:1'],
 ['mq77-plus-bio-16-6','plus:bio:16:1']
]);
const mq73Canonical=k=>mq73Aliases.get(k)||k;
function mq73Pool(id,n=null){return plusDeck[id].filter(x=>!mq73Aliases.has(x.key)&&(n===null||x.n===n));}
function mq73Latest(k){const canon=mq73Canonical(k);return plusEvents().filter(e=>mq73Canonical(e.key)===canon).sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0];}
plusAdaptive=function(id,number=null){
 const arr=mq73Pool(id,number),recent=plusEvents().filter(e=>plusFind(e.key)?.id===id&&(number===null||plusFind(e.key)?.n===number)&&e.result!=='hint').sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,6);
 const distinct=new Set(recent.filter(e=>e.result==='ok').map(e=>mq73Canonical(e.key))).size,harder=recent.length>=4&&distinct>=3&&recent.filter(e=>e.result==='ok').length/recent.length>=.8;
 const latest=x=>mq73Latest(x.key),rank=x=>{const e=latest(x);return e?.result==='wrong'||e?.result==='hint'?0:!e?1:2;};
 return arr.slice().sort((x,y)=>rank(x)-rank(y)||(harder?y.level-x.level:x.level-y.level)||String(latest(x)?.at||'').localeCompare(String(latest(y)?.at||''))||x.n-y.n).find(x=>x.key!==mq73Canonical(plusKey))||arr[0];
};
plusDiagKeys=function(id){
 const all=mq73Pool(id),base=all.filter(x=>x.level===2),pool=(base.length>=12?base:all).sort((a,b)=>a.n-b.n||a.key.localeCompare(b.key)),count=Math.min(12,pool.length);
 return Array.from({length:count},(_,i)=>pool[Math.floor(i*(pool.length-1)/Math.max(1,count-1))].key);
};
plusReview=function(){
 const x=mq73Pool(plusId).filter(t=>['wrong','hint'].includes(mq73Latest(t.key)?.result)).sort((a,b)=>String(mq73Latest(a.key).at).localeCompare(String(mq73Latest(b.key).at)))[0];
 plusSetTask(x||plusAdaptive(plusId),'review');if(!x)$('plusStatus').textContent='Нет незакрытых ошибок в дополнительном банке. Новая практика.';
};
const mq73RenderOriginal=plusRender;
plusRender=function(){mq73RenderOriginal();if(plusMode!=='diagnostic')$('plusStatus').textContent+=' · '+mq73Pool(plusId).length+' после группировки дублей';};
$('plusReview').onclick=plusReview;
const mq73Blood=organModels['blood-cells'];
if(mq73Blood){mq73Blood.intro+=' Центральное просветление эритроцита связано с двояковогнутой формой, это не отверстие.';mq73Blood.parts[0].why+=' В центре клетка тоньше, поэтому на мазке видна более светлая область.';mq73Blood.base+='<g fill="#c9908d"><circle cx="76" cy="92" r="13"/><circle cx="232" cy="68" r="13"/><circle cx="72" cy="235" r="13"/></g>';}

// Tighten the mathematical proof without changing the historical task ID.
const mq73Cube=dpDeck.math.find(x=>x.key==='math-14-1');
mq73Cube.steps[0]='Пусть O — точка пересечения AC и BD. Диагонали квадрата перпендикулярны, поэтому BD⊥AC.';
mq73Cube.steps[1]='Проведём через O прямую, параллельную CC₁. Она лежит в плоскости ACC₁ и перпендикулярна основанию, следовательно, BD перпендикулярна ей. Эта прямая и AC пересекаются в O, поэтому BD⊥(ACC₁).';
for(const q of dpDeck.math){q.prompt=q.prompt.replace('отберись корни','отбери корни');q.steps=q.steps.map(s=>s.replace(/ iff /g,' тогда и только тогда, когда '));}

const mq73Nephron=dpDeck.bio.find(x=>x.key==='bio-24-1');
mq73Nephron.prompt=mq73Nephron.prompt.replace('Путь фильтрата: клубочек → капсула','Путь фильтрата после фильтрации в клубочке: капсула');
plusFind('plus:rus:10:1').ex='После русской приставки на согласный начальное и корня меняется на ы; приставка без- пишется с з перед гласным.';
