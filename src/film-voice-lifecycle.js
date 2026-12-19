// Lobby guidance and an active film cannot own the shared player at once.
// A buffered premium film is already mounted while the full report is still loading.
export function guidanceVoiceScreen({screen,intro,premiumPlaying}){
 if((screen==="loading"||screen==="result")&&premiumPlaying&&!intro)return "premium-film";
 return intro?"intro":screen;
}
export const filmVoiceStartDeadlineMs=52000;
export function filmVoiceGate({expectsVoice,voiceCue,sceneId,enabled,state,finishedCue,expiredCue}){
 const same=Boolean(voiceCue&&voiceCue===sceneId);
 const finished=Boolean(expectsVoice&&voiceCue&&finishedCue===voiceCue);
 const failed=Boolean(expectsVoice&&!finished&&(!enabled||voiceCue&&expiredCue===voiceCue||
   same&&["unavailable","blocked","failed"].includes(state)));
 const speaking=expectsVoice&&!failed&&same&&state==="playing";
 return {finished,failed,speaking,reveal:!expectsVoice||speaking||finished};
}

export function filmVoiceDeadline({sceneId,state,voiceCue}){
 if(!voiceCue||sceneId===voiceCue&&state==="playing")return null;
 return {stop:!sceneId||sceneId===voiceCue};
}
