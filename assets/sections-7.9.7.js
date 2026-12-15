'use strict';
let mq97Selected=[],mq97Built=false,mq98SectionCache=null;
function mq97SectionRender(rebuild=true){
 const host=$('mq97SectionDrawing'),a=Number($('mq97SectionSize').value),az=Number($('mq97SectionAz').value),el=Number($('mq97SectionEl').value),kind=$('mq97SectionKind').value;
 const project=p=>mq97Project(p,az,el),v=mq97Vertices.map(project),stamp=mq97Selected.join(',')+':'+a;
 if(mq97Built&&mq98SectionCache?.stamp!==stamp)mq98SectionCache={stamp,result:mq97Section(mq97Selected.map(i=>mq97Points[i].p),a)};
 const r=mq97Built?mq98SectionCache.result:null;
 $('mq97SectionSizeLabel').textContent=String(a);$('mq97SectionAzLabel').textContent=az+'°';$('mq97SectionElLabel').textContent=el+'°';
 $('mq97SectionPrompt').textContent=kind==='free'?'Выбери любые три точки, не лежащие на одной прямой.':mq97Presets[kind].label+' · выбери три точки, определяющие эту плоскость.';
 let svg=mq97Edges.map(([i,j])=>mlLine(...v[i],...v[j])).join('');
 if(r)svg+='<polygon points="'+r.vertices.map(p=>project(p).join(',')).join(' ')+'" fill="#9eb18a" fill-opacity=".42" stroke="#c9e0aa" stroke-width="2"/>';
 for(const [i,p] of mq97Points.entries()){const [x,y]=project(p.p),selected=mq97Selected.includes(i);svg+='<circle cx="'+x+'" cy="'+y+'" r="'+(selected?5:3)+'" fill="'+(selected?'#a9c48e':'#dfc17a')+'"/>';if(i<8||selected)svg+=mlText(x,y-8,p.name);}
 host.innerHTML=mlSvg(svg,'Каркас куба и построенное сечение');
 if(rebuild)$('mq97SectionPoints').replaceChildren(...mq97Points.map((p,i)=>{const b=studyButton(p.name,()=>{if(mq97Selected.includes(i))mq97Selected=mq97Selected.filter(k=>k!==i);else if(mq97Selected.length<3)mq97Selected.push(i);else return;mq97Built=false;$('mq97SectionFeedback').textContent='';mq97SectionRender();});b.classList.toggle('selected',mq97Selected.includes(i));b.setAttribute('aria-pressed',String(mq97Selected.includes(i)));b.disabled=mq97Selected.length===3&&!mq97Selected.includes(i);return b;}));
 $('mq97SectionBuild').disabled=mq97Selected.length!==3;
 $('mq97SectionResult').textContent=r?'Вершин: '+r.vertices.length+' · площадь: '+r.area.toLocaleString('ru-RU',{maximumFractionDigits:4})+' · периметр: '+r.perimeter.toLocaleString('ru-RU',{maximumFractionDigits:4}):'';
}
function mq97SectionBuild(){
 const a=Number($('mq97SectionSize').value),kind=$('mq97SectionKind').value,r=mq97Section(mq97Selected.map(i=>mq97Points[i].p),a);
 if(!r){$('mq97SectionFeedback').textContent='Точки не определяют плоскость с ненулевой площадью сечения. Выбери другие.';return;}
 mq97Built=true;
 if(kind==='free')$('mq97SectionFeedback').textContent='Плоскость пересекает куб. Площадь вычислена по пространственным координатам.';
 else{const preset=mq97Presets[kind],expected=mq97Section(preset.points.map(i=>mq97Points[i].p),a),same=Math.abs(Math.abs(mq97Dot(r.normal,expected.normal))-1)<1e-8&&expected.vertices.every(p=>Math.abs(mq97Dot(r.normal,p)-r.d)<1e-8);
 $('mq97SectionFeedback').textContent=same?'Верно. '+preset.formula+' (координаты в долях ребра).':'Построена другая плоскость. Сравни с условием и измени точки.';}
 mq97SectionRender();
}
function mq97SectionReset(){mq97Selected=[];mq97Built=false;$('mq97SectionFeedback').textContent='';mq97SectionRender();}
$('mq97SectionKind').onchange=mq97SectionReset;
for(const k of ['Size','Az','El'])$('mq97Section'+k).oninput=()=>mq97SectionRender(false);
$('mq97SectionBuild').onclick=mq97SectionBuild;$('mq97SectionReset').onclick=mq97SectionReset;
$('mq97SectionDemo').onclick=()=>{const p=mq97Presets[$('mq97SectionKind').value];if(!p)return;mq97Selected=p.points.slice();mq97SectionBuild();};
$('mq97SectionKind').addEventListener('change',()=>{$('mq97SectionDemo').disabled=$('mq97SectionKind').value==='free';});
// Defer the SVG and its 20 point controls until the laboratory is opened.
const mq97SectionLab=$('mq97SectionLab');
mq97SectionLab.addEventListener('toggle',()=>{if(mq97SectionLab.open&&!$('mq97SectionDrawing').firstElementChild)mq97SectionReset();});
if(mq97SectionLab.open)mq97SectionReset();
