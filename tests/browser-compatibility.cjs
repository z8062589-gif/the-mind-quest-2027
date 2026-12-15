'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
async function main(){
 const engine=process.env.MQ_BROWSER||'chromium';assert.ok(['chromium','firefox','webkit'].includes(engine));
 const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),rel=decodeURIComponent(u.pathname).split('/').filter(Boolean).join('/')||'index.html',p=path.resolve(root,rel);if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error('not found');res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(p).pipe(res);}catch{res.writeHead(404);res.end('Not found');}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await playwright[engine].launch({headless:true});const context=await browser.newContext({viewport:{width:375,height:812},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof mqDeviceInspect==='function'&&typeof mq75Topic==='function');
  const routes=['home','study','journey','intelligence','more','academy','boss','workshop-general','workshop-bio','workshop-math','workshop-rus','final','quests','admission','codex','grace','letters','account'];
  const layout=[];
  for(const width of [320,375,768,1440]){
   await page.setViewportSize({width,height:900});
   for(const route of routes){
    await page.evaluate(r=>{location.hash=r;showRoute(false);},route);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const result=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,visible:[...document.querySelectorAll('section[data-page]')].filter(e=>!e.hidden&&e.getClientRects().length).length}));
    if(!result.visible||result.scroll>result.width+2)layout.push({width,route,...result});
    const routeCheck=await page.evaluate(r=>{
     const expected=r.startsWith('workshop-')?'workshop':r,visible=[...document.querySelectorAll('section[data-page]')].filter(e=>!e.hidden&&e.getClientRects().length);
     const heading=mq29CurrentHeading(),dock=document.querySelector('.shell-nav'),active=[...dock.querySelectorAll('[aria-current=page]')];
     return {correct:visible.every(e=>e.dataset.page===expected),heading:!!heading&&heading.tabIndex===-1,nav:active.length===1&&active[0].dataset.shellNav===(shellGroups[expected]||'home'),mobile:innerWidth>720||dock.getBoundingClientRect().bottom<=innerHeight+1};
    },route);
    if(!Object.values(routeCheck).every(Boolean))layout.push({width,route,...routeCheck});
    if(engine==='chromium'&&[375,1440].includes(width)){
     const dir=path.join(root,'artifacts','ui');fs.mkdirSync(dir,{recursive:true});
     await page.screenshot({path:path.join(dir,width+'-'+route+'.png'),animations:'disabled'});
    }
   }
  }
  assert.deepEqual(layout,[]);
  await page.setViewportSize({width:375,height:812});
  // A new document has a defined sequential focus start; hash navigation retains the prior start.
  await page.goto('http://127.0.0.1:'+server.address().port+'/?mq-ui-keyboard=1#home',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof mq29FocusContent==='function');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'mq29Skip');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement===mq29CurrentHeading()),true);
  const studyNav=page.locator('[data-shell-nav=study]');await studyNav.focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.activeElement===mq29CurrentHeading()&&location.hash==='#study',{},{timeout:4000});
  assert.ok(await page.locator('#mq29ContinueStudy').isVisible());
  // The study shortcut must not call a scroll-only handler while its target is hidden.
  const resume=await page.evaluate(()=>{
   const original=$('homeContinue').onclick;
   const route=mq75Route;
   let wasVisible=false,invoked=false;
   // Wrap only this invocation in the isolated test. Production route refresh installs the handler.
   const oldIntel=intelHome;
   try{intelHome=function(){oldIntel();$('homeContinue').onclick=()=>{invoked=true;wasVisible=!$('character').hidden;};};$('mq29ContinueStudy').click();return {invoked,wasVisible};}
   finally{intelHome=oldIntel;$('homeContinue').onclick=original;}
  });
  assert.deepEqual(resume,{invoked:true,wasVisible:true});
  await page.evaluate(()=>mq75Route('study'));

  const mobile=await page.evaluate(()=>({font:parseFloat(getComputedStyle($('mq75Search')).fontSize),dock:document.querySelector('.shell-nav').getBoundingClientRect().height,padding:parseFloat(getComputedStyle(document.body).paddingBottom),scrollPadding:parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)}));
  assert.ok(mobile.font>=16&&mobile.padding>=mobile.dock&&mobile.scrollPadding>=mobile.dock,JSON.stringify(mobile));
  const theory=await page.evaluate(()=>{const r=mq28Theory[0],matches=mq75Find(r[2],r[0]).filter(x=>x.kind==='theory'&&x.title===r[2]);if(matches.length!==1)return false;matches[0].open();return [...$('thBlocks').querySelectorAll('details')].some(x=>x.open&&x.querySelector('summary')?.textContent===mq28TheoryTitle(r));});
  assert.equal(theory,true);
  const before=await page.evaluate(()=>JSON.stringify(state));
  await page.evaluate(()=>{mq75Route('study');mq75BuildIndex();mq75BuildIndex();});
  assert.equal(await page.evaluate(()=>JSON.stringify(state)),before);
  console.log(engine+': route identity, keyboard skip/navigation, mobile input/dock and theory search PASS');

  await page.evaluate(()=>mq75Topic('rus','3.2.1'));
  const card=page.locator('#mq75-topic-rus-3-2-1');
  assert.equal(await card.evaluate(e=>e.open),true);
  await card.locator('details > summary').first().click();assert.ok(await card.locator('details > p').first().isVisible());
  await page.evaluate(()=>{location.hash='account';showRoute(false);$('mqDevicePanel').open=true;});
  await page.locator('#mqDeviceRun').click();await page.locator('#mqDeviceReport').waitFor({state:'visible'});
  const report=JSON.parse(await page.locator('#mqDeviceReport').textContent());assert.equal(report.localStorage,'ok');assert.equal(report.cloudRoundTrip,'not-tested');
  assert.deepEqual(errors,[]);console.log(engine+': 72 layout combinations, supplemental navigation, device report, no page errors PASS');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
