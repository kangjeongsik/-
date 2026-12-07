import React,{useEffect,useRef} from "react";
import {guidance,guidanceClip,voices} from "./voice-guidance";

export function ConsultantSettings({settings,setSettings}){
  const current=useRef(null);
  function stop(){
    current.current?.pause();
    current.current=null;
    window.speechSynthesis?.cancel();
  }
  useEffect(()=>stop,[]);
  const set=(key,value)=>{stop();setSettings({...settings,[key]:value});};
  function preview(legacy){
    stop();
    const volume=(settings.storyVoiceVolume??90)/100;
    if(legacy){
      if(!window.speechSynthesis)return;
      const utterance=new SpeechSynthesisUtterance(guidance.tarot);
      utterance.lang="ko-KR";
      utterance.rate=.86;
      utterance.pitch=.86;
      utterance.volume=volume;
      const available=window.speechSynthesis.getVoices().filter(voice=>voice.lang.toLowerCase().startsWith("ko"));
      utterance.voice=available.find(voice=>/google|korean|한국|natural/i.test(voice.name))||available[0]||null;
      window.speechSynthesis.speak(utterance);
      return;
    }
    const player=new Audio(guidanceClip(settings.consultantVoice,"tarot"));
    player.volume=volume;
    player.playbackRate=Number(settings.consultantVoiceRate??.95);
    current.current=player;
    void player.play().catch(()=>{});
  }
  return <fieldset>
    <legend>상담사 음성</legend>
    <label className="check"><input type="checkbox" checked={settings.consultantVoiceEnabled!==false}
      onChange={event=>set("consultantVoiceEnabled",event.target.checked)}/> 상담사 안내 음성 사용</label>
    <label>음성 선택<select value={settings.consultantVoice||voices[0].id} onChange={event=>set("consultantVoice",event.target.value)}>
      {voices.map(({id,label})=><option key={id} value={id}>{label}</option>)}
    </select></label>
    <label>상담사 음량<input type="range" min="0" max="100" value={settings.storyVoiceVolume??90}
      onChange={event=>set("storyVoiceVolume",Number(event.target.value))}/></label>
    <label>재생 속도 {settings.consultantVoiceRate??.95}배<input type="range" min=".8" max="1.1" step=".05"
      value={settings.consultantVoiceRate??.95} onChange={event=>set("consultantVoiceRate",Number(event.target.value))}/></label>
    <button type="button" className="secondary" onClick={()=>preview(false)}>선택 음성 미리듣기</button>
    <button type="button" className="secondary" onClick={()=>preview(true)}>기존 기기 음성 비교</button>
    <button type="button" className="secondary" onClick={stop}>미리듣기 정지</button>
  </fieldset>;
}
