import express from "express";
import {createHmac,randomBytes,createHash} from "node:crypto";
import {reserveBudget,settleBudget} from "./ai-budget.js";
import {paidBillingEnabled,verifiedPaidBilling,paidBillingPolicy} from "./paid-billing-policy.js";
import {rehearsalBudget,rehearsalOrder} from "./rehearsal-live.js";
import {seoulDay} from "../src/kiosk-review.js";
import {captureBytes,editConfig,editPortrait,editPrompt} from "./face-transform-provider.js";
import {oneEditScope,singleFaceEditReady} from "./staff-face-one-edit.js";

const hash=x=>createHash("sha256").update(x).digest("hex");
const hex=(v,len=64)=>typeof v==="string"&&v.length===len&&/^[0-9a-f]+$/u.test(v);
const min=60000;
const fields=(body,extra)=>body&&Object.keys(body).every(k=>["orderId","reportProof",...extra].includes(k));
const denied=(s,status=403)=>s.status(status).json({code:"face_edit_unavailable"});

// Single instance only. App memory is intentionally volatile: restart revokes all posters.
// The persistent ledger receives ONLY aggregate spend and an opaque attempt id; never images or URLs.
export function makeFaceTransform({trial,active,session,origin,menu,settings,sales,policy,transaction,ledger,
  now=Date.now,staffScoped=false,staffPilot=null,unlimitedOwner=()=>false,config=staffScoped?staffPilot:editConfig(process.env,trial),edit=editPortrait,timeout=90000,single=null}){
  const pilotScope="face-edit:staff-pilot-20261218";
  const continuing=staffScoped&&staffPilot?.continuing===true;
  const standingScope="face-edit:staff-continuing:v1";
  const enabled=(isSingle=false)=>isSingle?Boolean(single?.config&&staffScoped&&trial&&active(true)):Boolean(config&&active(false)&&(!staffScoped||trial&&staffPilot&&(continuing||now()<staffPilot.expires)));
  const singleSession=q=>Boolean(single&&session(q)&&!unlimitedOwner(q));
  const router=express.Router({strict:true});
  const secret=randomBytes(32),items=new Map(),links=new Map();
  const mac=(id,photo)=>createHmac("sha256",secret).update(id).update(":").update(photo).digest("hex");
  function forget(id){
    const item=items.get(id);
    if(!item)return;
    if(item.key)links.delete(item.key);
    clearTimeout(item.timer);item.controller?.abort();items.delete(id);
  }
  function expire(item,deadline){
    clearTimeout(item.timer);item.until=deadline;
    item.timer=setTimeout(()=>forget(item.id),Math.max(0,deadline-now())).unref();
  }
  function current(id){
    const item=items.get(id);
    if(item?.until<=now()){forget(id);return;}
    return item;
  }
  function stamp(id,photo,audience,staff=false,isSingle=false){
    if(audience!=="adult"||staff!==staffScoped||!enabled(isSingle)||typeof photo!=="string")return null;
    return mac(id,photo);
  }
  function remember(id,digest,result,{ownerFace=false,choice=null}={}){
    const isSingle=Boolean(choice&&result?.staffFaceOpusSingleRecording===true&&!ownerFace);
    if(result?.staffFaceOpusSingleRecording===true&&!isSingle)return;
    if(!digest||continuing&&result?.staffFaceContinuing!==true||result?.type!=="face"||result.report?.mode!=="ai"||!hex(result.viewToken,48)||
       items.size>=150||items.has(id))return;
    const end=Date.parse(result.expiresAt);
    if(!(end>now()))return;
    const item={id,digest,view:hash(result.viewToken),end,ownerFace:continuing&&ownerFace===true,isSingle,choice,operatorCase:result.staffFaceOperatorCaseId??null};
    items.set(id,item);expire(item,Math.min(now()+30*min,end));
  }
  async function availability(q){
    if(trial&&!session(q))return {enabled:false,reason:"session"};
    const unavailable=reason=>trial?{enabled:false,reason}:{enabled:false};
    if(singleSession(q)){
      if(!enabled(true)||!await menu())return unavailable("setup");
      return singleFaceEditReady(single.config,await single.rate(),await single.ledger(q))?{enabled:true,singleRecording:true,dailyLimit:null}:unavailable("limit");
    }
    if(!enabled())return unavailable("setup");
    if(trial&&!await menu())return unavailable("menu");
    const cfg=await settings(),state=await ledger();
    const day=seoulDay(new Date(now()));
    if(continuing?!unlimitedOwner(q)&&(state.scopes?.[standingScope]?.used??0)+config.ceiling>staffPilot.aggregate:staffScoped&&state.staffFaceTransformPilotUsed===true)return unavailable("limit");
    if(state.frozen||state.faceEditFrozen)return unavailable("paused");
    if(!trial&&!paidBillingEnabled()&&(state.scopes?.["face-edit:"+day]?.used??0)+config.ceiling>config.daily)return unavailable("limit");
    if(!trial&&(cfg.salesEnabled!==true||!paidBillingEnabled()&&policy(cfg,"face","check",false).orderLimit<config.ceiling))return unavailable("setup");
    return trial?{enabled:true,dailyLimit:null}:{enabled:true};
  }
  async function paid(id,proof){
    return (await sales()).find(row=>row.orderId===id&&row.productKey==="face"&&row.provider&&row.provider!=="mock"&&
      row.reportProofHash===proof&&!row.refund&&!row.cancellation&&row.amount>0);
  }
  async function claim(q){
    const {orderId,reportProof}=q.body??{};
    if(typeof orderId!=="string")return;
    if(trial){
      const token=session(q);
      if(!token||!origin(q)||!rehearsalOrder.test(orderId)||reportProof!==undefined||!await menu())return;
      const item=current("rehearsal:"+hash(token)+":"+orderId);
      return item&&enabled(item.isSingle)&&(!item.isSingle||singleSession(q))?item:undefined;
    }
    if(!enabled()||!/^K[0-9]{8,24}$/u.test(orderId)||!hex(reportProof))return;
    const sale=await paid(orderId,hash(reportProof));if(!sale)return;
    const item=current(orderId);if(item)item.commercialPaid=verifiedPaidBilling(sale,{kind:"face"});return item;
  }
  async function reserve(item){
    if(item.isSingle){
      const rate=await single.rate();
      return single.transaction(state=>{if(!enabled(true)||!singleFaceEditReady(single.config,rate,state))throw Error("single_edit_closed");
        const id="face-edit:"+hash(item.id),amount=single.config.ceiling;
        reserveBudget(state,{id,orderId:item.id,scope:oneEditScope,orderLimit:amount,scopeLimit:amount,attemptLimit:1,amount});return id;},item,"reserve");
    }
    const cfg=await settings(),day=seoulDay(new Date(now()));
    if(!trial&&cfg.salesEnabled!==true)throw Error("sales_disabled");
    const base=paidBillingPolicy(policy(cfg,"face",item.id,false),!trial&&item.commercialPaid===true);
    const receipt=continuing?item.id.split(":").at(-1):null;
    if(continuing&&!rehearsalOrder.test(receipt))throw Error("invalid_receipt");
    const orderAudit=continuing?"staff-edit:"+hash(receipt):item.id;
    const limits=continuing?{orderId:orderAudit,scope:standingScope,orderLimit:config.ceiling,scopeLimit:item.ownerFace?Number.MAX_SAFE_INTEGER:staffPilot.aggregate,attemptLimit:1}:staffScoped?{orderId:item.id,scope:pilotScope,orderLimit:config.ceiling,scopeLimit:config.ceiling,attemptLimit:1}:trial?{...rehearsalBudget(base,"face",item.id,day),scope:null,scopeLimit:null}:base;
    const id="face-edit:"+hash(orderAudit),scope="face-edit:"+day;
    return transaction(state=>{
      if(!enabled()||staffScoped&&!continuing&&state.staffFaceTransformPilotUsed===true)throw Error("pilot_closed");
      if(state.faceEditFrozen)throw Error("frozen");
      const used=state.scopes?.[scope]?.used??0;
      if(!trial&&item.commercialPaid!==true&&used+config.ceiling>config.daily)throw Error("daily_limit");
      // Administrators can run more photo ending tests, but a single order
      // still has the same reserve and attempt limits. Other AI keeps its daily cap.
      reserveBudget(state,{...limits,id,amount:config.ceiling});
      if(staffScoped&&!continuing)state.staffFaceTransformPilotUsed=true;
      if(!continuing)state.scopes[scope]={used:used+config.ceiling}; // retain a cumulative reservation audit, even if there is no trial cap
      return id;
    });
  }
  function post(path,handler){
    router.post(path,(q,s)=>Promise.resolve().then(()=>handler(q,s)).catch(()=>{
      if(!s.headersSent&&!s.destroyed)denied(s,503);
    }));
  }
  router.use((q,s,next)=>{
    s.set({"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"});
    if(![undefined,"same-origin"].includes(q.get("sec-fetch-site"))||
      q.method==="POST"&&(!q.is("application/json")||!origin(q)))return denied(s);
    next();
  });
  router.use(express.json({limit:"95kb",inflate:false}));
  router.use((_err,_q,s,_next)=>denied(s,400));
  router.get("/status",async(q,s)=>{
    try{s.json(await availability(q));}catch{s.json({enabled:false});}
  });
  post("/",async(q,s)=>{
    const body=q.body??{},style=body.style;
    if(!fields(body,["photo","style","adultSelf","editConsent","priorShareConsent"])||
      (staffScoped?typeof body.priorShareConsent!=="boolean":body.priorShareConsent!==undefined)||body.adultSelf!==true||body.editConsent!==true||
      !editPrompt(style))return denied(s,400);
    const photo=body.photo;delete body.photo;
    const bytes=captureBytes(photo);
    if(!bytes)return denied(s,400);
    const item=await claim(q);
    if(!item||item.key||item.digest!==mac(item.id,photo)||item.isSingle&&(style!==item.choice.style||body.priorShareConsent!==item.choice.share)){bytes.fill(0);return denied(s);}
    if(item.style)return item.style===style&&item.image?s.json({style,image:item.image}):denied(s,409);
    if(s.destroyed||[...items.values()].filter(x=>x.controller).length>=3||
      [...items.values()].filter(x=>x.image).length>=36)return denied(s,429);
    item.style=style;
    item.priorShare=staffScoped&&body.priorShareConsent===true;
    const controller=item.controller=new AbortController();
    const abort=()=>{if(!s.writableEnded&&!item.key)forget(item.id);};
    s.once("close",abort);
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(timeout)]);
    let attempt,output;
    try{
      attempt=await reserve(item);
      signal.throwIfAborted();
      if(!enabled(item.isSingle))throw Error("pilot_closed");
      output=await edit({bytes,style,config:item.isSingle?single.config:config,signal});
      signal.throwIfAborted();
    }catch{
      forget(item.id);return denied(s,503);
    }finally{
      bytes.fill(0);
      if(attempt)await (item.isSingle?work=>single.transaction(work,item,"settle"):transaction)(state=>{
        const cost=output?.estimate;
        if(cost>(item.isSingle?single.config.ceiling:config.ceiling))state.faceEditFrozen=true;
        settleBudget(state,attempt,cost??null);
      }).catch(()=>{}); // durable full reservation remains if settlement failed
    }
    if(signal.aborted||current(item.id)!==item||await claim(q)!==item||signal.aborted){
      forget(item.id);return denied(s);
    }
    delete item.controller;
    item.image=output.image;expire(item,Math.min(now()+5*min,item.end));
    s.json({style,image:item.image});
  });
  post("/share",async(q,s)=>{
    if(!fields(q.body,["shareConsent"])||q.body.shareConsent!==true)return denied(s);
    const item=await claim(q);
    if(!item?.image||staffScoped&&!item.priorShare)return denied(s,404);
    if(!item.key){
      item.key=randomBytes(32).toString("hex");links.set(item.key,item.id);
      if(!trial)item.proof=hash(q.body.reportProof);
      delete item.digest;
      expire(item,Math.min(now()+1440*min,item.end,staffScoped&&!continuing&&!item.isSingle?staffPilot.expires:Infinity));
    }
    s.json({shareKey:item.key,expiresAt:new Date(item.until).toISOString()});
  });
  post("/poster",async(q,s)=>{
    const {shareKey,viewToken}=q.body??{};
    if(!hex(shareKey)||!hex(viewToken,48)||Object.keys(q.body).length!==2)return denied(s,404);
    const item=current(links.get(shareKey));
    if(!item||staffScoped&&!enabled(item.isSingle)||item.key!==shareKey||item.view!==hash(viewToken)||
      !trial&&!await paid(item.id,item.proof)||current(item.id)!==item)return denied(s,404);
    s.json({style:item.style,image:item.image,expiresAt:new Date(item.until).toISOString()});
  });
  post("/discard",async(q,s)=>{
    if(!fields(q.body,[]))return denied(s);
    const item=await claim(q);
    if(item&&!item.key)forget(item.id);
    s.json({ok:true});
  });
  router.use((_q,s)=>denied(s,404));
  return {router,stamp,remember};
}
