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
   }
  }
  assert.deepEqual(layout,[]);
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
