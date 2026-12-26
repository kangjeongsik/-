
export const foreignLocales=Object.freeze(["en","ja","zh-CN"]);
export const isForeignLocale=locale=>foreignLocales.includes(locale);
export function localizedSections(result,locale){
  if(!isForeignLocale(locale)||result?.partial||result?.reportLocale!==locale)return [];
  const sections=result.localized?.sections;
  if(!Array.isArray(sections)||!sections.length)return [];
  if(!sections.every(section=>{
    const {title,body}=section??{};
    if(typeof title!=="string"||!title.trim()||typeof body!=="string"||!body.trim())return false;
    // Fail closed for untranslated copy. Script checks are not a substitute for language QA.
    if(/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/u.test(title+body))return false;
    if(locale==="ja")return /[\u3041-\u309f\u30a0-\u30ff]/u.test(body);
    if(locale==="zh-CN")return /\p{Script=Han}/u.test(body)&&!/[\u3041-\u309f\u30a0-\u30ff]/u.test(title+body);
    return /[a-z]/iu.test(body)&&!/[\u3041-\u309f\u30a0-\u30ff\p{Script=Han}]/u.test(title+body);
  }))return [];
  return sections.map(({title,body})=>({title:title.trim(),body:body.trim()}));
}
export function selectLocalVoice(voices,locale){
  if(!isForeignLocale(locale)||!Array.isArray(voices))return null;
  const matches=locale==="zh-CN"?["zh-cn","zh-hans","zh-hans-cn","cmn-cn","cmn-hans-cn"]:locale==="ja"?["ja-jp","ja"]:["en-us","en-gb","en-au","en-ca","en-in","en-ie","en-nz","en"];
  return matches.map(lang=>voices.find(v=>v?.localService===true&&v.lang?.toLowerCase().replaceAll("_","-")===lang)).find(Boolean)??null;
}
export function readSubtitleLines(text,locale,max=170){
  // Long utterances can stall device engines; split only at sentence/word boundaries if possible.
  const lines=[];const sentences=new Intl.Segmenter(locale,{granularity:"sentence"}).segment(text);
  for(const {segment} of sentences){
    let part="";
    for(const {segment:word} of new Intl.Segmenter(locale,{granularity:"word"}).segment(segment)){
      if(part.length+word.length>max&&part.trim()){lines.push(part.trim());part="";}
      if(word.length>max){
        // Oversized tokens (e.g. unspaced Latin text) must still fit the device
        // speech segment limit; a single pathological grapheme may exceed it.
        // Preserve that entire grapheme rather than corrupting it.
        for(const {segment:g} of new Intl.Segmenter(locale,{granularity:"grapheme"}).segment(word)){
          if(part.length+g.length>max&&part.trim()){lines.push(part.trim());part="";}
          part+=g;
        }
      }else part+=word;
    }
    if(part.trim())lines.push(part.trim());
  }
  return lines;
}


// A local translator failure is retryable only by an explicit action on the same valid report.
export const canTranslatePrivateReport=({mobile,result,expired,pending})=>Boolean(mobile&&result&&!expired&&!pending&&!result.partial);
export function privateReadingLocale(location,result){
  // Locale selection does not change token validation or permit reading non-QR reports.
  if(!/^\/view\/[a-f0-9]{48}\/?$/u.test(location?.pathname??""))return null;
  const query=new URLSearchParams(location.search).get("lang");
  return isForeignLocale(result?.reportLocale)?result.reportLocale:isForeignLocale(query)?query:null;
}
export function privateReadingLanguageUrl(value,locale,origin){
  if(!value||!isForeignLocale(locale))return value;
  try{
    const url=new URL(value,origin);
    if(!["http:","https:"].includes(url.protocol)||!/^\/view\/[a-f0-9]{48}\/?$/u.test(url.pathname))return value;
    url.searchParams.set("lang",locale);
    return url.href;
  }catch{return value;}
}
