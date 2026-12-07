import {buildFaceDigest,longFaceNarration,observedFaceReading} from "./face-reading-long.js";

export function faceReadingDigest(sections,{audience}={}){
  return buildFaceDigest(observedFaceReading(sections),audience);
}

export function faceStageReading(sections,options={}){
  return longFaceNarration(sections,options);
}

// Live readings use the validated server script verbatim. The authored
// template remains available only for explicitly labelled sample playback.
export const alternateFacePlayback=status=>status==="shortened"||status==="observations";

export function facePlaybackForReport(report,{sample=false,hasFilmGreeting=false}={}){
  if(sample)return faceStageReading(report?.sections,{hasFilmGreeting,sample:true});
  const plan=report?.consultation;
  return (report?.faceConsultationStatus==="ready"||alternateFacePlayback(report?.faceConsultationStatus))&&plan?.version===3&&Array.isArray(plan.scenes)&&plan.scenes.length?plan:null;
}
export function faceDigestForReport(report){
  const digest=report?.faceDigest;
  if(report?.faceConsultationStatus==="ready"&&digest?.headline&&Array.isArray(digest.cards))return digest;
  if(report?.mode==="ai")return {headline:"",cards:[]};
  return faceReadingDigest(report?.sections);
}
