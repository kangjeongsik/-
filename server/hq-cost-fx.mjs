const primary="https://ecos.bok.or.kr",series="731Y001",item="0000001";
export const fxSource=Object.freeze({name:"한국은행 ECOS",url:"https://ecos.bok.or.kr/api/",series,item,scheduleKst:"20:00",cronUtc:"0 11 * * *"});
export const publicVoiceRate=Object.freeze({provider:"ElevenLabs",model:"eleven_v4",microUsdPerCharacter:80,
 label:"공개 문자당 요금 기준 추정",source:"https://elevenlabs.io/pricing/api",checkedOn:"2026-12-19"});
export const publicVoiceRates=Object.freeze({[publicVoiceRate.model]:publicVoiceRate,
 eleven_v4_turbo:Object.freeze({...publicVoiceRate,model:"eleven_v4_turbo",microUsdPerCharacter:40,checkedOn:"2026-12-31"})});
const modelVoiceRate=model=>typeof model==="string"&&Object.hasOwn(publicVoiceRates,model)?publicVoiceRates[model]:null;
const validProviderCharacterCost=cost=>typeof cost==="number"&&Number.isFinite(cost)&&cost>=0&&cost<100000000;
const validProviderRequestId=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]{1,128}$/u.test(id);
const isoDay=/^\d{4}-\d{2}-\d{2}$/u;
const unit=86400000;
const validDay=s=>typeof s==="string"&&isoDay.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const moveDay=(day,n)=>new Date(Date.parse(day)+n*unit).toISOString().slice(0,10);
const validRate=n=>typeof n==="number"&&Number.isFinite(n)&&n>=100&&n<=10000;
const validMicros=n=>Number.isSafeInteger(n)&&n>=0;
const quoteDate=parts=>parts.year+"-"+parts.month+"-"+parts.day;
const kst=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
export function seoulDateTime(now=new Date()){
 const parts=Object.fromEntries(kst.formatToParts(now).map(p=>[p.type,p.value]));
 return {day:quoteDate(parts),minute:Number(parts.hour)*60+Number(parts.minute)};
}
export function slotFor(now=new Date()){
 const {day,minute}=seoulDateTime(now);
 return minute>=1200?day:null;
}
export function ecosUrl(key,day){
 if(typeof key!=="string"||! /^[A-Za-z0-9_-]{4,64}$/u.test(key)||!validDay(day))throw Error("ecos_configuration_missing");
 return new URL([primary,"api","StatisticSearch",key,"json","kr","1","20",series,"D",moveDay(day,-9).replaceAll("-",""),day.replaceAll("-",""),item].join("/"));
}
export function parseEcosQuote(payload,today,fetchedAt){
 if(!validDay(today)||!Array.isArray(payload?.StatisticSearch?.row))return null;
 const earliest=moveDay(today,-9);
 const rows=payload.StatisticSearch.row.flatMap(row=>{
   if(row?.STAT_CODE!==series||row?.ITEM_CODE1!==item||row?.UNIT_NAME!=="원"||!/^\d{8}$/u.test(row?.TIME??""))return [];
   const date=row.TIME.replace(/^(\d{4})(\d{2})(\d{2})$/u,"$1-$2-$3");
   const rate=typeof row.DATA_VALUE==="string"&&/^\d+(?:\.\d{1,4})?$/u.test(row.DATA_VALUE)?Number(row.DATA_VALUE):null;
   return validDay(date)&&date>=earliest&&date<=today&&validRate(rate)?[{date,rate}]:[];
 });
 if(!rows.length)return null;
 rows.sort((a,b)=>b.date.localeCompare(a.date));
 const latest=rows[0];
 if(rows.some(r=>r.date===latest.date&&r.rate!==latest.rate))return null;
 return {...latest,checkedAt:fetchedAt,source:"bok-ecos",series,item};
}
/** Call only from a scheduler; store.claim(day) is atomic/durable. Customer requests never call source. */
export async function refreshDailyFx({store,fetcher=fetch,apiKey,now=new Date()}){
 const day=slotFor(now);
 if(!day)return {state:"not_due"};
 let url;
 try{url=ecosUrl(apiKey,day);}catch{return {state:"not_configured"};}
 if(!await store.claim(day))return {state:"already_ran"};
 let next=null,state="source_unavailable";
 try{
   const response=await fetcher(url,{signal:AbortSignal.timeout(8000),redirect:"error",headers:{accept:"application/json"}});
   if(response.ok){
     const body=await response.text();
     if(body.length<=65000)next=parseEcosQuote(JSON.parse(body),day,now.toISOString());
     if(next)state=next.date===day?"current":"previous_official_day";
   }
 }catch{/* Do not log URL/error details: ECOS authentication key is in its path. */}
 await store.finish(day,{state,quote:next,checkedAt:now.toISOString()});
 return {state,quote:next};
}
export function selectQuote({lastGood=null,latestCheck=null,manualKrwPerUsd=null,mode="auto",now=new Date()}={}){
 const {day}=seoulDateTime(now);
 if(mode==="manual"&&validRate(manualKrwPerUsd))
    return {rate:manualKrwPerUsd,date:null,source:"manual",state:"manual"};
 if(validDay(lastGood?.date)&&lastGood.date<=day&&validRate(lastGood.rate)){
   const age=(Date.parse(day)-Date.parse(lastGood.date))/unit;
   if(age<=7)return {...lastGood,state:latestCheck?.state==="source_unavailable"?"retained_after_error":age?"previous_official_day":"current"};
 }
 return {rate:null,date:null,source:null,state:mode==="manual"?"manual_missing":"pending"};
}
export function currencyCost(microUsd,rate){
 return validMicros(microUsd)&&validRate(rate)?Math.round(microUsd*rate/1000000):null;
}
/** Do not mutate snapshots or convert history with today's rate. Legacy missing rate stays unpriced. */
export function summarizeKrw(rows=[]){
 const r={reportKnown:0,reportKrw:0,voiceKnown:0,voiceKrw:0,billedKnown:0,billedKrw:0,pending:0,partial:0};
 for(const row of rows){
   const oldRate=row.rateSnapshot?.rate??row.legacyRate;
   const price=Object.hasOwn(row,"reportKrw")&&Number.isSafeInteger(row.reportKrw)&&row.reportKrw>=0
      ?row.reportKrw:currencyCost(row.reportMicros,oldRate);
   const v=estimateBomiVoice(row.voiceScenes,oldRate);
   const billed=currencyCost(row.invoiceMicros,row.invoiceRateSnapshot?.rate);
   if(price!==null){r.reportKnown++;r.reportKrw+=price;}
   if(v?.knownKrw!==null&&v?.knownKrw!==undefined){r.voiceKnown++;r.voiceKrw+=v.knownKrw;}
   if(billed!==null){r.billedKnown++;r.billedKrw+=billed;}
   if(price===null||row.voiceUnverified===true||v?.unknown||v&&v.knownKrw===null)r.pending++;
   if(price!==null&&(row.voiceUnverified===true||v?.unknown||v&&v.knownKrw===null))r.partial++;
 }
 return {analysisKrw:r.reportKnown?r.reportKrw:null,voiceKrw:r.voiceKnown?r.voiceKrw:null,
   invoiceKrw:r.billedKnown?r.billedKrw:null,pendingRows:r.pending,partialRows:r.partial};
}
/** Pass only provider-confirmed successes. Exclude failures, cached replay, local/device audio and other vendors. */
export function estimateBomiVoice(scenes,rate){
 if(!Array.isArray(scenes)||!scenes.length)return null;
 let characters=0,unknown=0,estimated=0;const seen=new Set();
 for(const s of scenes){
   if(!s||typeof s.scene!=="string"||! /^[a-f0-9]{64}$/u.test(s.scene)){unknown++;continue;}
   if(seen.has(s.scene))continue;
   const modelRate=modelVoiceRate(s.model);
   const complete=s.status==="provider_audio"&&s.provider===publicVoiceRate.provider&&modelRate&&
     Number.isSafeInteger(s.characters)&&s.characters>=1&&s.characters<=700;
   if(!complete){unknown++;continue;}
   seen.add(s.scene);characters+=s.characters;
   estimated+=s.characters*(Number.isSafeInteger(s.unitMicroUsd)&&s.unitMicroUsd>0&&s.unitMicroUsd<=10000?s.unitMicroUsd:modelRate.microUsdPerCharacter);
 }
 const microUsd=characters?estimated:null;
 return {characters,microUsd,knownKrw:currencyCost(microUsd,rate),unknown,providerBilledKrw:null,rateBasis:publicVoiceRate.label};
}

export function createFxStore({read,change}) {
 return {
   read,
   async claim(day) {
     let claimed=false;
     await change(data=>{if(data.attempt?.day>=day)return;data.attempt={day,state:"checking"};claimed=true;});
     return claimed;
   },
   async finish(day,check) {
     await change(data=>{
       if(data.attempt?.day!==day)return;
       data.attempt={day,state:check.state,checkedAt:check.checkedAt};
       if(check.quote&&(!data.lastGood||check.quote.date>=data.lastGood.date))data.lastGood=check.quote;
     });
   }
 };
}
export function fxSelection(cache,settings,{enabled,now}={}) {
 return selectQuote({lastGood:enabled?cache?.lastGood:null,latestCheck:cache?.attempt,
   manualKrwPerUsd:settings?.exchangeRate,mode:validRate(settings?.exchangeRate)?"manual":"auto",now});
}
export function recordProviderVoice(row,voice) {
 const modelRate=modelVoiceRate(voice?.model);
 if(!row||voice?.provider!=="ElevenLabs"||!modelRate||
  !/^[a-f0-9]{64}$/u.test(voice.scene??"")||!Number.isSafeInteger(voice.characters)||voice.characters<1||voice.characters>700)return false;
 const scenes=row.bomiVoiceScenes??=[];
 if(scenes.length>=24||scenes.some(x=>x.scene===voice.scene))return false;
 scenes.push({scene:voice.scene,characters:voice.characters,provider:voice.provider,model:voice.model,status:"provider_audio",unitMicroUsd:modelRate.microUsdPerCharacter,
  ...(validProviderCharacterCost(voice.providerCharacterCost)?{providerCharacterCost:voice.providerCharacterCost}:{}),
  ...(validProviderRequestId(voice.providerRequestId)?{providerRequestId:voice.providerRequestId}:{})});
 return true;
}
