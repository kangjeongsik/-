// One deterministic plan shared by the authorized server script whitelist and client.
// Short scripts keep their exact original hash. Long scripts split at grapheme-safe
// sentence/space boundaries; no character is removed, added, or normalized.
export const bomisoriSceneCharacterLimit=700;
export function bomisoriScriptPages(text,limit=bomisoriSceneCharacterLimit){
 if(typeof text!=="string"||!text.trim()||!Number.isSafeInteger(limit)||limit<1)return [];
 if(Array.from(text).length<=limit)return [text];
 const units=Array.from(new Intl.Segmenter("ko",{granularity:"grapheme"}).segment(text),x=>x.segment),pages=[];
 for(let start=0;start<units.length;){
  let end=start,size=0,sentence=-1,space=-1;
  for(;end<units.length;end++){
   const n=Array.from(units[end]).length;if(n>limit)return [];
   if(size+n>limit)break;size+=n;
   if(size>=Math.floor(limit/2)&&/[.!?…]$/u.test(units[end]))sentence=end+1;
   if(size>=Math.floor(limit/2)&&/\s/u.test(units[end]))space=end+1;
  }
  if(end<units.length){const boundary=sentence>start?sentence:space>start?space:end;end=boundary;}
  if(end<=start)return [];const part=units.slice(start,end).join("");if(!part.trim())return [];pages.push(part);start=end;
 }
 return pages.join("")===text?pages:[];
}

// The caller owns actual synthesis/playback and cancellation. Sequence advances
// only from the current clip's completion, once, and finishes the original scene once.
export function startBomisoriSequence(pages,{isCurrent,onPage,onRelease=()=>{},onEnd}){
 let index=0,done=false;
 const launch=()=>{
  if(done||!isCurrent()||index>=pages.length)return;
  const current=index;let consumed=false;
  const next=()=>{
   if(consumed||done||!isCurrent()||index!==current)return;
   consumed=true;onRelease();index++;
   if(index>=pages.length){done=true;onEnd();return;}
   void launch();
  };
  return onPage(pages[index],next);
 };
 return launch();
}
