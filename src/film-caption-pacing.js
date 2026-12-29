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


// Display offsets only. Never modify speech, timing, or scene completion.
function premiumPages(text){
 if(typeof document==="undefined"||window.innerWidth<1000)return null;
 const ctx=document.createElement("canvas").getContext("2d");
 if(!ctx)return null;
 const size=window.innerWidth<=window.innerHeight?Math.min(52,window.innerWidth*.047):Math.min(48,window.innerWidth*.0245);
 ctx.font='500 '+size+'px system-ui,"Malgun Gothic",sans-serif';
 const words=text.match(/\s*\S+\s*/gu);
 if(!words)return null;
 const n=words.length,cost=Array(n+1).fill(Infinity),next=[];
 cost[n]=0;
 // Conservative inner width for both kiosk orientations, including padding.
 const widths=words.map(w=>ctx.measureText(w.trim()).width),space=ctx.measureText(" ").width;
 for(let i=n-1;i>=0;i--){
  let line=0,rows=1;
  for(let j=i;j<n;j++){
   const last=words[j].trim(),after=words[j+1]?.trim()||"";
   if(widths[j]>890)return null;
   if(line+space+widths[j]>890){line=0;rows++;}
   if(rows>3)break;
   line+=(line?space:0)+widths[j];
   const end=/[.!?。！？…][”’"')\]]*$/u.test(last);
   const clause=/[,，;:]$|(?:지만|다면|라면|면서|니까|므로|는데|으면|보다|하고|거나|에도)$/u.test(last);
   const keep=edgeModifier.test(last)||/^(?:혼자서|한|두|세|몇|다음|지난|이번|더|안|못|할|될|볼|있는|없는)$/u.test(last)||
    /^\d+(?:[.,]\d+)*$/u.test(last)&&/^(?:원|년|월|일|시|분|개|명|번|배|만|억|%)/u.test(after)||
    /^(?:수|것|때|중|뿐|않|드립니다|하세요)/u.test(after);
   const penalty=j===n-1||end?0:keep?300:clause?5:120;
   const score=cost[j+1]+40+penalty+(rows===1&&line<size*6?10:0);
   if(score<cost[i]){cost[i]=score;next[i]=j+1;}
   if(end)break;
  }
 }
 if(!Number.isFinite(cost[0]))return null;
 const pages=[];
 for(let i=0;i<n;i=next[i])pages.push(words.slice(i,next[i]).join(""));
 return pages.join("")===text?pages:null;
}
export function filmCaptionPages(text,kind){
 if(kind==="premium"&&typeof text==="string"){
  try{const pages=premiumPages(text);if(pages)return pages;}catch{}
 }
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
