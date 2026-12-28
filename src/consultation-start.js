import {consultationScenes,sceneNarrationText} from "./consultation-scenes.js";
import {annualTheaterProgram,annualHighlightTimeline,annualCinematicSpeech} from "./annual-theater.js";
import {premiumOpeningReady,premiumJourneyReady} from "./premium-chapter-state.js";
import {tarotNarrationText} from "./tarot-voice.js";

// Prepare the first scripts actually used by the player, not a separate preview.
export function openingVoiceScripts(result){
  if(!result?.report||result.report.mode!=="ai"||result.failed)return [];
  let scripts=[];
  if(result.type==="annual"){
    const program=annualTheaterProgram(result);
    if(program)scripts=(program.partial?[program.script[0]]:annualHighlightTimeline(program,result).slice(0,2)).map(scene=>annualCinematicSpeech(result,scene));
  }else if(result.type==="tarot"){
    // Reserve the first audible page before any speculative card request.
    const first=consultationScenes(result).find(scene=>!scene.clip&&!scene.finale&&!scene.fork&&!scene.tarotDoors&&scene.text);
    if(first)scripts=[tarotNarrationText(first)];
  }else if(["premium","saju","couple"].includes(result.type)){
    for(const scene of consultationScenes(result)){
      if(scene.fork||scene.finale)break;
      if(!scene.clip&&scene.text)scripts.push(sceneNarrationText(scene));
      if(scripts.length===2)break;
    }
  }
  return [...new Set(scripts.filter(s=>s&&Array.from(s).length<=700))];
}

export const premiumOpeningCoverageMs=35000;
export const consultationPreludeMs=28000;
export const premiumPreludeMs=30000;
export const consultationPreludeDuration=(kind,live)=>live?(kind==="annual"?0:kind==="premium"?premiumPreludeMs:consultationPreludeMs):0;
export const canReleasePremiumOpening=(result,preludeDone,voiceReady)=>Boolean(preludeDone&&voiceReady&&!result?.partial&&!result?.failed&&result?.report?.mode==="ai"&&premiumJourneyReady(result));

// Count only contiguous, validated narration before an interactive fork. Use
// a deliberately quick speech rate, conservative cinematic footage, no choice time.
export function premiumOpeningBufferMs(result){
  if(!premiumOpeningReady(result))return 0;
  let duration=0;
  for(const scene of consultationScenes(result)){
    if(scene.fork||scene.finale)break;
    if(scene.clip){duration+=Math.min(2500,scene.previewLimitMs??2500);continue;}
    if(!scene.text)continue;
    const speech=sceneNarrationText(scene);
    duration+=Math.floor(Array.from(speech).length/13*1000);
  }
  return duration;
}
export const canStartPremiumOpening=result=>premiumOpeningBufferMs(result)>=premiumOpeningCoverageMs;
