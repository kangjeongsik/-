// Lobby guidance and an active film cannot own the shared player at once.
// A buffered premium film is already mounted while the full report is still loading.
export function guidanceVoiceScreen({screen,intro,premiumPlaying}){
 if((screen==="loading"||screen==="result")&&premiumPlaying&&!intro)return "premium-film";
 return intro?"intro":screen;
}

// The report/intro player owns its own audio. A parent passive effect may run
// after a child's first cue starts; never stop that cue from lobby guidance.
// Only the previous lobby-owned fixed cue is cleaned up before handoff.
export function runGuidanceVoiceEffect({screen,guidanceScreen,consultationVoice,voiceAllowed,voiceVolume,finishing,welcomed,cue,playGuidance,stopFixedVoice}){
 if(["premium-film","intro","result"].includes(guidanceScreen))return;
 if(guidanceScreen==="loading"&&!consultationVoice){stopFixedVoice();return;}
 if(screen==="attract"&&finishing.current){finishing.current=false;playGuidance("finish");}
 else if(cue&&!(cue==="welcome"&&welcomed.current)){
  if(cue==="welcome"&&voiceAllowed&&voiceVolume>0)welcomed.current=true;
  playGuidance(cue);
 }else stopFixedVoice();
 return stopFixedVoice;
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
