'use strict';
// A separate cosmetic collection. No XP bonuses, penalties, streak resets or locked learning content.
const mqRelics=[
 {id:'ember',level:1,name:'Искра в ладони',glyph:'✧',title:'Носитель искры',lore:'Любое большое путешествие начинается с маленького огня.',gift:'Сохрани этот огонь: сегодня достаточно одного посильного шага.'},
 {id:'compass',level:2,name:'Компас странника',glyph:'✥',title:'Странник',lore:'Стрелка не указывает кратчайшую дорогу. Она напоминает, куда ты решил идти.',gift:'Выбери один предмет по своему интересу, а не по количеству баллов.'},
 {id:'leaf',level:3,name:'Лист вечного леса',glyph:'❧',title:'Следопыт живого',lore:'На его прожилках словно начертана карта живых систем.',gift:'Открой любимую модель атласа и рассмотри её без проверки знаний.'},
 {id:'lens',level:5,name:'Линза ясности',glyph:'◈',title:'Хранитель ясности',lore:'Там, где казалось много загадок, проступает закономерность.',gift:'Выбери задачу, которая раньше казалась сложной. Посмотри, что изменилось.'},
 {id:'quill',level:7,name:'Перо Архива',glyph:'✦',title:'Хранитель слова',lore:'Перо запоминает не безупречные фразы, а мысли, которые стоило записать.',gift:'Запиши одну мысль, которую хочется сохранить до экзаменов.'},
 {id:'lantern',level:10,name:'Фонарь терпения',glyph:'✺',title:'Хранитель света',lore:'Его свет не становится слабее от того, что странник решил передохнуть.',gift:'Устрой себе небольшую паузу с любимой музыкой или чаем.'},
 {id:'hourglass',level:15,name:'Песочные часы памяти',glyph:'⌛',title:'Мастер памяти',lore:'Каждая песчинка возвращается тогда, когда приходит её время.',gift:'Вспомни то, что удалось понять несколько недель назад.'},
 {id:'key',level:20,name:'Ключ трёх земель',glyph:'⚿',title:'Хранитель трёх земель',lore:'Лес, Цитадель и Архив открывают разные дороги к одной цели.',gift:'Выбери любимое открытие из каждого предмета.'},
 {id:'moon',level:25,name:'Лунный оберег',glyph:'☾',title:'Путник под луной',lore:'Даже самая долгая ночь не требует идти без остановки.',gift:'Разреши себе вечер без учебных задач, если хочется отдохнуть.'},
 {id:'star',level:30,name:'Звезда исследователя',glyph:'✶',title:'Исследователь глубин',lore:'Знание не отменяет неизвестность. Оно помогает задавать лучшие вопросы.',gift:'Выбери один вопрос, который хочется изучить ради любопытства.'},
 {id:'crown',level:40,name:'Венец настойчивости',glyph:'♔',title:'Мастер пути',lore:'Он сделан не из побед, а из множества возвращений к делу.',gift:'Вспомни три достижения, которыми действительно гордишься.'},
 {id:'gate',level:50,name:'Печать нового мира',glyph:'✵',title:'Хранитель нового мира',lore:'За воротами начинается не конец пути, а следующая история.',gift:'Оставь в дневнике послание себе будущему.'}
];
const mqLevelQuests=[
 {id:'camp',level:2,name:'Огонь у костра',metric:'days',goal:3,unit:'учебных дня',desc:'Занимайся в три разных дня. Подряд не требуется.',route:'home',reward:{name:'Камень первого лагеря',glyph:'◆',title:'Хранитель очага',lore:'У каждого путешественника есть место, куда можно вернуться.',gift:'Напомни себе, что возвращение важнее непрерывной серии.'}},
 {id:'forest',level:3,name:'Тропы живых систем',metric:'bio',goal:10,unit:'разных заданий',desc:'Реши десять разных заданий по биологии без ошибки и подсказки в день решения.',route:'boss',reward:{name:'Семя мирового древа',glyph:'❖',title:'Друг живого',lore:'Маленькое семя хранит возможности целого леса.',gift:'Выбери в атласе организм, который удивляет тебя.'}},
 {id:'citadel',level:5,name:'Врата Цитадели',metric:'math',goal:10,unit:'разных заданий',desc:'Реши десять разных математических заданий чисто, без подсказок.',route:'boss',reward:{name:'Кристалл логики',glyph:'◇',title:'Страж Цитадели',lore:'Грани кристалла сходятся, как шаги хорошего доказательства.',gift:'Порадуйся одной задаче, в которой нашёл собственный ход.'}},
 {id:'archive',level:7,name:'Тайна Архива',metric:'rus',goal:10,unit:'разных заданий',desc:'Реши десять разных заданий по русскому языку чисто, без подсказок.',route:'boss',reward:{name:'Чернильная печать',glyph:'✒',title:'Летописец',lore:'На чистой странице остаётся место для твоего голоса.',gift:'Сохрани красивую фразу или мысль из прочитанного текста.'}},
 {id:'return',level:10,name:'Вернуться сильнее',metric:'recovered',goal:5,unit:'разобранных заданий',desc:'Реши чисто пять разных заданий, в которых раньше ошибался или брал подсказку. Решения должны быть в более поздний день.',route:'intelligence',reward:{name:'Осколок возрождения',glyph:'✷',title:'Возвращающийся',lore:'Трещина может стать началом новой формы.',gift:'Отметь ошибку, которая в итоге помогла разобраться.'}},
 {id:'focus',level:12,name:'Тихое время исследователя',metric:'focus',goal:120,unit:'минут фокуса',desc:'Накопи 120 минут завершённых фокус-сессий. Сессии могут быть короткими и в разные дни.',route:'quests',reward:{name:'Песчинка тишины',glyph:'◉',title:'Хранитель времени',lore:'Время становится заметным, когда ты отдаёшь его одному делу.',gift:'После следующей сессии сделай спокойный перерыв.'}},
 {id:'sanctuary',level:15,name:'Прибежище странника',metric:'rest',goal:5,unit:'дней отдыха',desc:'Отметь отдых в пять разных дней. Не обязательно подряд; учиться в эти дни не нужно.',route:'grace',reward:{name:'Оберег тишины',glyph:'☾',title:'Хранитель покоя',lore:'У отдыха тоже есть место в истории героя.',gift:'Выбери отдых без обязательного результата.'}},
 {id:'trial',level:20,name:'За порогом испытаний',metric:'exams',goal:3,unit:'завершённых пробника',desc:'Заверши авторский экзаменационный вариант каждого из трёх предметов. Балл не имеет значения; хотя бы один ответ должен быть записан.',route:'final',reward:{name:'Печать испытаний',glyph:'✪',title:'Прошедший испытания',lore:'Смелость — это попробовать, даже когда результат неизвестен.',gift:'После пробника выдели время на восстановление.'}},
 {id:'paths',level:25,name:'Союз трёх земель',metric:'balanced',goal:25,unit:'заданий на предмет',desc:'Накопи по 25 разных чистых решений по каждому из трёх предметов.',route:'study',reward:{name:'Триединый амулет',glyph:'✥',title:'Проводник трёх земель',lore:'Разные дороги пересекаются в понимании.',gift:'Выбери один любимый способ учиться и поделись им.'}},
 {id:'journey',level:35,name:'Долгая дорога',metric:'days',goal:30,unit:'учебных дней',desc:'Накопи 30 разных учебных дней. Паузы и смены не обнуляют прогресс.',route:'home',reward:{name:'Карта пройденного пути',glyph:'▧',title:'Ветеран пути',lore:'На карте отмечены не пропуски, а места, где ты уже побывал.',gift:'Сравни себя сегодняшнего только с собой в начале подготовки.'}}
];
function mqRelicMetrics(s,events,today,canonical){
 const groups=new Map(),days=new Set(),solved={bio:new Set(),math:new Set(),rus:new Set()},recovered=new Set();
 const date=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=today;
 for(const e of events||[]){
  if(!e||!solved[e.id]||!date(e.day)||e.self||!['ok','wrong','hint'].includes(e.result))continue;
  const k=[e.src,e.id,canonical?canonical(e):e.key].join('|'),gk=k+'|'+e.day,g=groups.get(gk)||{k,id:e.id,day:e.day,ok:false,bad:false};
  if(e.result==='ok')g.ok=true;else g.bad=true;
  groups.set(gk,g);days.add(e.day);
 }
 const mistakes=new Set();
 for(const g of [...groups.values()].sort((a,b)=>a.day.localeCompare(b.day)||a.k.localeCompare(b.k))){
  if(g.bad)mistakes.add(g.k);
  else if(g.ok){solved[g.id].add(g.k);if(mistakes.has(g.k))recovered.add(g.k);}
 }
 for(const field of ['days','warm'])for(const [d,v] of Object.entries(s[field]||{}))if(date(d)&&v&&typeof v==='object'&&(field==='days'?['bio','math','rus'].some(id=>v[id]===true):Object.values(v).some(x=>x===true)))days.add(d);
 let focus=0;
 for(const [d,v] of Object.entries(s.timer?.completed||{}))if(date(d)&&Number.isFinite(v?.minutes)&&v.minutes>0){focus+=v.minutes;days.add(d);}
 const exams=new Set();
 for(const a of Object.values(s.authorExamAttempts||{}))if(a&&Number.isFinite(a.finished)&&a.finished>0&&a.finished<=Date.parse(today+'T23:59:59+03:00')&&solved[a.subject]&&Object.values(a.answers||{}).some(v=>typeof v==='string'&&v.trim()))exams.add(a.subject);
 const counts=Object.fromEntries(Object.entries(solved).map(([k,v])=>[k,v.size]));
 return {...counts,balanced:Math.min(counts.bio,counts.math,counts.rus),recovered:recovered.size,days:days.size,focus,rest:Object.entries(s.rest||{}).filter(([d,v])=>date(d)&&v===true).length,exams:exams.size};
}
const mqRewardId=q=>'quest-'+q.id;
function mqRelicCatalog(){return [...mqRelics,...mqLevelQuests.map(q=>({id:mqRewardId(q),level:q.level,...q.reward,quest:q.id}))];}
function mqRelicEligible(id,level,metrics){
 const r=mqRelics.find(x=>x.id===id);if(r)return level>=r.level;
 const q=mqLevelQuests.find(x=>mqRewardId(x)===id);return !!q&&level>=q.level&&(metrics[q.metric]||0)>=q.goal;
}
function mqRelicOwned(s,id){return s.relics?.earned?.[id]===true&&mqRelicCatalog().some(r=>r.id===id);}
function mqRelicClaim(s,id,level,metrics){
 if(mqRelicOwned(s,id)||!mqRelicEligible(id,level,metrics))return false;
 if(!s.relics||typeof s.relics!=='object'||Array.isArray(s.relics))s.relics={};
 if(!s.relics.earned||typeof s.relics.earned!=='object'||Array.isArray(s.relics.earned))s.relics.earned={};
 s.relics.earned[id]=true;return true;
}
