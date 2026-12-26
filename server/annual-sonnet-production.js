import {randomUUID} from "node:crypto";
import {billingAdvisory,paidBillingPolicy,verifiedPaidBilling,providerFailureClass} from "./paid-billing-policy.js";
import {reserveBudget,settleBudget,budgetError,usec} from "./ai-budget.js";
import {sonnetAnnualRequest,streamSonnetAnnual,officialSonnetTransport,model} from "./annual-sonnet-review.js";
import {annualHealthParts} from "../src/annual-health-parts.js";
import {normalizeAnnualFocus,annualR5CardNote,stripAnnualR5CardNote} from "../src/annual-focus.js";
export const annualSonnetPolicy="annual-sonnet56-r2";
export const annualSonnetModel=model;
// Only explicit activation on newly-modelled annual receipts. Never change pre-existing receipts or other products.
export const annualSonnetRequested=(env=process.env)=>env.FORTUNE_ANNUAL_SONNET_ENABLED==="1";
export const annualSonnetFundScope="annual-sonnet-funded-v1";
export const annualSonnetOrderReserve=180000;
export const annualSonnetMaxInput=32000;
export const annualSonnetMaxOutput=7800;
const fundLimit=env=>usec(env.FORTUNE_ANNUAL_SONNET_FUND_LIMIT_USD);
const credentialFundReady=(env,policy)=>typeof env.ANTHROPIC_API_KEY==="string"&&Boolean(env.ANTHROPIC_API_KEY.trim())&&(billingAdvisory(policy)||Number.isSafeInteger(fundLimit(env))&&fundLimit(env)>=annualSonnetOrderReserve);
export const annualSonnetConfigured=(env=process.env)=>annualSonnetRequested(env)&&credentialFundReady(env);
export function annualSonnetPaymentReady({ledger,sales,policy},env=process.env){
 if(!annualSonnetRequested(env))return true;
 if(!credentialFundReady(env,policy)||!ledger||ledger.frozen||!billingAdvisory(policy)&&(!Number.isSafeInteger(policy?.orderLimit)||policy.orderLimit<annualSonnetOrderReserve)||!Number.isSafeInteger(policy?.attemptLimit)||policy.attemptLimit<1||!Number.isSafeInteger(policy.maxInput)||policy.maxInput<annualSonnetMaxInput||!Number.isSafeInteger(policy.maxOutput)||policy.maxOutput<annualSonnetMaxOutput)return false;
 const used=ledger.scopes?.[annualSonnetFundScope]?.used??0;
 if(!Number.isSafeInteger(used)||used<0)return false;
 const funded=new Set(Object.values(ledger.entries??{}).filter(e=>e.scope===annualSonnetFundScope).map(e=>e.orderId));
 const pending=(sales??[]).filter(x=>x.productKey==="annual"&&x.reportModelAtPayment===model&&x.annualPolicyAtPayment===annualSonnetPolicy&&!funded.has(x.orderId)).length;
 return billingAdvisory(policy)||used+(pending+1)*annualSonnetOrderReserve<=fundLimit(env);
}
export function annualSonnetAtPayment(product,env=process.env,policy){return product==="annual"&&annualSonnetRequested(env)&&credentialFundReady(env,policy)?{reportModelAtPayment:model,annualPolicyAtPayment:annualSonnetPolicy}:null;}
export function annualSonnetForOrder({kind,mode,sale,rehearsal,resume,staffValidation=false},env=process.env){
 if(kind!=="annual"||mode!=="live")return false;
 if(rehearsal){
  if(!staffValidation||!annualSonnetRequested(env))return false;
  if(!credentialFundReady(env))throw budgetError("ai_key_missing");
  if(resume)throw budgetError("ai_attempt_limit");
  return true;
 }
 if(sale?.reportModelAtPayment!==model)return false;
 if(sale.annualPolicyAtPayment!==annualSonnetPolicy)throw budgetError("report_evidence_missing");
 // Existing paid Sonnet receipt is never silently rerouted or charged under another provider.
 if(!credentialFundReady(env,paidBillingPolicy({},verifiedPaidBilling(sale,{kind,mode,rehearsal,env}))))throw budgetError("ai_key_missing");
 if(resume)throw budgetError("ai_attempt_limit");
 return true;
}
const safeInt=n=>Number.isSafeInteger(n)&&n>=0;
const claimTopics={wealth:/(?:재물운|금전운)/u,career:/(?:직업운|학업운|직업[·ㆍ]학업운|사업운|성취운)/u,love:/(?:인연운|연애운|관계운|애정운|애정과 인간관계)/u,health:/(?:건강운)/u};
const focusLabels={wealth:"재물운",career:"직업·학업운",love:"인연운",health:"건강운"};
const goodClaim=/(?:가장\s*(?:반갑|좋|기대|유리)|좋은\s*운|운이\s*좋|기회(?:가|를|입니다|다)|살리|살릴|유리하)/u;
const careClaim=/(?:가장\s*(?:조심|주의|나쁘)|조심|주의|피해야|위험|불리하|나쁜\s*운|흉운|악화)/u;
const monthNumbers=text=>[...new Set([...String(text).matchAll(/(?<!\d)(1[0-2]|[1-9])\s*월(?!주)/gu)].map(m=>Number(m[1])))];
const sentences=text=>String(text).trim().split(/(?<=[.!?。！？])\s+|\n+/u).filter(Boolean);
function conflict(text,focus){
 const sections=sentences(text).flatMap(s=>s.split(/[,;]|(?:이고|이며|이고요|하고|반면|반대로|때와)\s+/u).filter(Boolean));
 for(const clause of sections){
  const months=monthNumbers(clause),topics=Object.keys(claimTopics).filter(k=>claimTopics[k].test(clause)),good=goodClaim.test(clause),care=careClaim.test(clause);
  // An undated, explicit weak-area recommendation may not contradict the stored care focus. Ordinary practical advice is unchanged.
  if(!months.length&&topics.length&&/(?:보완할\s*(?:분야|운)|보완이\s*필요한\s*(?:분야|운)|가장\s*약한\s*(?:분야|운)|우선\s*챙길\s*(?:분야|운)|보완해야\s*(?:할|합니다|해요|하는))/u.test(clause)&&topics.some(topic=>topic!==focus.tend.topic))return true;
  const explicitFortune=topics.length||/(?:좋은\s*운|나쁜\s*운|운이\s*(?:좋|나쁘|강|약)|흉운|가장\s*(?:좋은|조심할|주의할|유리한)\s*(?:달|시기|때)|기회(?:가|를|입니다|다))/u.test(clause);
  if(!months.length||!explicitFortune||(!good&&!care&&!topics.length))continue;
  // Only explicit dated claims in summary/closing; health paragraph and monthly body are not constrained.
  if(months.some(m=>m!==focus.favorable.month&&m!==focus.tend.month))return true;
  if(months.length!==1)return true;
  const point=months[0]===focus.favorable.month?focus.favorable:focus.tend;
  const favorable=point===focus.favorable;
  if(topics.some(topic=>topic!==point.topic))return true;
  if(good!==care&&good!==favorable)return true;
 }
 return false;
}
function stripConflictingSentences(text,focus){
 const chunks=String(text).split(/(?<=[.!?。！？])(?=\s+)|(?=\n{2,})/u);
 return chunks.filter(chunk=>!conflict(chunk,focus)).join("").trim();
}
function leadAndTail(text,focus){
 const body=String(text??"").trim(),at=body.search(/(?<=[.!?。！？])\s+/u),first=at<0?body:body.slice(0,at),months=monthNumbers(first);
 const named=Object.values(claimTopics).some(re=>re.test(first));
 const overview=months.includes(focus.favorable.month)&&months.includes(focus.tend.month)||/^(?:\d{4}\s*년|올해|한\s*해)/u.test(first)&&(named||goodClaim.test(first)||careClaim.test(first))||months.length>0&&named&&(goodClaim.test(first)||careClaim.test(first));
 const rest=overview?(at<0?"":body.slice(at).trim()):body;
 const separator=overview&&at>=0?body.slice(at,at+body.slice(at).match(/^\s+/u)[0].length):" ";
 const tail=stripConflictingSentences(rest,focus);
 // A contradicted overview is replaced by the server; do not reject otherwise usable personal explanation.
 return {tail,separator};
}
export function canonicalizeFocus(report,focus){
 const summary=report.sections.find(s=>s.key==="summary"),closing=report.sections.find(s=>s.key==="closing"),parts=annualHealthParts(closing,"ai");
 if(!summary||!parts)return null;
 const a=leadAndTail(summary.body,focus),b=leadAndTail(stripAnnualR5CardNote(parts.closing.body),focus);
 if(!a||!b)return null;
 const good=focus.favorable,care=focus.tend;
 const opening=focus.year+"년에는 "+good.month+"월의 "+focusLabels[good.topic]+"을 살리고, "+care.month+"월의 "+focusLabels[care.topic]+"은 특히 조심하세요.";
 const ending=good.month+"월의 "+focusLabels[good.topic]+" 기회를 살리고, "+care.month+"월에는 "+focusLabels[care.topic]+"을 특히 챙기세요.";
 // Replace only the model's two overview declarations; keep the entire personal explanations, health and optional card.
 return report.sections.map(s=>s===summary?{...s,body:opening+(a.tail?a.separator+a.tail:"")}:s===closing?{...s,body:"건강운: "+parts.health.body+"\n\n한 해의 마무리: "+ending+(b.tail?b.separator+b.tail:"")+"\n\n"+annualR5CardNote(focus)}:s);
}
function meter(r,prior,actual){
 const rec=r?.receipt??{};const input=rec.input??null,output=rec.output??null;
 return {model,provider:"anthropic",modelPolicy:annualSonnetPolicy,effort:"medium",input:input??0,output:output??0,cached:0,elapsedMs:rec.totalMs??0,
  providerFirstDeltaMs:rec.firstDeltaMs??null,providerFirstCandidateMs:rec.firstUsableCandidateMs??null,retries:0,unknownBilledAttempts:actual===null?1:0,
  estimatedUsd:actual===null?null:(input*2+output*10)/1000000,attempts:[{model,requestId:rec.requestId??null,messageId:rec.messageId??null,input,output,cached:0,outputLimit:prior.outputBound,provider:"anthropic",reserveMicroUsd:prior.amount,code:actual===null?"provider_usage_unverified":null}]};
}
export async function createSonnetAnnualReport({prepared,transaction,policy,transport,signal,env=process.env}){
 if(prepared.kind!=="annual"||typeof transaction!=="function"||!credentialFundReady(env,policy)||policy?.scope)throw budgetError("ai_budget_unconfigured");
 const spec=sonnetAnnualRequest(prepared);if(!spec)throw budgetError("report_evidence_missing");
 if(!Number.isSafeInteger(policy?.maxInput)||spec.inputBound>Math.min(policy.maxInput,annualSonnetMaxInput))throw budgetError("ai_input_limit");
 if(!Number.isSafeInteger(policy?.maxOutput)||spec.outputBound>Math.min(policy.maxOutput,annualSonnetMaxOutput))throw budgetError("ai_output_limit");
 const amount=Math.ceil(spec.reserveMicroUsd*1.1),reservation=randomUUID(),prior={amount,outputBound:spec.outputBound};
 if(amount>annualSonnetOrderReserve&&!billingAdvisory(policy))throw budgetError("ai_budget_exceeded");
 const exactTransport=transport??officialSonnetTransport(env.ANTHROPIC_API_KEY.trim());
 // Same operating budget ledger, same scope/order limits. Restrict to one paid Sonnet attempt; no automatic retries.
 await transaction(ledger=>reserveBudget(ledger,{...policy,scope:annualSonnetFundScope,scopeLimit:fundLimit(env),id:reservation,amount,attemptLimit:Math.min(policy.attemptLimit??0,1)}));
 let r=null,actual=null;
 try{
  r=await streamSonnetAnnual({prepared,transport:exactTransport,signal});
  const u=r.receipt;
  const valid=u.model===model&&u.cacheWrite===0&&u.cacheRead===0&&u.done&&safeInt(u.input)&&safeInt(u.output)&&u.input<=spec.inputBound&&u.output<=spec.outputBound;
  if(valid)actual=Math.ceil(1.1*(u.input*2+u.output*10));
  await transaction(ledger=>{if(u.model&&u.model!==model||safeInt(u.input)&&u.input>spec.inputBound||safeInt(u.output)&&u.output>spec.outputBound||u.cacheWrite!==0||u.cacheRead!==0)ledger.frozen=true;settleBudget(ledger,reservation,actual);});
 }catch(e){
  await transaction(ledger=>settleBudget(ledger,reservation,null));throw Object.assign(Error(providerFailureClass(e)??"provider_response_failed"),{code:providerFailureClass(e)??"provider_response_failed",reportUsage:meter(r,prior,null)});
 }
 const usage=meter(r,prior,actual),focus=normalizeAnnualFocus(r.annualFocus),sections=r.complete&&focus?canonicalizeFocus(r,focus):null;
 if(!r.complete||actual===null||!focus||!sections)throw Object.assign(Error("report_evidence_missing"),{reportUsage:usage});
 // No raw provider response, secret or hidden reasoning is returned/persisted. Only validated finished sections.
 return {mode:"ai",sections:sections.map(({witnesses,...section})=>section),annualFocus:focus,usage};
}
