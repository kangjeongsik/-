export const continuityMedia="/premium-media/journey/continuity/";
const clip=name=>"journey/continuity/"+name;

export function explorerVariant(gender){
  return gender==="female"?"female":"male";
}

export function explorerMedia(gender){
  const actor=explorerVariant(gender);
  const shot=name=>clip(actor+"-"+name);
  return {actor,portrait:continuityMedia+actor+"-crossroads.png",crossroads:shot("crossroads"),
    forest:shot("forest"),summit:shot("summit"),
    paths:{prosperity:shot("wealth-path"),career:shot("career-path"),bonds:shot("bonds-path")}};
}

export function premiumCuts(location,actor){
  switch(location){
    case "summary":return [{name:"temple",clip:"journey/temple",phase:"arrival"},{name:"altar",clip:clip("altar"),poster:continuityMedia+"temple-anchor.jpg",phase:"discovery"}];
    case "seasons":return [{name:"forest",clip:actor.forest,phase:"explore",cue:"forest"},{name:"lake",clip:clip("lake"),poster:continuityMedia+actor.actor+"-forest-hold.jpg",phase:"discovery"}];
    case "present":return [{name:"crossroads",clip:actor.crossroads,phase:"arrival",poster:actor.portrait}];
    case "prosperity":return [{name:"hall",clip:"journey/hall",phase:"arrival"},{name:"treasure",clip:clip("treasure"),poster:continuityMedia+"hall-anchor.jpg",phase:"discovery",cue:"treasure"}];
    case "career":return [{name:"palace",clip:"journey/palace",phase:"arrival"},{name:"palace-inside",clip:clip("palace-inside"),poster:continuityMedia+"palace-anchor.jpg",phase:"explore"}];
    case "bonds":return [{name:"garden",clip:"journey/garden",phase:"arrival"},{name:"red-thread",clip:clip("red-thread"),poster:continuityMedia+"garden-anchor.jpg",phase:"discovery"}];
    case "turning":return [{name:"clock",clip:"journey/clock",phase:"arrival"},{name:"clock-work",clip:clip("clock-work"),poster:continuityMedia+"clock-anchor.jpg",phase:"discovery"}];
    case "closing":return [{name:"summit",clip:actor.summit,phase:"arrival"},{name:"clouds",clip:clip("clouds"),poster:continuityMedia+actor.actor+"-summit-hold.jpg",phase:"discovery"}];
    case "final":return [{name:"book",clip:"book",phase:"arrival",cue:"book"},{name:"book-lights",clip:clip("book-lights"),poster:continuityMedia+"book-anchor.jpg",phase:"discovery"}];
    default:return [];
  }
}
