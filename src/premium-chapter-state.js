import { chronicleChapters, chronicleSelection } from "./destiny-chronicle.js";

export function chapterSections(result,id){
  const keys=chronicleChapters.find(chapter=>chapter.id===id)?.sections??[];
  return keys.flatMap(key=>result.report.sections.filter(section=>section.key===key));
}

export function readyChapterIds(result){
  return chronicleChapters.filter(({id})=>chapterSections(result,id).length||
    (!result.partial&&id==="monthly"&&result.timing?.months?.length)).map(({id})=>id);
}

export function preserveChapterSelection(current,result){
  return chronicleSelection(current)??readyChapterIds(result)[0]??null;
}

// Partial data may update the introduction; it must never start the film.
export function premiumJourneyReady(result){
  if(result?.type!=="premium"||result.partial===true||result.failed===true||!Array.isArray(result.report?.sections))return false;
  const keys=new Set(result.report.sections.filter(section=>section.body?.trim()).map(section=>section.key));
  return result.report.schemaVersion==="premium-12-v1"?
    ["summary","blessings","past","wealth","career","love","family","benefactors","decade","annual","monthly","closing"].every(key=>keys.has(key)):
    keys.has("summary");
}

export function readingBlocks(body){
  return body.trim().split(/\n(?=#{2,3}\s)/u).flatMap(block=>{
    const [,heading,text]=block.match(/^#{2,3}\s+([^\n]+)\n([\s\S]+)$/u)??[];
    return heading?[{heading,body:text.trim()}]:
      block.split(/\n+/u).map(body=>({body:body.trim()})).filter(item=>item.body);
  });
}
