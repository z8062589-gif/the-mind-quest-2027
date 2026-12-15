'use strict';
// Cube [0,a]^3. All points normalized to the unit cube; scale is applied to areas.
const mq97Vertices=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const mq97Edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
const mq97Names=['A','B','C','D','A₁','B₁','C₁','D₁'];
const mq97Points=[...mq97Vertices.map((p,i)=>({name:mq97Names[i],p})),...mq97Edges.map(([i,j])=>({name:'½ '+mq97Names[i]+mq97Names[j],p:mq97Vertices[i].map((v,k)=>(v+mq97Vertices[j][k])/2)}))];
const mq97Sub=(a,b)=>a.map((v,i)=>v-b[i]),mq97Dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),mq97Cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mq97Len=a=>Math.hypot(...a),mq97Unit=a=>a.map(v=>v/mq97Len(a));
function mq97Section(points,a=1){
 const eps=1e-8;if(!Array.isArray(points)||points.length!==3||!Number.isFinite(a)||a<=0||points.some(p=>!Array.isArray(p)||p.length!==3||p.some(x=>!Number.isFinite(x)||x<0||x>1)))return null;
 const n=mq97Cross(mq97Sub(points[1],points[0]),mq97Sub(points[2],points[0]));if(mq97Len(n)<eps)return null;
 const normal=mq97Unit(n),d=mq97Dot(normal,points[0]),vertices=[];
 function add(p){if(!vertices.some(q=>mq97Len(mq97Sub(p,q))<eps))vertices.push(p.slice());}
 for(const [i,j] of mq97Edges){
  const u=mq97Vertices[i],v=mq97Vertices[j],du=mq97Dot(normal,u)-d,dv=mq97Dot(normal,v)-d;
  if(Math.abs(du)<eps)add(u);if(Math.abs(dv)<eps)add(v);
  if(du*dv<0&&Math.abs(du)>eps&&Math.abs(dv)>eps){const t=du/(du-dv);add(u.map((x,k)=>x+t*(v[k]-x)));}
 }
 if(vertices.length<3)return null;
 const c=[0,1,2].map(k=>vertices.reduce((s,p)=>s+p[k],0)/vertices.length);
 const u=mq97Unit(mq97Sub(vertices[0],c)),v=mq97Cross(normal,u);
 vertices.sort((a,b)=>Math.atan2(mq97Dot(mq97Sub(a,c),v),mq97Dot(mq97Sub(a,c),u))-Math.atan2(mq97Dot(mq97Sub(b,c),v),mq97Dot(mq97Sub(b,c),u)));
 let area=0,perimeter=0;for(let i=0;i<vertices.length;i++){const p=mq97Sub(vertices[i],c),q=mq97Sub(vertices[(i+1)%vertices.length],c);area+=mq97Dot(normal,mq97Cross(p,q))/2;perimeter+=mq97Len(mq97Sub(p,q));}
 return {vertices,normal,d,area:Math.abs(area)*a*a,perimeter:perimeter*a};
}
function mq97Project(p,az,el){
 const x=p[0]-.5,y=p[1]-.5,z=p[2]-.5,theta=az*Math.PI/180,phi=el*Math.PI/180,u=x*Math.cos(theta)-y*Math.sin(theta),w=x*Math.sin(theta)+y*Math.cos(theta);
 return [180+132*u,120+132*(w*Math.sin(phi)-z*Math.cos(phi))];
}
const mq97Presets={
 corner:{label:'Треугольное · три середины у A',points:[8,11,16],formula:'x+y+z=1/2 · равносторонний треугольник'},
 diagonal:{label:'Диагональное · AA₁C₁C',points:[0,2,6],formula:'x=y · прямоугольник'},
 horizontal:{label:'Горизонтальное · половина высоты',points:[16,17,18],formula:'z=1/2 · квадрат'},
 hexagon:{label:'Шестиугольное · x+y+z=3/2',points:[9,10,17],formula:'x+y+z=3/2 · правильный шестиугольник'}
};
