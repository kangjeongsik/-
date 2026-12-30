import {kioskId,validDay} from "../src/product-catalog.js";
const own=(o,k)=>Object.hasOwn(o??{},k)?o[k]:null;
const bps=x=>Number.isSafeInteger(x)&&x>=0&&x<=10000;
export function appendOwnerCostPolicy(state,{actor,storeId,settings,today,input}){
 if(actor?.role!=="hq"||actor.mustChange||!kioskId(actor.id))throw Error("forbidden");
 if(!kioskId(storeId)||!own(settings.stores,storeId)||!validDay(today)||!input||Object.keys(input).sort().join(",")!=="analysisBps,developmentBps,effectiveDay,expectedRevision"||
 !bps(input.analysisBps)||!bps(input.developmentBps)||input.analysisBps+input.developmentBps>10000||!validDay(input.effectiveDay)||input.effectiveDay<=today)throw Error("invalid_policy");
 state.stores??={};const history=own(state.stores,storeId)??[];
 const revision=history.at(-1)?.revision??0;
 if(input.expectedRevision!==revision||history.some(p=>p.effectiveDay===input.effectiveDay)||history.at(-1)?.effectiveDay>=input.effectiveDay)throw Error("stale_policy");
 const policy={version:2,revision:revision+1,effectiveDay:input.effectiveDay,analysisBps:input.analysisBps,developmentBps:input.developmentBps,createdBy:actor.id};
 state.stores[storeId]=[...history,policy];return policy;
}
export function previewOwnerCosts({rows,storeId,history=[],from,to}){
 if(!kioskId(storeId)||!validDay(from)||!validDay(to)||from>to)return null;
 const applicable=day=>history.filter(p=>p.version===2&&validDay(p.effectiveDay)&&p.effectiveDay<=day&&bps(p.analysisBps)&&bps(p.developmentBps)&&p.analysisBps+p.developmentBps<=10000).sort((a,b)=>a.effectiveDay.localeCompare(b.effectiveDay)).at(-1);
 const scoped=rows.filter(r=>r.storeId===storeId&&!r.mock&&validDay(r.date)&&r.date>=from&&r.date<=to);
 let revenue=0,analysis=0,development=0,profit=0,estimatedPayout=0,covered=0,uncovered=0,unknownShare=0,shareable=0;
 for(const r of scoped){
  if(!Number.isSafeInteger(r.amount)||r.amount<0||!Number.isSafeInteger(r.refundAmount)||r.refundAmount<0||r.refundAmount>r.amount){uncovered++;continue;}
  const net=Math.max(0,r.amount-r.refundAmount-(r.cancelled&&!r.refunded?r.amount:0));
  const policy=applicable(r.date);
  revenue+=net;
  if(!policy){uncovered++;continue;}
  covered++;
  // Preview only; one order, integer won floor; never adjust existing paid/confirmed snapshots.
  const costA=Math.floor(net*policy.analysisBps/10000),costD=Math.floor(net*policy.developmentBps/10000),margin=Math.max(0,net-costA-costD);
  analysis+=costA;development+=costD;profit+=margin;
  if(r.settlementType==="revenueShare"&&bps(r.storeBps)){shareable++;estimatedPayout+=Math.floor(margin*r.storeBps/10000);}
  else unknownShare++;
 }
 const ready=uncovered===0&&(scoped.length>0||!!applicable(to));
 return {status:ready?"preview":"policy_pending",revenue,analysis:ready?analysis:null,development:ready?development:null,profit:ready?profit:null,
  estimatedPayout:ready&&shareable>0&&!unknownShare?estimatedPayout:null,covered,uncovered,actualPayoutChanged:false};
}
