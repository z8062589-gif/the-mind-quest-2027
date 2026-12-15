'use strict';
// Independent arithmetic/symbolic answer audit for the 7.9.25 short math banks.
// Expected values are computed from reviewed problem statements, not from answer keys.
// When a problem statement changes, review the corresponding independent formula.
const fs=require('node:fs'),path=require('node:path');
const files=["assets/bank-7.7.3.js","assets/bank-audit-7.9.1.js","assets/plus-7.6.1.js","assets/deep-7.7.0.js","assets/audit-7.7.2.js","assets/codifier-gaps-7.7.4.js","assets/topics-7.7.5.js","assets/topics-7.7.7.js","assets/exam-depth-7.7.8.js","assets/codifier-targets-7.9.21.js","assets/adaptive-learning-7.9.5.js"];
const src=Object.fromEntries(files.map(p=>[p,fs.readFileSync(path.resolve(__dirname,'..',p),'utf8')]));
const load=(path,name)=>{const c=src[path];const m=c.match(new RegExp("const "+name+"\\s*=\\s*"));const start=m.index+m[0].length,end=c.indexOf(";\n",start);return new Function("return "+c.slice(start,end))()};
const {quizzes,curriculum,extraWarm,academyExtra}=new Function(src[files[0]]+"\n"+src[files[1]]+"\nreturn {quizzes,curriculum,extraWarm,academyExtra};")();
const normalize=s=>String(s).trim().replace(/−/g,'-').replace(/,/g,'.').replace(/\s/g,'');
const num=s=>{const t=normalize(s);if(/^-?\d+\/\d+$/.test(t)){const [a,b]=t.split('/').map(Number);return a/b;}return /^-?\d+(?:\.\d+)?$/.test(t)?Number(t):NaN};
const errors=[];let warm=0,plus=0;
const eq=(got,expected,key)=>{if(typeof expected==="number"?!(Math.abs(num(got)-expected)<1e-8):normalize(got)!==normalize(expected))errors.push({key,got,expected})};
const choice=(q,e,k)=>{warm++;eq(q[1][q[2]],e,k)};
const short=(q,e,k)=>{warm++;eq(q[2],e,k)};
["3x²−2",1/4,2**2,Math.hypot(6,8),"(3; 2)"].forEach((v,i)=>choice(quizzes.math[i],v,"quiz:"+i));
[5,"cos x",6**2-4*5,2/6,3+4*4,"9π",8/2,4**3,1/2,120*.8].forEach((v,i)=>choice(extraWarm.math.choice[i],v,"extra-choice:"+i));
[(18+7)/5,3*2**2+2,3/10,3**4,12*7/2,2*3*5,-5,2400*.85,(2*60+90)/3,2*.5+1].forEach((v,i)=>short(extraWarm.math.short[i],v,"extra-short:"+i));
[2*36/9,2*4-3,Math.hypot(3,4,12),3/10,2*.8*.2,1+2**3,Math.log2(32)+Math.log2(4),3*2**2-2,4*4+3,1/(1/6+1/12),(7-1)/3,3**2-6*3+11].forEach((v,i)=>short(curriculum.math[i],v,"base:"+i));
let generated=[];
for(let j=1;j<=7;j++){
 const k=Math.ceil(j/2),first=j%2?(2*k+2)*(2*k+4)/2:Math.hypot(6*k,8*k);
 generated.push(first,j*(j+1)*(j+2)/3,2*(j/10)*(1-j/10),2**(j+1)+j,3*j*j-2*j+1,-j-1,j+2,(400+100*j)*.8*1.1,(j+2)*2+(j-1)*-3);
}
generated.push(10*Math.sqrt(13**2-5**2)/2,Math.sqrt(10**2-8**2),20*(3/2)**2,3**2*4,Math.hypot(6,8),24/3,3*(2**5-1),4**2-5,2,4,2,Math.round((4/10*3/9)*100)/100,3600/1.2,3/(5-2)+1,3,-.5,6,3,Math.round(6/36*100)/100,6*10*.5,48*3/4**2,3*4-2*5,-(3**2)+6*3-1,(1.1*1.2-1)*100,(12-3)/3,4);
if(generated.length!==academyExtra.math.length)throw Error("Warm inventory");
generated.forEach((v,i)=>{const q=academyExtra.math[i].q;if(Array.isArray(q[1]))choice(q,v,"academy:"+i);else short(q,v,"academy:"+i)});
const base=load(files[2],"plusDeck");
for(const line of src[files[2]].matchAll(/Object\.assign\(plusDeck\.math\.find.*?\}\);/g))new Function("plusDeck",line[0])(base);
const arrays=[
[base.math,[Math.hypot(9,12)/2,-2*3+5*4,120/(4*5),6/10,1-.3*.2,4**2-5,27**(2/3),6-10+4,Math.sqrt(36),12/(18-12),4/2,-2*2**2+8*2+1,Math.round(4/10*3/9*100)/100,5,500*(.18-.1)/(.3-.1),1-3]],
[load(files[3],"mqShortAdd").filter(q=>q.id==="math"),[Math.hypot(9,12)/2,2*-4+(-1)*2,6*6**2,.8*.4+.2*.6,4**2+3,16**(.75)*8**(-1/3),4*2**3-6*2,(200*.15+300*.05)/500*100,-2*2**2+8*2-3]],
[load(files[4],"mq72Short").filter(q=>q.id==="math"),[(25-7)/25,.4*.5+.6*.5,Math.sqrt(9),6/(7-1)+2]],
[load(files[5],"mq74Lessons").filter(q=>q.id==="math").flatMap(l=>l.tasks),[7,7-(-2)+1,(11+3)/2,6-(-2)+1,4,(3*2+4*5+5*3)/10]],
[load(files[6],"mq75NewLessons").filter(q=>q.id==="math").flatMap(l=>l.tasks),[(1-3)**2+2,(10+5)/3,4,3,4,3]],
[load(files[7],"mq77MoreLessons").filter(q=>q.id==="math").flatMap(l=>l.tasks),[2,.6*.02+.4*.05,5/10,8*7/2,4*4*3*2,24/4,36/4,1,2]],
[load(files[8],"mq78Lessons").filter(q=>q.id==="math").flatMap(l=>l.tasks),[]],
[load(files[9],"mq21Lessons").filter(q=>q.id==="math").flatMap(l=>l.tasks),[3*2**2-4*2+5,2**3+2*2,3**2-4*3,2*4/2+1*2/2,3**2/2+6*3-3**3/3,2*(6-1),2**4+6,2]],
[load(files[10],"mq95Extra").filter(q=>q.id==="math"),[4*2-3*5,(1-.6)*(1-.75),2]]
];
for(const [tasks,expected] of arrays){if(tasks.length!==expected.length)throw Error("Plus mismatch "+tasks.length+" / "+expected.length);for(let i=0;i<tasks.length;i++){eq(tasks[i].ans,expected[i],tasks[i].key);plus++;}}
if(warm!==126||plus!==61||errors.length)throw Error(JSON.stringify({warm,plus,errors}));
console.log(JSON.stringify({warm,plus,total:warm+plus,errors}));
