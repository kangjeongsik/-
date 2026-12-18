import {useEffect,useRef,useState} from "react";
import {isFaceTransformConcept,posterShareKey,transformImage} from "./face-transform-client.js";

export function useFaceTransformJob(api,{deadlineMs=95000}={}){
 const [state,setState]=useState(null),active=useRef(null);
 async function post(path,input,signal,keepalive=false){
   const response=await fetch(api+"/api/face-transform"+path,{method:"POST",headers:{"Content-Type":"application/json"},
     cache:"no-store",referrerPolicy:"no-referrer",signal,keepalive,body:JSON.stringify(input)});
   if(!response.ok)throw Error("face_transform_unavailable");
   return path==="/discard"?null:response.json();
 }
 function dispose(notify){
   const job=active.current;
   active.current=null;
   if(notify)setState(null);
   if(!job)return;
   job.controller.abort();
   void post("/discard",job.credentials,undefined,true).catch(()=>{});
 }
 useEffect(()=>()=>dispose(false),[]);
 function start({orderId,reportProof,style,share,photo,adult,consent,staff=false}){
   if(adult!==true||consent!==true||!isFaceTransformConcept(style)||!transformImage(photo)||active.current?.credentials.orderId===orderId)return;
   dispose(true);
   const job={credentials:{orderId,reportProof},style,share,controller:new AbortController()};
   active.current=job;
   setState({orderId,status:"pending",concept:style,share});
   const signal=AbortSignal.any([job.controller.signal,AbortSignal.timeout(deadlineMs)]);
   void post("",{...job.credentials,style,photo,adultSelf:true,editConsent:true,...(staff?{priorShareConsent:share===true}:{})},signal).then(reply=>{
     if(active.current!==job)return;
     if(signal.aborted)throw Error("face_transform_unavailable");
     const image=reply.style===style&&transformImage(reply.image);
     if(!image)throw Error("face_transform_unavailable");
     job.ready=true;
     setState({orderId,status:"ready",concept:style,share,image});
   }).catch(()=>{
     if(active.current!==job)return;
     setState({orderId,status:"unavailable",concept:style,share:false});
   });
 }
 async function shareFor(orderId){
   const job=active.current;
   if(!job||job.credentials.orderId!==orderId||!job.ready||!job.share)return null;
   if(job.key)return job.key;
   try{
     const response=await post("/share",{...job.credentials,shareConsent:true},
       AbortSignal.any([job.controller.signal,AbortSignal.timeout(3500)]));
     if(active.current===job)return job.key=posterShareKey(response?.shareKey);
   }catch{}
   return null;
 }
 function dismissImage(orderId){
   if(active.current?.credentials.orderId!==orderId)return;
   // The unshared QR authorization remains in the bounded server cache until
   // an explicit QR open; release bytes from kiosk React state immediately.
   setState(s=>s?.orderId===orderId?{...s,image:undefined}:s);
 }
 return {state,start,shareFor,dismissImage,clear:()=>dispose(true)};
}
