// Browser-only, opt-in translation. Never sends reading text or raw photos to a remote
// translation service. Keep Korean output intact for the existing authenticated receipt.
const targets=Object.freeze({en:"en",ja:"ja","zh-CN":"zh"});
const readiness=new Set(["available","downloadable","downloading"]);
const limits={count:80,characters:120_000,chunk:2100};

function optionsFor(locale){
  return Object.hasOwn(targets,locale)?{sourceLanguage:"ko",targetLanguage:targets[locale]}:null;
}
function failure(code){
  return Object.assign(new Error(code),{code});
}

export async function localeReportAvailability(locale, Translator=globalThis.Translator){
  const options=optionsFor(locale);
  if(!options||typeof Translator?.availability!=="function"||typeof Translator?.create!=="function")return "unavailable";
  try{
    const status=await Translator.availability(options);
    return readiness.has(status)?status:"unavailable";
  }catch{return "unavailable";}
}

function displayText(value,label){
  if(typeof value!=="string"||!value.trim())throw failure(label);
  return value.trim();
}
function sourceSections(result){
  const sections=result?.report?.sections;
  if(result?.partial||!Array.isArray(sections)||!sections.length||sections.length>limits.count)
    throw failure("report_locale_invalid");
  let total=0;
  return sections.map(section=>{
    const title=displayText(section?.title,"report_locale_invalid");
    const body=displayText(section?.body,"report_locale_invalid");
    total+=title.length+body.length;
    if(total>limits.characters)throw failure("report_locale_invalid");
    return {title,body};
  });
}

// Limit input size without splitting surrogate pairs or dropping any text.
// Blank lines are preserved instead of delegating layout to the translator.
function chunks(text){
  const points=Array.from(text);
  if(points.length<=limits.chunk)return [text];
  const result=[];
  for(let offset=0;offset<points.length;){
    let end=Math.min(points.length,offset+limits.chunk);
    for(let i=end-1;end<points.length&&i>offset+limits.chunk*.65;i--){
      if(/\s/u.test(points[i])){end=i+1;break;}
    }
    result.push(points.slice(offset,end).join(""));
    offset=end;
  }
  return result;
}
const hangul=/\p{Script=Hangul}/gu;
function checkTranslation(source,value,locale){
  const translated=displayText(value,"report_locale_translation_failed");
  if(!source.match(hangul))return translated;
  const korean=translated.match(hangul)?.length??0;
  // A copied Korean subtitle cannot be accepted as a successful translation.
  // A short Korean proper name embedded in localized prose is not a fallback.
  if(translated===source.trim()||korean/translated.length>=0.20)
    throw failure("report_locale_translation_failed");
  const script=locale==="en"?/\p{Script=Latin}/u:locale==="ja"?/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u:/\p{Script=Han}/u;
  if(!script.test(translated))throw failure("report_locale_translation_failed");
  return translated;
}

/**
 * Prepare only on a user's trusted tap if allowDownload is enabled.
 * Local-only call; no polyfill, API roundtrip, credential or alternate order route.
 * Call dispose() when returning to the attract screen or leaving a private reader.
 */
export async function createReportLocalizer(locale,Translator=globalThis.Translator,{allowDownload=false,onProgress,signal}={}){
  const options=optionsFor(locale);
  const status=await localeReportAvailability(locale,Translator);
  if(status!=="available"&&(!allowDownload||!readiness.has(status)))throw failure("report_locale_unavailable");
  signal?.throwIfAborted();
  const translator=await Translator.create({...options,...(signal?{signal}:{}),...(onProgress?{monitor(monitor){
    monitor.addEventListener("downloadprogress",event=>{if(Number.isFinite(event.loaded))onProgress(event.loaded);});
  }}:{})});
  if(typeof translator?.translate!=="function"){translator?.destroy?.();throw failure("report_locale_unavailable");}
  let disposed=false;
  const dispose=()=>{if(disposed)return;disposed=true;translator.destroy?.();};
  const verifyActive=runSignal=>{if(disposed)throw failure("report_locale_unavailable");runSignal?.throwIfAborted();};
  const translate=async(value,runSignal)=>{
    const lines=[];
    for(const paragraph of value.split(/\n[\t ]*\n/u)){
      if(!paragraph.trim())continue;
      const parts=[];
      for(const part of chunks(paragraph)){
        verifyActive(runSignal);
        if(part.trim()){
          const translated=await translator.translate(part,runSignal?{signal:runSignal}:{});
          verifyActive(runSignal);
          parts.push(checkTranslation(part,translated,locale));
        }
      }
      lines.push(parts.join(" "));
    }
    return displayText(lines.join("\n\n"),"report_locale_translation_failed");
  };
  const localize=async(result,{onSection,signal:requestSignal}={})=>{
    const runSignal=signal&&requestSignal?AbortSignal.any([signal,requestSignal]):signal??requestSignal;
    verifyActive(runSignal);
    const source=sourceSections(result),sections=[];
    for(const section of source){
      const indexed={title:await translate(section.title,runSignal),body:await translate(section.body,runSignal)};
      verifyActive(runSignal);
      sections.push(indexed);
      onSection?.({locale,index:sections.length-1,total:source.length,section:{...indexed}});
    }
    verifyActive(runSignal);
    return {...result,reportLocale:locale,localized:{sections}};
  };
  localize.dispose=dispose;
  return localize;
}
