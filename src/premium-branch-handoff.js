export const PREMIUM_BRANCH_STATUS_DELAY_MS=500;

// Exactly the selected route's first reading after its last intentional clip.
export function premiumBranchHandoff({premium,firstDoor,prior,scene}){
  if(!premium||!firstDoor||!prior?.clip||prior.theme!==firstDoor||scene?.theme!==firstDoor||
    scene.clip||scene.fork||scene.finale||!scene.fiveMinute)return null;
  return scene.still??null;
}

export function premiumBranchVoiceLoading({chapterStill,expectsVoice,voiceCue,sceneId,state,failed,revealed}){
  return Boolean(chapterStill&&expectsVoice&&!failed&&!revealed&&voiceCue&&voiceCue===sceneId&&state==="loading");
}
