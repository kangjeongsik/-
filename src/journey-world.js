export const journeyBrand="JOURNEY OF DESTINY";

export const journeyDoors=[
  {id:"prosperity",name:"재물의 길",topic:"재물운"},
  {id:"career",name:"성취의 길",topic:"사업운 · 직업운"},
  {id:"bonds",name:"인연의 길",topic:"애정운 · 배우자운 · 귀인운"}
];

export const journeyLocations={
  summary:"탄생의 신전",strength:"탄생의 신전",seasons:"기억의 숲",present:"현재의 갈림길",
  prosperity:"황금의 전당",career:"성취의 궁전",bonds:"인연의 정원",turning:"시간의 회랑",closing:"미래의 정상"
};
export const crossroadsArt="/premium-media/journey/crossroads-choice.png";

const stageTopics={
  child:[["흥미의 길","타고난 흥미"],["배움의 길","학습과 탐구"],["친구의 길","친구와 협력"]],
  teen:[["재능의 길","재능과 자원 활용"],["진로의 길","학업운 · 진로운"],["친구의 길","친구운 · 협업"]],
  young:[["자립의 길","재물운 · 생활 기반"],["진로의 길","역량 · 직업운"],["인연의 길","인연 · 인간관계"]],
  mid:[["재물의 길","재물운"],["전환의 길","전문성 · 직업운"],["인연의 길","인연 · 인간관계"]],
  mature:[["자원의 길","재물운 · 새로운 활동"],["경험의 길","경력 전환 · 경험 활용"],["인연의 길","교류 · 인연운"]],
  older:[["생활의 길","생활 자원 · 재물운"],["배움의 길","창작 · 경험 전수"],["교류의 길","인연운 · 사회 교류"]]
};
export function journeyDoorsForStage(stage){
  if(!Object.hasOwn(stageTopics,stage))return journeyDoors;
  return journeyDoors.map((door,index)=>({...door,name:stageTopics[stage][index][0],topic:stageTopics[stage][index][1]}));
}

export function journeyOrder(firstDoor){
  const doors=journeyDoors.map(door=>door.id);
  const route=doors.includes(firstDoor)?[firstDoor,...doors.filter(id=>id!==firstDoor)]:doors;
  return ["summary","strength","seasons","present",...route,"turning","closing"];
}
