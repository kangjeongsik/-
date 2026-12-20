export const PREMIUM_LONG_WAIT_MS=4500;
export const PREMIUM_PREP_LABEL="상담 음성을 준비하고 있어요.";
export function pendingPremiumVoice({premium,playing,expectsVoice,voiceCue,voiceFailed,revealReading}){
 return Boolean(premium&&playing&&expectsVoice&&voiceCue&&!voiceFailed&&!revealReading);
}
export function armPremiumLongWait({pending,voiceCue,setCue,register=setTimeout,clear=clearTimeout}){
 if(!pending||!voiceCue){setCue(null);return;}
 let owning=true;
 const timer=register(()=>{if(owning)setCue(voiceCue);},PREMIUM_LONG_WAIT_MS);
 return ()=>{owning=false;clear(timer);};
}
export function premiumLongWaitPresentation({pending,voiceCue,longVoiceWaitCue,canSkipScene}){
 const longVoiceWait=Boolean(pending&&voiceCue&&longVoiceWaitCue===voiceCue);
 const voicePrepLabel=longVoiceWait?(canSkipScene?"음성 연결에 시간이 걸려요. ‘미리 넘기기’로 다음 장면을 볼 수 있어요.":"음성 연결에 시간이 걸리고 있어요. 준비되면 이 장면에서 이어갈게요."):PREMIUM_PREP_LABEL;
 return {longVoiceWait,voicePrepLabel};
}