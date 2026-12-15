'use strict';
// Self-contained interactive models. No writes to account state.
const mqProcessStages={
mitosis:[
['G1, до репликации',1,1,'Хромосомы однохроматидные; клетка растёт.'],
['G2, после репликации',1,2,'Число хромосом прежнее, число молекул ДНК удвоено.'],
['Метафаза',1,2,'Двухроматидные хромосомы на экваторе.'],
['Анафаза, до цитокинеза',2,2,'Сестринские хроматиды разделились; в целой клетке удвоилось число хромосом.'],
['Дочерняя клетка',1,1,'После цитокинеза каждая дочерняя клетка сохраняет исходный набор.']],
meiosis:[
['До репликации',1,1,'Диплоидная клетка.'],
['Профаза I / метафаза I',1,2,'После репликации; гомологи образуют пары. В профазе I возможен кроссинговер.'],
['После мейоза I',0.5,1,'В каждой клетке гаплоидный набор двухроматидных хромосом.'],
['Метафаза II',0.5,1,'Двухроматидные хромосомы расположены на экваторе.'],
['После мейоза II',0.5,0.5,'В каждом продукте деления гаплоидный набор однохроматидных хромосом.']]
};
function mqStageCounts(n,kind,i){const s=mqProcessStages[kind][i];return [n*s[1],n*s[2]];}
function mqProcessRender(){
 const kind=$('mqProcessType').value,n=Number($('mqChromosomes').value),i=Number($('mqPhase').value),s=mqProcessStages[kind][i],counts=mqStageCounts(n,kind,i);
 $('mqPhaseLabel').textContent=s[0];$('mqProcessInfo').textContent=s[3];
 $('mqProcessQuestion').textContent='Исходная диплоидная клетка: 2n = '+n+'. Сколько хромосом и молекул ядерной ДНК в одной клетке на этой стадии?';
 $('mqProcessAnswer').hidden=true;$('mqProcessInputA').value='';$('mqProcessInputB').value='';$('mqProcessFeedback').textContent='';
}
function mqProcessInit(){
 for(const id of ['mqProcessType','mqChromosomes','mqPhase'])$(id).onchange=mqProcessRender;
 $('mqProcessCheck').onclick=()=>{
 const expected=mqStageCounts(Number($('mqChromosomes').value),$('mqProcessType').value,Number($('mqPhase').value));
 const a=$('mqProcessInputA').value.trim(),b=$('mqProcessInputB').value.trim();
 $('mqProcessFeedback').textContent=!a||!b?'Заполни оба поля.':Number(a)===expected[0]&&Number(b)===expected[1]?'Верно.':'Пока неверно. Считай хромосомы по центромерам, молекулы ДНК — по хроматидам.';
 };
 $('mqProcessReveal').onclick=()=>{const v=mqStageCounts(Number($('mqChromosomes').value),$('mqProcessType').value,Number($('mqPhase').value));$('mqProcessAnswer').hidden=false;$('mqProcessAnswer').textContent='Хромосом: '+v[0]+'; молекул ДНК: '+v[1]+'.';};
 mqProcessRender();
}
function mqCrossCalc(r,phase){return phase==='coupling'?[50-r/2,r/2,r/2,50-r/2]:[r/2,50-r/2,50-r/2,r/2];}
function mqCrossRender(){const r=Number($('mqCrossRate').value),phase=$('mqCrossPhase').value,p=mqCrossCalc(r,phase);
 $('mqCrossLabel').textContent=r+'%';$('mqCrossResult').replaceChildren(...['AB','Ab','aB','ab'].map((key,i)=>node('p',key+' → '+['AaBb','Aabb','aaBb','aabb'][i]+' · '+p[i].toLocaleString('ru-RU')+'%')));
 $('mqCrossExplain').textContent='В анализирующем скрещивании с ab/ab доли потомства равны долям гамет гетерозиготы. Некроссоверные гаметы вместе составляют '+(100-r)+'%, кроссоверные — '+r+'%. При 50% наблюдаемое распределение не отличить от независимого наследования.';
}
function mqGeoCalc(a){return {side:a*Math.SQRT2,area:a*a*Math.sqrt(3)/2,distance:a/Math.sqrt(3)};}
function mqGeoRender(){
 const a=Number($('mqGeoEdge').value),az=Number($('mqGeoAngle').value),v={shape:'box',a:4,b:4,c:4,az,el:25},p=mlProject(v),face=[4,1,3],edge=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]],names=['A','B','C','D','A₁','B₁','C₁','D₁'];
 const poly=face.map(i=>p[i].join(',')).join(' ');
 $('mqGeoSvg').innerHTML=mlSvg(edge.map(([i,j])=>mlLine(...p[i],...p[j])).join('')+'<polygon points="'+poly+'" fill="#9eb18a" fill-opacity=".4" stroke="#c9e0aa" stroke-width="2"/>'+p.map(([x,y],i)=>mlText(x,y-8,names[i])).join(''),'Сечение куба плоскостью A₁BD');
 $('mqGeoEdgeLabel').textContent=a;
 const g=mqGeoCalc(a);$('mqGeoResult').textContent='Сторона сечения: '+a+'√2; площадь: '+(a*a/2)+'√3 ≈ '+g.area.toFixed(2)+'; расстояние от A до плоскости: '+a+'/√3 ≈ '+g.distance.toFixed(2)+'.';
}
function mqParamCount(a){return a<0?0:a===0?2:a<1?4:a===1?3:2;}
function mqParamRender(){
 const a=Number($('mqParamA').value),X=x=>180+x*65,Y=y=>215-y*43;
 const points=Array.from({length:121},(_,i)=>{const x=-2.5+i*5/120;return X(x)+','+Y(Math.abs(x*x-1));}).join(' ');
 let roots=[];if(a>=0){roots=[-Math.sqrt(1+a),Math.sqrt(1+a)];if(a>0&&a<1)roots.push(-Math.sqrt(1-a),Math.sqrt(1-a));if(a===1)roots.push(0);}
 $('mqParamALabel').textContent=a.toLocaleString('ru-RU');$('mqParamGraph').innerHTML=mlSvg('<defs><clipPath id="mqParameterClip"><rect x="0" y="0" width="360" height="250"/></clipPath></defs>'+mlLine(10,Y(0),350,Y(0),'#727f68')+mlLine(X(0),10,X(0),244,'#727f68')+'<g clip-path="url(#mqParameterClip)"><polyline points="'+points+'" fill="none" stroke="#a9c48e" stroke-width="2.5"/>'+mlLine(10,Y(a),350,Y(a),'#d8bc79')+roots.map(x=>'<circle cx="'+X(x)+'" cy="'+Y(a)+'" r="4" fill="#e5b3a5"/>').join('')+'</g>','График модуля параболы и горизонтальная прямая');
 $('mqParamResult').textContent='Число различных корней: '+mqParamCount(a)+'. Корни — абсциссы точек пересечения.';
}
const mqMathFirst=[
['В треугольнике ABC угол C прямой, AC=9, BC=12. Найди радиус вписанной окружности.','3','Гипотенуза 15; r=(9+12−15)/2=3.'],
['Даны векторы a=(2;−3) и b=(4;5). Найди скалярное произведение.','-7','2·4+(−3)·5=−7.'],
['В прямоугольном параллелепипеде рёбра 3, 4 и 12. Найди длину пространственной диагонали.','13','√(9+16+144)=13.'],
['Из 40 билетов 8 выигрышных. Найди вероятность выиграть при выборе одного случайного билета.','0,2','8/40=0,2.'],
['В первой коробке 3 белых и 2 чёрных шара, во второй — 4 белых и 1 чёрный. Коробку выбирают равновероятно, затем один шар. Найди вероятность белого шара.','0,7','0,5·3/5+0,5·4/5=0,7.'],
['Реши уравнение log₃(x−2)=2.','11','x−2=9; x=11.'],
['Найди значение 27^(2/3)·9^(−1/2).','3','27^(2/3)=9, 9^(−1/2)=1/3.'],
['Найди угловой коэффициент касательной к графику y=x³−4x в точке x=2.','8','y′=3x²−4; y′(2)=8.'],
['Энергия конденсатора W=CU²/2. При C=0,002 Ф и W=0,4 Дж найди положительное напряжение U (В).','20','U²=0,8/0,002=400; U=20.'],
['Первый рабочий выполняет заказ за 6 часов, второй — за 12. За сколько часов они выполнят заказ вместе при неизменной производительности?','4','1/6+1/12=1/4 заказа в час.'],
['Функция f(x)=ax+b проходит через точки (1;4) и (3;10). Найди f(5).','16','a=3, b=1, f(5)=16.'],
['Найди наибольшее значение f(x)=−x²+6x−5 на отрезке [0;5].','4','f(x)=4−(x−3)²; максимум 4 при x=3.']
];
function mqTrialRender(){
 const root=$('mqTrialContent');root.replaceChildren();
 for(const [i,[q,a,ex]] of mqMathFirst.entries()){const d=node('details');d.append(node('summary','№ '+(i+1)+' · '+q),node('p','Ответ: '+a+' · '+ex));root.append(d);}
 for(let n=13;n<=19;n++){const q=mqDeepAdd.math.find(t=>t.n===n),d=node('details');d.append(node('summary','№ '+n+' · '+q.title),node('p',q.prompt,'dp-text'));const sol=node('details');sol.append(node('summary','Решение'),...q.steps.map(t=>node('p',t)));d.append(sol);root.append(d);}
}
function mqCoverageRender(){
 const root=$('mqCoverageActual');root.replaceChildren();
 for(const id of ['bio','math','rus']){const group=node('details');group.append(node('summary',({bio:'Биология',math:'Профмат',rus:'Русский язык'})[id]+' · '+curriculum[id].length+' позиций'));for(const [i,q] of curriculum[id].entries()){const n=i+1,short=plusDeck[id].filter(t=>t.n===n).length,deep=dpDeck[id].filter(t=>t.n===n).length;group.append(node('p','№ '+n+' · '+q[0]+' · базовая карточка 1; дополнительные краткие '+short+'; развёрнутые '+deep,'small'));}root.append(group);}
}
mqProcessInit();
for(const id of ['mqCrossRate','mqCrossPhase'])$(id).oninput=mqCrossRender;mqCrossRender();
for(const id of ['mqGeoEdge','mqGeoAngle'])$(id).oninput=mqGeoRender;mqGeoRender();
$('mqParamA').oninput=mqParamRender;mqParamRender();
$('mqMathTrial').ontoggle=()=>{if($('mqMathTrial').open)mqTrialRender();};
$('mqCoverageDetails').ontoggle=()=>{if($('mqCoverageDetails').open)mqCoverageRender();};
