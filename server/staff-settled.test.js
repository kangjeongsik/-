import test from "node:test";
import assert from "node:assert/strict";
import {reserveBudget,settleBudget} from "./ai-budget.js";
import {staffRecordingPolicy,staffTextReservation} from "./staff-recording-policy.js";
import {beginTestTransaction,pinStaffModelRoute} from "./rehearsal-transactions.js";
import {prepareReport} from "./report.js";
import {createOpusTarotReport} from "./tarot-opus-production.js";

const model="claude-opus-5-6";
async function sample(kind){
 const mod=await import("./"+kind+"-opus-production.js");
 const scope=mod[kind+"OpusFundScope"],limit=mod[kind+"OpusOrderReserve"];
 const ledger={},receipt="TEST-K123456789",orderId="rehearsal:"+"a".repeat(64)+":"+receipt;
 const policy=staffRecordingPolicy({orderId,attemptLimit:4},{},kind,model);
 const row=beginTestTransaction(ledger,{key:orderId,receipt,productKey:kind,price:0,device:{key:"fixture",label:"test"},staffModelValidation:true});
 pinStaffModelRoute(ledger,row,{key:orderId,kind,model,policy:mod[kind+"OpusPolicy"]});
 const p={...staffTextReservation(policy,kind,model,row),id:"next",amount:limit,scope,scopeLimit:limit};
 reserveBudget(ledger,{...p,orderId:"old",id:"old"});
 settleBudget(ledger,"old",limit-1);
 return {ledger,p,row,limit,policy};
}
for(const kind of ["premium","tarot","annual","couple"]){
 test(kind+" settled overage warns, reconciles and cannot repeat",async()=>{
  const {ledger,p,limit}=await sample(kind);
  const old=structuredClone(ledger.entries.old);
  reserveBudget(ledger,p);
  assert.deepEqual(ledger.entries.next.staffScopeWarning,{limit,projected:2*limit-1});
  settleBudget(ledger,"next",30);
  assert.equal(ledger.scopes[p.scope].used,limit+29);
  assert.deepEqual(ledger.entries.old,old);
  assert.throws(()=>reserveBudget(ledger,{...p,id:"again"}));
 });
 test(kind+" hard caps, pending, integrity, model, receipt and serialized flags stay closed",async()=>{
  const {ledger,p,row}=await sample(kind);
  for(const f of [
   l=>l.frozen=true,l=>l[kind+"OpusFrozen"]=true,l=>l.entries.old.status="uncertain",
   l=>l.entries.old.status="reserved",l=>l.scopes[p.scope].used++,l=>delete l.testTransactions[row],
   l=>l.testTransactions[row].status="failed",l=>l.testTransactions[row].staffModelRoute.model="other",
   l=>l.testTransactions[row].productKey="face",l=>l.testTransactions[row].receipt="K123456789"]){
   const l=structuredClone(ledger);f(l);assert.throws(()=>reserveBudget(l,p));assert.ok(!l.entries.next);
  }
  for(const q of [JSON.parse(JSON.stringify(p)),{...p,orderId:"K123456789"},{...p,scopeLimit:null},{...p,orderLimit:1},{...p,attemptLimit:2},{...p,amount:p.amount+1}]){
   assert.throws(()=>reserveBudget(ledger,q));assert.ok(!ledger.entries.next);
  }
  reserveBudget(ledger,{...p,amount:1});
  assert.equal(ledger.entries.next.staffScopeWarning,undefined);
 });
}
test("tarot writer reaches fake transport once, old policy stops before transport, ambiguous receipt freezes",async()=>{
 const {ledger,p,policy,row}=await sample("tarot");
 const prepared={...prepareReport("tarot",{topic:"work",questionId:"role",cards:["2-1","2-2","M6"].map((id,i)=>({id,reversed:i<2}))},"2026-12-27"),curatedTarot:true};
 let calls=0;
 const run=policy=>createOpusTarotReport({prepared,policy,transaction:async fn=>fn(ledger),
  env:{ANTHROPIC_API_KEY:"fixture",FORTUNE_TAROT_OPUS_FUND_LIMIT_USD:"0.31",FORTUNE_TAROT_OPUS_ENABLED:"1"},
  transport:async()=>{calls++;throw Error("fixture");}});
 await assert.rejects(run(policy),{code:"ai_budget_exceeded"});
 assert.equal(calls,0);
 const staff=staffTextReservation(policy,"tarot",model,row);
 await assert.rejects(run(staff));assert.equal(calls,1);
 assert.equal(ledger.tarotOpusFrozen,true);
 assert.equal(Object.values(ledger.entries).find(e=>e.orderId===p.orderId).status,"uncertain");
 await assert.rejects(run(staff));assert.equal(calls,1);
});

test("report route selects staff policy only for authenticated text validation, excluding other modes",async()=>{
 const {readFileSync}=await import("node:fs");
 const src=readFileSync(new URL("./server.js",import.meta.url),"utf8");
 const {staffRecordingPolicyReady}=await import("./staff-recording-policy.js");
 const flag=src.match(/const staffModelValidation=[^;]*;/)[0];
 const route=src.slice(src.indexOf("const standardPolicy=()=>"),src.indexOf("const provider=mode===\"live\"",src.indexOf("const standardPolicy=()=>")));
 assert.ok(src.indexOf('if(!session||!rehearsalOrigin(q))')>0);
 assert.ok(src.indexOf("if(!session||!rehearsalOrigin(q))")<src.indexOf("const standardPolicy=()=>"));
 for(const kind of ["premium","tarot","annual","couple"]){
  const {ledger,p,row,policy}=await sample(kind);
  const context={kind,selected:model,customerValidation:true,rehearsal:true,benchmark:false,ownerFaceSession:null,scopedLocale:false,
   opusPremium:kind==="premium",opusTarot:kind==="tarot",opusAnnual:kind==="annual",opusCouple:kind==="couple",sonnetAnnual:false,liveTarot:false,
   reportSettings:{},policyFor:()=>policy,testRow:row,staffRecordingPolicy,staffRecordingPolicyReady,staffTextReservation};
  const choose=extra=>{const c={...context,...extra};return Function(...Object.keys(c),flag+route+";return standardPolicy();")(...Object.values(c));};
  for(const mode of [{customerValidation:false},{rehearsal:false},{benchmark:true},{ownerFaceSession:true},{scopedLocale:true},{kind:"face",opusTarot:false,opusCouple:false,opusPremium:false,opusAnnual:false}]){
   assert.equal(choose(mode),policy);
  }
  const chosen=choose({});
  reserveBudget(ledger,{...chosen,id:p.id,scope:p.scope,scopeLimit:p.scopeLimit,amount:p.amount});
  assert.ok(ledger.entries.next.staffScopeWarning);
 }
});
