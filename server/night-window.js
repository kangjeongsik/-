import {randomBytes} from "node:crypto";
const tag="__Host-fortune-night",dev=tag+"-device";
const opts={secure:true,httpOnly:true,sameSite:"strict",path:"/"};
const read=(q,key)=>(q.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(key+"="))?.slice(key.length+1);
export const nightFrom=Date.parse("2026-12-29T21:45:54+09:00"),nightLastStart=Date.parse("2026-12-30T00:00:00+09:00");
export function nightWindow(claim,now=Date.now){
 let row;
 const current=(q,finish=false)=>{
  const t=now();
  if(!row||t<row.start||row.closed||t>=row.until+(finish?1800000:0)||read(q,tag)!==row.id||read(q,dev)!==row.device)return;
  return row;
 };
 return {
  async issue(q,s,eligible){
   const start=now();
   if(!eligible||row||start<nightFrom||start>=nightLastStart)return null;
   const until=start+43200000;
   if(!await claim({start,until})||row||now()>=until)return null;
   const id=randomBytes(24).toString("hex"),device=randomBytes(24).toString("hex");
   row={id,device,start,until,orders:new Map()};
   const maxAge=until-now();
   s.cookie(tag,id,{...opts,maxAge:maxAge+1800000});s.cookie(dev,device,{...opts,maxAge:maxAge+1800000});
   return maxAge;
  },
  get:q=>current(q)?.id,
  device:q=>current(q)?{key:row.device,label:"staff-night"}:null,
  remainingMs:q=>current(q)?Math.max(0,row.until-now()):0,
  finish(q,order,locale){
    const r=current(q,true),entry=r?.orders.get(order);
    return entry&&entry.locale===(locale??"ko")?r.id:null;
  },
  context(q,order){
    const r=current(q,true),entry=r?.orders.get(order);
    if(!entry)throw Error("night_closed");
    return {cell:entry.kind+"/"+entry.locale,ordinal:entry.ordinal,ticket:entry.ticket,key:entry.key,foreign:entry.locale!=="ko",active:()=>Boolean(current(q,true))};
  },
  async arm(q,save){
    const r=current(q);
    if(!r||!r.orders.size||r.until-now()<16*60000)return false;
    const key=randomBytes(16).toString("hex");
    if(!await save(key,()=>!!current(q))||!current(q))return false;
    r.ticket=key;r.recheckUntil=now()+120000;return true;
  },
  admit(q,kind,order,locale){
   const r=current(q);
   if(!r||!["annual","premium","couple","tarot"].includes(kind)||!/^TEST-K[0-9]{8,24}$/.test(order))return false;
   locale=locale??"ko";
   if(!["ko","en","ja","zh-CN"].includes(locale))return false;
   const prior=r.orders.get(order);
   if(prior)return prior.kind===kind&&prior.locale===locale;
   if(r.until-now()<16*60000)return false;
   const count=[...r.orders.values()].filter(v=>v.kind===kind&&v.locale===locale).length;
   if(count>=2||(count===1&&!(now()<r.recheckUntil)))return false;
   if(count===1)r.recheckUntil=0;
   r.orders.set(order,{kind,locale,ordinal:count,ticket:count?r.ticket:null,key:randomBytes(16).toString("hex")});return true;
  },
  stop(q,s){if(current(q,true)){row.closed=true;s.clearCookie(tag,opts);s.clearCookie(dev,opts);}}
 };
}
