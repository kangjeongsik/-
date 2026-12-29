// Test-only. Server-owned switches, never request input. No production allowlist.
import {createHash} from 'node:crypto';
export const master17='08b1dcc30996eb653772299042a9fc2bb76c5216ad23d9d18efcbbdb282d61cb';
// This isolated pilot artifact alone passes this exact identity from the authenticated route.
// Gold24 plan d61af4c5a9e7b67b4d99ecfabea0c59c2252b8c898d59cf2b51453cf16be76ad.
// dual13-v1 editorial candidates, not production approvals or signatures.
export const pilot17=Object.freeze({
 testOnly:true,productionApproved:false,master:master17,
 premium:Object.freeze({id:'P1',slot:'career',compact:true,reference:true,gpt:'priority',opus56:93,
  revision:'7c1ed9c753a21e11d1d56c492a8f78c0f166f382b2409b8e06a5bf0a2f49caef'}),
 annual:Object.freeze({id:'Y3',slot:'month7',compact:false,reference:true,gpt:'priority',opus56:91,
  revision:'c1ed62897f6e7ce2deaadf28dce09d6c342f0b2d9f961cbc1d5e3844a4f9ba38'})
});
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const gates=new WeakMap(),renders=new WeakMap();
const cases={
 premium:{slot:'career',policy:'premium-opus-r31-v1',
  fixture:'1e779a429079bae255f20efb5854e1c4e0f942c6e4572bcfc868d6f1ee05a5c2',
  pillars:'5ca982787b604f30bfd22acf585ae41d2b40d3338817d8ae528b51f4ea230883',
  gods:'5b89a661094ec5327ff24f617118034325b373bfac9a3f7f5bd8f3869e93bf5f',
  revision:'7c1ed9c753a21e11d1d56c492a8f78c0f166f382b2409b8e06a5bf0a2f49caef'},
 annual:{slot:'month7',policy:'annual-opus56-r1',
  fixture:'cdd06ffc7317c5b767b70f748b9a87756d760420a8b4a1a0fdf2bd980c42b404',
  pillars:'61510842b126e649e9619aab0ae1b1ab2daa0bcaa765381c6bd5f6121c279f50',
  gods:'e6f2cad72190bd4cf1df1e4e0a720e44341af3a41583c80157d2dcfdeb40a8b4',
  revision:'c1ed62897f6e7ce2deaadf28dce09d6c342f0b2d9f961cbc1d5e3844a4f9ba38'}
};
// Called only after existing authenticated rehearsal intake and server-side model pin.
export function staffTrial17(read,artifact=null){
 try{
  if(artifact!==pilot17||artifact.master!==master17||artifact.testOnly!==true||artifact.productionApproved!==false)return;
  const {staff,live,fresh,session,device,order,row,prepared,input,opus}=read();
  const k=prepared.kind,c=cases[k],n=prepared.evidence.charts[0],flags=artifact[k];
  if(!flags||flags.slot!==c.slot||flags.reference!==true||prepared.adaptation?.minor!==false)return;
  const {birth,time,gender,calendar,name,leap,ziSect,timeUnknown,...extra}=input.person;
  const blank={name:'',birth:'',time:'',calendar:'solar',leap:false,gender:'female',ziSect:2,timeUnknown:false};
  if(name!==''||leap!==false||ziSect!==2||timeUnknown!==false||Object.keys(extra).length||
     input.relationship!=='partners'||hash(input.partner)!==hash(blank)||
     Object.keys(input).sort().join()!==(k==='annual'?'annualYear,partner,person,relationship':'partner,person,relationship')||
     (k==='annual'&&input.annualYear!==2027))return trace(k,'fixture');
  if(staff!==true||live!==true||fresh!==true||session!==true||!device||!row||opus!==true||!c||
     !/^rehearsal:[a-f0-9]{64}:TEST-K[0-9]{8,24}$/.test(order)||
     prepared.staffLengthAdvisory!==true||n.timeUnknown!==false||prepared.displayName||
     flags.revision!==c.revision||
     hash({birth,time,gender,calendar})!==c.fixture||
     hash(n.pillars)!==c.pillars||hash(n.tenGods)!==c.gods)return trace(k,'mismatch');
  const ticket={};
  gates.set(ticket,{read,k,c,prepared,device,order,row,compact:k==='premium'&&flags.compact===true,reference:flags.reference===true});
  return ticket;
 }catch{return}
}
export function render17(ticket,prepared,base,ledger,policy,scope,fund){
 try{
  const gate=gates.get(ticket);gates.delete(ticket);
  if(!gate||gate.prepared!==prepared)return;
  const live=gate.read();
  if(live.session!==true||live.device!==gate.device||live.order!==gate.order||live.row!==gate.row||
     live.prepared!==prepared||live.staff!==true||live.live!==true||live.fresh!==true||live.opus!==true)return trace(gate.k,'expired');
  const {k,c,device,order,row,compact,reference}=gate,entry=ledger.testTransactions?.[row];
  if(policy.orderId!==order||policy.billingPolicy||entry?.budgetKey!==order||entry.productKey!==k||
     entry.browserKey!==device||entry.receipt!==order.split(':')[2]||entry.status!=='pending'||
     entry.staffModelRoute?.model!=='claude-opus-5-6'||entry.staffModelRoute.policy!==c.policy||
     base.wire.model!==entry.staffModelRoute.model||ledger.orders?.[order])return trace(k,'receipt');
  if(Object.values(ledger.testTransactions).some(r=>r?.staffPilot17===c.revision))return trace(k,'used');
  const annual=k==='annual',wire=structuredClone(base.wire),msg=wire.messages[0],data=JSON.parse(msg.content);
  if(annual){
   const r=data.sections.filter(s=>s.key===c.slot),segments=prepared.evidence.timing.months[6].segments.filter(s=>s.starts===r[0].facts.interval.start&&s.endsAt===r[0].facts.interval.end);
   if(!reference||data.year!==2027||r.length!==1||segments.length!==1||
      hash(segments[0])!=='33596ca56a4ba1850ca66ac1fa13fdd897b6404c8f6e5f843a11d4d54caa1bcd'||
      hash(r[0].facts)!=='50deddc710df0eca29c98f32d9e10674e3b339e590c9c75d9b32bde4ab095fcd')return trace(k,'interval');
  }else if(data.requestedOrder.length!==12||data.visibleTarget!==4600||data.requestedOrder.filter(x=>x===c.slot).length!==1)return trace(k,'schema');
  const before=msg.content;
  if(compact)msg.content=compactContent(msg.content);
  const compacted=msg.content!==before;
  if(reference){
   const body=JSON.parse(msg.content);
   body.referenceOnly={slot:c.slot,usage:'Optional illustration for this slot only. Existing facts, rules, order and output schema prevail. Never print this field.',
    illustration:annual?"돌발 책임을 협력망이 뒷받침하는지 확인. 정미년 작용이 겹치는 구간이며 7월에만 생긴다고 하지 않는다.":"문제제기를 설명과 구현의 몰입 차이로 비교"};
   msg.content=JSON.stringify(body);
  }
  const bytes=Buffer.byteLength(JSON.stringify(wire));
  const inputBound=Math.max(base.inputBound,bytes+(annual?1000:4096));
  const reserveMicroUsd=annual?inputBound*4+base.outputBound*20:Math.ceil(1.1*(inputBound*base.inputRate+base.outputBound*base.outputRate));
  const amount=annual?Math.ceil(reserveMicroUsd*1.1):reserveMicroUsd;
  const used=ledger.scopes?.[scope]?.used??0;
  if(![amount,used,fund,policy.orderLimit,policy.maxInput,policy.maxOutput].every(Number.isSafeInteger)||
     used<0||amount+used>fund||amount>Math.min(annual?320000:850000,policy.orderLimit)||
     inputBound>Math.min(policy.maxInput,annual?32000:140000)||base.outputBound>policy.maxOutput)return trace(k,'limit');
  Object.freeze(msg);Object.freeze(wire.messages);Object.freeze(wire);
  const frozen=Object.freeze({...base,wire,inputBound,reserveMicroUsd});
  const key={};renders.set(key,{prepared,frozen,compacted,reference,digest:hash(wire)});
  // Part of the locked rehearsal ledger transaction. Failure of the reservation rolls this back.
  entry.staffPilot17=c.revision;
  return {key,spec:frozen,amount};
 }catch{return}
}
function trace(product,reason,state,wire){
 if(product!=='annual'&&product!=='premium')return;
 try{console.info('[staff17]',{product,reason,compact:!!state?.compacted,reference:!!state?.reference,
  reservedSha:state?.digest??null,sentSha:wire?hash(wire):null,requestCount:wire?1:0})}catch{}
}
export function take17(key,prepared){
 const hit=renders.get(key);
 return hit?.prepared===prepared?hit?.frozen:undefined;
}
export function dispatch17(key,transport){
 const hit=renders.get(key);
 return (_,signal)=>{
  // Only the already reserved wire can reach the adapter. No retry, even after a lost response.
  if(!hit||hit.sent)throw Error('staff17_consumed');
  hit.sent=true;
  trace(hit.prepared.kind,'matched',hit,hit.frozen.wire);
  return transport(hit.frozen.wire,signal);
 };
}
function sharePremium(groups){
 if(groups.map(g=>g.id).join(",")!=="identity,relationships,timing")return {groups};
 const sharedRules={},sharedInput={};
 const sections=groups.map(g=>({...g,input:{...g.input}}));
 for(const [name,start,count] of [["모범답안","[프리미엄 사주 모범답안 기준]",4],["문체","[고객에게 들리는 말]",4],["낭독","[손님이 듣는 풀이]",4]]){
  const blocks=sections.map(({instructions})=>{
   const lines=instructions.split("\n"),i=lines.findIndex(line=>line.startsWith(start));
   return i<0||i+count>lines.length?null:lines.slice(i,i+count).join("\n");
  });
  if(!blocks[0]||!blocks.every(b=>b===blocks[0]))continue;
  sharedRules[name]=blocks[0];
  for(const g of sections)g.instructions=g.instructions.replace(blocks[0],()=>"[sharedRules."+name+" 전체 적용]");
 }
 for(const key of ["rules","relationMeanings","profiles","charts"]){
  const value=groups[0].input[key];
  if(value==null||!groups.every(g=>JSON.stringify(g.input[key])===JSON.stringify(value)))continue;
  sharedInput[key]=value;
  for(const g of sections)g.input[key]="sharedInput."+key;
 }
 return {sharedRules,sharedInput,groups:sections};
}
function compactContent(original){
 const {groups,...header}=JSON.parse(original);
 const shared=sharePremium(groups);
 if(!Object.keys(shared.sharedRules??{}).length&&!Object.keys(shared.sharedInput??{}).length)return original;
 const references="In each group apply sharedRules.<key> in full at its marker and replace sharedInput.<key> with the corresponding top-level sharedInput value, including charts. Never print reference labels.";
 const candidate=JSON.stringify({...header,references,...shared});
 return candidate.length<original.length&&Buffer.byteLength(JSON.stringify(candidate))<Buffer.byteLength(JSON.stringify(original))?candidate:original;
}
