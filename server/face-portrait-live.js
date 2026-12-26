// Kiosk portrait generation. Photos and returned images are never written here.
import {photoImageMetrics} from "./photo-report.js";
import {verifiedPaidBilling} from "./paid-billing-policy.js";
export const MODEL="gemini-nano-banana-2.1";
const MODEL_URL="https://generativelanguage.googleapis.com/v1beta/models/"+MODEL+":generateContent";
const LIMIT=520000, MAX_OUTPUT=5*1024*1024, BODY_CAP=8*1024*1024;
export const PORTRAIT_ATTEMPT="facePortraitAttempt";
export const portraitOutputEstimateUsd=.0336;
const printDay=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"});
export const keyFrom=(env=process.env)=>String(env.FORTUNE_NB21_KEY??env.GEMINI_API_KEY??"").trim();
export function portraitConfig(env=process.env,{commercialPaid=false}={}){
  const key=keyFrom(env);
  if(env.FORTUNE_NB21_ENABLED!=="1"||!key)return null;
  const cap=Number(env.FORTUNE_NB21_DAILY_LIMIT??30);
  const validCap=Number.isSafeInteger(cap)&&cap>=1&&cap<=5000;
  if(!validCap&&!commercialPaid)return null;
  return {key,cap:validCap?cap:30};
}
export function takePortraitInput(input){
  if(input?.consent!==true||input?.portraitConsent!==true)return null;
  const raw=input.portraitImage??input.image;
  if(typeof raw!=="string"||raw.length>LIMIT||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/u.test(raw))return null;
  const {width,height}=photoImageMetrics(raw);
  if(![width,height].every(n=>n>=180&&n<=960))return null;
  const bytes=Buffer.from(raw.slice(raw.indexOf(",")+1),"base64");
  if(bytes.length<256||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)return null;
  return raw.slice(raw.indexOf(",")+1);
}
export function portraitSaleReservation(sales,order,cap,now=Date.now(),{expectedProofHash,env=process.env}={}){
  const sale=sales.find(x=>x.orderId===order&&x.productKey==="face");
  if(!sale||sale.refund||sale.cancellation||sale[PORTRAIT_ATTEMPT]||expectedProofHash!==undefined&&sale.reportProofHash!==expectedProofHash)return null;
  const day=printDay.format(now);
  const genuinePaid=typeof expectedProofHash==="string"&&verifiedPaidBilling(sale,{kind:"face",env});
  const targetExceeded=sales.filter(x=>x[PORTRAIT_ATTEMPT]?.day===day).length>=cap;
  if(targetExceeded&&!genuinePaid)return null;
  sale[PORTRAIT_ATTEMPT]={model:MODEL,day,at:new Date(now).toISOString(),state:"requested",...(genuinePaid&&targetExceeded?{localTargetExceeded:true}:{})};
  return sale;
}
export function makeLocalPortraitReservations(capFallback=3){
  let day="",orders=new Set();
  return function reserve(id,cap,now=Date.now()){
    const date=printDay.format(now);
    if(day!==date){day=date;orders=new Set();}
    if(orders.has(id)||orders.size>=Math.min(capFallback,cap))return false;
    orders.add(id);return true;
  };
}
const prompt=`Redraw the single attached photo as one premium hand-inked black-and-white portrait, not a photo filter. The photo is the only subject and identity reference. Keep the same person clearly recognizable: preserve their actual facial proportions, eye openings and eyelid folds, brows, nose shape and width, mouth shape and expression, jaw and chin contour, hairline, hairstyle, and glasses if present. Respect apparent age without exaggerating it. Frame full hair, face, neck and shoulders, front-facing at eye level, with white margin above and on both sides. Skilled illustrator's personalized Korean kiosk keepsake: decisive tapered black ink contours, a few flowing strokes following the real hair direction, accurately shaped eyes, small soft deliberate areas of shading only under the nose, jaw and collar. Slightly thicker clear lines for key features, clean truly white background, deep black ink, high contrast for a narrow thermal receipt. No skin photography, full-face hatching, halftone dots, blur, solid face shadows, decorative texture, sepia, text, borders, icons or gold. Return only one finished clean illustration.`;
async function readImageResponse(response){
  const list=[];let size=0;
  for await(const chunk of response.body??[]){
    size+=chunk.length;
    if(size>BODY_CAP)throw Error("portrait_response_size");
    list.push(chunk);
  }
  return JSON.parse(Buffer.concat(list,size).toString("utf8"));
}
function mimeCheck(mime,bytes){
  if(mime==="image/png")return bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if(mime==="image/jpeg")return bytes[0]===255&&bytes[1]===216&&bytes.at(-2)===255&&bytes.at(-1)===217;
  if(mime==="image/webp")return bytes.subarray(0,4).toString()==="RIFF"&&bytes.subarray(8,12).toString()==="WEBP";
  return false;
}
export async function generateKioskPortrait(image,config,{signal,call=fetch,timeout=44000}={}){
  const deadline=AbortSignal.timeout(timeout);
  const started=Date.now();
  try{
    if(signal?.aborted)return {status:"cancelled"};
    const response=await call(MODEL_URL,{method:"POST",redirect:"error",
      headers:{"content-type":"application/json","x-goog-api-key":config.key},
      signal:signal?AbortSignal.any([signal,deadline]):deadline,
      body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt},{inlineData:{mimeType:"image/jpeg",data:image}}]}],
        generationConfig:{responseModalities:["IMAGE"],imageConfig:{aspectRatio:"1:1",imageSize:"1K"}}})});
    if(!response.ok){await response.body?.cancel().catch(()=>{});return {status:"provider_rejected",http:response.status};}
    const reply=await readImageResponse(response);
    for(const candidate of Array.isArray(reply?.candidates)?reply.candidates:[]){
      if(candidate.finishReason&&candidate.finishReason!=="STOP")continue;
      for(const part of Array.isArray(candidate.content?.parts)?candidate.content.parts:[]){
        if(part?.thought)continue;
        const data=part?.inlineData??part?.inline_data;
        const mime=data?.mimeType??data?.mime_type, base64=data?.data;
        if(typeof base64!=="string"||base64.length>Math.ceil(MAX_OUTPUT*4/3)+4||!(/^[A-Za-z0-9+/]+={0,2}$/u.test(base64)))continue;
        const bytes=Buffer.from(base64,"base64");
        if(bytes.length<256||bytes.length>MAX_OUTPUT||!mimeCheck(mime,bytes))continue;
        return {status:"ready",elapsed:Date.now()-started,image:{mime,data:base64}};
      }
    }
    return {status:"no_image"};
  }catch{
    return {status:signal?.aborted?"cancelled":deadline.aborted?"timeout":"unavailable"};
  }
}
// A portrait is attempted at most once per eligible order. It may not hold the reading.
export function startKioskPortrait(input,config,{reserve,done=()=>{},signal,call,timeout}={}){
  const source=config?takePortraitInput(input):null;
  if(!source||signal?.aborted)return null;
  const controller=new AbortController();
  const combined=signal?AbortSignal.any([signal,controller.signal]):controller.signal;
  const task=(async()=>{
    try{
      if(!await reserve())return {status:"not_reserved"};
      const result=await generateKioskPortrait(source,config,{signal:combined,call,timeout});
      await Promise.resolve(done({status:result.status,http:result.http??null,elapsed:result.elapsed??null})).catch(()=>{});
      return result;
    }catch{return {status:"unavailable"};}
  })();
  return {task,cancel:()=>controller.abort()};
}
export async function portraitWithoutHoldingReport(job,{grace=5500}={}){
  if(!job)return null;
  let timer;
  try{
    const result=await Promise.race([job.task,new Promise(ok=>{timer=setTimeout(()=>ok(null),grace);})]);
    return result?.status==="ready"?result.image:null;
  }finally{clearTimeout(timer);job.cancel();}
}
