'use strict';
// A day's recommended route is a bounded list, not a queue which refills after every answer.
const mqRoutePreviousPlan=intelPlan;
function mqRouteValid(p){return !!p&&Array.isArray(p.items)&&p.items.length<=8&&p.items.every(x=>x&&typeof x.title==='string'&&typeof x.desc==='string'&&x.action&&['warm','world','academy','ws','plus','deep','bio','math','rus','author-paper','exam-review','route'].includes(x.action.type));}
function mqRouteCalendar(){return mq95CalendarDay(day,mq95Config(),mq95Weakness());}
function mqRouteSignature(c){return JSON.stringify([c.kind,c.subjects.map(s=>[s.id,s.minutes])]);}
function mqRouteBuild(c,old){
 const items=[{title:'Основная разминка',desc:'9 заданий · отдельно от основной программы',action:{type:'warm'}}];
 for(const s of c.subjects){
  const existing=(mqRouteValid(old)?old.items:[]).find(x=>x.action.type==='academy'&&x.action.id===s.id);
  const a=chooseStudy(s.id);
  if(existing&&(curriculum[s.id]?.[existing.action.index]?.[2]!=='~'||entry(s.id,existing.action.index)?.last===day||state.days?.[day]?.[s.id]===true))items.push({...existing,desc:'Плановое занятие · '+s.minutes+' мин'});
  else if(a)items.push({title:mq76SubjectLabel(s.id)+' · '+a.q[0],desc:'Плановое занятие · '+s.minutes+' мин',action:{type:'academy',id:s.id,index:a.i}});
 }
 return items;
}
function mqRouteGet(rows,queue,mode){
 const old=state.dailyRoutePlans?.[day]?.[mode],c=mqRouteCalendar(),signature=mqRouteSignature(c);
 if(mqRouteValid(old)&&old.calendarSignature===signature&&!old.items.some(x=>x.action.type==='academy'&&curriculum[x.action.id]?.[x.action.index]?.[2]==='~'&&entry(x.action.id,x.action.index)?.last!==day&&state.days?.[day]?.[x.action.id]!==true))return old.items;
 const items=mqRouteBuild(c,old);
 state.dailyRoutePlans??={};state.dailyRoutePlans[day]??={};
 state.dailyRoutePlans[day][mode]={items,calendarSignature:signature,at:new Date().toISOString()};
 save();return items;
}
function mqRouteAutoDone(a,e){
 if(a.type==='warm')return subjects.every(u=>dailyWarm(u.id).slice(0,3).every(x=>state.warm?.[day]?.[x.key]));
 if(a.type==='rus'&&Number.isInteger(a.index))return e.today.has(['rus','rus',a.mode+':'+a.index].join('|'));
 // Non-exact labs cannot be marked automatically from a different exercise.
 if(a.type==='academy')return state.days?.[day]?.[a.id]===true||mqDayCompleteAction(a,e);
 return mqDayCompleteAction(a,e);
}
function mqRouteManual(a,mode=modeToday()){if(a.type==='academy'&&typeof state.days?.[day]?.[a.id]==='boolean')return state.days[day][a.id];return state.dailyRouteMarks?.[day]?.[mode]?.[JSON.stringify(a)]===true;}
function mqRouteDone(a,e,mode=modeToday()){return mqRouteAutoDone(a,e)||mqRouteManual(a,mode);}
function mqRouteCanMark(a){return ['academy','bio','math','route','author-paper'].includes(a.type)||(a.type==='world'&&!a.key);}
function mqRouteMark(a,mode,value){
 state.dailyRouteMarks??={};state.dailyRouteMarks[day]??={};state.dailyRouteMarks[day][mode]??={};
 state.dailyRouteMarks[day][mode][JSON.stringify(a)]=value;if(a.type==='academy'){state.days[day]??={};state.days[day][a.id]=value;}save();renderQuests();renderStats();intelHome();
}
function mqRouteSnapshot(){
 const p=state.dailyRoutePlans?.[day]?.[modeToday()];return mqRouteValid(p)?p.items:[];
}
intelPlan=function(rows,queue,mode=modeToday()){
 if(mode==='rest'||mq93Active().length)return mqRoutePreviousPlan(rows,queue,mode);
 const items=mqRouteGet(rows,queue,mode),e=mqDayEvidence();
 return items.filter(x=>!mqRouteDone(x.action,e,mode));
};
function mqRouteRenderStatus(){
 const host=$('mqRouteStatus');if(!host)return;
 const mode=modeToday(),items=mqRouteSnapshot(),e=mqDayEvidence(),done=items.filter(x=>mqRouteDone(x.action,e)).length;
 host.hidden=mode==='rest'||mq93Active().length>0;
  $('intelHome').hidden=!host.hidden;
 if(host.hidden)return;
 host.replaceChildren(node('h4','Маршрут дня · '+done+'/'+items.length),node('p',done===items.length?'Все пункты маршрута проработаны или отмечены. Можно закончить учебный день.':'Список зафиксирован на сегодня. После упражнения новые пункты сами не добавляются.','small'));
 for(const item of items){const ok=mqRouteDone(item.action,e),manual=mqRouteManual(item.action),row=node('div',undefined,'mq-route-status-row'),text=node('span',(ok?'✓ ':'○ ')+item.title),controls=node('div',undefined,'row');row.append(text);if(!ok){controls.append(studyButton('Открыть',()=>intelOpen(item.action)));if(mqRouteCanMark(item.action))controls.append(studyButton('Отметить выполнение',()=>mqRouteMark(item.action,mode,true)));}else{controls.append(node('span',manual?'Отмечено вручную':'Проработано','small'));if(manual)controls.append(studyButton('Отменить отметку',()=>mqRouteMark(item.action,mode,false)));}row.append(controls);host.append(row);}
 const reset=studyButton('Пересобрать маршрут',()=>{if(!confirm('Пересобрать рекомендации на сегодня? Уже записанные результаты останутся.'))return;if(state.dailyRoutePlans?.[day])delete state.dailyRoutePlans[day][mode];intelHome();save();});const link=node('a','Весь маршрут и прогресс →');link.href='#intelligence';host.append(reset,link);
}
const mqRouteOldHome=intelHome;
intelHome=function(){mqRouteOldHome();mqRouteRenderStatus();};
const mqRouteOldChanged=intelChanged;
intelChanged=function(){mqRouteOldChanged();if(['','#home','#character'].includes(location.hash))mqRouteRenderStatus();};
if(['','#home','#character'].includes(location.hash))intelHome();
