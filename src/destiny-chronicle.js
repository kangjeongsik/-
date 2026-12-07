export const chronicleTitle = "나의 운명 연대기";
// The report section IDs also belong to persisted orders and shared readings.
export const chronicleChapters = [
  {id:"summary",title:"운명의 시작",sections:["summary","chart","elements","personality"],art:"lobby/premium.webp"},
  {id:"strength",title:"당신 안에 숨겨진 힘",sections:["blessings","strengths"],art:"reveal/major-19.webp"},
  {id:"prosperity",title:"부와 성취의 길",sections:["wealth","career"],art:"reveal/pentacles-9.webp"},
  {id:"bonds",title:"인연의 의미",sections:["love","family","benefactors","relationships","lifestyle"],art:"lobby/couple.webp"},
  {id:"seasons",title:"인생의 계절",sections:["past","lifetime"],art:"reveal/major-9.webp",timeline:"decade"},
  {id:"turning",title:"빛나는 순간",sections:["decade"],art:"reveal/major-10.webp",timeline:"highlights"},
  {id:"present",title:"지금 서 있는 자리",sections:["annual","planning"],art:"reveal/major-7.webp",timeline:"annual"},
  {id:"monthly",title:"다가오는 열두 달",sections:["monthly"],art:"reveal/major-18.webp",timeline:"monthly"},
  {id:"closing",title:"운명을 열어가는 열쇠",sections:["closing","advice"],art:"reveal/major-21.webp"}
];

export function chronicleSelection(key){
  return chronicleChapters.find(chapter=>chapter.id===key)?.id
    ??chronicleChapters.find(chapter=>chapter.sections.includes(key))?.id;
}
