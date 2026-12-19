export const source=Object.freeze({
 url:"https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml",
 about:"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html",
 label:"ECB 참고환율",purpose:"prospective_internal_estimate_only",scheduleKst:"20:00",cronUtc:"0 11 * * *"
});
const dayMs=86_400_000,maxBytes=65_536,maxAge=7;
const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"});
const dayIso=/^\d{4}-\d{2}-\d{2}$/u;
function isDay(day){return dayIso.test(day??"")&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;}
function local(now){const {year,month,day,hour}=Object.fromEntries(fmt.formatToParts(now).map(p=>[p.type,p.value]));return {date:year+"-"+month+"-"+day,hour:Number(hour)};}
function distance(date,today){return (Date.parse(today)-Date.parse(date))/dayMs;}
const envOn=env=>env?.FORTUNE_ECB_REFERENCE_FX==="1";
const quoted=/^(?:0|[1-9]\d*)(?:\.\d{1,12})?$/u;
export function parseOfficialDailyXml(text,now=new Date()){
 if(typeof text!=="string"||text.length>maxBytes||/[&]|<!/u.test(text)||!/Reference rates<\/gesmes:subject>/u.test(text)||
    !/<gesmes:name>European Central Bank<\/gesmes:name>/u.test(text)||
    !/xmlns=(["'])http:\/\/www\.ecb\.int\/vocabulary\/2002-08-01\/eurofxref\1/u.test(text))return null;
 const table=/<Cube>\s*<Cube\s+time=(["'])(\d{4}-\d{2}-\d{2})\1\s*>((?:\s*<Cube\s+currency=(?:"[A-Z]{3}"|'[A-Z]{3}')\s+rate=(?:"[\d.]+"|'[\d.]+')\s*\/>\s*)+)\s*<\/Cube>\s*<\/Cube>\s*<\/gesmes:Envelope>\s*$/u.exec(text);
 if(!table||!isDay(table[2])||(text.match(/<Cube\s+time\s*=/gu)??[]).length!==1)return null;
 const today=local(now).date,age=distance(table[2],today);
 if(age<0||age>maxAge)return null;
 const rates=new Map();
 for(const item of table[3].matchAll(/<Cube\s+currency=(["'])([A-Z]{3})\1\s+rate=(["'])([\d.]+)\3\s*\/>/gu)){
   const [, ,currency,,amount]=item;
   if(rates.has(currency)||!quoted.test(amount)||!(Number(amount)>0))return null;
   rates.set(currency,Number(amount));
 }
 const rate=rates.get("KRW")/rates.get("USD");
 if(!Number.isFinite(rate)||rate<100||rate>10000)return null;
 return {refKrwPerUsd:Math.round(rate*100_000)/100_000,publicationDate:table[2],checkedAt:now.toISOString(),
   source:"ecb-eur-cross",purpose:source.purpose,label:source.label};
}
async function textBounded(response){
 if(!response.body||Number(response.headers.get("content-length"))>maxBytes)throw Error("feed_size");
 const parts=[],reader=response.body.getReader();let size=0;
 try{
   for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;
     if(size>maxBytes)throw Error("feed_size");parts.push(value);}
 }finally{await reader.cancel().catch(()=>{});}
 return new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(parts));
}
/** Use a dedicated ECB store (never the ECOS/settlement cache). claim(day) must be durable and atomic. */
export async function checkDailyEcb({env={},store,fetcher=fetch,now=new Date()}){
 if(!envOn(env))return {state:"disabled"};
 const {date,hour}=local(now);
 if(hour<20)return {state:"not_due"};
 if(!await store.claim(date))return {state:"already_checked"};
 let quote=null;
 try{
   const r=await fetcher(source.url,{method:"GET",redirect:"error",credentials:"omit",headers:{accept:"application/xml, text/xml"},
     signal:AbortSignal.timeout(8000)});
   if(r.ok&&(r.url===""||r.url===source.url))quote=parseOfficialDailyXml(await textBounded(r),now);
 }catch{/* Keep last good snapshot, but never update its published date. */}
 const state=quote?(quote.publicationDate===date?"published_today":"prior_publication"):"source_unavailable";
 await store.finish(date,{state,quote,checkedAt:now.toISOString()});
 return {state,quote};
}
/** @returns a snapshot for newly-created INTERNAL estimates ONLY; never set exchangeRate on an order's settlement. */
export function newEcbReferenceEstimate({env={},lastGood,hasManualOverride=false,hasKoreaQuote=false,now=new Date()}={}){
 if(!envOn(env)||hasManualOverride||hasKoreaQuote||lastGood?.purpose!==source.purpose||lastGood?.source!=="ecb-eur-cross"||
    !isDay(lastGood.publicationDate)||!Number.isFinite(lastGood.refKrwPerUsd)||lastGood.refKrwPerUsd<100||lastGood.refKrwPerUsd>10000)return null;
 const age=distance(lastGood.publicationDate,local(now).date);
 const checked=Date.parse(lastGood.checkedAt);
 if(!Number.isFinite(checked)||checked>now.getTime()||age<0||age>maxAge)return null;
 return Object.freeze({source:"ecb-eur-cross",purpose:source.purpose,label:source.label,publicationDate:lastGood.publicationDate,
   checkedAt:lastGood.checkedAt,refKrwPerUsd:lastGood.refKrwPerUsd});
}
export function internalEcbCostWon(microUsd,reference){
 if(reference?.purpose!==source.purpose||reference?.source!=="ecb-eur-cross"||!isDay(reference.publicationDate)||
    !Number.isSafeInteger(microUsd)||microUsd<0||!Number.isFinite(reference.refKrwPerUsd)||reference.refKrwPerUsd<100||reference.refKrwPerUsd>10000)return null;
 return {estimatedKrw:Math.round(microUsd*reference.refKrwPerUsd/1e6),
   estimateBasis:"ECB 참고환율 · 고시일 "+reference.publicationDate,providerBilledKrw:null};
}

/** Bind to a separate durable ECB-only row/lock. change(work) must run under a PostgreSQL transaction/lock. */
export function createEcbFxStore({read,change}){
 return {
  read,
  async claim(day){
   let accepted=false;
   await change(state=>{if(!isDay(day)||state.attempt?.day>=day)return;state.attempt={day,status:"checking"};accepted=true;});
   return accepted;
  },
  async finish(day,check){
   await change(state=>{
     if(state.attempt?.day!==day)return;
     state.attempt={day,status:check.state,checkedAt:check.checkedAt};
     const q=check.quote;
     if(q?.source==="ecb-eur-cross"&&q.purpose===source.purpose&&isDay(q.publicationDate)&&
        (!state.lastGood||q.publicationDate>=state.lastGood.publicationDate))state.lastGood=q;
   });
  }
 };
}

/** Next configured 20:00 KST from wall clock; explicit and independent of ECB publication date. */
export function nextEcbCheck(now=new Date()){
 const {date}=local(now);
 const dayStart=Date.parse(date+"T00:00:00+09:00"),target=dayStart+20*60*60*1000;
 return new Date(target>now.getTime()?target:target+86400000).toISOString();
}
