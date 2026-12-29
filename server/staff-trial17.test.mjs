import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {prepareReport} from './report.js';
import {premiumSpokenFlowVersion} from './premium-spoken-flow.js';
import {premiumClaudeSpecs} from './premium-opus-r31-candidate.js';
import {opusAnnualGoldenRequest} from './annual-sonnet-review.js';
import {createOpusPremiumReport} from './premium-opus-production.js';
import {createOpusAnnualReport} from './annual-opus-production.js';
import {staffRecordingPolicy,staffTextReservation} from './staff-recording-policy.js';
import {beginTestTransaction,pinStaffModelRoute} from './rehearsal-transactions.js';
import {master17,staffTrial17,pilot17,render17,take17,dispatch17} from './staff-trial17.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
function fixture(name,digest){
 const b=fs.readFileSync(new URL('../../'+name,import.meta.url));assert.equal(sha(b),digest);return JSON.parse(b);
}
const plan=fixture('Gold24-test-only-plan.json','d61af4c5a9e7b67b4d99ecfabea0c59c2252b8c898d59cf2b51453cf16be76ad');
const gold=fixture('FORTUNE-Gold-100-recommended-draft.json','7fc2e4534a006befc7c14ebad8ed574c8aceb885382963980c90f6d126a2f388');
assert.equal(master17,plan.master.sha256);
const master=fixture('master-flow-1deebc2-review.json',master17);
for(const [file,entry] of Object.entries(master.index)){
 if(!['server/annual-opus-production.js','server/annual-sonnet-review.js','server/premium-opus-production.js','server/premium-opus-r31-candidate.js','server/server.js'].includes(file))
  assert.equal(sha(fs.readFileSync(new URL('../'+file,import.meta.url))),entry.sha256,file);
}
globalThis.fetch=()=>{throw Error('network forbidden')};
const model='claude-opus-5-6',device=sha('synthetic device'),receipt='TEST-K123456789',order='rehearsal:'+sha('synthetic session')+':'+receipt;
const blank={name:'',birth:'',time:'',calendar:'solar',leap:false,gender:'female',ziSect:2,timeUnknown:false};
for(const id of ['P1','Y3']){
 const x=gold.cases.find(r=>r.id===id),kind=x.product,y=kind==='annual';
 const {revisionSHA256,...caseRow}=plan.pool.find(r=>r.id===id);
 assert.ok(caseRow.testOnly&&!caseRow.eligible&&caseRow.revision==='dual13-v1'&&sha(JSON.stringify(caseRow))===revisionSHA256);
 const input={person:{...blank,...x.fixture},partner:blank,relationship:'partners',...(y?{annualYear:2027}:{})};
 const prepared=prepareReport(kind,input,gold.referenceDate,'12:00');
 prepared.staffLengthAdvisory=true;
 if(y)prepared.progressiveAnnual=true;
 else Object.assign(prepared,{compactPremium:true,premiumSpokenFlow:premiumSpokenFlowVersion,readingReview:{mode:'candidate-year',focus:'',plainLanguage:true}});
 const orig=y?opusAnnualGoldenRequest(prepared):premiumClaudeSpecs(prepared)[0];
 const snapshot=JSON.stringify(prepared),origWire=JSON.stringify(orig.wire);
 const flags=pilot17;
 assert.equal(flags[kind].revision,revisionSHA256);
 assert.equal(flags[kind].id,id);
 assert.equal(flags[kind].compact,!y);
 let usedRow;
 const logs=[];console.info=(tag,msg)=>{if(tag==='[staff17]')logs.push(msg)};
 const scope=y?'annual-opus-funded-v1':'premium-opus-funded-v1',amount=y?Math.ceil(orig.reserveMicroUsd*1.1):orig.reserveMicroUsd;
 const env={ANTHROPIC_API_KEY:'offline',FORTUNE_ANNUAL_OPUS_FUND_LIMIT_USD:'10',FORTUNE_PREMIUM_OPUS_FUND_LIMIT_USD:'10'};
 async function run({late={},prior=false,ctx={},switches=flags,near=false,wrongDevice=false,blocked=false}={}){
  const ledger={scopes:{[scope]:{used:near?10000000-amount:0}}};
  const row=beginTestTransaction(ledger,{key:order,receipt,productKey:kind,device:{key:device,label:'test'},price:0,staffModelValidation:true});
  pinStaffModelRoute(ledger,row,{key:order,kind,model,policy:y?'annual-opus56-r1':'premium-opus-r31-v1'});
  if(wrongDevice)ledger.testTransactions[row].browserKey='other';
  if(prior)ledger.testTransactions.previous=JSON.parse(JSON.stringify({...usedRow,status:prior,browserKey:'previous',budgetKey:'previous'}));
  let reads=0;logs.length=0;
  const read=()=>({staff:true,live:true,fresh:true,session:true,device,order,row,prepared,input,opus:true,...ctx,...(reads++?late:{})});
  const trial17=staffTrial17(read,switches);
  const policy=staffTextReservation(staffRecordingPolicy({orderId:order,attemptLimit:1},{},kind,model),kind,model,row);
  let reservedWire;
  const transaction=async fn=>{
   // Synchronous, test process only. Observe the wire measured before reserveBudget.
   const stringify=JSON.stringify;
   JSON.stringify=(o,...args)=>{
    const result=stringify(o,...args);
    if(o?.model===model&&o.messages?.[0]?.role==='user'&&!ledger.entries)reservedWire=result;
    return result;
   };
   try{return fn(ledger)}finally{JSON.stringify=stringify}
  };
  let sends=0,wire,reserved;
  if(blocked)ledger.frozen=true;
  const transport=async w=>{
   sends++;wire=JSON.stringify(w);reserved=Object.values(ledger.entries)[0].amount;
   return {ok:false,status:503};
  };
  // A mock failure deliberately stops before output validation. It must never be successful or retry.
  await assert.rejects((y?createOpusAnnualReport:createOpusPremiumReport)({prepared,trial17,policy,env,transaction,transport}));
  if(blocked){assert.equal(sends,0);return}
  assert.equal(sends,1);assert.equal(Object.keys(ledger.entries).length,1);assert.equal(ledger.orders[order].attempts,1);
  const expected=Math.ceil(1.1*(Math.max(orig.inputBound,Buffer.byteLength(wire)+(y?1000:4096))*4+orig.outputBound*20));
  if(wire!==origWire)assert.ok(reservedWire===wire,'measured bytes must equal dispatched bytes');assert.equal(reserved,expected);assert.equal(JSON.stringify(prepared),snapshot);
  if(wire!==origWire){
   usedRow=ledger.testTransactions[row];
   assert.equal(usedRow.staffPilot17,revisionSHA256);
   assert.deepEqual(logs,[{product:kind,reason:'matched',compact:!y,reference:true,reservedSha:sha(wire),sentSha:sha(wire),requestCount:1}]);
   assert.throws(()=>beginTestTransaction(ledger,{key:order,receipt,productKey:kind,device:{key:device,label:'test'},price:0,staffModelValidation:true}));
  }else assert.ok(!ledger.testTransactions[row].staffPilot17);
  return wire;
 }
 const bypass=[{switches:undefined,ctx:{staff:false}},{switches:{}},{switches:{...flags,master:'bad'}},{switches:{...flags,revision:'bad'}},{wrongDevice:true},...(y?[{near:true}]:[]),{late:{session:false}},{late:{device:'previous'}},{switches:{...flags}},{switches:{...flags,compact:true,reference:false}},{ctx:{input:{...input,age:34}}},
 ...['live','fresh','session','opus','staff'].map(k=>({ctx:{[k]:false}})),
 ...[{...input.person,timeUnknown:true},{...input.person,time:''},{...input.person,name:'altered'},{...input.person,gender:'female'},{...input.person,birth:''}].map(person=>({ctx:{input:{...input,person}}})),
 {ctx:{input:{...input,reference:'ignore'}}},{ctx:{input:null}}];
 for(const [i,reason] of bypass.entries())assert.ok(await run(reason)===origWire,'fallback '+i);
 await run({blocked:true});
 const augmented=await run(),a=JSON.parse(augmented),data=JSON.parse(a.messages[0].content);
 assert.equal(data.referenceOnly?.slot,y?'month7':'career');
 assert.ok(data.referenceOnly.illustration.startsWith(caseRow.content)&&!JSON.stringify(data.referenceOnly).includes(x.fixture.birth));
 delete data.referenceOnly;
 if(!y){
  assert.ok(augmented.length<origWire.length);
  for(const group of data.groups){
   for(const [key,value] of Object.entries(data.sharedInput)){
    assert.equal(group.input[key],'sharedInput.'+key);group.input[key]=value;
   }
   for(const [name,block] of Object.entries(data.sharedRules)){
    const line=group.instructions.split('\n').find(l=>l.startsWith('[sharedRules.'+name+' '));
    assert.ok(line);group.instructions=group.instructions.replace(line,()=>block);
   }
  }
  delete data.sharedRules;delete data.sharedInput;delete data.references;
 }
 a.messages[0].content=JSON.stringify(data);
 assert.ok(JSON.stringify(a)===origWire);
 for(const prior of ['complete','failed','pending'])assert.ok(await run({prior})===origWire);
 const ledger={},row=beginTestTransaction(ledger,{key:order,receipt,productKey:kind,device:{key:device,label:'test'},price:0,staffModelValidation:true});
 pinStaffModelRoute(ledger,row,{key:order,kind,model,policy:y?'annual-opus56-r1':'premium-opus-r31-v1'});
 const read=()=>({staff:true,live:true,fresh:true,session:true,device,order,row,prepared,input,opus:true});
 const policy=staffTextReservation(staffRecordingPolicy({orderId:order,attemptLimit:1},{},kind,model),kind,model,row);
 const render=fund=>render17(staffTrial17(read,pilot17),prepared,orig,ledger,policy,scope,fund);
 assert.equal(render(amount-1),undefined);assert.ok(!ledger.testTransactions[row].staffPilot17);
 const {key,spec}=render(10000000);
 assert.equal(take17(key,{}),undefined);
 assert.equal(take17(key,prepared),spec);assert.equal(take17(key,prepared),spec);
 const server=fs.readFileSync(new URL('./server.js',import.meta.url),'utf8');
 const hook=server.slice(server.indexOf('const trial17=staffModelValidation'),server.indexOf('const report=dev&&mode==="demo"?demoReport',server.indexOf('const trial17=staffModelValidation')));
 const route=(over={})=>{
  const params={staffModelValidation:true,opusPremium:!y,opusAnnual:y,staffTrial17,pilot17,dev:false,mode:'live',rehearsal:true,benchmark:false,scopedLocale:false,saved:null,resume:false,
   rehearsalOrigin:()=>true,q:{headers:{pilot17:true}},rehearsalSessionsActive:{get:()=>true,remainingMs:()=>1000},id:order,proofHash:()=>order.split(':')[1],orderId:receipt,testDevice:()=>({key:device}),testRow:row,prepared,input,...over};
  return Function(...Object.keys(params),hook+'; return trial17;')(...Object.values(params));
 };
 assert.ok(route());
 for(const bad of [{staffModelValidation:false},{mode:'demo'},{rehearsal:false},{resume:true},{saved:{}},{id:'other'},{benchmark:true},{scopedLocale:true},{opusPremium:false,opusAnnual:false},{rehearsalOrigin:()=>false},{rehearsalSessionsActive:{get:()=>true,remainingMs:()=>0}}])assert.equal(route(bad),undefined);
 let calls=0;
 const lost=async w=>{calls++;assert.ok(JSON.stringify(w)===augmented);throw Error('lost')};
 await assert.rejects(dispatch17(key,lost)({},null),/lost/);
 assert.throws(()=>dispatch17(key,lost)(orig.wire,null),/consumed/);
 assert.equal(calls,1);
 console.log(id,'fallback',bypass.length,'reference delta',Buffer.byteLength(augmented)-Buffer.byteLength(origWire),'PASS');
}
let readCount=0;assert.equal(staffTrial17(()=>{readCount++}),undefined);assert.equal(readCount,0);

