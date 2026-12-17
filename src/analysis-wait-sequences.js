const universe="/premium-media/universe/";
const journey="/premium-media/journey/";
const ambient="/fortune-art/cinematic/";
export const waitingClips=Object.freeze({
  saju:Object.freeze([universe+"daily.mp4",journey+"garden.mp4",journey+"continuity/clouds.mp4",journey+"continuity/lake.mp4",ambient+"reveal-light.mp4",journey+"continuity/book-lights.mp4"]),
  tarot:Object.freeze([universe+"tarot.mp4","/fortune-orbit/tarot-book.mp4","/tarot-finale/garden.mp4","/tarot-finale/lake.mp4","/tarot-finale/summit.mp4",ambient+"reveal-light.mp4"]),
  premium:Object.freeze([journey+"gate.mp4",journey+"hall.mp4",journey+"continuity/palace-inside.mp4",journey+"continuity/clock-work.mp4",journey+"continuity/book-lights.mp4",journey+"continuity/clouds.mp4"])
});
export function waitClip(kind,index){
  if(kind==="premium-bridge")return [journey+"continuity/clouds.mp4",journey+"continuity/lake.mp4"][index%2];
  if(kind==="palm"||kind==="face")return kind==="palm"?(index===0?"/wait-films/palm-prologue.mp4":journey+"continuity/lake.mp4"):"/wait-films/face-optical-light.mp4";
  const clips=waitingClips[kind];
  if(!clips?.length||!Number.isSafeInteger(index)||index<0)return null;
  if(index===0)return "/wait-films/"+kind+"-prologue.mp4";
  // Never repeat the prologue. Cycle just the two ambient tail clips.
  return clips[clips.length-2+(index-1)%2];
}
