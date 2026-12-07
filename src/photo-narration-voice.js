export const photoVoicePreference="fortunePhotoNarratorVoiceURI";

export function localPhotoVoices(voices){
  return voices.filter(voice=>voice.localService&&/^ko(?:-|$)/i.test(voice.lang));
}
export function selectPhotoNarrator(voices,voiceURI,explicit=false){
  if(!voiceURI)return undefined;
  return localPhotoVoices(voices).find(voice=>voice.voiceURI===voiceURI&&
    (explicit||!/heami/i.test(voice.name+" "+voice.voiceURI)));
}

export function speakPhotoNarration(text,rate,done,volume,{onStart,onError,voiceURI}={}){
  try{
    const synth=window.speechSynthesis;
    const voice=selectPhotoNarrator(synth.getVoices(),
      voiceURI===undefined?localStorage.getItem(photoVoicePreference):voiceURI,voiceURI!==undefined);
    if(!voice)return false;
    const speech=new SpeechSynthesisUtterance(text);
    speech.lang=voice.lang;
    speech.voice=voice;
    speech.rate=rate;
    speech.volume=volume;
    speech.onstart=onStart??null;
    speech.onend=done;
    speech.onerror=onError??done;
    synth.resume();
    synth.speak(speech);
    return true;
  }catch{
    return false;
  }
}
