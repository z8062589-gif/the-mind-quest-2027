'use strict';
const fs=require('node:fs'),path=require('node:path'),https=require('node:https'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
async function main(){
 let partialDeploy=false,partialDeployReads=0;
 const server=https.createServer({key:fs.readFileSync(process.env.MQ_TEST_KEY),cert:fs.readFileSync(process.env.MQ_TEST_CERT)},(req,res)=>{
  try{const u=new URL(req.url,'https://localhost'),rel=decodeURIComponent(u.pathname).replace(/^\/+/,'')||'index.html',p=path.resolve(root,rel);if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error('not found');res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});if(partialDeploy&&rel==='index.html'){partialDeployReads++;res.end(fs.readFileSync(p,'utf8').replace(/id="appVersion">[^<]+<\/span>/,'id="appVersion">synthetic-next-release</span>').replace(/<script src="\.\/assets\/app-[^"]+"><\/script>/,'<script src="./assets/synthetic-missing-release.js"></script>'));return;}fs.createReadStream(p).pipe(res);}
  catch{res.writeHead(404);res.end('Not found');}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--ignore-certificate-errors']});
  const context=await browser.newContext({ignoreHTTPSErrors:true,acceptDownloads:true}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const base='https://127.0.0.1:'+server.address().port+'/';
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof mq81Detail==='function'&&typeof mq80Refresh==='function');
  const version=await page.locator('#appVersion').textContent();
  console.log('Release',version);
  // Real DOM: settled idle timer ticks should not replace unchanged text or attributes.
  const idleTicks=await page.evaluate(()=>{
   renderTimer();dayRefresh();
   const nodes=[...['timerFace','miniTimer','timerLabel','timerStart','timerSummary','homeWarm'].map(id=>document.getElementById(id)),...document.querySelectorAll('[data-timer]')];
   const observer=new MutationObserver(()=>{});
   for(const node of nodes)observer.observe(node,{attributes:true,childList:true,characterData:true,subtree:true});
   dayRefresh();dayRefresh();
   const mutations=observer.takeRecords().length;observer.disconnect();return mutations;
  });
  assert.equal(idleTicks,0,'unchanged idle timer/home updates must leave real DOM intact');
  console.log('Idle timer and warm-up label avoid redundant DOM changes PASS');
  // Character progress must be visible without expanding achievements.
  await page.evaluate(()=>{location.hash='home';showRoute(false);});
  await page.locator('#homeCharacterProgress').waitFor({state:'visible'});
  assert.equal(await page.locator('#homeCharacterDetails').evaluate(el=>el.open),false);
  for(const id of ['level','rank','xp','next','xpbar'])assert.ok(await page.locator('#'+id).isVisible()||id==='xpbar');
  const character=await page.evaluate(()=>{
   const original=state;
   try{
    state=JSON.parse(JSON.stringify(original));state.days={[day]:{bio:true,math:true}};state.answered=Object.fromEntries(warmBank('bio').slice(0,5).map(q=>[q.key,true]));state.rest={[day]:true};
    renderStats();return {xp:$('xp').textContent,level:$('level').textContent,rank:$('rank').textContent,next:$('next').textContent,bar:$('xpbar').style.width,count:$('count').textContent,collapsed:!$('homeCharacterDetails').open};
   }finally{state=original;renderStats();save(false);}
  });
  assert.deepEqual(character,{xp:'125',level:'2',rank:'Хранитель искры',next:'75 XP до нового уровня',bar:'25%',count:'2',collapsed:true});
  await page.locator('#homeCharacterDetails > summary').click();assert.ok(await page.locator('#achievements').isVisible());
  await page.locator('#homeCharacterDetails > summary').click();
  console.log('Visible home level, XP and expandable achievements PASS');
  // Reward collection and finite world-topic route.
  const snapshot=await page.evaluate(()=>JSON.stringify(state));
  await page.evaluate(()=>{state.days={[day]:{bio:true,math:true}};state.answered=Object.fromEntries(warmBank('bio').slice(0,20).map(q=>[q.key,true]));renderStats();});
  await page.locator('#homeCharacterDetails > summary').first().click();
  assert.equal(await page.locator('#mqRelicLevels .mq-relic-card').count(),12);
  assert.equal(await page.locator('#mqRelicQuests .mq-level-quest').count(),10);
  await page.locator('[data-relic-tab="path"]').click();
  assert.equal(await page.locator('#journeyRelics .mq-relic-card').count(),10);
  assert.ok(await page.locator('#journeyRelics').isVisible());
  assert.ok(await page.locator('#mqRelicLevels').isHidden());
  await page.locator('#journeyRelics .mq-relic-tile-button').first().click();
  assert.match(await page.locator('#mqRelicDetail').textContent(),/Первая искра/);
  await page.locator('[data-relic-tab="levels"]').click();

  const oldXp=await page.evaluate(()=>total());
  await page.locator('#mqRelicLevels .mq-relic-tile-button').first().click();
  await page.locator('#mqRelicDetail').getByRole('button',{name:'Забрать артефакт'}).click();
  assert.equal(await page.evaluate(()=>state.relics.earned.ember),true);
  await page.locator('#mqRelicDetail').getByRole('button',{name:'Носить титул'}).click();
  assert.match(await page.locator('#mqRelicTitle').textContent(),/Носитель искры/);
  assert.equal(await page.evaluate(()=>total()),oldXp);
  await page.locator('#mqRelicFilter').selectOption('owned');
  assert.equal(await page.locator('#mqRelicLevels .mq-relic-card').count(),1);
  await page.locator('#mqRelicFilter').selectOption('all');
  await page.locator('[data-relic-tab="quests"]').click();
  assert.ok(await page.locator('#mqRelicLevels').isHidden());
  assert.ok(await page.locator('#mqRelicQuests').isVisible());
  await page.locator('[data-relic-tab="levels"]').click();

  await page.evaluate(()=>{mq75Route('journey');openTopic('bio','Ботаника и зоология');});
  const result=await page.evaluate(()=>{
   const ss=mqWorldSession,seen=[];if(!ss||!ss.keys.length)throw Error('Missing botany topic');
   for(let i=0;i<ss.keys.length;i++){
    const el=$('journeyTopicPractice');if(el.querySelector('h3')?.textContent.includes('завершена')||el.querySelector('h3')?.textContent.includes('пройдена'))break;
    const k=ss.keys.find(k=>!ss.visited.has(k)&&(!mqWorldToday(ss.id).has(k)||ss.force));if(!k)break;seen.push(k);
    const q=warmBank(ss.id).find(x=>x.key===k);journeyAttempt(ss.id,q,'ok');ss.visited.add(k);mqWorldDraw();
   }
   return {unique:new Set(seen).size===seen.length,count:seen.length,total:ss.keys.length,finished:$('journeyTopicPractice').textContent.includes('Тема пройдена на сегодня')};
  });
  assert.ok(result.unique&&result.count===result.total&&result.finished);
  await page.evaluate(()=>{mq75Route('home');mqDayRender();});
  assert.match(await page.locator('#mqDayProgress').textContent(),/Биология: [1-9]\d* проработано/);
  assert.match(await page.locator('#homeFocus').locator('..').textContent(),/Фокус по таймеру/);
  await page.locator('#mqDayProgress').getByText('Разбор ошибок выполнен',{exact:true}).click();
  assert.equal(await page.evaluate(()=>state.days[day].reflection),true);
  assert.match(await page.locator('#mqDayProgress').textContent(),/разбор отмечен вручную/);

  page.once('dialog',d=>d.accept());await page.locator('#mqDayProgress').getByRole('button',{name:'Завершить учебный день'}).click();
  assert.equal(await page.evaluate(()=>state.dayFinished[day]),true);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof mqDayRender==='function');
  assert.match(await page.locator('#mqDayProgress').textContent(),/Учебный день завершён/);
  assert.equal(await page.evaluate(()=>state.relics.earned.ember),true);
  await page.evaluate(raw=>{state=JSON.parse(raw);warmIndexSource=null;save(false);refreshAfterCloud();},snapshot);
  console.log('Relic claims, cosmetic title, finite botany topic and saved day completion PASS');
  await page.evaluate(()=>mq75Route('journey'));
  assert.match(await page.locator('#mqRelicWorldSummary').textContent(),/из 32 артефактов/);
  await page.locator('#mqRelicWorldOpen').click();
  assert.equal(await page.evaluate(()=>location.hash),'#home');
  assert.ok(await page.locator('#mqRelicCollection').isVisible());
  assert.equal(await page.locator('#mqRelicLevels .mq-relic-card').count(),12);
  await page.locator('#homeCharacterDetails > summary').click();
  console.log('World artifacts shortcut to new collection PASS');
  const errorProgress=await page.evaluate(()=>{
   const origin='2026-10-01',events=[{day:origin,result:'wrong'},{day:origin,result:'ok'}],out=[];
   out.push(mqErrorProgress(events,origin));
   let date=origin;
   for(const n of [1,3,7,14,30]){date=mq95Day(date,n);events.push({day:date,result:'ok'});out.push(mqErrorProgress(events,date));}
   events.push({day:mq95Day(date,1),result:'hint'});out.push(mqErrorProgress(events,mq95Day(date,1)));return out;
  });
  assert.equal(errorProgress[0].stage,0);assert.equal(errorProgress[0].corrected,true);
  assert.deepEqual(errorProgress.slice(1,6).map(x=>x.stage),[1,2,3,4,5]);
  assert.equal(errorProgress[5].status,'mastered');assert.equal(errorProgress[6].stage,0);
  const oldErrorState=await page.evaluate(()=>JSON.stringify(state));
  await page.evaluate(()=>{
   const q=mq98WarmPool('bio')[0];state.warmAttempts??={};state.warmAttempts['mq-test-error']={subject:'bio',question:q.key,day:mq95Day(day,-1),result:'wrong'};warmIndexSource=null;mqErrorRender();
  });
  await page.locator('#mqErrorHomeOpen').click();
  assert.equal(await page.evaluate(()=>location.hash),'#intelligence');
  assert.ok(await page.locator('#mqErrorRows .mq-error-row').count()>0);
  assert.match(await page.locator('#mqErrorRows').textContent(),/0\/5 чистых повторений/);
  await page.locator('[data-error-filter="mastered"]').click();
  await page.locator('[data-error-filter="due"]').click();
  await page.evaluate(raw=>{state=JSON.parse(raw);warmIndexSource=null;save(false);refreshAfterCloud();},oldErrorState);
  console.log('Compact relic filters and error journal stages, reset and navigation PASS');
  const routeTest=await page.evaluate(()=>{
   const old=state;try{
    state=JSON.parse(JSON.stringify(state));state.dailyRoutePlans={};state.dailyRouteMarks={};state.modes[day]='light';state.days[day]={};state.warm??={};state.warm[day]={};for(const u of subjects)for(const x of dailyWarm(u.id).slice(0,3))state.warm[day][x.key]=true;
    const c=mqRouteCalendar(),first=intelPlan([],[],'light'),saved=state.dailyRoutePlans[day].light.items;
    const matches=JSON.stringify(saved.filter(x=>x.action.type==='academy').map(x=>x.action.id))===JSON.stringify(c.subjects.map(x=>x.id));
    const a=plusDeck.bio.find(q=>q.level===2);state.plusEvents={old:{key:a.key,result:'wrong',day:mq95Day(day,-1)},today:{key:a.key,result:'ok',day}};plusEventSource=null;
    const evidence=mqDayEvidence(),second=intelPlan([],[],'light');
    const unchanged=JSON.stringify(first)===JSON.stringify(second);
    for(const s of c.subjects)state.days[day][s.id]=true;
    const finished=intelPlan([],[],'light').length===0;
    return {matches,unchanged,finished,review:evidence.reviewed===1,practice:evidence.practiceSubjects.every(x=>x.attempted===0),today:evidence.today.size===1};
   }finally{state=old;plusEventSource=null;warmIndexSource=null;save(false);refreshAfterCloud();}
  });assert.deepEqual(routeTest,{matches:true,unchanged:true,finished:true,review:true,practice:true,today:true});
  const journalTest=await page.evaluate(()=>{
   const old=state;try{
    state=JSON.parse(JSON.stringify(state));state.plusEvents={};plusEventSource=null;
    const q=plusDeck.bio.find(x=>x.level===2),k=q.key;
    state.plusEvents.err={key:k,result:'wrong',day:mq95Day(day,-1),at:mq95Day(day,-1)+'T12:00:00Z'};plusEventSource=null;
    const due=intelQueue(intelEvents()).some(x=>x.action?.key===k&&x.due===day);
    state.plusEvents.ok={key:k,result:'ok',day,at:day+'T12:00:00Z'};plusEventSource=null;
    const r=mqErrorRows().find(x=>x.key===k),waiting=!intelQueue(intelEvents()).some(x=>x.action?.type==='plus'&&x.action.key===k);
    const ws=wsItems('bio','match')[0],russian=rlDeck.punct[0];
    const events=[{src:'ws',id:'bio',topic:ws.q[0],key:ws.key,day:mq95Day(day,-1),result:'wrong',self:false,action:{type:'ws',id:'bio',mode:'match',index:Number(ws.key.split(':').at(-1))}},{src:'rus',id:'rus',topic:russian[0],key:'punct:0',day:mq95Day(day,-1),result:'wrong',self:false,action:{type:'rus',mode:'punct',index:0}}];
    const more=mqErrorRows(events);
    return {due,waiting,stage:r?.stage,next:r?.due===mq95Day(day,3),extra:more.length};
   }finally{state=old;plusEventSource=null;warmIndexSource=null;save(false);refreshAfterCloud();}
  });assert.deepEqual(journalTest,{due:true,waiting:true,stage:1,next:true,extra:2});
  console.log('Bounded daily route, consistent review queue and extended exact error sources PASS');
  // Weekly chart, future review calendar and independently saved active time.
  const insightSnapshot=await page.evaluate(()=>JSON.stringify(state));
  await page.evaluate(()=>{
   const q=mq98WarmPool('bio')[0];state.warmAttempts??={};state.warmAttempts['mq-insight-error']={subject:'bio',question:q.key,day:day,result:'wrong'};
   state.activeStudyTime={[day]:{'synthetic':125}};warmIndexSource=null;
   mq75Route('intelligence');mqInsightWeekRender();mqInsightCalendarRender();
  });
  assert.equal(await page.locator('#mqWeekChart .mq-week-row').count(),7);
  assert.equal(await page.locator('#mqReviewDays .mq-review-day').count(),14);
  assert.ok(Number(await page.locator('#mqReviewDays .mq-review-day').nth(1).locator('strong').textContent())>=1);
  await page.locator('#mqReviewDays .mq-review-day').nth(1).click();
  assert.ok(await page.locator('#mqReviewList .mq-route-status-row').count()>=1);
  await page.locator('#mqWeekSubject').selectOption('bio');
  await page.locator('#mqWeekPrev').click();
  assert.equal(await page.locator('#mqWeekNext').isEnabled(),true);
  await page.locator('#mqWeekNext').click();
  await page.evaluate(()=>{mq75Route('home');mqInsightTimeLabel();});
  assert.equal(await page.locator('#mqActiveToday').textContent(),'2 мин');
  await page.evaluate(()=>{mqInsightPending=30;mqInsightFlush(false);});
  assert.equal(await page.evaluate(()=>mqInsightSeconds(state,day)),155);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof mqInsightSeconds==='function');
  assert.equal(await page.evaluate(()=>mqInsightSeconds(state,day)),155);
  await page.evaluate(raw=>{state=JSON.parse(raw);warmIndexSource=null;save(false);refreshAfterCloud();},insightSnapshot);
  console.log('Weekly chart, 14-day calendar and saved active-time estimate PASS');

  // RC6: synthetic legacy profile in the real UI. No external account or reset of existing profiles.
  const rc6Snapshot=await page.evaluate(()=>JSON.stringify(state));
  const rc6Start=await page.evaluate(()=>{
   mqInsightReset();state.study={progress:{},focus:{[day]:{rus:26}},mocks:[]};
   for(let i=1;i<=26;i++)state.study.progress['rus:'+i]={result:'ok',last:mq95Day(day,-7),due:mq95Day(day,7),attempts:2,mistakes:1,stage:2,answer:'legacy'};
   state.activeStudyTime={[day]:{'old-tab':120}};state.days[day]={};state.dailyRoutePlans={};state.dailyRouteMarks={};
   const xp=total(),a=chooseStudy('rus');save(false);intelOpen({type:'academy',id:'rus',index:a.i});
   return {i:a.i,variant:a.variantId,manual:chooseStudy('rus','manual').i,xp};
  });
  assert.ok(rc6Start.i<26);assert.equal(rc6Start.variant,'rc6-a');assert.equal(rc6Start.manual,26);
  await page.locator('#studyAnswer').waitFor({state:'visible'});
  assert.match(await page.locator('#studyCard').textContent(),/Вариант 2/);
  const rc6Answer=await page.evaluate(()=>mqStudyForPosition(studySubject,studyIndex).q[2].split(';')[0]);
  await page.locator('#studyAnswer').fill(rc6Answer);
  await page.locator('#studyCard').getByRole('button',{name:'Проверить ответ',exact:true}).click();
  assert.match(await page.locator('#studyCard').textContent(),/Верно/);
  const legacy=await page.evaluate(i=>({old:state.study.variantProgress['rus:'+(i+1)+':base'].answer,attempts:entry('rus',i).attempts,xp:total()}),rc6Start.i);
  assert.deepEqual(legacy,{old:'legacy',attempts:3,xp:rc6Start.xp});
  await page.evaluate(()=>mqDayRender());
  assert.match(await page.locator('#mqDayProgress').textContent(),/Русский язык: [1-9]\d* проработано, [1-9]\d* решено/);
  await page.locator('#studyCard').getByRole('button',{name:'Сочинение (отдельно)',exact:true}).click();
  assert.match(await page.locator('#studyCard').textContent(),/№ 27/);
  await page.locator('#studyCard').getByRole('button',{name:'Краткие ответы',exact:true}).click();
  assert.doesNotMatch(await page.locator('#studyCard').textContent(),/№ 27/);
  assert.notEqual(await page.evaluate(()=>studyIndex),rc6Start.i);
  // All two legacy variants solved in every short Russian position: a genuinely new item remains.
  const expansion=await page.evaluate(()=>{
    for(let i=0;i<26;i++)for(const id of ['base','rc6-a']){
      const k='rus:'+(i+1),rec={result:'ok',last:mq95Day(day,-7),due:mq95Day(day,7),attempts:1,mistakes:0,stage:3,answer:id==='base'?'legacy':'legacy '+id,variantId:id};
      state.study.variantProgress[k+':'+id]=rec;state.study.progress[k]=rec;
    }
    const a=chooseStudy('rus');save(false);intelOpen({type:'academy',id:'rus',index:a.i});
    return {i:a.i,variant:a.variantId,fresh:mqStudyCandidates('rus','short').filter(x=>!x.v).length};
  });
  assert.equal(expansion.fresh,208);assert.ok(expansion.i<26);assert.equal(expansion.variant,'rc7-01');
  assert.match(await page.locator('#studyCard').textContent(),/Вариант 3\/10/);
  const expandedAnswer=await page.evaluate(()=>mqStudyForPosition(studySubject,studyIndex).q[2].split(';')[0]);
  await page.locator('#studyAnswer').fill(expandedAnswer);
  await page.locator('#studyCard').getByRole('button',{name:'Проверить ответ',exact:true}).click();
  assert.match(await page.locator('#studyCard').textContent(),/Верно/);
  await page.locator('#studyCard').getByRole('button',{name:'Следующее задание',exact:true}).click();
  assert.notEqual(await page.evaluate(()=>studyIndex),expansion.i);
  console.log('RC7 expanded Russian bank after both legacy variants exhausted PASS');
  // Real click/input arms the estimator. A real tick and save/reload must retain fractions.
  await page.bringToFront();await page.evaluate(()=>mqInsightReset());
  const before=await page.evaluate(()=>mqInsightSeconds(state,day));
  await page.locator('#studyAnswer').click();await page.locator('#studyAnswer').fill('synthetic');
  await page.waitForTimeout(6200);await page.evaluate(()=>mqInsightReset());
  const after=await page.evaluate(()=>mqInsightSeconds(state,day));
  assert.ok(after>before+4&&after<before+20,'active practice should count 6 seconds, got '+(after-before));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof mqInsightSeconds==='function');
  assert.ok(Math.abs((await page.evaluate(()=>mqInsightSeconds(state,day)))-after)<0.02);
  assert.equal(await page.evaluate(i=>state.study.variantProgress['rus:'+(i+1)+':base'].answer,rc6Start.i),'legacy');
  assert.equal(await page.evaluate(()=>total()),rc6Start.xp);
  await page.evaluate(raw=>{mqInsightReset();state=JSON.parse(raw);warmIndexSource=null;save(false);refreshAfterCloud();},rc6Snapshot);
  console.log('RC6 real Academy controls: legacy Russian profile, variant rotation, separate essay, retained XP and active time reload PASS');







  const baseline=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {domReadyMs:Math.round(n.domContentLoadedEventEnd),responseEndMs:Math.round(n.responseEnd),resources:performance.getEntriesByType('resource').length};});
  const cachedAssets=JSON.parse(fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/const ASSETS=(\[[^\n]+\])\.map/)[1]);
  console.log('Local synthetic load metrics:',JSON.stringify({...baseline,assetBytes:cachedAssets.reduce((a,p)=>a+fs.statSync(path.join(root,p)).size,0),assets:cachedAssets.length}));

  const routes=['home','study','journey','intelligence','more','academy','boss','workshop-general','workshop-bio','workshop-math','workshop-rus','final','quests','admission','codex','grace','letters','account'];
  const layout=[];
  for(const width of [320,375,480,768,1000,1440]){
   await page.setViewportSize({width,height:900});
   for(const route of routes){
    await page.evaluate(r=>{location.hash=r;},route);
    await page.waitForFunction(r=>location.hash==='#'+r,route);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const result=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,visible:[...document.querySelectorAll('section[data-page]')].filter(e=>!e.hidden&&e.getClientRects().length).length}));
    if(result.visible===0||result.scroll>result.width+2)layout.push({width,route,...result});
   }
  }
  console.log('Layout overflow/empty route cases:',JSON.stringify(layout));
  assert.deepEqual(layout,[], 'Every route must remain visible and fit all six viewport widths');
  await page.evaluate(()=>{location.hash='intelligence';});await page.waitForFunction(()=>location.hash==='#intelligence');
  // Check atlas count, all existing model descriptors and real navigation to each new model.
  const atlas=await page.evaluate(()=>{
   const count={anatomy:0,botany:0,zoology:0,cell:0},bad=[];
   for(const [id,m] of Object.entries(organModels)){
    count[organGroup(id)]++;
    if(!m.title||!m.intro||!m.base||!Array.isArray(m.parts)||m.parts.length<2){bad.push(id);continue;}
    for(const [i,p] of m.parts.entries())if(!p.name||!p.why||!p.d||!p.color||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>320||p.y<0||p.y>310)bad.push(id+':'+i);
   }
   return {count,bad,added:[...Object.keys(mq83Models),...Object.keys(mq84Models),...Object.keys(mq90A),...Object.keys(mq90P),...Object.keys(mq90Z)]};
  });
  assert.deepEqual(atlas.count,{anatomy:35,botany:25,zoology:25,cell:25});assert.deepEqual(atlas.bad,[]);assert.equal(atlas.added.length,43);
  await page.setViewportSize({width:375,height:900});
  for(const id of atlas.added){
   await page.evaluate(id=>{mq75OpenAtlas(id);},id);
   await page.waitForFunction(id=>document.querySelector('#organSelect').value===id&&document.querySelector('#organDrawing svg')!==null,id);
   const detail=await page.evaluate(id=>({title:organModels[id].title,parts:organModels[id].parts.length,markers:document.querySelectorAll('#organDrawing [data-organ-target]').length,inSearch:mq75BuildIndex().some(x=>x.kind==='atlas'&&x.title===organModels[id].title)}),id);
   assert.equal(detail.parts,detail.markers);assert.ok(detail.inSearch,id);
   await page.locator('#organBuild').click();
   await page.evaluate(()=>{organPickPart(0);organTarget(0);});
   assert.ok(await page.evaluate(()=>organSolved.has(0)),id);
   await page.locator('#organExplore').click();
  }
  console.log('Atlas descriptor/search/navigation/build checks PASS: '+JSON.stringify(atlas.count));
  // Inventory all loaded banks, not just recently added modules; structural coverage is not expert validation.
  const inventory=await page.evaluate(()=>{
   const out={},duplicates=[];
   for(const id of ['bio','math','rus']){
    const warm=warmBank(id),plus=plusDeck[id],deep=dpDeck[id];
    out[id]={warm:warm.length,canonicalWarm:mq98WarmPool(id).length,plus:plus.length,canonicalPlus:mq73Pool(id).length,deep:deep.length,papers:Object.entries(mq80Papers).filter(([,p])=>p.id===id).map(([k,p])=>[k,p.short.length,p.deep.length]),modules:mq74Lessons.filter(x=>x.id===id).length};
    const groups=new Map();
    for(const q of plus){const key=mq72Fingerprint(q.p);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q.key);}
    for(const group of groups.values())if(group.length>1)duplicates.push({id,keys:group});
    if(new Set(plus.map(q=>q.key)).size!==plus.length||new Set(deep.map(q=>q.key)).size!==deep.length)throw Error('Repeated stable key: '+id);
    if(plus.some(q=>!q.p||!q.ans||!q.ex)||deep.some(q=>!q.prompt||!Array.isArray(q.steps)||!q.steps.length))throw Error('Missing learning fields: '+id);
   }
   return {out,duplicates};
  });console.log('Full bank inventory:',JSON.stringify(inventory));
  const atlasGeometry=await page.evaluate(()=>{
   const original=organId,mode=organMode,miss=[],overlap=[],renderedOverlap=[];let total=0;
   for(const [id,m] of Object.entries(organModels)){
    organId=id;organStart('explore');const svg=$('organDrawing').querySelector('svg'),paths=[...svg.children].filter(e=>e.tagName.toLowerCase()==='path').slice(-m.parts.length);
    const labels=[...svg.querySelectorAll('[data-organ-target] circle')].map(e=>[Number(e.getAttribute('cx')),Number(e.getAttribute('cy'))]);
    for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++)if(Math.hypot(labels[i][0]-labels[j][0],labels[i][1]-labels[j][1])<24-1e-8)renderedOverlap.push(id+':'+i+'/'+j);
    for(const [i,p] of m.parts.entries()){
     total++;const point=svg.createSVGPoint();point.x=p.x;point.y=p.y;if(!paths[i]?.isPointInFill(point))miss.push(id+':'+i);
     for(let j=i+1;j<m.parts.length;j++)if(Math.hypot(p.x-m.parts[j].x,p.y-m.parts[j].y)<22)overlap.push(id+':'+i+'/'+j);
    }
   }
   organId=original;organStart(mode);
   return {total,models:Object.keys(organModels).length,markerOutsideFill:miss,overlap,renderedOverlap};
  });assert.equal(atlasGeometry.models,110);assert.deepEqual(atlasGeometry.renderedOverlap,[]);
  const correctedAnchors=['kidney:1','nephron:1','nephron:3','lung:1','lung:4','ear:6','joint:1','joint:2','neuron:0','liver:3','liver:4','spinal:1','spinal:3','spinal:4','tooth:0','tooth:3','pancreas:3','alveolus:2','vessel:3','vessel:4','lymphnode:0','testis:1'];
  assert.deepEqual(atlasGeometry.markerOutsideFill.filter(x=>correctedAnchors.includes(x)),[]);
  console.log('22 corrected anatomical anchors PASS');
  const revisedAnchors=await page.evaluate(()=>mq21AtlasAnchors.map(([id,index])=>id+':'+index));
  assert.equal(revisedAnchors.length,31);
  const remainingRevised=atlasGeometry.markerOutsideFill.filter(x=>revisedAnchors.includes(x));
  console.log('Second atlas revision:',JSON.stringify({reviewed:revisedAnchors.length,inside:revisedAnchors.length-remainingRevised.length,remaining:remainingRevised}));
  const thirdRevision=await page.evaluate(()=>mq23AtlasAnchors.map(([id,index])=>id+':'+index));
  assert.equal(thirdRevision.length,27);
  const thirdOutside=atlasGeometry.markerOutsideFill.filter(x=>thirdRevision.includes(x));
  console.log('Third atlas revision:',JSON.stringify({reviewed:27,inside:27-thirdOutside.length,remaining:thirdOutside}));
  const fourthRevision=await page.evaluate(()=>mq24AtlasAnchors.map(([id,index])=>id+':'+index));
  assert.equal(fourthRevision.length,19);
  const fourthOutside=atlasGeometry.markerOutsideFill.filter(x=>fourthRevision.includes(x));
  console.log('Fourth atlas revision:',JSON.stringify({reviewed:19,inside:19-fourthOutside.length,remaining:fourthOutside}));
  assert.deepEqual(atlasGeometry.markerOutsideFill,[], 'All 512 anchors must lie inside their designated path');
  // Geometry is not scientific accuracy.
  // Report all residual candidates explicitly; they require manual review before 8.0.
  // Do not turn a geometry check into a claim of subject accuracy.
  const targeted=await page.evaluate(()=>{
   const lessons=mq21Lessons.map(l=>({code:l.id+':'+l.code,count:l.tasks.length,registered:mq74Lessons.includes(l)&&l.tasks.every(q=>plusByKey.get(q.key)===q&&plusDeck[q.id].includes(q))}));
   const math=mq21Lessons[0].tasks,checks=math.map(q=>plusAnswerOk(q,q.ans));
   return {lessons,checks};
  });
  assert.deepEqual(targeted.lessons.map(l=>[l.code,l.count,l.registered]),[['math:4.3',8,true],['bio:1.2',3,true],['bio:7.3',3,true],['bio:7.5',3,true]]);
  assert.ok(targeted.checks.every(Boolean));
  console.log('Four targeted codifier modules and 17 registered exercises PASS');
  // Exercise supplemental modules through the real DOM, including their answer disclosures.
  const supplement=await page.evaluate(()=>{
   const subject=$('mq74Subject'),root=$('mq74Lessons'),old=subject.value;const search=$('mq75TopicSearch'),oldQuery=search.value;search.value='';
   const before=JSON.stringify(state);const out={};
   for(const id of ['bio','math','rus']){
    subject.value=id;subject.dispatchEvent(new Event('change'));
    const cards=[...root.querySelectorAll('[data-supplement-code]')];
    const exercises=cards.flatMap(c=>[...c.querySelectorAll(':scope > details')]);
    for(const c of cards)c.open=true;
    for(const e of exercises)e.open=true;
    out[id]={cards:cards.length,exercises:exercises.length,answers:exercises.every(e=>e.querySelector('p')?.textContent.trim())};
   }
   subject.value=old;search.value=oldQuery;subject.dispatchEvent(new Event('change'));
   return {out,unchanged:JSON.stringify(state)===before};
  });
  assert.deepEqual(supplement,{out:{bio:{cards:0,exercises:0,answers:true},math:{cards:2,exercises:4,answers:true},rus:{cards:14,exercises:28,answers:true}},unchanged:true});
  console.log('Supplemental codifier modules: 16 cards, 32 answers, progress unchanged PASS');
  const supplementSearch=await page.evaluate(async()=>{
   const subject=$('mq74Subject'),search=$('mq75TopicSearch'),old=subject.value,oldQuery=search.value;
   subject.value='math';search.value='матрицы';search.dispatchEvent(new Event('input'));
   await new Promise(resolve=>requestAnimationFrame(resolve));
   const filtered=[...$('mq74Lessons').querySelectorAll('[data-supplement-code]')].map(e=>e.dataset.supplementCode);
   const found=mq75Find('матрицы','math').find(r=>r.meta==='Самопроверка · код 2.11');
   search.value=oldQuery;subject.value=old;subject.dispatchEvent(new Event('change'));
   return {filtered,found:!!found};
  });
  assert.deepEqual(supplementSearch,{filtered:['2.11'],found:true});
  await page.evaluate(()=>mq75Topic('math','2.11'));
  assert.equal(await page.locator('#mq75-topic-math-2-11').evaluate(el=>el.open),true);
  console.log('Supplemental topic search and direct navigation PASS');
  await page.evaluate(()=>{location.hash='account';showRoute(false);$('mqDevicePanel').open=true;});
  await page.locator('#mqDeviceRun').click();
  await page.locator('#mqDeviceReport').waitFor({state:'visible'});
  const deviceReport=JSON.parse(await page.locator('#mqDeviceReport').textContent());
  assert.equal(deviceReport.version,version);assert.equal(deviceReport.localStorage,'ok');assert.equal(deviceReport.cloudRoundTrip,'not-tested');
  assert.deepEqual(Object.keys(deviceReport).sort(),['version','viewport','horizontalOverflow','secureContext','onlineIndicator','localStorage','serviceWorker','offlineCache','standalone','cloud','cloudRoundTrip'].sort());
  assert.equal(await page.evaluate(()=>localStorage.getItem('mq-device-check-probe')),null);
  console.log('Local device report, privacy allowlist and temporary probe cleanup PASS');

  const duplicateGuard=await page.evaluate(()=>Object.fromEntries(['bio','math','rus'].map(id=>{
   const pool=mq73Pool(id),keys=pool.map(q=>mq72Fingerprint(q.p));
   return [id,{duplicateCount:keys.length-new Set(keys).size,aliasRetained:[...mq73Aliases].filter(([a])=>plusByKey.get(a)?.id===id).every(([a,c])=>plusByKey.has(a)&&plusByKey.has(c)&&!pool.some(q=>q.key===a))}];
  })));
  assert.ok(Object.values(duplicateGuard).every(x=>x.duplicateCount===0&&x.aliasRetained));
  console.log('Exact duplicate prompts excluded from canonical practice pools PASS');
  const contentAudit=await page.evaluate(()=>{
   const errors=[],counts={};
   for(const id of ['bio','rus']){
    const warm=warmBank(id),plus=plusDeck[id];counts[id]={warm:warm.length,plus:plus.length};
    for(const x of warm){const q=x.q;
     if(x.kind==='choice'){if(!q[0]||!Array.isArray(q[1])||!Number.isInteger(q[2])||q[2]<0||q[2]>=q[1].length||!q[3])errors.push(x.key);}
     else if(!q[1]||!q[2]||!q[3]||!String(q[2]).split(';').every(a=>checkShort(id,x.i,a,q[2])))errors.push(x.key);
    }
    for(const q of plus){if(!q.p||!q.ans||!q.ex||!String(q.ans).split(';').every(a=>plusAnswerOk(q,a)))errors.push(q.key);}
   }
   const q=plusFind('plus:rus:13:1');
   const guards={
    singleE:checkShort('rus',null,'е','е')&&!checkShort('rus',null,'ё','е'),
    spaces:checkShort('rus',null,'не  покладая рук',curriculum.rus[24][2])&&!checkShort('rus',null,'непокладаярук',curriculum.rus[24][2]),
    participle:plusAnswerOk(q,'не выполненное')&&!plusAnswerOk(q,'невыполненное'),
    decimal:checkShort('bio',null,'0.040','0,04'),
    ordered:!checkShort('bio',null,'0123','123')&&!checkShort('bio',null,'321','123'),
    co2:checkShort('bio',null,'CO₂',academyExtra.bio[19].q[2]),
    conditions:plusFind('mq775-bio-3-5-1').p.includes('Аутосомно-рецессивный')
   };
   return {counts,errors,guards};
  });
  assert.deepEqual(contentAudit.counts,{bio:{warm:140,plus:87},rus:{warm:126,plus:80}});
  assert.deepEqual(contentAudit.errors,[]);
  assert.ok(Object.values(contentAudit.guards).every(Boolean),JSON.stringify(contentAudit.guards));
  console.log('433 biology/Russian bank positions: structure, accepted keys and strict format guards PASS');
  const extendedAudit=await page.evaluate(()=>{
   const errors=[],deepCounts={},papers={},before=JSON.stringify(state);
   for(const id of ['bio','math','rus']){
    const deck=dpDeck[id];deepCounts[id]=deck.length;const keys=new Set();
    for(const q of deck){if(!q.key||keys.has(q.key)||!q.prompt?.trim()||!q.title?.trim()||!Array.isArray(q.steps)||!q.steps.length||q.steps.some(t=>typeof t!=='string'||!t.trim()))errors.push(q.key);keys.add(q.key);}
   }
   for(const [id,p] of Object.entries(mq80Papers)){
    papers[id]=[p.short.length,p.deep.length];
    const frozen=mq93Create(id,p,1000,235,p.texts||[]);
    for(const [i,q] of p.short.entries()){
     if(!q[0]?.trim()||!q[1]?.trim()||!q[2]?.trim())errors.push(id+':'+(i+1)+':empty');
     for(const a of q[1].split(';'))if(!mq80Compare(id,i+1,a)||!mq93Correct(frozen,i+1,a))errors.push(id+':'+(i+1)+':'+a);
    }
    for(const [i,q] of p.deep.entries())if(!q[0]?.trim()||!q[1]?.trim()||!Array.isArray(q[2])||!q[2].length||q[2].some(t=>!t?.trim()))errors.push(id+':deep:'+i);
    if(JSON.stringify(frozen.snapshot.short)!==JSON.stringify(p.short)||JSON.stringify(frozen.snapshot.deep)!==JSON.stringify(p.deep))errors.push(id+':snapshot');
   }
   const guards={proof:dpDeck.math.find(q=>q.key==='math-14-3').steps[1].includes('других рёбер'),
    verb:mq80Papers['rus-B'].short[11][0].includes('они кле'),
    bio:mq80Papers['bio-B'].deep[4][2].length===4,
    mathB:mq80Papers['math-B'].deep[1][2].some(t=>t.includes('перпендикулярна')||t.includes('⊥')),
    unchanged:JSON.stringify(state)===before};
   return {deepCounts,papers,errors,guards};
  });
  assert.deepEqual(extendedAudit.deepCounts,{bio:47,math:52,rus:7});
  assert.equal(Object.keys(extendedAudit.papers).length,9);
  for(const [id,counts] of Object.entries(extendedAudit.papers))assert.deepEqual(counts,id.startsWith('bio')?[21,7]:id.startsWith('math')?[12,7]:[26,1]);
  assert.deepEqual(extendedAudit.errors,[]);
  assert.ok(Object.values(extendedAudit.guards).every(Boolean),JSON.stringify(extendedAudit.guards));
  console.log('106 extended cards and 222 author-paper positions: inventory, solutions, all short keys, frozen snapshots PASS');
  const theoryAudit=await page.evaluate(()=>{
   const errors=[],counts={bio:0,math:0,rus:0},before=JSON.stringify(state);
   for(const [id,index,name,why] of mq28AtlasEdits){const p=organModels[id]?.parts[index];if(!p||p.name!==name||p.why!==why)errors.push(id+':'+index);}
   for(const [id,intro] of mq28AtlasIntros)if(organModels[id]?.intro!==intro)errors.push(id+':intro');
   for(const r of mq28Theory){counts[r[0]]++;if(thBlocks[r[0]].filter(b=>b[0]===mq28TheoryTitle(r)&&b[1]===r[3]).length!==1)errors.push(r[0]+':'+r[1]);}
   const sel=$('thSubject'),search=$('thSearch'),old=sel.value,query=search.value;
   for(const r of mq28Theory){sel.value=r[0];search.value=mq28TheoryTitle(r);thRender();const details=[...$('thBlocks').querySelectorAll('details')];if(!details.some(el=>el.querySelector('summary')?.textContent===mq28TheoryTitle(r)&&el.querySelector('p')?.textContent===r[3]))errors.push('DOM:'+r[0]+':'+r[1]);}
   sel.value=old;search.value=query;thRender();
   return {counts,errors,descriptions:mq28AtlasEdits.length,intros:mq28AtlasIntros.length,unchanged:JSON.stringify(state)===before};
  });
  assert.deepEqual(theoryAudit,{counts:{bio:12,math:5,rus:1},errors:[],descriptions:25,intros:7,unchanged:true});
  console.log('Atlas text identity and 18 extended theory cards, search and state preservation PASS');






  console.log('Atlas marker geometry candidates (manual review needed):',JSON.stringify(atlasGeometry));
  const aliasAudit=await page.evaluate(()=>{
   const aliases=[...mq98WarmAliases],bad=[];
   for(const [alias,canonical] of aliases){const id=alias.split(':')[1];if(!warmBank(id).some(x=>x.key===alias)||!mq98WarmPool(id).some(x=>x.key===canonical)||mq98WarmPool(id).some(x=>x.key===alias))bad.push(alias);}
   for(const id of ['bio','math','rus'])for(let i=0;i<180;i++){const d=mq95Day('2026-12-16',i);if(state.warmPlans?.[d]?.[id])continue;const q=dailyWarm(id,d);if(q.length!==5||new Set(q.map(x=>mq98WarmCanonical(x.key))).size!==5||q.some(x=>mq98WarmAliases.has(x.key)))bad.push(id+':'+d);}
   return {count:aliases.length,bad};
  });assert.deepEqual(aliasAudit,{count:7,bad:[]});
  console.log('Warmup aliases and 540 future daily plans PASS');

  const genetics=await page.evaluate(()=>({count:mq90Genetics.length,all:mq90Genetics.every(q=>dpDeck.bio.includes(q)&&q.steps.length>=3&&q.prompt),unique:new Set(dpDeck.bio.map(q=>q.key)).size===dpDeck.bio.length}));
  assert.deepEqual(genetics,{count:9,all:true,unique:true});
  await page.evaluate(()=>{location.hash='academy';showRoute(false);openAcademy('practice');dpId='bio';dpKey=mq90Genetics[0].key;dpRender();$('deepPractice').open=true;});
  assert.match(await page.locator('#dpPrompt').textContent(),/430 AaBb/);
  console.log('Genetics registration and rendering PASS');
  const paperInfo=await page.evaluate(()=>({count:Object.keys(mq80Papers).length,variants:Object.fromEntries(['bio-B','bio-C','rus-B','rus-C'].map(k=>[k,[mq80Papers[k].short.length,mq80Papers[k].deep.length]])),math:mq92Math.every(x=>dpDeck.math.includes(x)),reading:[...plusByKey.keys()].filter(k=>k.startsWith('mq92-reading-')).length,essays:mq92EssaySources.every(x=>rlEssays.some(y=>y.title===x.title))}));
  assert.deepEqual(paperInfo,{count:9,variants:{'bio-B':[21,7],'bio-C':[21,7],'rus-B':[26,1],'rus-C':[26,1]},math:true,reading:8,essays:true});
  for(const id of ['bio','rus'])for(const v of ['B','C']){
   const key=id+'-'+v;
   const result=await page.evaluate(key=>{mq80Go(key,1);const p=mq80Papers[key],root=$(p.root);return {active:root.dataset.authorPaper,fields:root.querySelectorAll('input,textarea').length,source:p.texts?root.textContent.includes(p.texts[1]):true,selector:$('mq92Variant-'+p.id).value}},key);
   assert.equal(result.active,key);assert.equal(result.fields,id==='bio'?28:27);assert.equal(result.selector,v);assert.ok(result.source);
   const answer=await page.evaluate(key=>mq80Papers[key].short[0][1].split(';')[0],key);
   await page.locator('#mq80-'+key+'-1 input').fill(answer);
   assert.equal(await page.evaluate(key=>mq80AnswerValue(key,1),key),answer);
   await page.evaluate(key=>{mq80Check(key)},key);
   assert.equal(await page.evaluate(key=>mq80Latest().get(key+':1')?.result,key),'ok');
  }
  await page.evaluate(()=>{mq80Go('rus-B',1);});
  assert.equal(await page.locator('#mq80-rus-B-1 input').inputValue(),'но');
  await page.evaluate(()=>{$('mq92Variant-rus').value='C';$('mq92Variant-rus').dispatchEvent(new Event('change'));});
  assert.equal(await page.locator('#mq80-rus-C-1 input').inputValue(),'иначе');
  const grading=await page.evaluate(()=>({unordered:plusAnswerOk(plusByKey.get('mq92-reading-B-23'),'531'),ordered:!mq80Compare('rus-B',26,'01'),distinct:mq80AnswerValue('rus-B',1)!==mq80AnswerValue('rus-C',1)}));
  assert.deepEqual(grading,{unordered:true,ordered:true,distinct:true});
  console.log('Four new papers, independent reading texts, saved drafts and checking PASS');
  // Author exam: no solutions during a session, independent drafts and retained archive.
  await page.evaluate(()=>{mq75Route('final');$('mq93Paper').value='rus-B';});
  page.once('dialog',d=>d.accept());await page.locator('#mq93StartBtn').click();
  const examId=await page.evaluate(()=>mq93Selected);
  assert.ok(examId);assert.equal(await page.evaluate(()=>intelData().plan[0].action.type),'exam-resume');assert.equal(await page.locator('#mq93Question input').inputValue(),'');
  assert.equal(await page.evaluate(()=>mq93Get(mq93Selected).end-mq93Get(mq93Selected).start),210*60000);
  assert.ok(await page.locator('#mq93Archive').isHidden());
  assert.equal(await page.locator('#mq93Question').getByText('Ответ:',{exact:false}).count(),0);
  await page.locator('#mq93Question input').fill('но');await page.locator('#mq93Next').click();
  await page.locator('#mq93Question input').fill('1');await page.locator('#mq93Flag').click();
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof mq93Render==='function');
  assert.equal(await page.evaluate(()=>mq93Selected),examId);assert.equal(await page.locator('#mq93Question input').inputValue(),'но');
  assert.equal(await page.evaluate(()=>mq80AnswerValue('rus-B',1)),'но');
  page.once('dialog',d=>d.accept());await page.locator('#mq93Finish').click();
  assert.equal(await page.locator('#mq93Question input').getAttribute('readonly'),'');
  assert.ok(await page.locator('#mq93Question').getByText('Верно',{exact:true}).isVisible());
  assert.ok(await page.evaluate(id=>intelQueue(intelEvents()).some(x=>x.action?.type==='exam-review'&&x.action.attempt===id&&x.action.n===2),examId));
  await page.evaluate(id=>mq93Select(id,2),examId);
  await page.locator('#mq93Question').getByRole('button',{name:'Разобрано · убрать из очереди'}).click();
  assert.ok(await page.evaluate(id=>!intelQueue(intelEvents()).some(x=>x.action?.type==='exam-review'&&x.action.attempt===id&&x.action.n===2),examId));
  assert.equal(await page.evaluate(id=>mq93Get(id).answers[2],examId),'1');
  await page.locator('#mq93Question').getByRole('button',{name:'Вернуть в очередь'}).click();assert.ok(await page.evaluate(id=>intelQueue(intelEvents()).some(x=>x.action?.type==='exam-review'&&x.action.attempt===id&&x.action.n===2),examId));
  await page.evaluate(()=>{$('mq93Paper').value='rus-B';});
  page.once('dialog',d=>d.accept());await page.locator('#mq93StartBtn').click();
  const nextId=await page.evaluate(()=>mq93Selected);assert.equal(await page.evaluate(()=>mq93Get(mq93Selected).paper),'rus-B');assert.notEqual(nextId,examId);
  assert.equal(await page.locator('#mq93Question input').inputValue(),'');
  await page.evaluate(()=>{const s=mq93Get(mq93Selected);s.start=Date.now()-120000;s.end=Date.now()-1000;save(false);mq93Tick();});
  assert.equal(await page.evaluate(id=>mq93Get(id).reason,nextId),'timeout');
  assert.ok(await page.locator('#mq93ArchiveRows').getByRole('button',{name:'Разбор',exact:true}).count()>=2);
  console.log('Timed exam, independent attempts, restore, expiry and diagnostic queue PASS');
  // Full short-part diagnostics and resumable partial work.
  const coverage=await page.evaluate(()=>Object.fromEntries(['bio','math','rus'].map(id=>[id,plusDiagKeys(id).map(k=>plusFind(k).n)])));
  for(const [id,n] of [['bio',21],['math',12],['rus',26]])assert.deepEqual(coverage[id],Array.from({length:n},(_,i)=>i+1));
  assert.equal(await page.evaluate(()=>mq95Extra.length),9);
  const aliases=await page.evaluate(()=>{
   const [alias,canonical]=[...mq73Aliases][0];
   state.plusEvents??={};state.plusEvents['synthetic-alias']={key:alias,result:'ok',day:mq95Day(day,-1),at:mq95Day(day,-1)+'T10:00:00.000Z'};plusEventSource=null;
   const data=mq95State();
   return {canonical:data.reviews.has(canonical),alias:data.reviews.has(alias),diagnostic:mq95Subjects.some(id=>plusDiagKeys(id).includes(alias))};
  });
  assert.deepEqual(aliases,{canonical:true,alias:false,diagnostic:false});

  await page.evaluate(()=>mq95OpenDiagnostic('bio'));
  const diagId=await page.evaluate(()=>plusSessionKey);
  assert.equal(await page.evaluate(()=>plusActiveSession().keys.length),21);
  assert.ok(await page.locator('#plusHint').isHidden());
  await page.evaluate(()=>{$('plusAnswer').value=plusTask().ans.split(';')[0];plusCheck();});
  assert.equal(await page.evaluate(()=>Object.keys(plusActiveSession().answers).length),1);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof mq95OpenDiagnostic==='function');
  await page.evaluate(()=>mq95OpenDiagnostic('bio'));
  assert.equal(await page.evaluate(()=>plusSessionKey),diagId);
  assert.equal(await page.evaluate(()=>Object.keys(plusActiveSession().answers).length),1);
  await page.evaluate(()=>plusFinish(true));
  assert.match(await page.locator('#plusStatus').textContent(),/охват 1\/21/);
  assert.equal(await page.evaluate(id=>state.plusSessions[id].partial,diagId),true);
  await page.evaluate(()=>mq95OpenDiagnostic('math'));
  await page.evaluate(()=>{for(let i=0;i<12;i++){$('plusAnswer').value=plusTask().ans.split(';')[0];plusCheck();}});
  assert.match(await page.locator('#plusStatus').textContent(),/охват 12\/12/);
  assert.ok(await page.evaluate(()=>Object.values(state.plusSessions).some(s=>s.id==='math'&&s.finished&&!s.partial)));
  const review=await page.evaluate(()=>{
   const q=mq95Extra.find(t=>t.id==='bio'&&t.n===21);
   state.plusEvents??={};state.plusEvents['synthetic-spaced']={key:q.key,result:'ok',day:mq95Day(day,-1),at:mq95Day(day,-1)+'T10:00:00.000Z'};plusEventSource=null;
   return intelQueue(intelEvents()).some(x=>x.action?.key===q.key&&x.due===day&&x.source.includes('Интервальное'));
  });assert.ok(review);
  await page.evaluate(()=>{location.hash='intelligence';showRoute(false);});
  await page.locator('#mq95Anchor').fill(await page.evaluate(()=>mq95Day(day,-1)));
  await page.locator('#mq95CalendarSave').click();
  assert.match(await page.locator('#mq95CalendarToday').textContent(),/После смены.*0 мин/);
  await page.locator('#mq95CalendarApply').click();
  assert.equal(await page.evaluate(()=>modeToday()),'rest');
  assert.match(await page.locator('#intelRoute').textContent(),/День отдыха/);
  await page.evaluate(()=>{state.modes[day]='light';$('mq95OverrideDate').value=day;$('mq95OverrideKind').value='deep';});
  await page.locator('#mq95Calendar details').first().evaluate(e=>e.open=true);
  await page.locator('#mq95OverrideSave').click();
  assert.match(await page.locator('#mq95CalendarToday').textContent(),/90 мин/);
  assert.equal(await page.locator('#mq95CalendarRows .bio-description').count(),14);
  assert.ok(await page.evaluate(()=>state.studyCalendar.overrides[day]==='deep'));
  console.log('Expanded diagnostics, resume, interval queue, rest mode and calendar exceptions PASS');
  // Criterion-based self-assessment in the completed examination, independent of answers.
  await page.evaluate(()=>{
   const p=mq80Papers['rus-B'],s=mq93Create('rus-B',p,Date.now()-200000,210,p.texts);
   s.answers={8:'24316',27:Array(160).fill('слово').join(' ')};mq93Close(s,Date.now(),'submitted');
   state.authorExamAttempts['synthetic-rubric']=s;save(false);mq93Go('synthetic-rubric',8);
  });
  assert.match(await page.locator('#mq97ExamScore').textContent(),/№ 8: 1\/2/);
  await page.evaluate(()=>mq93Select('synthetic-rubric',27));
  await page.locator('#mq97ExamScore details').evaluate(e=>e.open=true);
  await page.locator('#mq97ExamScore details select').first().selectOption('yes');
  const limits=[1,3,2,1,2,1,3,3,3,3];
  for(let i=0;i<limits.length;i++)await page.locator('#mq97ExamScore details select').nth(i+1).selectOption(String(limits[i]));
  assert.match(await page.locator('#mq97ExamScore').textContent(),/22\/22/);
  await page.locator('#mq97ExamScore').getByRole('button',{name:'Сохранить самооценку'}).click();
  assert.equal(await page.evaluate(()=>mq97ExamTotals(mq93Get('synthetic-rubric'),'synthetic-rubric').deep),22);
  await page.evaluate(()=>{location.hash='workshop-rus';showRoute(false);rlSwitch('essay');});
  assert.equal(await page.locator('#mq97EssayRubric select').count(),11);
  await page.locator('#rlDraft-position').fill('Новый черновик');
  assert.match(await page.locator('#mq97EssayRubric input').inputValue(),/2/);
  // A true 3D section, not just a preselected polygon.
  await page.evaluate(()=>{location.hash='workshop-math';showRoute(false);});
  await page.locator('[data-math-extra="geometry"]').click();
  await page.locator('#mq97SectionLab summary').click();
  await page.waitForFunction(()=>!!document.querySelector('#mq97SectionDrawing svg'));
  await page.locator('#mq97SectionKind').selectOption('hexagon');
  await page.locator('#mq97SectionDemo').click();
  assert.match(await page.locator('#mq97SectionResult').textContent(),/Вершин: 6/);
  const a=await page.locator('#mq97SectionResult').textContent();
  await page.locator('#mq97SectionAz').evaluate(e=>{e.value=120;e.dispatchEvent(new Event('input'));});
  assert.equal(await page.locator('#mq97SectionResult').textContent(),a);
  await page.locator('#mq97SectionKind').selectOption('free');
  for(const name of ['A','½ AB','B'])await page.locator('#mq97SectionPoints').getByRole('button',{name,exact:true}).click();
  await page.locator('#mq97SectionBuild').click();
  assert.match(await page.locator('#mq97SectionFeedback').textContent(),/не определяют плоскость/);
  console.log('Partial scoring, saved essay rubric and rotating exact cube section PASS');




  await page.evaluate(()=>{location.hash='intelligence';});
  await page.waitForFunction(()=>!document.querySelector('#intelligence').hidden);
  // Exercise the real renderer and its existing CSS with synthetic actions.
  await page.evaluate(()=>{const el=document.createElement('div');el.id='mqTestRows';el.style.width='100%';const q=warmBank('bio');for(const x of q.slice(0,3))el.append(intelRouteRow('Биология · Генетика и деление клеток','Разминка · 2026-12-15',{type:'world',id:'bio',topic:canonicalTopic('bio',x),key:x.key}));el.append(intelRouteRow('Биология · Генетика и деление клеток','Академия · № 3',{type:'academy',id:'bio',index:2}));document.querySelector('#intelligence').append(el);});
  for(const width of [320,375,480,768,1000]){
   await page.setViewportSize({width,height:900});
   const items=await page.locator('#mqTestRows button').evaluateAll(bs=>bs.map(b=>({label:b.textContent,w:b.clientWidth,h:b.getBoundingClientRect().height,scroll:b.scrollWidth})));
   assert.equal(items.length,5);for(const b of items){assert.ok(b.h>=43&&b.scroll<=b.w+1,JSON.stringify({width,b}));}
  }
  assert.equal(await page.locator('#mqTestRows .mq81-queue-detail').count(),4);await page.locator('#mqTestRows').evaluate(e=>e.remove());
  // Backup export and actual file input restore on isolated synthetic state only.
  await page.evaluate(()=>{state.authorPaperDrafts={'bio-A':{'1':'synthetic backup'}};state.deepDrafts={'bio-22-1':'synthetic deep draft'};state.plusGoal='2027-06-01';save(false);});
  const downloadP=page.waitForEvent('download');await page.locator('#export').evaluate(b=>b.click());const download=await downloadP;
  const exported=JSON.parse(fs.readFileSync(await download.path(),'utf8'));assert.equal(exported.authorPaperDrafts['bio-A']['1'],'synthetic backup');assert.ok(exported.studyCalendar&&exported.plusSessions[diagId]);assert.equal(exported.authorExamScores['synthetic-rubric'][27].values.reduce((a,b)=>a+b),22);assert.equal(exported.authorExamAttempts[examId].answers[1],'но');
  await page.evaluate(()=>{state.authorPaperDrafts['bio-A']['1']='changed before restore';save(false);});
  page.once('dialog',d=>d.accept());
  await page.locator('#import').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
  await page.waitForFunction(()=>state.authorPaperDrafts?.['bio-A']?.['1']==='synthetic backup');
  const previous=await page.evaluate(()=>JSON.parse(localStorage.getItem('mind-quest-sasha-v1-pre-restore')));
  assert.equal(previous.authorPaperDrafts['bio-A']['1'],'changed before restore');
  assert.equal(await page.evaluate(()=>state.deepDrafts['bio-22-1']),'synthetic deep draft');
  console.log('Backup export/restore PASS');
  // Verify cache installation and genuine offline navigation in this browser.
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,{},{timeout:30000});
  const cache=await page.evaluate(async()=>{const ks=await caches.keys();return ks.find(k=>k.startsWith('the-mind-quest-static-'));});
  assert.equal(cache,'the-mind-quest-static-'+version);
  // Simulate Pages publishing new HTML before the next release's files are ready.
  // The installed worker must retain its complete release and the same user state.
  partialDeploy=true;
  try{
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof mq81Detail==='function');
   assert.ok(partialDeployReads>0);
   assert.equal(await page.locator('#appVersion').textContent(),version);
   assert.equal(await page.evaluate(()=>state.authorPaperDrafts['bio-A']['1']),'synthetic backup');
  }finally{partialDeploy=false;}
  console.log('Partial online deployment retains installed release and progress PASS');
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof mq81Detail==='function');
  assert.equal(await page.locator('#appVersion').textContent(),version);
  assert.equal(await page.evaluate(()=>state.authorPaperDrafts['bio-A']['1']),'synthetic backup');assert.equal(await page.evaluate(id=>state.authorExamAttempts[id].answers[1],examId),'но');
  await page.evaluate(()=>{location.hash='academy';});await page.waitForFunction(()=>!document.querySelector('#academy').hidden);
  await context.setOffline(false);console.log('PWA offline reload PASS');
  assert.deepEqual(errors,[],'Uncaught browser errors');assert.deepEqual(layout,[],'Responsive layout failures');

  // Two tabs share localStorage. A stale local snapshot must not overwrite
  // the latest progress or send a stale snapshot to the cloud.
  const tabs=await browser.newContext({ignoreHTTPSErrors:true,acceptDownloads:true});
  try{
   const first=await tabs.newPage(),second=await tabs.newPage();
   await first.goto(base,{waitUntil:'domcontentloaded'});await first.waitForFunction(()=>typeof mq31CheckCurrent==='function'&&typeof mqDayRender==='function');
   await second.goto(base,{waitUntil:'domcontentloaded'});await second.waitForFunction(()=>typeof mqDayRender==='function');
   assert.equal(await first.evaluate(()=>mq31CheckCurrent()),true);
   assert.equal(await second.evaluate(()=>mq31CheckCurrent()),true);
   await first.evaluate(()=>{state.journal['2026-10-01']='first tab saved';save(false);});
   await second.locator('#mq31TabNotice').waitFor({state:'visible'});
   const blocked=await second.evaluate(async()=>{
    state.journal['2026-10-02']='second tab unsaved';const saved=save(false);
    let requests=0;cloudSession={user:{id:'synthetic'},access_token:'synthetic',expires_at:Date.now()/1000+3600};
    cloudRequest=async()=>{requests++;throw Error('must not send');};
    await cloudSync(true);cloudSession=null;
    return {saved,requests,retained:state.journal['2026-10-02'],stored:JSON.parse(localStorage.getItem(key)).journal,blocked:mq31Blocked};
   });
   assert.deepEqual(blocked,{saved:false,requests:0,retained:'second tab unsaved',stored:{'2026-10-01':'first tab saved'},blocked:true});
   const recoveryP=second.waitForEvent('download');await second.locator('#mq31TabExport').click();
   const recovery=JSON.parse(fs.readFileSync(await (await recoveryP).path(),'utf8'));
   assert.equal(recovery.journal['2026-10-02'],'second tab unsaved');
   await second.reload({waitUntil:'domcontentloaded'});await second.waitForFunction(()=>typeof mqDayRender==='function');
   assert.equal(await second.evaluate(()=>state.journal['2026-10-01']),'first tab saved');
   assert.ok(await second.locator('#mq31TabNotice').isHidden());
  }finally{await tabs.close();}
  console.log('Same-browser tabs: stale writes and cloud requests blocked, draft export and reload PASS');

  // Two independent Chromium profiles using the real client sync routine and a fake CAS backend.
  // No real account, tokens, Supabase network or personal data are involved.
  let remote=null,casMisses=0,lateOnce=null,raceGate=null;
  const copy=x=>JSON.parse(JSON.stringify(x));
  async function mockRequest({route,method,body}){
   if(method==='GET')return {data:remote?[copy(remote)]:[]};
   if(method==='POST'){if(remote)return {status:409,error:'duplicate'};remote={payload:copy(body.payload),revision:body.revision};return {data:[{revision:remote.revision}]};}
   if(method==='PATCH'){
    if(lateOnce){const fn=lateOnce;lateOnce=null;await fn();}
    const revision=Number(route.match(/revision=eq\.(\d+)/)?.[1]);
    // Hold the first request until both clients have read the SAME revision
    // and sent their PATCH. The timeout prevents a hung test on regression.
    if(raceGate&&revision===raceGate.revision){
     const gate=raceGate;gate.seen++;
     if(gate.seen===2){clearTimeout(gate.timer);raceGate=null;gate.release();}
     await gate.promise;
    }
    if(!remote||remote.revision!==revision){casMisses++;return {data:[]};}
    remote={payload:copy(body.payload),revision:body.revision};return {data:[{revision:remote.revision}]};
   }
   return {status:400,error:'Unexpected test route'};
  }
  const ca=await browser.newContext({ignoreHTTPSErrors:true}),cb=await browser.newContext({ignoreHTTPSErrors:true});
  try{
   const A=await ca.newPage(),B=await cb.newPage();
   for(const p of [A,B]){
    await p.exposeFunction('mqMockRequest',mockRequest);
    await p.goto(base,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof mq99MarkerLayout==='function');
    await p.evaluate(()=>{
     cloudRequest=async(route,{method='GET',body}={})=>{const r=await window.mqMockRequest({route,method,body});if(r.error){const e=Error(r.error);e.status=r.status;throw e;}return r.data;};
     cloudConfig={url:'https://synthetic.supabase.co',publicKey:'synthetic'};
     cloudSession={user:{id:'synthetic',email:'synthetic@example.invalid'},access_token:'synthetic',expires_at:Date.now()/1000+3600};
     cloudBase=undefined;cloudRetryAt=0;cloudBusy=false;
    });
   }
   await A.evaluate(async()=>{state.authorPaperDrafts={'bio-A':{'1':'A'}};await cloudSync(true);});
   await B.evaluate(async()=>{await cloudSync(true);});
   assert.equal(await B.evaluate(()=>state.authorPaperDrafts['bio-A']['1']),'A');
   await ca.setOffline(true);
   await A.evaluate(async()=>{state.authorPaperDrafts['bio-A']['2']='offline A';save(false);await cloudSync(true);});
   assert.equal(await A.evaluate(()=>state.authorPaperDrafts['bio-A']['2']),'offline A');
   assert.equal(remote.payload.authorPaperDrafts['bio-A']['2'],undefined);
   await B.evaluate(async()=>{state.authorPaperDrafts['bio-A']['3']='B online';await cloudSync(true);});
   await ca.setOffline(false);
   // The online event may already have started cloudSync. Wait for the actual
   // commit and its local merge, not just for a second invocation to return.
   await A.waitForFunction(()=>navigator.onLine&&!cloudBusy);
   await A.evaluate(async()=>{await cloudSync(true);});
   await A.waitForFunction(()=>!cloudBusy&&cloudReady&&state.authorPaperDrafts?.['bio-A']?.['3']==='B online');
   assert.equal(remote.payload.authorPaperDrafts['bio-A']['2'],'offline A');
   await B.waitForFunction(()=>!cloudBusy);
   await B.evaluate(async()=>{await cloudSync(true);});
   await B.waitForFunction(()=>!cloudBusy&&state.authorPaperDrafts?.['bio-A']?.['2']==='offline A');
   assert.equal(await B.evaluate(()=>state.authorPaperDrafts['bio-A']['2']),'offline A');
   assert.equal(await A.evaluate(()=>state.authorPaperDrafts['bio-A']['3']),'B online');
   // Inject a server-side revision race during PATCH; client retries rather than overwriting.
   lateOnce=async()=>{remote.payload.authorPaperDrafts['bio-A']['4']='racing device';remote.revision++;};
   await A.evaluate(async()=>{state.authorPaperDrafts['bio-A']['5']='A retry';await cloudSync(true);});
   assert.ok(casMisses>=1);assert.equal(remote.payload.authorPaperDrafts['bio-A']['4'],'racing device');assert.equal(remote.payload.authorPaperDrafts['bio-A']['5'],'A retry');
   await B.evaluate(async()=>{await cloudSync(true);});
   // Start two actual client sync routines concurrently on independent
   // profiles. The fake backend deliberately receives two competing PATCHes
   // for one revision before applying either, then enforces CAS.
   await A.waitForFunction(()=>!cloudBusy);
   await B.waitForFunction(()=>!cloudBusy);
   const gate={revision:remote.revision,seen:0,release:null,promise:null,timer:null};
   gate.promise=new Promise(resolve=>{gate.release=resolve;});
   gate.timer=setTimeout(()=>{raceGate=null;gate.release();},10000);
   raceGate=gate;
   const priorMisses=casMisses;
   try{
    await Promise.all([
     A.evaluate(async()=>{state.journal['2026-10-03']='parallel A';save(false);await cloudSync(true);}),
     B.evaluate(async()=>{state.journal['2026-10-04']='parallel B';save(false);await cloudSync(true);})
    ]);
   }finally{clearTimeout(gate.timer);raceGate=null;gate.release();}
   assert.equal(gate.seen,2,'two PATCHes must compete for the same revision');
   assert.equal(casMisses,priorMisses+1,'exactly one stale PATCH must lose CAS');
   assert.equal(remote.revision,gate.revision+2,'losing client must retry and commit');
   assert.equal(remote.payload.journal['2026-10-03'],'parallel A');
   assert.equal(remote.payload.journal['2026-10-04'],'parallel B');
   for(const p of [A,B]){
    await p.waitForFunction(()=>!cloudBusy);
    await p.evaluate(async()=>{await cloudSync(true);});
    assert.deepEqual(await p.evaluate(()=>[state.journal['2026-10-03'],state.journal['2026-10-04']]),['parallel A','parallel B']);
   }
   console.log('Concurrent client PATCH barrier: one CAS miss, retry, both changes and both profiles PASS');
   // Conflict on same answer must retain both copies in local conflict backup.
   await B.waitForFunction(()=>!cloudBusy);
   await cb.setOffline(true);
   await B.evaluate(()=>{state.authorPaperDrafts['bio-A']['1']='B conflict';save(false);});
   await A.evaluate(async()=>{state.authorPaperDrafts['bio-A']['1']='A conflict';await cloudSync(true);});
   assert.equal(remote.payload.authorPaperDrafts['bio-A']['1'],'A conflict');
   await cb.setOffline(false);
   await B.waitForFunction(()=>navigator.onLine&&!cloudBusy);
   await B.evaluate(async()=>{await cloudSync(true);});
   await B.waitForFunction(()=>!cloudBusy&&cloudReady&&!!localStorage.getItem('mind-quest-sasha-v1-cloud-conflict'));
   assert.equal(remote.payload.authorPaperDrafts['bio-A']['1'],'B conflict');
   const conflict=await B.evaluate(()=>JSON.parse(localStorage.getItem('mind-quest-sasha-v1-cloud-conflict')));
   assert.equal(conflict.local.authorPaperDrafts['bio-A']['1'],'B conflict');assert.equal(conflict.remote.authorPaperDrafts['bio-A']['1'],'A conflict');
   console.log('Two isolated profiles, mocked cloud CAS, offline recovery and conflict backup PASS');
   // Guard against unexpected server responses; no writes may follow a bad read.
   await A.waitForFunction(()=>!cloudBusy);
   const failures=await A.evaluate(async()=>{
    const original=cloudRequest,baseline=cloneData(cloudBase),before=JSON.stringify(state),results=[];
    const cases=[null,[{payload:cloneData(state),revision:0}],[{payload:JSON.parse('{"version":1,"days":{},"modes":{},"answered":{},"rest":{},"journal":{},"__proto__":{"bad":true}}'),revision:1}],[]];
    try{
     for(const rows of cases){let writes=0;cloudRequest=async(route,{method='GET'}={})=>{if(method==='GET')return rows;writes++;throw Error('unexpected write');};await cloudSync(true);results.push(!cloudReady&&writes===0&&JSON.stringify(state)===before&&sameData(cloudBase,baseline));}
     return results;
    }finally{cloudRequest=original;}
   });
   assert.deepEqual(failures,[true,true,true,true]);
   const ownerGuard=await A.evaluate(()=>{
    let denied=false;try{mq30BindOwner('different-account',cloudConfig.url);}catch{denied=true;}
    return denied&&readLocal(mq30OwnerKey).account==='synthetic';
   });
   assert.equal(ownerGuard,true);
   const history=await B.evaluate(()=>{
    const k=key+'-cloud-conflict',old=readLocal(k);
    keepConflict({sample:1},{sample:2},['sample']);
    const previous=mq30ConflictRead(true),latest=readLocal(k);
    const original=Storage.prototype.setItem;let rejected=false;
    try{Storage.prototype.setItem=function(name,value){if(name===k)throw Error('synthetic quota');return original.call(this,name,value);};try{keepConflict({sample:3},{sample:4},['sample']);}catch{rejected=true;}}
    finally{Storage.prototype.setItem=original;}
    return {previous:sameData(previous,mq30ConflictPair(old)),latest:latest.local.sample===1,rejected,retained:sameData(readLocal(k),latest)&&sameData(mq30ConflictRead(true),previous)};
   });
   assert.deepEqual(history,{previous:true,latest:true,rejected:true,retained:true});
   const logout=await B.evaluate(async()=>{
    const original=cloudRequest,confirmOld=window.confirm;let revoked=false;
    try{
     window.confirm=()=>true;
     cloudRequest=async(route,options)=>{if(route.startsWith('/auth/v1/logout?')){revoked=true;return null;}return original(route,options);};
     writeLocal(cloudSessionKey,cloudSession);
     await $('cloudLogout').onclick();
     return {revoked,cleared:cloudSession===null&&localStorage.getItem(cloudSessionKey)===null,owner:readLocal(mq30OwnerKey)?.account==='synthetic',retained:!!state.authorPaperDrafts?.['bio-A']};
    }finally{cloudRequest=original;window.confirm=confirmOld;}
   });
   assert.deepEqual(logout,{revoked:true,cleared:true,owner:true,retained:true});
   console.log('Cloud malformed/missing row guards, account binding, retained conflict history/quota failure and local+mock server logout PASS');
   // A previous request may finish after another tab signs out. Its result must
   // neither overwrite the local state nor resurrect the old session.
   const stale=await A.evaluate(async()=>{
    const original=cloudRequest,before=JSON.stringify(state);let writes=0,entered=false;
    try{
     cloudRequest=async(route,{method='GET'}={})=>{
      if(method!=='GET'){writes++;throw Error('unexpected write');}
      entered=true;
      const response=[{payload:{...cloneData(state),journal:{'2026-12-16':'synthetic stale response'}},revision:77}];
      // The response was already received by the network layer when sign-out arrived.
      mq30DropSession('Synthetic sign-out',false);
      return response;
     };
     await cloudSync(true);
     return {entered,writes,unchanged:JSON.stringify(state)===before,cleared:cloudSession===null,ready:cloudReady};
    }finally{cloudRequest=original;}
   });
   assert.deepEqual(stale,{entered:true,writes:0,unchanged:true,cleared:true,ready:false});
   const ack=await A.evaluate(()=>{
    let rejects=0;for(const value of [null,[{revision:8}],[{revision:9},{revision:9}]])try{mq30Ack(value,9);}catch{rejects++;}
    return {rejects,valid:mq30Ack([{revision:9}],9),race:mq30Ack([],9)};
   });
   assert.deepEqual(ack,{rejects:3,valid:true,race:false});
   console.log('Stale cloud response after local sign-out and exact revision acknowledgements PASS');


  }finally{await ca.close();await cb.close();}
  console.log('Browser smoke tests PASS');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
