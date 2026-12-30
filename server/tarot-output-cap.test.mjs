import assert from 'node:assert/strict';
import {createOpusTarotReport,tarotOpusSpec,markTarotOpusDelivered} from './tarot-opus-production.js';
import {liveTarotInput,validateTarotOpus} from './tarot-opus-live.js';
import {staffScopeCheck,budgetError} from './ai-budget.js';
import {tarotOpusModel,tarotStaffOrderReserve,tarotOpusMaxInput,tarotStaffMaxOutput,tarotOpusFundScope,tarotOpusPolicy} from './tarot-opus-production.js';
import {beginTestTransaction,pinStaffModelRoute} from './rehearsal-transactions.js';
import {paidBillingPolicy} from './paid-billing-policy.js';
import {tarotDeck} from '../src/tarot-data.js';
const cards=['M19','M18','M17'].map((id,i)=>({...tarotDeck.find(c=>c.id===id),reversed:i===1}));
const prepared={kind:'tarot',evidence:{topicKey:'love',questionId:'distance'},cards,staffLengthAdvisory:true};
const input=liveTarotInput(prepared);
const env={ANTHROPIC_API_KEY:'fixture',FORTUNE_TAROT_OPUS_FUND_LIMIT_USD:'0.424'};
const policy={orderId:'synthetic-test',orderLimit:424000,maxInput:14300,maxOutput:16384,attemptLimit:1,[staffScopeCheck]:()=>false};
const labels=['오늘 대화의 실마리','잊었던 웃음','요즘의 변화','말을 건넬 때','이어지는 장면','한 번 더 확인','작게 시작','달라진 점','쉬는 시간','연락의 간격'];
const paragraph=(i,n,kind)=>Array.from({length:n},(_,j)=>labels[i]+'에서 '+['그날 들었던 말을 떠올려 보세요','실제로 함께 있었던 때를 생각해 보세요','하던 일과 그날의 기분을 구별하세요','확인한 말만 조용히 돌아보세요','다른 설명도 있을 수 있어요','대화했던 시간을 따로 떠올려 보세요'][j%6]+(kind==='qr'?' 이 대목은 '+(j+1)+'번째 확인입니다':'')+'.').join(' ');
const keys=['summary','past','present','direction','connection','caution','advice','advance','refine','pause'];
const data=Object.fromEntries(keys.map((key,i)=>{
  const card=input.cards.find(c=>c.position===key);
  const leader=card?card.label+' ':'';
  if(key==='summary')return [key,{spoken:paragraph(i,2,'spoken')}];
  const entry={spoken:leader+paragraph(i,i>=7?4:3,'spoken'),qr:leader+paragraph(i,i>=7?12:6,'qr')};
  if(card){entry.id=card.id;entry.reversed=card.reversed;}
  if(i>=7){entry.id=key;entry.when=labels[i]+'을 원하는 때가 맞는지 먼저 확인해 보세요.';entry.tradeoff=labels[i]+'을 택하면 오늘 나눌 말의 주제를 하나로 줄일 수 있어요.';}
  return [key,entry];
}));
validateTarotOpus(prepared,data);
assert.equal(tarotOpusSpec(prepared,env,policy).outputBound,16384);
const payload=(stop,text)=>({payload:{id:'synthetic',model:'claude-opus-5-6',stop_reason:stop,usage:{input_tokens:5101,output_tokens:stop==='max_tokens'?16384:10000},content:[{type:'text',text}]},requestId:'synthetic'});
for(const stop of ['end_turn','max_tokens']){
 const ledger={};let calls=0;
 const result=await createOpusTarotReport({prepared,policy,env,transaction:async f=>f(ledger),transport:async req=>{calls++;assert.equal(req.max_tokens,16384);return payload(stop,JSON.stringify(data));}});
 assert.equal(calls,1);assert.equal(result.sections.length,7);assert.equal(result.tarotEndings.length,3);markTarotOpusDelivered(ledger,policy.orderId);
}
{
 const ledger={};let calls=0;
 const run=()=>createOpusTarotReport({prepared,policy,env,transaction:async f=>f(ledger),transport:async()=>{calls++;return payload('max_tokens',JSON.stringify(data).slice(0,-10));}});
 await assert.rejects(run(),{code:'response_token_limit'});await assert.rejects(run(),{code:'ai_attempt_limit'});assert.equal(calls,1);
}
console.log('PASS: end_turn, complete cap response, truncated cap response, duplicate refusal; fake transport only');
const routeSource=(await import('node:fs')).readFileSync(new URL('./server.js',import.meta.url),'utf8');
const route=routeSource.slice(routeSource.indexOf('const standardPolicy=()=>'),routeSource.indexOf('const provider=mode==="live"',routeSource.indexOf('const standardPolicy=()=>')));
assert.ok(routeSource.includes('opusTarot?await createOpusTarotReport'));
const staffSource=(await import('node:fs')).readFileSync(new URL('./staff-recording-policy.js',import.meta.url),'utf8');
const staffExports=staffSource.slice(staffSource.indexOf('const bounds=')).replaceAll('export function ','function ');
const deps={staffScopeCheck,tarotOpusModel,tarotStaffOrderReserve,tarotOpusMaxInput,tarotStaffMaxOutput,tarotOpusFundScope,tarotOpusPolicy};
for(const kind of ['premium','couple','annual','annualSonnet']){
 for(const suffix of ['Model','OrderReserve','MaxInput','MaxOutput','FundScope','Policy'])deps[kind+(kind==='annualSonnet'?'':'Opus')+suffix]=null;
}
const {staffRecordingPolicy,staffRecordingPolicyReady,staffTextReservation}=Function(...Object.keys(deps),staffExports+';return {staffRecordingPolicy,staffRecordingPolicyReady,staffTextReservation};')(...Object.values(deps));
const receipt='TEST-K123456789', model='claude-opus-5-6', orderId='rehearsal:'+ 'a'.repeat(64)+':'+receipt;
const staffLedger={};
const row=beginTestTransaction(staffLedger,{key:orderId,receipt,productKey:'tarot',price:0,device:{key:'fixture',label:'test'},staffModelValidation:true});
pinStaffModelRoute(staffLedger,row,{key:orderId,kind:'tarot',model,policy:'tarot-opus56-r41-v1'});
const choose=(base,config={},staff=true)=>{
 const c={budgetError,liveTarot:true,kind:'tarot',selected:model,staffModelValidation:staff,opusTarot:true,opusCouple:false,opusPremium:false,opusAnnual:false,sonnetAnnual:false,reportSettings:{aiBudgetByProduct:{tarot:config}},policyFor:()=>base,staffRecordingPolicy,staffRecordingPolicyReady,staffTextReservation,testRow:row};
 return Function(...Object.keys(c),route+';return standardPolicy();')(...Object.values(c));
};
const staff=choose({...policy,orderId},{}); assert.equal(staff.maxOutput,16384);assert.equal(staff.orderLimit,424000);
assert.throws(()=>choose({...policy,orderId,orderLimit:310000,maxOutput:11200},{orderUsd:.31,maxOutput:11200}),{code:'ai_budget_unconfigured'});
await assert.rejects(createOpusTarotReport({prepared,policy:staff,env:{...env,FORTUNE_TAROT_OPUS_FUND_LIMIT_USD:'0.31'},transaction:async f=>f(staffLedger),transport:async()=>{throw Error('must not call')}}),{code:'ai_budget_unconfigured'});
for(const [ledger,p,callerEnv] of [[staffLedger,staff,env],[{},choose(paidBillingPolicy({orderId:'K123456789'},true),{},false),{...env,FORTUNE_TAROT_OPUS_PRODUCTION_BILLING:'1'}]]){
 let calls=0;
 const run=()=>createOpusTarotReport({prepared,policy:p,env:callerEnv,transaction:async f=>f(ledger),transport:async req=>{calls++;const isPaid=Boolean(p.billingPolicy);assert.equal(req.max_tokens,isPaid?11200:16384);return payload(isPaid?'end_turn':'max_tokens',JSON.stringify(data));}});
 const r=await run();assert.equal(r.sections.length,7);assert.equal(r.tarotEndings.length,3);markTarotOpusDelivered(ledger,p.orderId);
 await assert.rejects(run(),{code:'ai_attempt_limit'});assert.equal(calls,1);
}
const wrong=structuredClone(data);wrong.past.reversed=!wrong.past.reversed;
const l={};
await assert.rejects(createOpusTarotReport({prepared,policy,env,transaction:async f=>f(l),transport:async()=>payload('max_tokens',JSON.stringify(wrong))}),{code:'response_token_limit'});
assert.ok(!Object.values(l.entries)[0].reportValidatedAt);
console.log('PASS: actual /api/report policy selection, authenticated staff ledger, verified paid policy, blocked old caps/fund, wrong-schema rejection, delivery and duplicate protection.');