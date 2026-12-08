import {randomBytes} from "node:crypto";
const cookie="__Host-fortune-rehearsal";
export const rehearsalTrialMs=30*60*1000;
const options={secure:true,httpOnly:true,sameSite:"strict",path:"/"};
export const rehearsalOrder=/^TEST-K[0-9]{8,24}$/u;
export function rehearsalSessions(now=Date.now){
 const sessions=new Map();
 function sweep(){for(const [key,until] of sessions)if(until<=now())sessions.delete(key);}
 const token=q=>(q.get("cookie")??"").match(/(?:^|;\s*)__Host-fortune-rehearsal=([a-f0-9]{48})(?:;|$)/u)?.[1];
 return {
   get(q){sweep();const id=token(q);return sessions.has(id)?id:null;},
   remainingMs(q){sweep();return Math.max(0,(sessions.get(token(q))??0)-now());},
   start(q,s){this.stop(q,s);sweep();if(sessions.size>=50)sessions.delete(sessions.keys().next().value);
     const id=randomBytes(24).toString("hex");sessions.set(id,now()+rehearsalTrialMs);
     s.cookie(cookie,id,{...options,maxAge:rehearsalTrialMs});return id;},
   stop(q,s){sessions.delete(token(q));s.clearCookie(cookie,options);}
 };
}
export function rehearsalBudget(base,kind,id,day){
 const cap=kind==="premium"?6000000:1500000;
 return {...base,orderId:id,scope:day,scopeLimit:15000000,orderLimit:Math.min(base.orderLimit??cap,cap)};
}
