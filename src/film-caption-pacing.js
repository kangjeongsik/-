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


const abbreviationEnd=text=>/(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc)\.|\b(?:e\.g|i\.e|a\.m|p\.m)\.|\b(?:[A-Z]\.){2,})\s*$/iu.test(text);
const cjkOpeningTail=/[「『（【《〈〔［｛“‘]+\s*$/u;
// Display offsets only. Never modify speech, timing, or scene completion.
function premiumPages(text,measured){
 if(typeof document==="undefined"||(!measured&&window.innerWidth<1000))return null;
 const ctx=document.createElement("canvas").getContext("2d");
 if(!ctx)return null;
 const size=measured?.size??(window.innerWidth<=window.innerHeight?Math.min(52,window.innerWidth*.047):Math.min(48,window.innerWidth*.0245));
 const maxWidth=measured?.width??890;
 ctx.font='500 '+size+'px system-ui,"Malgun Gothic",sans-serif';
 const words=measured?.cjk?cjkUnits(text,measured.lang,"word"):text.match(/\s*\S+\s*/gu);
 if(!words)return null;
 const n=words.length,cost=Array(n+1).fill(Infinity),next=[];
 cost[n]=0;
 // Conservative inner width for both kiosk orientations, including padding.
 const widths=words.map(w=>ctx.measureText(w.trim()).width),space=measured?.cjk?0:ctx.measureText(" ").width;
 for(let i=n-1;i>=0;i--){
  let line=0,rows=1;
  for(let j=i;j<n;j++){
   const last=words[j].trim(),after=words[j+1]?.trim()||"";
   if(widths[j]>maxWidth)return null;
   if(line+space+widths[j]>maxWidth){line=0;rows++;}
   if(rows>3)break;
   line+=(line?space:0)+widths[j];
   const abbr=measured?.lang==="en"&&abbreviationEnd(last);
   const end=!abbr&&/[.!?。！？…][”’"')\]]*$/u.test(last);
   const clause=/[,，;:]$|(?:지만|다면|라면|면서|니까|므로|는데|으면|보다|하고|거나|에도)$/u.test(last);
   const keep=edgeModifier.test(last)||/^(?:혼자서|한|두|세|몇|다음|지난|이번|더|안|못|할|될|볼|있는|없는)$/u.test(last)||
    /^\d+(?:[.,]\d+)*$/u.test(last)&&/^(?:원|년|월|일|시|분|개|명|번|배|만|억|%)/u.test(after)||
    /^(?:수|것|때|중|뿐|않|드립니다|하세요)/u.test(after);
   const penalty=j===n-1||end?0:keep||abbr?300:clause?5:120;
   const score=cost[j+1]+40+penalty+(rows===1&&line<size*6?10:0);
   if(score<cost[i]){cost[i]=score;next[i]=j+1;}
   if(end&&!measured)break;
  }
 }
 if(!Number.isFinite(cost[0]))return null;
 const pages=[];
 for(let i=0;i<n;i=next[i])pages.push(words.slice(i,next[i]).join(""));
 return pages.join("")===text?pages:null;
}
// Kiosk stage uses 5vw portrait (42..72px), 8vw landscape (18..130px).
// Use smaller of the 980px band cap/current stage, 48px band padding and
// 16px conservative margin. Preserve legacy premium fallback if Segmenter is unavailable.
function measuredFilmBudget(){
 const w=window.innerWidth,portrait=w<=window.innerHeight;
 const pad=portrait?Math.min(72,Math.max(42,w*.05)):Math.min(130,Math.max(18,w*.08));
 const lang=(document.documentElement.lang||"ko").split("-")[0];
 return {lang,cjk:lang==="ja"||lang==="zh",width:Math.min(890,Math.min(980,w-2*pad)-64),
  size:portrait?Math.min(52,Math.max(40,w*.047)):Math.min(48,Math.max(30,w*.0245))};
}
// Keep CJK punctuation attached: opening punctuation travels with the next token;
// closing punctuation stays with its preceding token. Preserve exact characters.
function cjkUnits(text,lang,granularity){
 const raw=Array.from(new Intl.Segmenter(lang,{granularity}).segment(text),x=>x.segment),out=[];
 let pending="";
 for(const unit of raw){
  if(/^\s*$/u.test(unit)||/^[「『（【《〈〔［｛“‘]+$/u.test(unit)){pending+=unit;continue;}
  if(/^[、。，．！？：；・…」』）】》〉〕］｝”’.,!?]+$/u.test(unit)&&out.length&&!pending.trim()){out[out.length-1]+=pending+unit;pending="";continue;}
  out.push(pending+unit);pending="";
 }
 if(pending){if(out.length)out[out.length-1]+=pending;else out.push(pending);}
 return out;
}
function mergeBlankPages(pages,cjk=false){const out=[];let leading="";for(const page of pages){if(!page.trim()||cjk&&/^\s*[\p{P}\p{S}\s]+$/u.test(page)){if(out.length)out[out.length-1]+=page;else leading+=page;}else{out.push(leading+page);leading="";}}if(leading&&out.length)out[out.length-1]+=leading;return out;}
// Only an over-wide unbreakable token bypasses the clause planner. Limit
// each exact grapheme page to one measured line; never discard text.
function measuredGraphemePages(text,measured){
 const ctx=document.createElement("canvas").getContext("2d");if(!ctx)return annualCaptionPages(text);
 ctx.font='500 '+measured.size+'px system-ui,"Malgun Gothic",sans-serif';
 const units=measured.cjk?cjkUnits(text,measured.lang,"grapheme"):Array.from(new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(text),x=>x.segment),pages=[];
 let page="",line="",rows=1;
 for(const unit of units){
  if(line.trim()&&ctx.measureText(annualCaptionDisplay((line+unit).trim())).width>measured.width){
   if(rows>=(measured.cjk?3:1)){pages.push(page);page="";rows=1;}else rows++;
   line="";
  }
  page+=unit;line+=unit;
 }
 if(page.trim())pages.push(page);else if(pages.length)pages[pages.length-1]+=page;
 return pages.join("")===text?pages:annualCaptionPages(text);
}
export function filmCaptionPages(text,kind){
 if(["premium","tarot","couple"].includes(kind)&&typeof text==="string"&&typeof document!=="undefined"&&typeof window!=="undefined"&&(window.innerWidth>=1000||(window.innerWidth>=800&&window.innerWidth<=window.innerHeight&&window.innerHeight>=1200))){
  try{
   const measured=measuredFilmBudget();
   const sentences=[];let opener="";
   for(const {segment:raw} of new Intl.Segmenter(undefined,{granularity:"sentence"}).segment(text)){
    const joined=opener+raw,tail=measured.cjk?joined.match(cjkOpeningTail):null;
    opener=tail?tail[0]:"";
    const segment=opener?joined.slice(0,tail.index):joined;
    if(!segment)continue;
    const prior=sentences.at(-1)??"";
    if(!segment.trim()&&prior){sentences[sentences.length-1]+=segment;continue;}
    const abbreviation=abbreviationEnd(prior);
    const continuation=/[.…]\s*$/u.test(prior)&&/^\s*[a-z]/u.test(segment)&&/(?:…|\.\.\.)\s*$/u.test(prior);
    if(prior&&(abbreviation||continuation))sentences[sentences.length-1]+=segment;
    else sentences.push(segment);
   }
   if(opener)sentences.push(opener);
   const pages=mergeBlankPages(sentences.flatMap(sentence=>sentence.trim()?(premiumPages(sentence,measured)??measuredGraphemePages(sentence,measured)):[sentence]),measured.cjk);
   if(pages.length&&pages.join("")===text)return pages;
  }catch{}
 }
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
