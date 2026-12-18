import {selectLocalVoice} from "./foreign-report-local.js";
import {localeReportAvailability,createReportLocalizer} from "./report-localize.js";

// Never trigger a language-pack download from a kiosk customer's reading. Devices are
// provisioned separately. Clean up outstanding listeners and translators between users.
export async function waitForLocaleVoice(locale,engine=globalThis.speechSynthesis,signal,timeout=1600){
 if(signal?.aborted||!engine?.getVoices)return null;
 const read=()=>selectLocalVoice(engine.getVoices(),locale);
 if(read())return read();
 return new Promise(resolve=>{
   let timer;const done=v=>{clearTimeout(timer);engine.removeEventListener?.("voiceschanged",changed);signal?.removeEventListener("abort",aborted);resolve(v);};
   const changed=()=>{const v=read();if(v)done(v);};const aborted=()=>done(null);
   engine.addEventListener?.("voiceschanged",changed);signal?.addEventListener("abort",aborted,{once:true});
   timer=setTimeout(()=>done(read()),timeout);if(signal?.aborted)aborted();else changed();
 });
}
export async function prepareLanguageDevice(locale,signal,{translator=globalThis.Translator,speech=globalThis.speechSynthesis}={}){
 if(typeof Intl.Segmenter!=="function")throw new Error("device_language_not_ready");
 const [availability,voice]=await Promise.all([localeReportAvailability(locale,translator),waitForLocaleVoice(locale,speech,signal)]);
 signal?.throwIfAborted();
 if(availability!=="available"||!voice)throw new Error("device_language_not_ready");
 const localize=await createReportLocalizer(locale,translator,{signal});
 if(signal?.aborted){localize.dispose();signal.throwIfAborted();}
 return localize;
}
