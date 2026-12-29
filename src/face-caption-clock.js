// Presentation-only pagination. The source text and voice scene list never change.
const tokens=text=>Array.from(text.normalize("NFC").replace(/[^\p{L}\p{N}]/gu,"")).length;
const columns=15;
const segmenter=typeof Intl.Segmenter==="function"?new Intl.Segmenter("ko",{granularity:"grapheme"}):null;
const graphemes=text=>segmenter?Array.from(segmenter.segment(text),x=>x.segment):Array.from(text);
const sentenceEnd=/[.!?。！？…][”’"']?$/u;
const softEnd=/[\s,，、;；:：.!?。！？…]$/u;
export function faceCaptionPages(text){
  const pages=paginate(text,false);
  if(!pages.some((p,i)=>i<pages.length-1&&/(?:^|\s)(?:이번|지난|다음|혼자서)\s*$/u.test(p.raw)))return pages;
  const joined=paginate(text,true);
  return joined.length===pages.length?joined:pages;
}
function paginate(text,repair){
  if(typeof text!=="string"||!text)return [];
  const chars=graphemes(text),lines=[];let at=0;
  while(at<chars.length){
    const limit=Math.min(chars.length,at+columns);let end=limit;
    if(limit<chars.length){
      // Prefer complete short sentences, including their closing quotation.
      let found=false;
      for(let j=limit;j>at+Math.floor(columns/3);j--){
        const prefix=chars.slice(at,j).join("").trimEnd();
        if(sentenceEnd.test(prefix)&&!/[”’"']$/u.test(chars[j]??"")){end=j;found=true;break;}
      }
      if(!found)for(let j=limit;j>at+Math.floor(columns/2);j--){
        if(softEnd.test(chars[j-1])){end=j;break;}
      }
    }
    // A standalone Korean demonstrative/quantifier belongs with the noun
    // that follows. Prefer the prior space when at least half a line remains.
    if(end<chars.length){
      const prefix=chars.slice(at,end).join("");
      const dangling=/(^|\s)(이|그|저|어떤|이런|그런|저런|한|두|세|몇|새|참|아주|매우|정말|더|덜|또|늘|곧|바로|서로|그런데|하지만|다만|그래서|그러니|그리고|그러면|그러나|오히려)\s*$/u.exec(prefix);
      const attached=repair&&lines.length&&!lines.at(-1).sentence&&/(^|\s)(이번|지난|다음|혼자서)\s*$/u.exec(prefix);
      const edge=dangling||attached;
      if(edge){
        const prior=graphemes(prefix.slice(0,edge.index+edge[1].length)).length;
        if(prior>=Math.ceil(columns/2)||prior>0&&sentenceEnd.test(prefix.slice(0,edge.index).trimEnd()))end=at+prior;
      }
    }
    // Preserve all text including punctuation and separators; only trim visual edges.
    const raw=chars.slice(at,end).join("");
    lines.push({raw,text:raw.trim(),sentence:sentenceEnd.test(raw.trim())});at=end;
  }
  const pages=[];let offset=0;
  for(let i=0;i<lines.length;){
    const first=lines[i++],second=!first.sentence&&i<lines.length?lines[i++]:null;
    const raw=first.raw+(second?.raw??"");
    pages.push({raw,lines:[first.text,...(second?[second.text]:[])],tokenStart:offset});
    offset+=tokens(raw);
  }
  return pages;
}
export function faceCaptionAt(text,point,seconds){
  const pages=faceCaptionPages(text);if(!pages.length)return null;
  const total=tokens(text),marks=point?.tokenStarts;
  const start=Number(point?.start),end=Number(point?.end);
  const valid=Number.isFinite(start)&&Number.isFinite(end)&&end>start;
  const aligned=valid&&total>0&&Array.isArray(marks)&&marks.length===total
    &&marks.every((v,i)=>Number.isFinite(v)&&v>=start&&v<=end&&(!i||v>=marks[i-1]));
  const boundaries=pages.map((page,index)=>index===0?start:aligned&&page.tokenStart<marks.length
    ?marks[page.tokenStart]:start+(end-start)*(total?Math.min(1,page.tokenStart/total):index/pages.length));
  let page=0;
  if(valid&&Number.isFinite(seconds))for(let i=1;i<boundaries.length;i++)if(boundaries[i]<=seconds)page=i;
  return {...pages[page],page,timing:aligned?"provider-aligned":"scene-estimate"};
}
