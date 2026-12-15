'use strict';
// Reviewed marker anchors; preserve model/part IDs and answers. Geometry is not scientific certification.
const mq23AtlasAnchors=[
  [
    "plant-pine",
    0,
    100,
    96,
    "Средняя хвоинка"
  ],
  [
    "micro-nucleus",
    2,
    112,
    86,
    "Верхняя лента хроматина"
  ],
  [
    "animal-planaria",
    1,
    160,
    133,
    "Продольная ветвь кишечника"
  ],
  [
    "animal-bivalve",
    3,
    270,
    182,
    "Верхнее сифонное отверстие"
  ],
  [
    "animal-spider",
    2,
    80,
    116,
    "Левая третья ходильная нога"
  ],
  [
    "animal-spider",
    3,
    145,
    44,
    "Левая хелицера"
  ],
  [
    "animal-spider",
    4,
    150,
    270,
    "Левая паутинная бородавка"
  ],
  [
    "blood-cells",
    0,
    94,
    92,
    "Кольцевая окрашенная часть эритроцита"
  ],
  [
    "animal-fish-gill",
    1,
    160,
    80,
    "Верхний жаберный лепесток"
  ],
  [
    "animal-fish-gill",
    2,
    185,
    138,
    "Пластинка второго ряда"
  ],
  [
    "micro-paramecium",
    0,
    63,
    79,
    "Левая ресничка второго ряда"
  ],
  [
    "micro-membrane",
    1,
    121,
    119,
    "Гидрофобный хвост верхнего слоя"
  ],
  [
    "micro-cilium",
    2,
    149,
    150,
    "Одна из центральных микротрубочек"
  ],
  [
    "micro-oocyte",
    0,
    46,
    150,
    "Кольцо лучистого венца"
  ],
  [
    "micro-dna",
    4,
    160,
    154,
    "Первая водородная связь третьей пары"
  ],
  [
    "micro-enveloped-virus",
    1,
    260,
    89,
    "Поверхностный белок верхней правой стороны"
  ],
  [
    "micro-mitosis-meta",
    3,
    160,
    233,
    "Штрих экваториальной плоскости"
  ],
  [
    "micro-mitosis-ana",
    3,
    73.5,
    175.5,
    "Середина нижней левой микротрубочки"
  ],
  [
    "micro-meiosis-meta1",
    0,
    145,
    103,
    "Хромосома первого бивалента"
  ],
  [
    "micro-meiosis-meta1",
    1,
    145,
    194,
    "Хромосома второго бивалента"
  ],
  [
    "micro-meiosis-meta1",
    3,
    95,
    172,
    "Середина нижней левой нити веретена"
  ],
  [
    "cardiac-conduction",
    3,
    172.5,
    220,
    "Середина правой ножки пучка"
  ],
  [
    "animal-shark",
    0,
    95,
    153,
    "Средняя жаберная щель"
  ],
  [
    "animal-feather",
    3,
    196,
    160,
    "Середина правой бородки"
  ],
  [
    "animal-trachea",
    2,
    177.5,
    113,
    "Середина верхнего ответвления трахеи"
  ],
  [
    "animal-trachea",
    3,
    234.5,
    81.5,
    "Середина верхней нисходящей трахеолы"
  ],
  [
    "animal-trachea",
    4,
    280,
    176,
    "Центр четвёртой клетки ткани"
  ]
];
for(const [id,index,x,y] of mq23AtlasAnchors){const part=organModels[id]?.parts[index];if(!part)throw Error('Missing atlas anchor '+id+':'+index);Object.assign(part,{x,y});}
