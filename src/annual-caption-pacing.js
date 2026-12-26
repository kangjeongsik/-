import {bomisoriScriptPages} from './bomisori-script-pages.js';
// Display only: these pages never become provider requests or modify the canonical script.
export const annualCaptionPages=text=>bomisoriScriptPages(text,72);
export function annualCaptionAt(pages,progress){
 if(!pages.length)return -1;
 const lens=pages.map(p=>Array.from(p).length),total=lens.reduce((a,b)=>a+b,0);
 const target=Math.min(total-1,Math.max(0,Math.floor(total*Math.min(1,Math.max(0,Number.isFinite(progress)?progress:0)))));
 let offset=0;return lens.findIndex(n=>{offset+=n;return target<offset;});
}
// Audio-clock ratio is estimated within a provider clip; not word-level alignment.
export function annualClipProgress({offset,length,total,position,duration}){
 if(![offset,length,total,position,duration].every(Number.isFinite)||total<=0||length<=0||duration<=0)return null;
 return Math.min(1,Math.max(0,(offset+length*Math.min(1,Math.max(0,position/duration)))/total));
}
