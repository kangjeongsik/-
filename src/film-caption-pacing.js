import {annualCaptionAt,annualCaptionDisplay,annualCaptionPages} from "./annual-caption-pacing.js";
// Display-only adaptation. Exact narration text and provider hash stay unchanged.
export function filmCaptionEligible({kind,scene,script,voice,brandScene,clockAvailable,tarotDoorReady}){
 if(!["premium","tarot","couple"].includes(kind)||!scene||scene.clip||scene.fork||scene.finale||scene.clock||scene.timeReading||typeof script!=="string"||!script.trim())return false;
 if(scene.tarotDoors&&!tarotDoorReady)return false;
 // Older builds or local speech do not have a validated remote clock. Keep their
 // existing complete, visible scene text rather than silently losing captions.
 return !voice||Boolean(brandScene&&clockAvailable);
}
// Preserve the common lossless split and repair an isolated Korean modifier
// at a page edge only when the next page still fits the same visual budget.
const edgeModifier=/(?:^(?:한|두|세|이런|그런|어떤|새로운|서로|아직|이미|다시|함께)$|^[가-힣]{2,}(?:한|운|던|할|된)$)/u;
const widthOf=g=>/^\s+$/u.test(g)?.34:/^[\x20-\x7e]$/u.test(g)?.58:1;
const fitsPage=s=>Array.from(s).length<=40&&Array.from(new Intl.Segmenter("ko",{granularity:"grapheme"}).segment(s),x=>widthOf(x.segment)).reduce((a,b)=>a+b,0)<=29;
export function filmCaptionPages(text){
 const pages=annualCaptionPages(text).slice();
 for(let i=0;i+1<pages.length;i++){
  const m=pages[i].match(/(\S+)(\s*)$/u);if(!m||!edgeModifier.test(m[1]))continue;
  const left=pages[i].slice(0,m.index),right=m[0]+pages[i+1];
  if(Array.from(left.trim()).length>=8&&fitsPage(right)){pages[i]=left;pages[i+1]=right;}
 }
 return pages.join("")===text?pages:[];
}
export const filmCaptionDisplay=annualCaptionDisplay;
export function filmCaptionIndex({pages,previous=0,voiceExpected,finished,progress,elapsed,duration,visible=true}){
 if(!pages.length)return -1;
 const prior=Math.max(0,Math.min(pages.length-1,Number.isInteger(previous)?previous:0));
 if(!visible)return prior;
 if(finished)return pages.length-1;
 if(voiceExpected)return Number.isFinite(progress)?annualCaptionAt(pages,progress):prior;
 const p=Number.isFinite(elapsed)&&Number.isFinite(duration)&&duration>0?Math.min(1,Math.max(0,elapsed/duration)):0;
 return Math.max(prior,annualCaptionAt(pages,p));
}
export const filmCaptionHoldMs=320;
