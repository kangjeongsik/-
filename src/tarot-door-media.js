// Visual lanes are semantic choices, not a recommendation or a ranking.
// Each value follows the authored question's option order. S = make a move,
// G = tend or refine what is already there, L = step back and see more clearly.
const layout={
  love:{say:"SGL",pace:"SGL",distance:"SGL",conflict:"SGL"},
  crush:{signal:"SLG",ask:"SGL",message:"SLG",confess:"SGL"},
  reunion:{contact:"SGL",changed:"SGL",intent:"SGL",closure:"SGL"},
  money:{save:"SGL",income:"SGL",purchase:"SGL",buffer:"GLS"},
  work:{role:"SGL",overload:"SGL",recognition:"SGL",team:"GSL"},
  study:{method:"SGL",exam:"SGL",motivation:"SGL",priority:"SGL"},
  business:{launch:"SLG",scale:"SGL",partner:"SGL",customer:"SGL"},
  relationships:{boundary:"SGL",repair:"SGL",balance:"SGL",group:"SGL"},
  career:{switch:"SLG",fit:"SGL",offer:"SGL",skill:"SGL"},
  general:{start:"SGL",priority:"SGL",change:"GSL",balance:"SGL"}
};

export const tarotVisualLanes=Object.freeze(["summit","garden","lake"]);
const names={S:"summit",G:"garden",L:"lake"};
const legacy={advance:"summit",refine:"garden",pause:"lake"};

export function tarotQuestionMedia(topic,questionId){
  const choices=Object.hasOwn(layout,topic)?layout[topic]:null;
  const ordered=choices&&Object.hasOwn(choices,questionId)?choices[questionId]:null;
  if(!ordered||ordered.length!==3||new Set(ordered).size!==3)return null;
  return Array.from(ordered,symbol=>names[symbol]);
}

export function tarotDoorMedia(choice){
  const id=typeof choice==="string"?choice:choice?.id;
  const proposed=typeof choice==="object"&&choice?.media;
  return tarotVisualLanes.includes(proposed)?proposed:Object.hasOwn(legacy,id)?legacy[id]:null;
}

export function tarotDoorsByLane(choices){
  return [...choices].sort((a,b)=>tarotVisualLanes.indexOf(tarotDoorMedia(a))-tarotVisualLanes.indexOf(tarotDoorMedia(b)));
}
