import {internalEcbCostWon} from "./ecb-reference.mjs";
import {currencyCost,estimateBomiVoice,recordProviderVoice} from "./hq-cost-fx.mjs";
import {createHash} from "node:crypto";
import {products} from "../src/product-catalog.js";

const hash=value=>createHash("sha256").update(value).digest("hex");
const safeAmount=n=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER;
const productsSet=new Set(products.map(p=>p.key));
const receiptId=/^TEST-K[0-9]{8,24}$/;
export function beginTestTransaction(ledger,{key,receipt,productKey,device,price,exchangeRate,fxSnapshot,ecbEstimateFx,now=Date.now(),staffModelValidation=false}){
  if(!receiptId.test(receipt)||!productsSet.has(productKey)||!safeAmount(price)||!device?.key||
    !/^[a-z0-9_-]{1,40}$/u.test(device.label))throw Error("invalid_test_transaction");
  const rows=ledger.testTransactions??={};
  const id=hash(key);
  let row=Object.hasOwn(rows,id)?rows[id]:null;
  if(row){
    if(row.productKey!==productKey||row.browserKey!==device.key)throw Error("test_transaction_conflict");
    // A completed stored report is returned earlier. Never rerun a staff recording receipt after a failed or lost result.
    if(staffModelValidation)throw Object.assign(Error("ai_attempt_limit"),{code:"ai_attempt_limit"});
    if(row.status!=="complete"){row.status="pending";row.touchedAt=now;}
  }else{
    row={receipt,productKey,deviceId:device.label,browserKey:device.key,createdAt:new Date(now).toISOString(),
      touchedAt:now,listPriceKrw:price,exchangeRate:typeof exchangeRate==="number"&&exchangeRate>0&&exchangeRate<=10000?exchangeRate:null,status:"pending",budgetKey:key,...(fxSnapshot?.rate>0?{fxSnapshot}: {}),...(ecbEstimateFx?.source==="ecb-eur-cross"?{ecbEstimateFx}:{})};
    rows[id]=row;
  }
  return id;
}
export function pinStaffModelRoute(ledger,id,{key,kind,model,policy,campaign,operatorCase}){
  const row=Object.hasOwn(ledger.testTransactions??{},id)?ledger.testTransactions[id]:null;
  if(!/^rehearsal:[a-f0-9]{64}:TEST-K[0-9]{8,24}$/u.test(key)||!row||row.budgetKey!==key||row.productKey!==kind||row.status!=="pending"||typeof model!=="string"||!model||typeof policy!=="string"||!policy||row.staffModelRoute)
    throw Object.assign(Error("report_evidence_missing"),{code:"report_evidence_missing"});
  if(campaign!==undefined&&(kind!=="face"||model!=="claude-opus-5-6"||campaign!=="face-opus-recording-20261226-1"))throw Object.assign(Error("report_evidence_missing"),{code:"report_evidence_missing"});
  if(operatorCase!==undefined&&(kind!=="face"||model!=="claude-opus-5-6"||typeof operatorCase!=="string"||!/^[a-f0-9-]{36}$/u.test(operatorCase)))throw Object.assign(Error("report_evidence_missing"),{code:"report_evidence_missing"});
  row.staffModelRoute={model,policy,...(campaign?{campaign}:{}),...(operatorCase?{operatorCase}:{})};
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
export function noteTestProviderVoice(ledger,key,voice){
  return recordProviderVoice(ledger.testTransactions?.[hash(key)],voice);
}
export function testTransactions(ledger={}, {browserKey,deviceId,auxVoiceLedger={},scopedFaceVoiceLedger={},scopedFaceVisionLedger={},now=Date.now()}={}){
  const rows=Object.values(ledger.testTransactions??{}).filter(row=>
    (!browserKey||row.browserKey===browserKey)&&(!deviceId||row.deviceId===deviceId))
    .sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,300);
  const byKey=new Map(rows.map(row=>[row.budgetKey,{report:0,extra:0,reportPriced:false,extraPriced:false,unconfirmed:0,pending:false}]));
  for(const [entryId,entry] of [...Object.entries(ledger.entries??{}),...Object.entries(scopedFaceVisionLedger?.entries??{})]){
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
    const faceReservations=row.productKey==="face"?[voiceKey,hash(row.budgetKey+":chunk:1"),hash(row.budgetKey+":chunk:2")].map(k=>scopedFaceVoiceLedger?.reservations?.[k]).filter(Boolean):[];
    const faceVoiceReserved=faceReservations.reduce((n,x)=>safeAmount(x.amount)&&safeAmount(n+x.amount)?n+x.amount:NaN,0);
    const faceVoicePending=faceReservations.length>0;
    const report=safeAmount(row.reportEstimate)?row.reportEstimate:cost.report;
    const priced=safeAmount(row.reportEstimate)||cost.reportPriced||cost.extraPriced;
    const pending=row.status==="pending"&&now-row.touchedAt<10*60000;
    const unpricedVoice=Boolean(faceVoicePending||row.unpricedVoice||ledger.faceVoice?.orders?.[voiceKey]||
      ledger.bomisoriVoice?.orders?.[voiceKey]?.characters||auxVoiceLedger.bomisoriVoice?.orders?.[voiceKey]?.characters);
    const snap=row.fxSnapshot?.rate??row.exchangeRate;
    const voice=estimateBomiVoice(row.bomiVoiceScenes,snap);
    const confirmedChars=voice?.characters??0;
    const reservedChars=(ledger.bomisoriVoice?.orders?.[voiceKey]?.characters??0)+(auxVoiceLedger.bomisoriVoice?.orders?.[voiceKey]?.characters??0);
    const voiceMissing=unpricedVoice&&(!confirmedChars||reservedChars>confirmedChars||ledger.faceVoice?.orders?.[voiceKey]||voice?.knownKrw==null);
    const referenceAnalysis=priced?internalEcbCostWon(report+cost.extra,row.ecbEstimateFx):null;
    const referenceVoice=internalEcbCostWon(voice?.microUsd,row.ecbEstimateFx);
    return {id:row.receipt,createdAt:row.createdAt,productKey:row.productKey,deviceId:row.deviceId,
      ...(row.staffModelRoute?{staffModelRoute:row.staffModelRoute}:{}),listPriceKrw:row.listPriceKrw,chargedKrw:0,status:pending?"pending":row.status==="complete"?"complete":"failed",
      estimatedCostMicroUsd:priced?report+cost.extra:null,estimatedCostKrw:priced?currencyCost(report+cost.extra,snap):null,unconfirmedCostMicroUsd:cost.unconfirmed,
      estimatedVoiceCostKrw:voice?.knownKrw??null,unconfirmedCostKrw:cost.unconfirmed>0?currencyCost(cost.unconfirmed,snap):null,fxRateDate:row.fxSnapshot?.date??null,
      ...(faceVoicePending?{scopedVoiceReservedMicroUsd:safeAmount(faceVoiceReserved)?faceVoiceReserved:null,scopedVoiceReservedKrw:safeAmount(faceVoiceReserved)?currencyCost(faceVoiceReserved,snap):null}:{}),
      hasUnconfirmedCost:pending||cost.pending||faceVoicePending||Boolean(voiceMissing)||priced&&currencyCost(1_000_000,snap)===null,
      ...(row.ecbEstimateFx?{ecbReference:{analysisKrw:referenceAnalysis?.estimatedKrw??null,voiceKrw:referenceVoice?.estimatedKrw??null,publicationDate:row.ecbEstimateFx.publicationDate}}:{}),
      ...(voiceMissing?{voiceCostUnpriced:true}:{})};
  });
}
