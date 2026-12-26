import {faceAdvisors} from "./face-advisors.js";

export function decodeFaceVoice(payload,sceneCount,expectedAdvisor){
  if(payload?.advisor!==expectedAdvisor||!Object.hasOwn(faceAdvisors,expectedAdvisor)||!Array.isArray(payload.clips)||
    payload.clips.length<1||payload.clips.length>3)throw Error("wrong_advisor");
  let number=0;
  const result=payload.clips.map(clip=>{
    if(typeof clip?.audio!=="string"||clip.audio.length>5600000||!Array.isArray(clip.cues)||!clip.cues.length)
      throw Error("bad_audio");
    const points=clip.cues.map((cue,i)=>{
      if(!Number.isFinite(cue?.start)||!Number.isFinite(cue?.end)||cue.start<0||cue.end<=cue.start||cue.end>900||
        (i>0&&cue.start<=clip.cues[i-1].start))throw Error("bad_cue");
      const marks=cue.tokenStarts;
      const accepted=Array.isArray(marks)&&marks.length>0&&marks.length<=165
        &&marks.every((v,j)=>Number.isFinite(v)&&v>=cue.start&&v<=cue.end&&(!j||v>=marks[j-1]));
      return {index:number++,start:cue.start,end:cue.end,...(accepted?{tokenStarts:marks}:{})};
    });
    const bytes=Uint8Array.from(atob(clip.audio),ch=>ch.charCodeAt(0));
    return {blob:new Blob([bytes],{type:"audio/mpeg"}),points};
  });
  if(number!==sceneCount)throw Error("missing_cues");
  return result;
}

