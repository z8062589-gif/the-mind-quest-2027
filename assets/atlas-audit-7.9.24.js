'use strict';
// Final batch of original geometric candidates; stable IDs and answers retained.
const mq24AtlasAnchors=[
  [
    "animal-insect",
    4,
    76,
    209,
    "Участок задней ноги"
  ],
  [
    "animal-fish",
    0,
    118,
    157,
    "Дуга жаберной крышки"
  ],
  [
    "animal-hydra",
    0,
    98,
    43,
    "Левое щупальце"
  ],
  [
    "animal-nematode",
    4,
    182.5,
    101,
    "Верхний изгиб половой трубки"
  ],
  [
    "animal-bivalve",
    0,
    157,
    85,
    "Верхняя часть мантии"
  ],
  [
    "micro-bacterium",
    3,
    304,
    246,
    "Дистальный участок жгутика"
  ],
  [
    "animal-snail",
    0,
    210,
    66,
    "Верхний виток раковины"
  ],
  [
    "micro-er",
    2,
    170,
    112,
    "Начальный участок гладкой ЭПС"
  ],
  [
    "micro-paramecium",
    3,
    226,
    144,
    "Ротовая бороздка"
  ],
  [
    "micro-sperm",
    3,
    160,
    148,
    "Начало жгутика"
  ],
  [
    "micro-oocyte",
    3,
    180,
    96,
    "Верхняя часть веретена"
  ],
  [
    "micro-enveloped-virus",
    3,
    148,
    123,
    "Верхняя лента генома"
  ],
  [
    "micro-mitosis-telo",
    2,
    88,
    132,
    "Хроматин первого ядра"
  ],
  [
    "cardiac-conduction",
    4,
    115,
    228,
    "Левая ветвь волокон"
  ],
  [
    "animal-crayfish",
    4,
    130,
    264,
    "Левая часть хвостового веера"
  ],
  [
    "animal-jellyfish",
    0,
    160,
    34,
    "Вершина зонтика"
  ],
  [
    "animal-jellyfish",
    3,
    50,
    149,
    "Начало левого щупальца"
  ],
  [
    "animal-frog-external",
    3,
    65,
    190,
    "Левая задняя конечность"
  ],
  [
    "animal-amniotic-egg",
    5,
    153,
    94,
    "Верхняя часть зародыша"
  ]
];
for(const [id,index,x,y] of mq24AtlasAnchors){const part=organModels[id]?.parts[index];if(!part)throw Error('Missing atlas anchor '+id+':'+index);Object.assign(part,{x,y});}
