import React from "react";
import "./consultation-playback-controls.css";

export function NarrationMute({voice,onMute,onEnable}){
  return voice?<button className="consultation-narration-mute" type="button" onClick={onMute}>음성 끄기</button>:
    onEnable?<button className="consultation-narration-mute" type="button" onClick={onEnable} aria-label="음성 켜기 (현재 꺼짐)">음성 켜기</button>:
    <span className="consultation-narration-muted">음성 꺼짐</span>;
}

export function ConsultationSkip({onClick}){
  return <button type="button" className="consultation-skip" onClick={onClick}>미리 넘기기</button>;
}
