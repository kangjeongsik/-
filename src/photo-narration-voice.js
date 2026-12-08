export const photoVoicePreference="fortunePhotoNarratorVoiceURI";

export function localPhotoVoices(voices){
  return voices.filter(voice=>voice.localService&&/^ko(?:[-_]|$)/i.test(voice.lang));
}
export function selectPhotoNarrator(voices,voiceURI,explicit=false){
  if(explicit&&!voiceURI)return undefined;
  const korean=localPhotoVoices(voices);
  const preferred=korean.find(voice=>voice.voiceURI===voiceURI&&
    (explicit||!/heami/i.test(voice.name+" "+voice.voiceURI)));
  if(preferred||explicit)return preferred;
  const natural=korean.filter(v=>!/heami/i.test(v.name+" "+v.voiceURI));
  return natural.find(v=>/natural|neural|premium/i.test(v.name))??
    natural.find(v=>v.default)??natural[0]??korean[0];
}

export function speakPhotoNarration(text,rate,done,volume,{onStart,onError,voiceURI}={}){
  try{
    const synth=window.speechSynthesis;
    let preferred=voiceURI;
    if(preferred===undefined){try{preferred=localStorage.getItem(photoVoicePreference);}catch{}}
    const voice=selectPhotoNarrator(synth.getVoices(),preferred,voiceURI!==undefined);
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
