export const continuityMedia="/premium-media/journey/continuity/";
const clip=name=>"journey/continuity/"+name;
export const journeyBranchDirections=Object.freeze({prosperity:"left",career:"center",bonds:"right"});
const misleadingTravelPaths=new Set([clip("male-bonds-path"),clip("female-wealth-path")]);
const verifiedTravelPaths=new Set([clip("male-bonds-path-verified"),clip("female-wealth-path-verified")]);

// Keep the actual branch and stage order; never substitute footage of a different direction.
export function vettedJourneyScene(scene){
  if(!scene||scene.phase!=="travel"||!Object.hasOwn(journeyBranchDirections,scene.theme))return scene;
  if(verifiedTravelPaths.has(scene.clip))return {...scene,fallbackDirection:journeyBranchDirections[scene.theme]};
  if(!misleadingTravelPaths.has(scene.clip))return scene;
  const {clip:omittedClip,cue:omittedCue,...stage}=scene;
  return {...stage,branchDirection:journeyBranchDirections[scene.theme]};
}
export function selectedJourneyTravel(scenes,door){
  if(!Object.hasOwn(journeyBranchDirections,door))return null;
  return scenes.find(scene=>scene.key===`travel-${door}`&&scene.theme===door&&scene.phase==="travel")??null;
}
export function nextJourneyScene(scenes,current,firstDoor){
  if(scenes[current]?.fork)return selectedJourneyTravel(scenes,firstDoor);
  return scenes[current+1];
}
export function isTimedFilmScene(scene){
  return Boolean(scene&&!scene.fork&&!scene.finale&&!scene.clip);
}

export function explorerVariant(gender){
  return gender==="female"?"female":"male";
}

export function explorerMedia(gender){
  const actor=explorerVariant(gender);
  const shot=name=>clip(actor+"-"+name);
  return {actor,portrait:continuityMedia+actor+"-crossroads.png",crossroads:shot("crossroads"),
    forest:shot("forest"),summit:shot("summit"),
    paths:{prosperity:shot(actor==="female"?"wealth-path-verified":"wealth-path"),
      career:shot("career-path"),bonds:shot(actor==="male"?"bonds-path-verified":"bonds-path")}};
}

export function premiumReadingStill(location,actor){
  const name={summary:"temple-anchor",seasons:actor.actor+"-forest-hold",prosperity:"hall-anchor",
    career:"palace-inside-hold",bonds:"red-thread-hold",turning:"clock-anchor",closing:actor.actor+"-summit-hold"}[location];
  return name?continuityMedia+name+".jpg":null;
}

export function premiumCuts(location,actor){
  switch(location){
    case "summary":return [{name:"temple",clip:"journey/temple",phase:"arrival"}];
    case "seasons":return [{name:"forest",clip:actor.forest,phase:"explore",cue:"forest"}];
    case "present":return [{name:"crossroads",clip:actor.crossroads,phase:"arrival",poster:actor.portrait}];
    case "prosperity":return [{name:"hall",clip:"journey/hall",phase:"arrival",cue:"treasure"}];
    case "career":return [{name:"palace",clip:"journey/palace",phase:"arrival"},{name:"palace-inside",clip:clip("palace-inside"),poster:continuityMedia+"palace-anchor.jpg",phase:"explore"}];
    case "bonds":return [{name:"garden",clip:"journey/garden",phase:"arrival"},{name:"red-thread",clip:clip("red-thread"),poster:continuityMedia+"garden-anchor.jpg",phase:"discovery"}];
    case "turning":return [{name:"clock",clip:"journey/clock",phase:"arrival"}];
    case "closing":return [{name:"summit",clip:actor.summit,phase:"arrival"}];
    case "final":return [{name:"book",clip:"book",phase:"arrival",cue:"book"},{name:"book-lights",clip:clip("book-lights"),poster:continuityMedia+"book-anchor.jpg",phase:"discovery"}];
    default:return [];
  }
}
