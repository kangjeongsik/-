import {createHash} from "node:crypto";
import {products} from "../src/product-catalog.js";

const hash=value=>createHash("sha256").update(value).digest("hex");
const safeAmount=n=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER;
const productsSet=new Set(products.map(p=>p.key));
const receiptId=/^TEST-K[0-9]{8,24}$/;
export function beginTestTransaction(ledger,{key,receipt,productKey,device,price,exchangeRate,now=Date.now()}){
  if(!receiptId.test(receipt)||!productsSet.has(productKey)||!safeAmount(price)||!device?.key||
    !/^[a-z0-9_-]{1,40}$/u.test(device.label))throw Error("invalid_test_transaction");
  const rows=ledger.testTransactions??={};
  const id=hash(key);
  let row=Object.hasOwn(rows,id)?rows[id]:null;
  if(row){
    if(row.productKey!==productKey||row.browserKey!==device.key)throw Error("test_transaction_conflict");
    if(row.status!=="complete"){row.status="pending";row.touchedAt=now;}
  }else{
    row={receipt,productKey,deviceId:device.label,browserKey:device.key,createdAt:new Date(now).toISOString(),
      touchedAt:now,listPriceKrw:price,exchangeRate:typeof exchangeRate==="number"&&exchangeRate>0&&exchangeRate<=10000?exchangeRate:null,status:"pending",budgetKey:key};
    rows[id]=row;
  }
  return id;
}
export function finishTestTransaction(ledger,id,{complete,estimatedUsd,now=Date.now()}){
  const row=Object.hasOwn(ledger.testTransactions??{},id)?ledger.testTransactions[id]:null;
  if(!row||row.status==="complete")return false;
  row.status=complete?"complete":"failed";row.touchedAt=now;
  // Usage-based estimate from the analysis result, never a provider invoice.
  if(complete&&typeof estimatedUsd==="number"&&safeAmount(Math.round(estimatedUsd*1e6)))
    row.reportEstimate=Math.round(estimatedUsd*1e6);
  return true;
}
export function noteTestVoice(ledger,key){
  const id=hash(key),row=Object.hasOwn(ledger.testTransactions??{},id)?ledger.testTransactions[id]:null;
  if(row)row.unpricedVoice=true;
}
export function testTransactions(ledger={}, {browserKey,deviceId,auxVoiceLedger={},now=Date.now()}={}){
  const rows=Object.values(ledger.testTransactions??{}).filter(row=>
    (!browserKey||row.browserKey===browserKey)&&(!deviceId||row.deviceId===deviceId))
    .sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,300);
  const byKey=new Map(rows.map(row=>[row.budgetKey,{report:0,extra:0,reportPriced:false,extraPriced:false,unconfirmed:0,pending:false}]));
  for(const [entryId,entry] of Object.entries(ledger.entries??{})){
    const cost=byKey.get(entry.orderId);
    if(!cost)continue;
    if(entry.status==="settled"&&safeAmount(entry.actual)){
      if(entryId.startsWith("face-edit:")){cost.extra+=entry.actual;cost.extraPriced=true;}
      else{cost.report+=entry.actual;cost.reportPriced=true;}
    }else{
      cost.pending=true;
      if(safeAmount(entry.amount))cost.unconfirmed+=entry.amount;
    }
  }
  return rows.map(row=>{
    const cost=byKey.get(row.budgetKey);
    const voiceKey=hash(row.budgetKey);
    const report=safeAmount(row.reportEstimate)?row.reportEstimate:cost.report;
    const priced=safeAmount(row.reportEstimate)||cost.reportPriced||cost.extraPriced;
    const pending=row.status==="pending"&&now-row.touchedAt<10*60000;
    const unpricedVoice=Boolean(row.unpricedVoice||ledger.faceVoice?.orders?.[voiceKey]||
      ledger.bomisoriVoice?.orders?.[voiceKey]?.characters||auxVoiceLedger.bomisoriVoice?.orders?.[voiceKey]?.characters);
    return {id:row.receipt,createdAt:row.createdAt,productKey:row.productKey,deviceId:row.deviceId,
      listPriceKrw:row.listPriceKrw,chargedKrw:0,status:pending?"pending":row.status==="complete"?"complete":"failed",
      estimatedCostMicroUsd:priced?report+cost.extra:null,estimatedCostKrw:priced&&row.exchangeRate?Math.round((report+cost.extra)*row.exchangeRate/1e6):null,unconfirmedCostMicroUsd:cost.unconfirmed,
      hasUnconfirmedCost:pending||cost.pending||unpricedVoice,
      ...(unpricedVoice?{voiceCostUnpriced:true}:{})};
  });
}
