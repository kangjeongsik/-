import {alignedCharPosition} from "./bomisori-alignment.js";
// Display only: preserve every original character and provider request boundary.
const widthOf=g=>/^\s+$/u.test(g)?.34:/^[\x20-\x7e]$/u.test(g)?.58:1;
const awkwardEnd=/(?:의|은|는|이|가|을|를|과|와|에서|으로|로|에게|부터|까지|이런|그런|어떤|새로운|다른|많은|여러|모든|그|또는|그리고|하지만|있는|없는|하는|되는|할|될|된|맡고|함께|먼저|다시|충분히|차분하게)$/u;
const maxWidth=29,maxChars=40;
const measure=units=>units.reduce((value,g)=>({width:value.width+widthOf(g),chars:value.chars+Array.from(g).length}),{width:0,chars:0});
const fits=m=>m.width<=maxWidth&&m.chars<=maxChars;
// A complete longer sentence gets two balanced subtitle beats whenever both
// exact halves meet the existing two-line visual limit. No words are rewritten.
function balancedSentencePair(units,start){
 let stop=start;for(;stop<units.length;stop++){if(/[.!?。！？\n]$/u.test(units[stop])){stop++;break;}if(stop-start>maxChars*2+8)return null;}
 const sentence=units.slice(start,stop),whole=measure(sentence);
 if(fits(whole)||whole.width>maxWidth*2||whole.chars>maxChars*2)return null;
 let best=null;for(let split=1;split<sentence.length;split++){
  if(!/\s/u.test(sentence[split-1]))continue;
  const a=measure(sentence.slice(0,split)),b=measure(sentence.slice(split));if(!fits(a)||!fits(b)||a.width<8||b.width<8)continue;
  const left=sentence.slice(0,split).join("").trimEnd(),last=left.split(/\s+/u).at(-1)??"";
  const tied=/^(?:이번|다음|지난|혼자서|안|못|더|몇|한|두|세)$/u.test(last)||/^(?:수|것|때|않|못)/u.test(sentence.slice(split).join("").trimStart());
  const clause=/(?:,|，|;|다면|때에는|때는|경우에는|경우엔|않고|면서|지만|니까|는데)$/u.test(left);
  const score=Math.abs(a.width-b.width)+(tied?80:clause?-24:awkwardEnd.test(last)?12:0);
  if(!best||score<best.score)best={split:start+split,stop,score};
 }
 return best;
}
export function annualCaptionPages(text){
 if(typeof text!=="string"||!text.trim())return [];
 const units=Array.from(new Intl.Segmenter("ko",{granularity:"grapheme"}).segment(text),x=>x.segment),pages=[];
 for(let start=0;start<units.length;){
   const pair=balancedSentencePair(units,start);if(pair){pages.push(units.slice(start,pair.split).join(""),units.slice(pair.split,pair.stop).join(""));start=pair.stop;continue;}
   let end=start,width=0,count=0,sentence=-1,clause=-1,safe=-1,space=-1;
   for(;end<units.length;end++){
     const unit=units[end],n=Array.from(unit).length,w=widthOf(unit);
     if(width+w>maxWidth||count+n>maxChars)break;width+=w;count+=n;
     if(width>=14&&/[.!?。！？]$/u.test(unit))sentence=end+1;
     if(width>=8&&/\s/u.test(unit)){
       if(width>=12)space=end+1;const left=units.slice(start,end).join("").trimEnd();
       if(/(?:,|，|;|다면|때에는|때는|경우에는|경우엔|에서라면|않고)$/u.test(left))clause=end+1;
       if(width>=12&&!awkwardEnd.test(left.split(/\s+/u).at(-1)??""))safe=end+1;
     }
   }
   if(end<units.length)end=sentence>start?sentence:clause>start?clause:safe>start?safe:space>start?space:end;
   if(end<=start)end=start+1;
   pages.push(units.slice(start,end).join(""));start=end;
 }
 // Keep long whitespace runs lossless without displaying a blank page.
 const visible=[];let leading="";for(const page of pages){if(!page.trim()){if(visible.length)visible[visible.length-1]+=page;else leading+=page;}else{visible.push(leading+page);leading="";}}
 return visible.join("")===text?visible:[];
}
// Keep Korean modifier + noun on the same display line. Nonbreaking space is visual only.
export const annualCaptionDisplay=text=>String(text??"").replace(/(\S+의|이런|그런|어떤|새로운) +(?=\S)/gu,"$1\u00a0");
export function annualCaptionAt(pages,progress){
 if(!pages.length)return -1;
 const lens=pages.map(p=>Array.from(p).length),total=lens.reduce((a,b)=>a+b,0);
 const target=Math.min(total-1,Math.max(0,Math.floor(total*Math.min(1,Math.max(0,Number.isFinite(progress)?progress:0)))));
 let offset=0;return lens.findIndex(n=>{offset+=n;return target<offset;});
}
// Original aligned character position when validated; otherwise estimated audio-clock ratio.
export function annualClipProgress({offset,length,total,position,duration,timing}){
 if(![offset,length,total,position,duration].every(Number.isFinite)||total<=0||length<=0||duration<=0)return null;
 const aligned=alignedCharPosition(timing,length,position,duration);
 if(aligned!==null)return Math.min(1,Math.max(0,(offset+aligned+.5)/total));
 return Math.min(1,Math.max(0,(offset+length*Math.min(1,Math.max(0,position/duration)))/total));
}
