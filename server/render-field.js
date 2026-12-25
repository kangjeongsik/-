import {createHash,createHmac,randomBytes,timingSafeEqual} from "node:crypto";
import {products} from "../src/product-catalog.js";
import {photoOutputLimit,photoImageBounds,photoReportVersion} from "../src/photo-culture.js";
import {faceConsultationOutputLimit} from "./face-ai-consultation.js";
import {createPhotoReport,photoInput,photoImageMetrics} from "./photo-report.js";
import {composePhotoConsultation} from "../src/photo-consultation.js";
import {guardedProvider,usec} from "./ai-budget.js";
import {palmWriterModel,writePalmConsultation} from "./palm-writer.js";
import {createFaceVoiceService,sendFaceVoiceError} from "./face-voice.js";
import {withoutPhotoOriginal} from "./report-sharing.js";
import {faceRetakeDetails} from "../src/face-analysis-status.js";

const fieldCookie="__Host-fortune_field", ttl=8*60*60, resultMs=30*60*1000;
const sha=s=>createHash("sha256").update(s).digest();
const equal=(a,b)=>timingSafeEqual(sha(a),sha(b));
export function renderFieldAuth(env,now=Date.now){
  const key=env.FORTUNE_RENDER_FIELD_KEY??"";
  let origin="";
  try{
    const url=new URL(env.FORTUNE_RENDER_FIELD_ORIGIN||env.RENDER_EXTERNAL_URL);
    if(url.protocol==="https:"&&url.pathname==="/"&&!url.username&&!url.password&&!url.search&&!url.hash)origin=url.origin;
  }catch{}
  const enabled=Boolean(env.RENDER==="true"&&origin&&/^[A-Za-z0-9_-]{32,128}$/.test(key));
  const sign=text=>createHmac("sha256",key).update("fortune-field-v1:"+origin+":"+text).digest("hex");
  return {enabled,origin,
    sameOrigin:q=>q.get("origin")===origin&&["same-origin",undefined].includes(q.get("sec-fetch-site")),
    login:value=>enabled&&typeof value==="string"&&value.length<=128&&equal(value,key),
    issue(){
      if(!enabled)throw Error("disabled");
      const value=Math.floor(now()/1000+ttl)+"."+randomBytes(24).toString("hex");
      return value+"."+sign(value);
    },
    session(q){
      if(!enabled)return null;
      const token=(q.get("cookie")??"").match(/(?:^|;\s*)__Host-fortune_field=(\d{10}\.([a-f0-9]{48}))\.([a-f0-9]{64})(?:;|$)/);
      if(!token||Number(token[1].split(".")[0])<=now()/1000||!equal(token[3],sign(token[1])))return null;
      return token[2];
    }};
}

export function attachRenderField(app,{env=process.env,version,ai,vision,budget,budgetReady,assetReady,cache,day,voiceFetch}){
  const auth=renderFieldAuth(env);
  if(!auth.enabled)return auth;
  const dayLimit=usec(env.FORTUNE_RENDER_FIELD_DAILY_USD);
  const orderLimit=usec(env.FORTUNE_RENDER_FIELD_ORDER_USD??"1.5");
  const photoReady=()=>Boolean(dayLimit&&orderLimit&&budgetReady&&vision()&&assetReady());
  const cookieOptions={httpOnly:true,secure:true,sameSite:"strict",path:"/"};
  const inflight=new Set(), completed=new Map();
  const voice=createFaceVoiceService({env,transaction:budgetReady?budget:undefined,day,fetcher:voiceFetch});
  let loginUntil=0,badLogins=0;
  const privateRoute=handler=>(q,s,next)=>{
    s.set({"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});
    Promise.resolve().then(()=>handler(q,s)).catch(next);
  };
  app.post("/api/render-field/session",privateRoute((q,s)=>{
    if(!auth.sameOrigin(q))return s.sendStatus(403);
    if(Date.now()>=loginUntil){badLogins=0;loginUntil=Date.now()+120000;}
    if(badLogins>=30)return s.sendStatus(429);
    if(!auth.login(q.body?.key)){badLogins++;return s.sendStatus(401);}
    s.cookie(fieldCookie,auth.issue(),{...cookieOptions,maxAge:ttl*1000});s.json({ok:true});
  }));
  app.delete("/api/render-field/session",privateRoute((q,s)=>{
    if(!auth.sameOrigin(q))return s.sendStatus(403);
    s.clearCookie(fieldCookie,cookieOptions);s.sendStatus(204);
  }));
  app.get("/api/render-field/readiness",privateRoute((q,s)=>{
    if(!auth.session(q))return s.sendStatus(401);
    const ready=photoReady();
    s.json({fieldCheck:true,cloudField:true,ready,keyConfigured:Boolean(ai),manualEnabled:ready,budgetFrozen:false,
      version,photoSchema:photoReportVersion,maxOutputTokens:photoOutputLimit,portraitAvailable:false,lanShareAvailable:true});
  }));
  app.post("/api/render-field/face-voice",privateRoute(async(q,s)=>{
    const session=auth.session(q),orderId=q.body?.orderId;
    if(!session||!auth.sameOrigin(q))return s.sendStatus(403);
    if(!/^TEST-K[0-9]{8,24}$/u.test(orderId??""))return s.sendStatus(422);
    const ref="field:"+session+":"+orderId,entry=completed.get(ref);
    if(!entry||entry.kind!=="face"||entry.expires<=Date.now())return s.sendStatus(404);
    try{s.json(await voice.get(ref,entry.result));}catch(err){sendFaceVoiceError(s,err);}
  }));
  app.post("/api/render-field/report",privateRoute(async(q,s)=>{
    const session=auth.session(q);
    if(!session||!auth.sameOrigin(q)||q.get("x-fortune-photo-consent")!=="manual")return s.sendStatus(403);
    if(!photoReady())return s.status(503).json({code:"camera_analysis_unavailable"});
    const {kind,orderId}=q.body??{};
    let input=q.body?.input;
    if(q.body)delete q.body.input;
    if(!["face","palm"].includes(kind)||!/^TEST-K[0-9]{8,24}$/u.test(orderId??""))
      return s.status(422).json({code:"invalid_input"});
    let dimensions;
    try{dimensions=photoImageMetrics(photoInput(input,kind));}catch{return s.status(422).json({code:"invalid_input"});}
    if(!dimensions.width||!dimensions.height||Math.max(dimensions.width,dimensions.height)>photoImageBounds[kind])
      return s.status(422).json({code:"invalid_input"});
    const id="field:"+session+":"+orderId;
    for(const [key,item] of completed)if(item.expires<=Date.now())completed.delete(key);
    const previous=completed.get(id);
    if(previous&&previous.kind===kind)return s.json(previous.result);
    if(previous||inflight.has(id))return s.status(409).json({code:"reading_in_progress"});
    const policy={orderId:id,scope:day(),scopeLimit:dayLimit,orderLimit,maxInput:64000,maxOutput:kind==="face"?faceConsultationOutputLimit:photoOutputLimit,attemptLimit:4};
    const verified=vision(),started=Date.now(),abort=new AbortController();
    s.once("close",()=>{if(!s.writableFinished)abort.abort();});
    inflight.add(id);
    try{
      const provider=guardedProvider(ai,budget,{...policy,verifiedImage:{model:verified.model,maxImageTokens:verified.maxImageTokens}});
      const {report,sessionPalmTraces}=await createPhotoReport(provider,verified.model,kind,input,verified.rates,
        AbortSignal.any([abort.signal,AbortSignal.timeout(kind==="face"?105000:68000)]),{premium:true,locatablePalm:kind==="palm",faceConsultation:kind==="face",recoveredFace:kind==="face"});
      input=undefined;
      if(kind==="palm"&&env.FORTUNE_PALM_WRITER==="1"&&!abort.signal.aborted&&Date.now()-started<57000){
        const writer=await writePalmConsultation(guardedProvider(ai,budget,policy),report.sections,
          AbortSignal.any([abort.signal,AbortSignal.timeout(74000-(Date.now()-started))]));
        if(writer.reading)report.palmReading=writer.reading;
        report.palmWriter={model:palmWriterModel,status:writer.status,keys:writer.keys??[]};
        if(writer.usage)report.usage.palmWriter={model:palmWriterModel,...writer.usage};
      }
      if(abort.signal.aborted||s.destroyed)return;
      if(kind!=="face")report.consultation??=composePhotoConsultation(kind,report.sections,orderId);
      const expires=Date.now()+resultMs;
      const result=withoutPhotoOriginal({type:kind,id:orderId,title:products.find(p=>p.key===kind).name,
        viewToken:randomBytes(24).toString("hex"),createdAt:new Date().toISOString(),expiresAt:new Date(expires).toISOString(),charts:[],report});
      if(completed.size>=100)completed.delete(completed.keys().next().value);
      completed.set(id,{kind,result,expires});
      cache.store(result,1);
      return s.json(sessionPalmTraces?{...result,sessionPalmTraces}:result);
    }catch(error){
      if(s.destroyed)return;
      const status=["invalid_input","photo_retake","palm_more_detail"].includes(error.message)?422:503;
      const codes=["invalid_input","photo_retake","palm_more_detail","ai_budget_exceeded","ai_attempt_limit","ai_price_unverified","ai_budget_unconfigured"];
      const code=codes.includes(error.message)?error.message:"camera_analysis_unavailable";
      return s.status(status).json({code,...faceRetakeDetails(kind,code,error.retakeHint)});
    }finally{inflight.delete(id);}
  }));
  return auth;
}
