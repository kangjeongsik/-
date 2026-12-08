import {useCallback,useEffect,useRef,useState} from "react";
import {normalizeRehearsalSession} from "./rehearsal-status.js";

// An open admin screen never relies on the state captured at kiosk startup.
export function useRehearsalAdminSession(onSession){
 const [session,setSession]=useState(null),[failed,setFailed]=useState(false);
 const mounted=useRef(false),pending=useRef(null),deadline=useRef(null),action=useRef(false),nextCheck=useRef(null);
 const clear=useCallback(()=>{
   pending.current?.abort();pending.current=null;
   clearTimeout(nextCheck.current);nextCheck.current=null;
 },[]);
 const refresh=useCallback(async()=>{
   if(!mounted.current||action.current)return;
   clear();
   const controller=new AbortController();
   pending.current=controller;
   const requestedAt=performance.now();
   const timeout=setTimeout(()=>controller.abort("timeout"),5000);
   try{
     const r=await fetch("/api/rehearsal/session",{cache:"no-store",signal:controller.signal});
     if(!r.ok)throw Error("session status");
     const next=normalizeRehearsalSession(await r.json());
     if(pending.current!==controller)return;
     if(controller.signal.aborted)throw Error("session timeout");
     deadline.current=next.enabled?requestedAt+next.remainingMs:null;
     if(next.enabled&&deadline.current<=performance.now()){
       const ended={...next,enabled:false,photoReady:false,bomisoriReady:false,remainingMs:0};
       setSession(ended);onSession(ended);deadline.current=null;
     }else{setSession(next);onSession(next);}
     setFailed(false);
   }catch{
     if(pending.current!==controller)return;
     deadline.current=null;
     setSession(null);setFailed(true);
   }finally{
     clearTimeout(timeout);
     if(pending.current===controller){
       pending.current=null;
       const interval=deadline.current===null?5000:Math.min(5000,Math.max(0,deadline.current-performance.now()));
       nextCheck.current=setTimeout(()=>{
         if(deadline.current!==null&&deadline.current<=performance.now()){
           setSession(prior=>prior?{...prior,enabled:false,photoReady:false,bomisoriReady:false,remainingMs:0}:null);
         }
         refresh();
       },interval);
     }
   }
 },[clear,onSession]);
 useEffect(()=>{
   mounted.current=true;refresh();
   const visible=()=>{if(!document.hidden)refresh();};
   window.addEventListener("focus",visible);
   document.addEventListener("visibilitychange",visible);
   return ()=>{
     mounted.current=false;clear();window.removeEventListener("focus",visible);
     document.removeEventListener("visibilitychange",visible);
   };
 },[clear,refresh]);
 const begin=()=>{action.current=true;clear();setSession(null);setFailed(false);};
 const finish=()=>{action.current=false;refresh();};
 return {session,failed,begin,finish,refresh};
}
