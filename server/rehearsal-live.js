import {randomBytes} from "node:crypto";
const staffNamespace={cookie:"__Host-fortune-rehearsal",deviceCookie:"__Host-fortune-test-device"};
export const rehearsalTrialMs=30*60*1000;
const options={secure:true,httpOnly:true,sameSite:"strict",path:"/"};
export const rehearsalOrder=/^TEST-K[0-9]{8,24}$/u;
export function rehearsalSessions(now=Date.now,{ttlMs=rehearsalTrialMs,customerFace=false}={}){
 const {cookie,deviceCookie}=customerFace?{cookie:"__Host-fortune-customer-face",deviceCookie:"__Host-fortune-customer-face-device"}:staffNamespace;
 const lookup=(q,name)=>(q.get("cookie")??"").split(";").map(part=>part.trimStart()).find(part=>part.startsWith(name+"="))?.slice(name.length+1);
 const sessions=new Map();
 function sweep(){for(const [key,row] of sessions)if(row.until<=now())sessions.delete(key);}
 const validated=(q,name)=>{const value=lookup(q,name);return typeof value==="string"&&/^[a-f0-9]{48}$/u.test(value)?value:undefined;};
 const deviceToken=q=>validated(q,deviceCookie);
 const token=q=>validated(q,cookie);
 return {
   get(q){sweep();const id=token(q);return sessions.has(id)?id:null;},
   remainingMs(q){sweep();return Math.max(0,(sessions.get(token(q))?.until??0)-now());},
   device(q){sweep();return sessions.get(token(q))?.device??null;},
   start(q,s,{deviceLabel}={}){this.stop(q,s);sweep();if(sessions.size>=50)sessions.delete(sessions.keys().next().value);
     const id=randomBytes(24).toString("hex");
     const device=deviceToken(q)??randomBytes(24).toString("hex");
     s.cookie(deviceCookie,device,{...options,maxAge:90*86400000});
     sessions.set(id,{until:now()+ttlMs,device:{key:device,label:deviceLabel==="pc1"?"pc1-test":"browser-"+device.slice(0,8)}});
     s.cookie(cookie,id,{...options,maxAge:ttlMs});return id;},
   stop(q,s){sessions.delete(token(q));s.clearCookie(cookie,options);}
 };
}
export function rehearsalBudget(base,kind,id,day){
 const cap=kind==="premium"?6000000:1500000;
 return {...base,orderId:id,scope:day,scopeLimit:15000000,orderLimit:Math.min(base.orderLimit??cap,cap)};
}
