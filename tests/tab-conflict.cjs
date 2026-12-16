'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const main=process.argv[2]||html.match(/<script src="\.\/(assets\/app-[^"]+)"/)[1];
const app=fs.readFileSync(path.join(root,main),'utf8'),source=app.slice(0,app.indexOf('const dateKey='));
const key='mind-quest-sasha-v1',fresh=()=>({version:1,days:{},modes:{},answered:{},rest:{},journal:{}});
function harness(start=JSON.stringify(fresh())){
 let value=start,writes=0,events=[],nodes=new Map();
 const storage={getItem:k=>k===key?value:null,setItem:(k,v)=>{if(k===key){writes++;value=v;}}};
 const tab=()=>{
  const listeners={},doc={getElementById:id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',hidden:true});return nodes.get(id)}};
  const c=vm.createContext({localStorage:storage,window:{addEventListener:(name,fn)=>listeners[name]=fn},document:doc});
  vm.runInContext(source,c);
  return {run:code=>vm.runInContext(code,c),event:()=>listeners.storage?.({key,newValue:value}),nodes};
 };
 return {tab,get:()=>value,set:v=>{value=v},writes:()=>writes};
}
// The original client loses A's independently saved field when B saves from stale state.
const h=harness(),a=h.tab(),b=h.tab();
a.run("state.journal.a='A';save(false)");
b.run("state.journal.b='B';save(false)");
assert.equal(JSON.parse(h.get()).journal.a,'A','a stale tab must never overwrite the first tab');
assert.equal(JSON.parse(h.get()).journal.b,undefined,'the unsaved tab must not silently claim success');
assert.equal(b.run('state.journal.b'),'B','the unsaved draft must remain available for export');
assert.equal(b.run('mq31Blocked'),true);
assert.equal(b.nodes.get('mq31TabNotice').hidden,false);
// Storage event stops further writes/dispatch without having to try an answer.
const e=harness(),first=e.tab(),second=e.tab();first.run("state.journal.x='updated';save(false)");second.event();
assert.equal(second.run('mq31CheckCurrent()'),false);
const old=e.get(),n=e.writes();second.run("state.journal.y='draft';save(false)");assert.equal(e.get(),old);assert.equal(e.writes(),n);
// Reload from the latest persisted state is writable and retains prior work.
const reloaded=e.tab();assert.equal(reloaded.run('state.journal.x'),'updated');assert.equal(reloaded.run("state.journal.z='new';save(false)"),true);
assert.deepEqual(JSON.parse(e.get()).journal,{x:'updated',z:'new'});
// Do not silently reset an unreadable persisted profile.
for(const data of ['broken JSON','',JSON.stringify({version:2})]){
 const malformed=harness(data),t=malformed.tab();assert.equal(t.run('save(false)'),false);assert.equal(malformed.get(),data);assert.equal(malformed.writes(),0);
}
console.log('Tab storage guard: stale write, storage event, draft retention, reload and malformed data PASS');
