import {randomUUID} from "node:crypto";
const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const hex64=x=>typeof x==="string"&&/^[a-f0-9]{64}$/u.test(x);
const uuid=x=>typeof x==="string"&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/u.test(x);
const int=x=>Number.isSafeInteger(x)&&x>=0;
const fail=code=>Object.assign(Error(code),{code});
const scopes=["vision","voice","edit"];
const status=x=>["authorized","claimed"].includes(x?.status);
const rows=state=>{if(!object(state)||Object.hasOwn(state,"cases")&&!object(state.cases))throw fail("recording_journal_invalid");return state.cases??={};};
export function recordingBounds({rate,vision=420000,voice,edit}={}){
 if(!Number.isFinite(rate)||rate<=0||rate>10000||vision!==420000||!int(voice)||voice<1||voice>1080000||!int(edit)||edit>650000)return null;
 if((vision+voice)*rate*1.15/1e6>2200+1e-8||edit*rate*1.15/1e6>1000+1e-8)return null;
 return {rate,vision,voice,edit,estimatedMaxKrw:Math.ceil((vision+voice+edit)*rate*1.15/1e6)};
}
// Caller: existing PIN-authenticated SAME-ORIGIN admin POST, never a public endpoint.
// Must execute within one durable database transaction; no provider call in this module.
export function authorizeRecording(state,{sessionHash,deviceHash,nonce,bounds,now=Date.now(),ttlMs=30*60000,id=randomUUID()}={}){
 const cap=recordingBounds(bounds);
 if(!hex64(sessionHash)||!hex64(deviceHash)||!uuid(nonce)||!uuid(id)||!cap||!int(now)||!int(ttlMs)||ttlMs<60000||ttlMs>30*60000)throw fail("recording_authorization_invalid");
 const all=rows(state),prior=Object.values(all).find(x=>x.nonce===nonce);
 if(prior){if(prior.sessionHash!==sessionHash||prior.deviceHash!==deviceHash||(!object(prior.bounds)||Object.keys(prior.bounds).sort().join(",")!==Object.keys(cap).sort().join(",")||!Object.keys(cap).every(k=>prior.bounds[k]===cap[k])))throw fail("recording_click_conflict");return prior.id;}
 if(Object.values(all).some(x=>status(x)&&x.until>now&&(x.deviceHash===deviceHash||x.sessionHash===sessionHash)))throw fail("recording_already_open");
 if(Object.hasOwn(all,id))throw fail("recording_id_conflict");
 for(const x of Object.values(all))if(status(x)&&x.until<=now){x.status="expired";x.closedAt=now;}
 all[id]={id,nonce,sessionHash,deviceHash,createdAt:now,until:now+ttlMs,status:"authorized",bounds:cap,ledgers:{vision:{},voice:{},edit:{}}};
 return id;
}
const validKey=(key,sessionHash)=>hex64(sessionHash)&&typeof key==="string"&&new RegExp("^rehearsal:"+sessionHash+":TEST-K[0-9]{8,24}$","u").test(key);
function get(state,{caseId,sessionHash,deviceHash}){
 if(!uuid(caseId)||!hex64(sessionHash)||!hex64(deviceHash))throw fail("recording_scope_invalid");
 const row=rows(state)[caseId];if(!row||row.sessionHash!==sessionHash||row.deviceHash!==deviceHash)throw fail("recording_scope_invalid");return row;
}
// Caller: after consent/age/input/readiness validation; binds one exact TEST receipt before any provider.
export function claimRecording(state,{caseId,sessionHash,deviceHash,key,now=Date.now()}){
 const row=get(state,{caseId,sessionHash,deviceHash});if(!validKey(key,sessionHash))throw fail("recording_receipt_invalid");
 if(row.key===key)return {id:row.id,alreadyClaimed:true,status:row.status};
 if(row.status!=="authorized"||row.until<=now||row.key)throw fail("recording_receipt_closed");
 if(Object.values(rows(state)).some(x=>x.key===key))throw fail("recording_receipt_already_bound");
 row.key=key;row.claimedAt=now;row.status="claimed";return {id:row.id,alreadyClaimed:false,status:row.status};
}
// No reauthorization or implicit new case. A closing action retains every reservation, including uncertain ones.
export function closeRecording(state,{caseId,sessionHash,deviceHash,now=Date.now()}){
 const row=get(state,{caseId,sessionHash,deviceHash});if(status(row)){row.status="closed";row.closedAt=now;}return row.status;
}
function knownLedger(x){return object(x)&&["orders","entries","scopes","reservations"].every(k=>!Object.hasOwn(x,k)||object(x[k]));}
function sameKeys(before,after){return ["orders","entries","scopes","reservations"].every(k=>{const a=Object.keys(before[k]??{}),b=Object.keys(after[k]??{});return a.length===b.length&&a.every(id=>Object.hasOwn(after[k]??{},id));});}
function reserveWithin(next,scope,cap){const map=scope==="voice"?next.reservations??{}:next.entries??{};const entries=Object.values(map);if(entries.length>(scope==="voice"?3:1)||entries.some(e=>!int(e?.amount)||e.amount<1))return false;const total=entries.reduce((n,e)=>n+e.amount,0);return int(total)&&total<=cap&&(scope!=="voice"||(next.used??0)<=cap);}
function preservesAmounts(before,after){return ["entries","reservations"].every(k=>Object.entries(before[k]??{}).every(([id,row])=>after[k]?.[id]?.amount===row.amount&&after[k]?.[id]?.orderId===row.orderId));}
export function withRecordingLedger(state,{caseId,sessionHash,deviceHash,key,scope,phase,now=Date.now()},work){
 const row=get(state,{caseId,sessionHash,deviceHash});
 if(!validKey(key,sessionHash)||row.key!==key||!scopes.includes(scope)||!["reserve","settle"].includes(phase)||typeof work!=="function")throw fail("recording_scope_invalid");
 if(phase==="reserve"&&(row.status!=="claimed"||row.until<=now||row.bounds[scope]===0))throw fail("recording_receipt_closed");
 const prior=row.ledgers?.[scope];if(!knownLedger(prior))throw fail("recording_journal_invalid");
 const next=structuredClone(prior),result=work(next);
 if(result&&typeof result.then==="function")throw fail("recording_transaction_async");
 if(!knownLedger(next)||phase==="settle"&&(!sameKeys(prior,next)||!preservesAmounts(prior,next)))throw fail("recording_settlement_mismatch");
 if(phase==="reserve"&&(!reserveWithin(next,scope,row.bounds[scope])||!preservesAmounts(prior,next)))throw fail("recording_budget_limit");
 // Provider-specific existing reserveBudget/Bomi limits still apply to this nested ledger.
 row.ledgers[scope]=next;return result;
}
export function recordingView(state,{caseId,sessionHash,deviceHash,now=Date.now()}){
 const row=get(state,{caseId,sessionHash,deviceHash});return {id:row.id,status:status(row)&&row.until<=now?"expired":row.status,until:row.until,bounds:{...row.bounds}};
}
export function currentRecording(state,{sessionHash,deviceHash,now=Date.now()}){
 if(!hex64(sessionHash)||!hex64(deviceHash))return null;
 return Object.values(rows(state)).find(x=>x.sessionHash===sessionHash&&x.deviceHash===deviceHash&&status(x)&&x.until>now)??null;
}
export function recordingRollup(state){
 const out={vision:{entries:{}},voice:{reservations:{}},edit:{entries:{}}};
 for(const row of Object.values(rows(state)))for(const scope of scopes){const key=scope==="voice"?"reservations":"entries";for(const [id,value] of Object.entries(row.ledgers?.[scope]?.[key]??{})){if(Object.hasOwn(out[scope][key],id))throw fail("recording_journal_conflict");out[scope][key][id]=value;}}
 return out;
}
